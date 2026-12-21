package com.infinitycorp.resto.crm;

import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.common.AppException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Admin-only CRM reporting controller exposing resolved customer visits, reconciled financial
 * summaries, persisted order histories, and immutable attribution-change logs.
 *
 * <p>Reads from the additive {@code crm_visit_financials} view, enforces {@code OWNER}/{@code MANAGER}
 * access plus tenant scoping on every query, bounds pagination to 100 rows, and sets
 * {@code Cache-Control: no-store} on all responses to prevent caching sensitive customer history.
 */
@RestController
public class CrmTransactionController {
    public record Visit(UUID sessionId, Instant startedAt, String sessionStatus, long attributionVersion,
                        long orders, @io.swagger.v3.oas.annotations.media.Schema(types={"string","null"},format="uuid") UUID billId,
                        @io.swagger.v3.oas.annotations.media.Schema(types={"string","null"}) String billStatus, long billValuePaise,
                        long grossCapturedPaise, long refundedPaise, long retainedPaise, long outstandingPaise,
                        int tableNumber, String attributionSource,
                        @io.swagger.v3.oas.annotations.media.Schema(types={"string","null"},format="date-time") Instant attributedAt) {}
    public record Visits(int limit, int offset, List<Visit> items) {}
    public record Summary(long visits, long orders, long bills, long billValuePaise, long grossCapturedPaise,
                          long refundedPaise, long retainedPaise, long outstandingPaise,
                          @io.swagger.v3.oas.annotations.media.Schema(types={"integer","null"},format="int64") Long averageBillValuePaise,
                          @io.swagger.v3.oas.annotations.media.Schema(types={"string","null"},format="date-time") Instant firstVisitAt,
                          @io.swagger.v3.oas.annotations.media.Schema(types={"string","null"},format="date-time") Instant lastVisitAt) {}
    public record SessionOption(UUID sessionId, int tableNumber, Instant startedAt, String status,
                                @io.swagger.v3.oas.annotations.media.Schema(types={"string","null"},format="uuid") UUID customerId, long version, boolean finalized) {}
    public record AttributionEvent(UUID id, UUID sessionId,
                                   @io.swagger.v3.oas.annotations.media.Schema(types={"string","null"},format="uuid") UUID previousCustomerId, UUID customerId,
                                   UUID actorId, @io.swagger.v3.oas.annotations.media.Schema(types={"string","null"}) String reason, long version, Instant createdAt) {}
    public record OrderEntry(UUID id, UUID sessionId, int batchNo, String status, Instant placedAt) {}
    private final JdbcTemplate db;
    public CrmTransactionController(JdbcTemplate db) { this.db = db; }

    @ModelAttribute
    public void privacy(jakarta.servlet.http.HttpServletResponse response) {
        response.setHeader("Cache-Control","no-store");
    }

