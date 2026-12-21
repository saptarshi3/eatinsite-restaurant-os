package com.infinitycorp.resto.orders.service;

import com.infinitycorp.resto.billing.service.BillLedger;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.orders.api.OrderDtos.Status;
import com.infinitycorp.resto.realtime.DomainEvent;
import io.swagger.v3.oas.annotations.media.Schema;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

/**
 * Kitchen Display System (KDS) service providing tenant-scoped active queues, item-level status
 * transitions, cancellation handling, and persisted preparation timing metrics.
 *
 * <p>Accessible to {@code KITCHEN}, {@code OWNER}, and {@code MANAGER} roles; excludes billing,
 * payment, and CRM customer history.
 */
@Service
public class KitchenService {
    @Schema(name = "KitchenItem")
    public record KitchenItem(
        UUID id,
        UUID menuItemId,
        String name,
        int qty,
        String status,
        String notes,
        Instant acceptedAt,
        Instant preparingAt,
        Instant readyAt,
        Instant servedAt
    ) {}

    @Schema(name = "KitchenOrder")
    public record KitchenOrder(
        UUID id,
        UUID tableId,
        int tableNumber,
        int batchNo,
        String status,
        String placedBy,
        Instant placedAt,
        Instant estimatedReadyAt,
        int totalItems,
        int readyItems,
        int pendingItems,
        List<KitchenItem> items
    ) {}

    @Schema(name = "KitchenMetrics")
    public record KitchenMetrics(
        int queuedOrders,
        int acceptedOrders,
        int preparingOrders,
        int readyOrders,
        int totalActiveOrders,
        int completedToday,
        Long averagePrepSeconds,
        Long longestWaitSeconds
    ) {}

    private final JdbcTemplate db;
    private final OrderService orders;
    private final BillLedger bills;
    private final AuditService audit;
    private final ApplicationEventPublisher events;

    public KitchenService(JdbcTemplate db, OrderService orders, BillLedger bills, AuditService audit, ApplicationEventPublisher events) {
        this.db = db;
        this.orders = orders;
        this.bills = bills;
        this.audit = audit;
        this.events = events;
    }

    public List<KitchenOrder> queue(AuthUser u) {
        return queue(u, false);
    }

    public List<KitchenOrder> queue(AuthUser u, boolean includeCompleted) {
        kitchenAccess(u);
        String filter = includeCompleted
            ? " AND o.status IN ('PLACED','ACCEPTED','PREPARING','READY','SERVED')"
            : " AND o.status IN ('PLACED','ACCEPTED','PREPARING','READY')";
        String orderBy = includeCompleted ? " ORDER BY o.placed_at DESC" : " ORDER BY o.placed_at ASC";
        var rows = db.queryForList(
            "SELECT o.id, s.table_id, t.number, o.batch_no, o.status, o.placed_by, o.placed_at, o.est_ready_at " +
            "FROM customer_order o " +
            "JOIN table_session s ON s.id = o.session_id AND s.restaurant_id = o.restaurant_id " +
            "JOIN dining_table t ON t.id = s.table_id AND t.restaurant_id = o.restaurant_id " +
            "WHERE o.restaurant_id = ?" + filter + orderBy + " LIMIT 200",
            u.restaurantId()
        );
        if (rows.isEmpty()) return List.of();

        List<UUID> orderIds = rows.stream().map(r -> (UUID) r.get("id")).toList();
        Map<UUID, List<KitchenItem>> itemsByOrder = loadItems(u.restaurantId(), orderIds);

        List<KitchenOrder> result = new ArrayList<>(rows.size());
        for (var o : rows) {
            UUID oid = (UUID) o.get("id");
            List<KitchenItem> items = itemsByOrder.getOrDefault(oid, List.of());
            int total = 0, ready = 0, pending = 0;
            for (var item : items) {
                if ("CANCELLED".equals(item.status())) continue;
                total++;
                if ("READY".equals(item.status()) || "SERVED".equals(item.status())) ready++;
                else pending++;
            }
            result.add(new KitchenOrder(
                oid,
                (UUID) o.get("table_id"),
                ((Number) o.get("number")).intValue(),
                ((Number) o.get("batch_no")).intValue(),
                o.get("status").toString(),
                o.get("placed_by").toString(),
                ((Timestamp) o.get("placed_at")).toInstant(),
                o.get("est_ready_at") == null ? null : ((Timestamp) o.get("est_ready_at")).toInstant(),
                total,
                ready,
                pending,
                items
            ));
        }
        return result;
    }

