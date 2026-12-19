package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.common.AuditService;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import java.util.Map;
import java.util.UUID;

/** Fixed INR paise only: this policy does not collect money or calculate advance tax. */
@Service
public class ReservationDepositPolicy {
    @io.swagger.v3.oas.annotations.media.Schema(name="ReservationDepositPolicy")
    public record Policy(long depositPaise) {}
    private final JdbcTemplate db;
    private final AuditService audit;

    public ReservationDepositPolicy(JdbcTemplate db, AuditService audit) {
        this.db = db;
        this.audit = audit;
    }

    private void admin(AuthUser actor) {
        if (!actor.isAdmin()) throw AppException.forbidden("Administrator required");
    }

    public Policy read(AuthUser actor) {
        admin(actor);
        return new Policy(amount(actor.restaurantId(), ""));
    }

    @Transactional
    public Policy update(AuthUser actor, long depositPaise) {
        admin(actor);
        if (depositPaise < 0) throw new AppException(HttpStatus.BAD_REQUEST,
                "INVALID_DEPOSIT_AMOUNT", "Deposit must be a nonnegative integer amount in INR paise");
        long previous = amount(actor.restaurantId(), " FOR UPDATE");
        if (previous != depositPaise) {
            db.update("UPDATE restaurant SET reservation_deposit_paise=? WHERE id=?",
                    depositPaise, actor.restaurantId());
            audit.log(actor, "RESERVATION_DEPOSIT_POLICY_CHANGED", "restaurant",
                    actor.restaurantId().toString(), Map.of("previousPaise", Long.toString(previous),
                            "depositPaise", Long.toString(depositPaise)));
        }
        return new Policy(depositPaise);
    }

    /** Hold creation must keep this row lock until the snapshot and hold commit together. */
    @Transactional(propagation = Propagation.MANDATORY)
    public long snapshotAmount(UUID restaurant) {
        return amount(restaurant, " FOR SHARE");
    }

    private long amount(UUID restaurant, String locking) {
        var values = db.query("SELECT reservation_deposit_paise FROM restaurant WHERE id=?" + locking,
                (row, index) -> row.getLong(1), restaurant);
        if (values.isEmpty()) throw AppException.notFound("Restaurant");
        return values.getFirst();
    }
}
