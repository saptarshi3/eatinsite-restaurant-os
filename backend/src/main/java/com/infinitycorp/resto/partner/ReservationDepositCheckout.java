package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.billing.gateway.PaymentGateway;
import com.infinitycorp.resto.common.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.*;
import org.springframework.transaction.support.TransactionTemplate;
import java.util.*;

/** Checkout initiation only. A gateway order is never evidence of captured money. */
@Service
public class ReservationDepositCheckout {
    public record DepositCheckout(UUID paymentId, String gatewayOrderId, String provider,
                                  String publicKey, long amountPaise, String currency) {}
    private record Claim(UUID id, long amount, DepositCheckout existing) {}
    private final JdbcTemplate db;
    private final PaymentGateway gateway;
    private final AuditService audit;
    private final TransactionTemplate transaction;

    public ReservationDepositCheckout(JdbcTemplate db, PaymentGateway gateway, AuditService audit,
                                      PlatformTransactionManager manager) {
        this.db = db;
        this.gateway = gateway;
        this.audit = audit;
        transaction = new TransactionTemplate(manager);
        transaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @org.springframework.transaction.annotation.Transactional(propagation=org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public DepositCheckout start(PartnerPrincipal partner, UUID reservationId, String key) {
        partner.require("HOLD_CREATE");
        if (key == null || !key.matches("[A-Za-z0-9._:-]{1,100}")) {
            throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_IDEMPOTENCY_KEY",
                    "Provide an Idempotency-Key of 1-100 letters, digits, dots, underscores, colons or hyphens");
        }
        // The committed claim prevents duplicate external orders even after a process crash.
        Claim claim = transaction.execute(status -> claim(partner, reservationId, key));
        if (claim.existing() != null) return claim.existing();
        PaymentGateway.Order order;
        try {
            order = gateway.create(claim.id(), claim.amount());
            if (order == null || order.amountPaise() != claim.amount() || !"INR".equals(order.currency())
                    || order.id() == null || !order.id().matches("[A-Za-z0-9_-]{1,100}")
                    || order.provider() == null || !order.provider().matches("[A-Za-z0-9_-]{1,20}")
                    || order.publicKey() == null || order.publicKey().isBlank() || order.publicKey().length() > 120) {
                throw unavailable();
            }
        } catch (RuntimeException failure) {
            transaction.executeWithoutResult(status -> db.update(
                    "UPDATE reservation_deposit_payment SET status='UNKNOWN' WHERE restaurant_id=? AND id=? AND status='INITIATING'",
                    partner.restaurantId(), claim.id()));
            // Never expose provider exceptions or assume an unsuccessful HTTP call created no order.
            throw unavailable();
        }
        DepositCheckout result = transaction.execute(status -> {
            int updated = db.update("UPDATE reservation_deposit_payment SET status='PENDING',provider=?,gateway_order_id=?,public_key=? WHERE restaurant_id=? AND id=? AND status='INITIATING'",
                    order.provider(), order.id(), order.publicKey(), partner.restaurantId(), claim.id());
            if (updated != 1) throw AppException.conflict("DEPOSIT_CHECKOUT_UNCERTAIN", "Checkout requires provider reconciliation");
            audit.system(partner.restaurantId(), "RESERVATION_DEPOSIT_CHECKOUT_CREATED", "reservation",
                    reservationId.toString(), Map.of("paymentId", claim.id().toString()));
            return new DepositCheckout(claim.id(), order.id(), order.provider(), order.publicKey(), claim.amount(), "INR");
        });
        // A slow provider must not make a hold payable after its existing deadline.
        if (db.queryForObject("SELECT count(*) FROM reservation WHERE restaurant_id=? AND id=? AND status='HELD' AND hold_expires_at>clock_timestamp()",
                Long.class, partner.restaurantId(), reservationId) == 0) {
            throw AppException.conflict("RESERVATION_NOT_PAYABLE", "Reservation is not an active hold");
        }
        return result;
    }

    private Claim claim(PartnerPrincipal partner, UUID reservationId, String key) {
        if (db.queryForList("SELECT id FROM partner_key WHERE restaurant_id=? AND id=? AND status='ACTIVE' FOR SHARE",
                partner.restaurantId(), partner.partnerKeyId()).isEmpty()) throw PartnerKeys.invalid();
        // Serialize even different reservation IDs sharing an idempotency key across instances.
        db.query("SELECT pg_advisory_xact_lock(hashtextextended(?,0))", row -> {},
                "deposit:" + partner.restaurantId() + ":" + key);
        var reservations = db.queryForList("SELECT deposit_paise,status,partner_key_id FROM reservation WHERE restaurant_id=? AND id=? FOR UPDATE",
                partner.restaurantId(), reservationId);
        if (reservations.isEmpty()) throw AppException.notFound("Reservation");
        var reservation = reservations.getFirst();
        if (!partner.partnerKeyId().equals(reservation.get("partner_key_id"))) throw AppException.notFound("Reservation");
        boolean unexpired = Boolean.TRUE.equals(db.queryForObject(
                "SELECT hold_expires_at>clock_timestamp() FROM reservation WHERE restaurant_id=? AND id=?",
                Boolean.class, partner.restaurantId(), reservationId));
        if (!"HELD".equals(reservation.get("status")) || !unexpired) {
            throw AppException.conflict("RESERVATION_NOT_PAYABLE", "Reservation is not an active hold");
        }
        long amount = ((Number) reservation.get("deposit_paise")).longValue();
        if (amount == 0) throw AppException.conflict("DEPOSIT_DISABLED", "Reservation does not require a deposit");
        var keyed = db.queryForList("SELECT * FROM reservation_deposit_payment WHERE restaurant_id=? AND idempotency_key=?",
                partner.restaurantId(), key);
        if (!keyed.isEmpty() && !reservationId.equals(keyed.getFirst().get("reservation_id"))) {
            throw AppException.conflict("IDEMPOTENCY_CONFLICT", "Idempotency key belongs to another reservation");
        }
        var attempts = db.queryForList("SELECT * FROM reservation_deposit_payment WHERE restaurant_id=? AND reservation_id=?",
                partner.restaurantId(), reservationId);
        if (!attempts.isEmpty()) {
            var attempt = attempts.getFirst();
            if ("SUCCEEDED".equals(attempt.get("status"))) throw AppException.conflict("DEPOSIT_ALREADY_PAID", "Deposit is already paid");
            if (!key.equals(attempt.get("idempotency_key"))) throw AppException.conflict("DEPOSIT_CHECKOUT_EXISTS", "Use the original checkout idempotency key");
            if (!"PENDING".equals(attempt.get("status"))) throw AppException.conflict("DEPOSIT_CHECKOUT_UNCERTAIN", "Checkout is in progress or requires provider reconciliation");
            return new Claim((UUID) attempt.get("id"), amount, new DepositCheckout((UUID) attempt.get("id"),
                    (String) attempt.get("gateway_order_id"), (String) attempt.get("provider"),
                    (String) attempt.get("public_key"), ((Number) attempt.get("amount_paise")).longValue(), "INR"));
        }
        UUID id = UUID.randomUUID();
        db.update("INSERT INTO reservation_deposit_payment(id,restaurant_id,reservation_id,partner_key_id,idempotency_key,amount_paise,status) VALUES (?,?,?,?,?,?,'INITIATING')",
                id, partner.restaurantId(), reservationId, partner.partnerKeyId(), key, amount);
        return new Claim(id, amount, null);
    }

    private AppException unavailable() {
        return new AppException(HttpStatus.SERVICE_UNAVAILABLE, "PAYMENT_UNAVAILABLE", "Deposit checkout could not be safely initiated");
    }
}
