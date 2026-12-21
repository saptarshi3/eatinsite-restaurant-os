package com.infinitycorp.resto.sessions.api;

import com.infinitycorp.resto.common.AppException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Development-only helper that resolves an existing local demo restaurant and joinable table's
 * real {@code qr_token} so developers can enter the genuine QR guest flow without printing a QR
 * code.
 *
 * <p>Strictly gated to the {@code dev} Spring profile and never issues guest credentials directly;
 * clients must still pass the returned {@code qrToken} through {@code GET /api/public/t/{token}}
 * and standard join-code / session validation.
 */
@RestController
@Profile("dev")
public class DevDemoTableController {
    private final JdbcTemplate db;
    private final String configuredRestaurantId;

    public DevDemoTableController(
            JdbcTemplate db,
            @Value("${app.demo.restaurant-id:}") String configuredRestaurantId) {
        this.db = db;
        this.configuredRestaurantId = configuredRestaurantId == null ? "" : configuredRestaurantId.trim();
    }

    @GetMapping("/api/public/t/dev-demo-target")
    public ResponseEntity<Map<String, Object>> target() {
        List<Map<String, Object>> restaurants;
        if (!configuredRestaurantId.isEmpty()) {
            UUID rid = UUID.fromString(configuredRestaurantId);
            restaurants = db.queryForList(
                    "SELECT id, name FROM restaurant WHERE id = ? LIMIT 1", rid);
        } else {
            // Prefer the most recently created restaurant that has at least one active table and an owner
            // (matches the local MVP verification restaurant when seeded alongside the default dev tenant).
            restaurants = db.queryForList("""
                    SELECT r.id, r.name
                    FROM restaurant r
                    WHERE EXISTS (
                        SELECT 1 FROM dining_table t
                        WHERE t.restaurant_id = r.id AND t.out_of_service = false
                    )
                    AND EXISTS (
                        SELECT 1 FROM app_user u
                        WHERE u.restaurant_id = r.id AND u.role = 'OWNER' AND u.status = 'ACTIVE'
                    )
                    ORDER BY r.created_at DESC
                    LIMIT 1
                    """);
        }
        if (restaurants.isEmpty()) {
            throw AppException.notFound("Demo restaurant");
        }
        var restaurant = restaurants.getFirst();
        UUID restaurantId = (UUID) restaurant.get("id");
        String restaurantName = restaurant.get("name").toString();

        var tables = db.queryForList("""
                SELECT t.number, t.qr_token, t.section
                FROM dining_table t
                LEFT JOIN table_session s
                  ON s.table_id = t.id AND s.restaurant_id = t.restaurant_id AND s.status <> 'CLOSED'
                WHERE t.restaurant_id = ? AND t.out_of_service = false
                ORDER BY
                  CASE
                    WHEN s.id IS NULL THEN 0
                    WHEN s.status = 'BROWSING' THEN 1
                    WHEN s.status = 'OCCUPIED' THEN 2
                    ELSE 3
                  END,
                  CASE WHEN lower(coalesce(t.section, '')) = 'demo' THEN 0 ELSE 1 END,
                  t.number ASC
                LIMIT 1
                """, restaurantId);
        if (tables.isEmpty()) {
            throw AppException.notFound("Demo table");
        }
        var table = tables.getFirst();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(Map.of(
                        "qrToken", table.get("qr_token").toString(),
                        "tableNumber", ((Number) table.get("number")).intValue(),
                        "restaurantId", restaurantId.toString(),
                        "restaurantName", restaurantName,
                        "section", table.get("section") == null ? "" : table.get("section").toString()
                ));
    }
}