    private void customer(AuthUser actor, UUID id) {
        CrmCustomerService.requireAdmin(actor);
        if (db.queryForList("SELECT id FROM customer_profile WHERE restaurant_id=? AND id=?",actor.restaurantId(),id).isEmpty())
            throw AppException.notFound("Customer");
    }
    private void pagination(int limit,int offset) {
        if (limit<1 || limit>100 || offset<0)
            throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Use limit 1–100 and nonnegative offset");
    }
    private static Instant instant(java.sql.ResultSet r,String name) throws java.sql.SQLException {
        var t=r.getTimestamp(name); return t==null?null:t.toInstant();
    }
    @GetMapping("/api/admin/crm/customers/{id}/transactions")
    public ResponseEntity<Visits> transactions(@AuthenticationPrincipal AuthUser actor,@PathVariable UUID id,
            @RequestParam(defaultValue="25") int limit,@RequestParam(defaultValue="0") int offset) {
        customer(actor,id); pagination(limit,offset);
        var items=db.query("SELECT * FROM crm_visit_financials WHERE restaurant_id=? AND customer_id=? ORDER BY started_at DESC,session_id DESC LIMIT ? OFFSET ?",
            (r,n)->new Visit(r.getObject("session_id",UUID.class),instant(r,"started_at"),r.getString("session_status"),
                r.getLong("version"),r.getLong("orders"),r.getObject("bill_id",UUID.class),r.getString("bill_status"),
                r.getLong("bill_value_paise"),r.getLong("gross_captured_paise"),r.getLong("refunded_paise"),
                r.getLong("retained_paise"),r.getLong("outstanding_paise"),r.getInt("table_number"),r.getString("source"),instant(r,"attributed_at")),
            actor.restaurantId(),id,limit,offset);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Visits(limit,offset,items));
    }
    @GetMapping("/api/admin/crm/customers/{id}/transaction-summary")
    public Summary summary(@AuthenticationPrincipal AuthUser actor,@PathVariable UUID id) {
        customer(actor,id);
        return db.queryForObject("""
            SELECT count(*) visits,coalesce(sum(orders),0) orders,count(bill_id) bills,
              coalesce(sum(bill_value_paise),0) bill_value,coalesce(sum(gross_captured_paise),0) gross,
              coalesce(sum(refunded_paise),0) refunds,coalesce(sum(retained_paise),0) retained,
              coalesce(sum(outstanding_paise),0) outstanding,min(started_at) first_visit,max(started_at) last_visit
            FROM crm_visit_financials WHERE restaurant_id=? AND customer_id=?
            """,(r,n)->new Summary(r.getLong("visits"),r.getLong("orders"),r.getLong("bills"),r.getLong("bill_value"),
                r.getLong("gross"),r.getLong("refunds"),r.getLong("retained"),r.getLong("outstanding"),
                r.getLong("bills")==0?null:CrmMath.averagePaise(r.getLong("bill_value"),r.getLong("bills")),instant(r,"first_visit"),instant(r,"last_visit")),
            actor.restaurantId(),id);
    }
    @GetMapping("/api/admin/crm/attribution-sessions")
    public List<SessionOption> sessions(@AuthenticationPrincipal AuthUser actor,@RequestParam(defaultValue="25") int limit,
                                       @RequestParam(defaultValue="0") int offset) {
        CrmCustomerService.requireAdmin(actor); pagination(limit,offset);
        return db.query("""
            SELECT s.id,t.number,s.started_at,s.status,a.customer_id,coalesce(a.version,-1) version,
              (s.status='CLOSED' OR b.status IN ('PAID','VOID','WRITTEN_OFF')) IS TRUE finalized
            FROM table_session s JOIN dining_table t ON t.restaurant_id=s.restaurant_id AND t.id=s.table_id
            LEFT JOIN crm_session_attribution a ON a.restaurant_id=s.restaurant_id AND a.session_id=s.id
            LEFT JOIN bill b ON b.restaurant_id=s.restaurant_id AND b.session_id=s.id
            WHERE s.restaurant_id=? ORDER BY s.started_at DESC,s.id DESC LIMIT ? OFFSET ?
            """,(r,n)->new SessionOption(r.getObject("id",UUID.class),r.getInt("number"),instant(r,"started_at"),
                r.getString("status"),r.getObject("customer_id",UUID.class),r.getLong("version"),r.getBoolean("finalized")),
            actor.restaurantId(),limit,offset);
    }
    @GetMapping("/api/admin/crm/customers/{id}/attribution-history")
    public List<AttributionEvent> history(@AuthenticationPrincipal AuthUser actor,@PathVariable UUID id,
            @RequestParam(defaultValue="25") int limit,@RequestParam(defaultValue="0") int offset) {
        customer(actor,id); pagination(limit,offset);
        return db.query("""
            SELECT * FROM crm_attribution_event WHERE restaurant_id=? AND (customer_id=? OR previous_customer_id=?)
            ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?
            """,(r,n)->new AttributionEvent(r.getObject("id",UUID.class),r.getObject("session_id",UUID.class),
                r.getObject("previous_customer_id",UUID.class),r.getObject("customer_id",UUID.class),r.getObject("actor_id",UUID.class),
                r.getString("reason"),r.getLong("version"),instant(r,"created_at")),actor.restaurantId(),id,id,limit,offset);
    }
    @GetMapping("/api/admin/crm/customers/{id}/orders")
    public List<OrderEntry> orders(@AuthenticationPrincipal AuthUser actor,@PathVariable UUID id,
            @RequestParam(defaultValue="25") int limit,@RequestParam(defaultValue="0") int offset) {
        customer(actor,id); pagination(limit,offset);
        return db.query("""
            SELECT o.* FROM customer_order o JOIN crm_resolved_session_customer a
              ON a.restaurant_id=o.restaurant_id AND a.session_id=o.session_id
            WHERE a.restaurant_id=? AND a.customer_id=? ORDER BY o.placed_at DESC,o.id DESC LIMIT ? OFFSET ?
            """,(r,n)->new OrderEntry(r.getObject("id",UUID.class),r.getObject("session_id",UUID.class),
                r.getInt("batch_no"),r.getString("status"),instant(r,"placed_at")),actor.restaurantId(),id,limit,offset);
    }
}
