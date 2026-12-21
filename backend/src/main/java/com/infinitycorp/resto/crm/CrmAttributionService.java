package com.infinitycorp.resto.crm;

import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.common.AuditService;
import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.common.Role;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

/**
 * Persists version-checked CRM customer-to-session attributions and immutable correction records.
 *
 * <p>Locks both {@code table_session} and {@code customer_profile} inside a single transaction,
 * verifies {@code expectedVersion} for optimistic concurrency control, requires {@code OWNER}
 * authorization for finalized/closed visits, and consumes the context-bound verification proof.
 */
@Service
public class CrmAttributionService {
    private final JdbcTemplate db;
    private final AuditService audit;

    public CrmAttributionService(JdbcTemplate db, AuditService audit) {
        this.db = db;
        this.audit = audit;
    }

    @Transactional
    public long attribute(AuthUser actor, UUID sessionId, UUID customerId, UUID proofId,
                          long expectedVersion, String reason) {
        CrmCustomerService.requireAdmin(actor);
        UUID restaurantId = actor.restaurantId();
        var sessions = db.queryForList("SELECT status FROM table_session WHERE restaurant_id=? AND id=? FOR UPDATE",
                restaurantId, sessionId);
        if (sessions.isEmpty()) throw AppException.notFound("Session");
        if (db.queryForList("SELECT id FROM customer_profile WHERE restaurant_id=? AND id=? FOR UPDATE",
                restaurantId, customerId).isEmpty()) throw AppException.notFound("Customer");

        var current = db.queryForList("SELECT customer_id,version FROM crm_session_attribution WHERE restaurant_id=? AND session_id=?",
                restaurantId, sessionId);
        long version = current.isEmpty() ? -1 : ((Number) current.getFirst().get("version")).longValue();
        UUID previous = current.isEmpty() ? null : (UUID) current.getFirst().get("customer_id");
        if (version != expectedVersion) throw AppException.conflict("ATTRIBUTION_STALE", "Reload the visit before changing attribution");
        if (customerId.equals(previous)) return version;

        boolean finalized = "CLOSED".equals(sessions.getFirst().get("status")) || db.queryForObject(
                "SELECT count(*) FROM bill WHERE restaurant_id=? AND session_id=? AND status IN ('PAID','VOID','WRITTEN_OFF')",
                Long.class, restaurantId, sessionId) > 0;
        String explanation = reason == null ? null : reason.trim();
        if (explanation != null && explanation.length() > 500)
            throw AppException.conflict("ATTRIBUTION_REASON_INVALID", "Reason must contain at most 500 characters");
        if (finalized && actor.role() != Role.OWNER) throw AppException.forbidden("Finalized visit attribution requires owner authorization");
        if ((previous != null || finalized) && (explanation == null || explanation.isEmpty()))
            throw AppException.conflict("ATTRIBUTION_REASON_REQUIRED", "An attribution correction requires a reason");

        // Every legacy evidence source must agree. COALESCE would hide conflicting identities.
        Long conflicts = db.queryForObject("""
                SELECT count(*) FROM (
                  SELECT account_id FROM session_loyalty_nomination WHERE restaurant_id=? AND session_id=?
                  UNION
                  SELECT e.account_id FROM loyalty_bill_earning e JOIN bill b ON b.restaurant_id=e.restaurant_id AND b.id=e.bill_id
                    WHERE b.restaurant_id=? AND b.session_id=?
                  UNION
                  SELECT r.account_id FROM loyalty_bill_redemption r JOIN bill b ON b.restaurant_id=r.restaurant_id AND b.id=r.bill_id
                    WHERE b.restaurant_id=? AND b.session_id=?
                ) legacy WHERE NOT EXISTS (
                  SELECT 1 FROM customer_profile c WHERE c.restaurant_id=? AND c.id=? AND c.loyalty_account_id=legacy.account_id
                )
                """, Long.class, restaurantId, sessionId, restaurantId, sessionId, restaurantId, sessionId, restaurantId, customerId);
        if (conflicts > 0) throw AppException.conflict("ATTRIBUTION_LEGACY_CONFLICT", "Existing loyalty attribution requires explicit resolution");

        int consumed = db.update("""
                UPDATE crm_identity_proof SET consumed_at=clock_timestamp()
                WHERE restaurant_id=? AND id=? AND customer_id=? AND session_id=?
                  AND consumed_at IS NULL AND expires_at>clock_timestamp()
                """, restaurantId, proofId, customerId, sessionId);
        if (consumed != 1) throw AppException.conflict("ATTRIBUTION_PROOF_INVALID", "Fresh customer verification is required");
        long nextVersion = version + 1;
        db.update("""
                INSERT INTO crm_session_attribution(restaurant_id,session_id,customer_id,proof_id,attributed_by,version)
                VALUES (?,?,?,?,?,?) ON CONFLICT(restaurant_id,session_id) DO UPDATE SET
                  customer_id=EXCLUDED.customer_id,proof_id=EXCLUDED.proof_id,attributed_by=EXCLUDED.attributed_by,
                  attributed_at=clock_timestamp(),version=EXCLUDED.version
                """, restaurantId, sessionId, customerId, proofId, actor.userId(), nextVersion);
        db.update("""
                INSERT INTO crm_attribution_event(restaurant_id,session_id,previous_customer_id,customer_id,proof_id,actor_id,reason,version)
                VALUES (?,?,?,?,?,?,?,?)
                """, restaurantId, sessionId, previous, customerId, proofId, actor.userId(), explanation, nextVersion);
        audit.log(actor, "CRM_SESSION_ATTRIBUTED", "table_session", sessionId.toString(),
                Map.of("customerId", customerId.toString(), "version", Long.toString(nextVersion)));
        return nextVersion;
    }
}