    public KitchenMetrics metrics(AuthUser u) {
        kitchenAccess(u);
        String tz = db.queryForObject("SELECT timezone FROM restaurant WHERE id = ?", String.class, u.restaurantId());
        ZoneId zone = tz == null || tz.isBlank() ? ZoneId.of("Asia/Kolkata") : ZoneId.of(tz);
        Instant startOfDay = LocalDate.now(zone).atStartOfDay(zone).toInstant();
        Instant now = Instant.now();

        int queued = 0, accepted = 0, preparing = 0, ready = 0;
        Instant oldestActive = null;

        var activeRows = db.queryForList(
            "SELECT status, placed_at FROM customer_order WHERE restaurant_id = ? AND status IN ('PLACED','ACCEPTED','PREPARING','READY')",
            u.restaurantId()
        );
        for (var r : activeRows) {
            String st = r.get("status").toString();
            switch (st) {
                case "PLACED" -> queued++;
                case "ACCEPTED" -> accepted++;
                case "PREPARING" -> preparing++;
                case "READY" -> ready++;
            }
            Instant placed = ((Timestamp) r.get("placed_at")).toInstant();
            if (oldestActive == null || placed.isBefore(oldestActive)) oldestActive = placed;
        }

        Integer completedToday = db.queryForObject(
            "SELECT count(*) FROM customer_order WHERE restaurant_id = ? AND status = 'SERVED' AND placed_at >= ?",
            Integer.class, u.restaurantId(), Timestamp.from(startOfDay)
        );

        // Only compute average prep duration from genuine persisted preparing_at -> ready_at timestamps
        Double avgSeconds = db.queryForObject(
            "SELECT avg(EXTRACT(EPOCH FROM (ready_at - preparing_at))) FROM order_item " +
            "WHERE restaurant_id = ? AND preparing_at IS NOT NULL AND ready_at IS NOT NULL AND ready_at >= preparing_at AND ready_at >= ?",
            Double.class, u.restaurantId(), Timestamp.from(startOfDay)
        );

        Long longestWait = oldestActive == null ? null : Math.max(0L, Duration.between(oldestActive, now).getSeconds());
        Long avgPrep = avgSeconds == null ? null : Math.max(0L, Math.round(avgSeconds));

        return new KitchenMetrics(
            queued, accepted, preparing, ready,
            queued + accepted + preparing + ready,
            completedToday == null ? 0 : completedToday,
            avgPrep,
            longestWait
        );
    }

    @Transactional
    public void item(AuthUser u, UUID id, Status next) {
        kitchenAccess(u);
        if (next == Status.SERVED && u.role() == Role.KITCHEN) {
            throw AppException.forbidden("Marking items served is reserved for waiter or manager");
        }
        var meta = db.queryForList(
            "SELECT i.order_id, o.session_id FROM order_item i " +
            "JOIN customer_order o ON o.id = i.order_id AND o.restaurant_id = i.restaurant_id " +
            "WHERE i.id = ? AND i.restaurant_id = ?",
            id, u.restaurantId()
        );
        if (meta.isEmpty()) throw AppException.notFound("Kitchen item");
        UUID sid = (UUID) meta.getFirst().get("session_id");
        UUID order = (UUID) meta.getFirst().get("order_id");

        db.queryForList("SELECT id FROM table_session WHERE id = ? AND restaurant_id = ? FOR UPDATE", sid, u.restaurantId());
        String old = db.queryForObject("SELECT status FROM order_item WHERE id = ? AND restaurant_id = ? FOR UPDATE", String.class, id, u.restaurantId());
        String expected = switch (old) {
            case "PLACED" -> "ACCEPTED";
            case "ACCEPTED" -> "PREPARING";
            case "PREPARING" -> "READY";
            case "READY" -> "SERVED";
            default -> "";
        };
        if (!expected.equals(next.name())) {
            throw AppException.conflict("BAD_TRANSITION", "Invalid kitchen transition from " + old + " to " + next);
        }

        String tsUpdate = switch (next) {
            case ACCEPTED -> ", accepted_at = coalesce(accepted_at, now())";
            case PREPARING -> ", preparing_at = coalesce(preparing_at, now())";
            case READY -> ", ready_at = coalesce(ready_at, now())";
            case SERVED -> ", served_at = coalesce(served_at, now())";
            default -> "";
        };
        db.update("UPDATE order_item SET status = ?" + tsUpdate + " WHERE id = ? AND restaurant_id = ?", next.name(), id, u.restaurantId());
        orders.refreshStatus(u.restaurantId(), order);
        audit.log(u, "KITCHEN_ITEM_" + next, "order_item", id.toString(), Map.of("from", old, "to", next.name()));
        events.publishEvent(new DomainEvent.OrderChanged(u.restaurantId(), sid, order));
    }

