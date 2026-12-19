package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.common.AuditService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

/** Bounded expiry worker. PostgreSQL row locks coordinate workers across application instances. */
@Service
public class ReservationHoldExpiry {
    private final JdbcTemplate db;
    private final AuditService audit;
    private final int batchSize;

    public ReservationHoldExpiry(JdbcTemplate db, AuditService audit,
            @Value("${app.partner.booking.expiry-batch-size:100}") int batchSize,
            @Value("${app.partner.booking.expiry-interval-ms:60000}") long intervalMillis) {
        if (batchSize < 1 || batchSize > 1000 || intervalMillis < 1000) {
            throw new IllegalArgumentException("Expiry batch must be 1-1000 and interval at least 1000ms");
        }
        this.db = db;
        this.audit = audit;
        this.batchSize = batchSize;
    }

    @Scheduled(fixedDelayString = "${app.partner.booking.expiry-interval-ms:60000}",
            initialDelayString = "${app.partner.booking.expiry-interval-ms:60000}")
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public int expireBatch() {
        // TIMESTAMPTZ comparisons use database instants, independent of the JVM/session time zone.
        // Skip locked rows so another worker can make progress without processing this batch twice.
        var expired = db.query("""
                WITH due AS (
                    SELECT id FROM reservation
                    WHERE status = 'HELD' AND hold_expires_at <= CURRENT_TIMESTAMP
                    ORDER BY hold_expires_at, id
                    LIMIT ? FOR UPDATE SKIP LOCKED
                )
                UPDATE reservation r SET status = 'EXPIRED'
                FROM due
                WHERE r.id = due.id AND r.status = 'HELD'
                  AND r.hold_expires_at <= CURRENT_TIMESTAMP
                RETURNING r.id, r.restaurant_id
                """, (row, index) -> new Expired(row.getObject(1, UUID.class),
                        row.getObject(2, UUID.class)), batchSize);
        // Only rows actually transitioned are audited, inside this same transaction.
        for (var row : expired) {
            audit.system(row.restaurantId(), "RESERVATION_HOLD_EXPIRED", "reservation",
                    row.id().toString(), Map.of());
        }
        return expired.size();
    }

    private record Expired(UUID id, UUID restaurantId) {}
}