    @Transactional
    public void cancelItem(AuthUser u, UUID id, String reason) {
        kitchenAccess(u);
        if (reason == null || reason.isBlank()) {
            throw new AppException(HttpStatus.BAD_REQUEST, "REASON_REQUIRED", "Cancellation reason required");
        }
        var meta = db.queryForList(
            "SELECT i.order_id, o.session_id FROM order_item i " +
            "JOIN customer_order o ON o.id = i.order_id AND o.restaurant_id = i.restaurant_id " +
            "WHERE i.id = ? AND i.restaurant_id = ?",
            id, u.restaurantId()
        );
        if (meta.isEmpty()) throw AppException.notFound("Kitchen item");
        UUID sid = (UUID) meta.getFirst().get("session_id");
        UUID order = (UUID) meta.getFirst().get("order_id");

        db.queryForList("SELECT id FROM table_session WHERE id = ? AND restaurant_id = ? FOR UPDATE", sid, u.restaurantId());
        String status = db.queryForObject("SELECT status FROM order_item WHERE id = ? AND restaurant_id = ? FOR UPDATE", String.class, id, u.restaurantId());
        if ("CANCELLED".equals(status)) return;
        if (!Set.of("PLACED", "ACCEPTED").contains(status) && !u.isAdmin()) {
            throw AppException.forbidden("Cooking has started; owner or manager approval required");
        }
        String billStatus = db.queryForObject("SELECT status FROM bill WHERE session_id = ? AND restaurant_id = ?", String.class, sid, u.restaurantId());
        if (!"OPEN".equals(billStatus)) {
            throw AppException.conflict("BILL_LOCKED", "Reopen unpaid bill before cancellation");
        }
        db.update("UPDATE order_item SET status = 'CANCELLED', cancellation_reason = ? WHERE id = ? AND restaurant_id = ?", reason.trim(), id, u.restaurantId());
        orders.refreshStatus(u.restaurantId(), order);
        db.update("UPDATE customer_order SET cancellation_reason = ? WHERE id = ? AND restaurant_id = ? AND status = 'CANCELLED'", reason.trim(), order, u.restaurantId());
        bills.refreshOpen(u.restaurantId(), sid);
        audit.log(u, "KITCHEN_ITEM_CANCELLED", "order_item", id.toString(), Map.of("reason", reason.trim()));
        events.publishEvent(new DomainEvent.OrderChanged(u.restaurantId(), sid, order));
    }

    private Map<UUID, List<KitchenItem>> loadItems(UUID rid, List<UUID> orderIds) {
        String placeholders = String.join(",", Collections.nCopies(orderIds.size(), "?"));
        Object[] args = new Object[orderIds.size() + 1];
        args[0] = rid;
        for (int i = 0; i < orderIds.size(); i++) args[i + 1] = orderIds.get(i);

        Map<UUID, List<KitchenItem>> map = new HashMap<>();
        db.query(
            "SELECT id, order_id, menu_item_id, name_snapshot, qty, status, notes, accepted_at, preparing_at, ready_at, served_at " +
            "FROM order_item WHERE restaurant_id = ? AND order_id IN (" + placeholders + ") ORDER BY id",
            rs -> {
                UUID oid = rs.getObject("order_id", UUID.class);
                var item = new KitchenItem(
                    rs.getObject("id", UUID.class),
                    rs.getObject("menu_item_id", UUID.class),
                    rs.getString("name_snapshot"),
                    rs.getInt("qty"),
                    rs.getString("status"),
                    rs.getString("notes"),
                    ts(rs.getTimestamp("accepted_at")),
                    ts(rs.getTimestamp("preparing_at")),
                    ts(rs.getTimestamp("ready_at")),
                    ts(rs.getTimestamp("served_at"))
                );
                map.computeIfAbsent(oid, ignored -> new ArrayList<>()).add(item);
            },
            args
        );
        return map;
    }

    private static Instant ts(Timestamp t) { return t == null ? null : t.toInstant(); }

    private void kitchenAccess(AuthUser u) {
        if (!u.isAdmin() && u.role() != Role.KITCHEN) {
            throw AppException.forbidden("Kitchen access requires owner, manager, or kitchen staff role");
        }
    }
}
