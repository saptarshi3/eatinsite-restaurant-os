package com.infinitycorp.resto.reports;

import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

import static com.infinitycorp.resto.reports.DashboardSummary.*;

/**
 * Computes tenant-scoped operational and financial dashboard summaries directly from authoritative
 * payment, refund, table, and session records.
 *
 * <p>All monetary figures are integer paise. Date-range filters apply to payment capture time;
 * settled refunds reduce retained receipts for the captured payment. Active outstanding debt is
 * calculated independently of the selected receipt date range.
 */
@Service
public class DashboardService {
    private final JdbcTemplate jdbc;
    private final NamedParameterJdbcTemplate db;

    public DashboardService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        this.db = new NamedParameterJdbcTemplate(jdbc);
    }

    // Date attribution follows capture time; successful refunds reduce retained receipts for that capture.
    private static final String ELIGIBLE = """
        WITH eligible AS (
          SELECT p.bill_id, p.method, coalesce(p.paid_at,p.created_at) AS captured_at,
                 p.amount_paise AS gross, least(p.amount_paise,coalesce(r.amount,0)) AS refunded,
                 greatest(0,p.amount_paise-coalesce(r.amount,0)) AS net
            FROM payment p JOIN bill b ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id
            LEFT JOIN LATERAL (
              SELECT sum(amount_paise) AS amount FROM payment_refund
              WHERE restaurant_id=p.restaurant_id AND payment_id=p.id AND status='SUCCEEDED'
            ) r ON true
           WHERE p.restaurant_id=:rid AND b.status<>'VOID'
             AND p.status IN ('SUCCEEDED','REFUNDED') AND NOT p.captured_unallocated
             AND coalesce(p.paid_at,p.created_at)>=:start AND coalesce(p.paid_at,p.created_at)<:end
        )
        """;

    // Active outstanding debt is independent of the historical receipt date filter.
    private static final String TABLES = """
        WITH table_metrics AS (
          SELECT t.id,t.number,t.capacity,coalesce(nullif(trim(t.section),''),'Unassigned') section,
                 CASE WHEN t.out_of_service THEN 'OUT_OF_SERVICE' ELSE coalesce(s.status,'FREE') END status,
                 s.id session_id,s.started_at,b.id bill_id,
                 CASE WHEN b.status IN ('OPEN','PAYMENT_REQUESTED') THEN
                   greatest(0,b.total_paise-coalesce(p.gross,0)) ELSE 0 END outstanding
          FROM dining_table t
          LEFT JOIN table_session s ON s.table_id=t.id AND s.restaurant_id=t.restaurant_id AND s.status<>'CLOSED' AND NOT t.out_of_service
          LEFT JOIN bill b ON b.session_id=s.id AND b.restaurant_id=s.restaurant_id AND b.status IN ('OPEN','PAYMENT_REQUESTED')
          LEFT JOIN LATERAL (SELECT sum(amount_paise) gross FROM payment
            WHERE restaurant_id=b.restaurant_id AND bill_id=b.id AND status IN ('SUCCEEDED','REFUNDED') AND NOT captured_unallocated) p ON true
          WHERE t.restaurant_id=:rid
        )
        """;

    @Transactional(readOnly = true, isolation = org.springframework.transaction.annotation.Isolation.REPEATABLE_READ)
    public DashboardSummary summary(AuthUser user, LocalDate from, LocalDate to) {
        if (user == null || !user.isAdmin()) throw AppException.forbidden("Dashboard requires administrator");
        String timezone = jdbc.queryForObject("SELECT timezone FROM restaurant WHERE id=?", String.class, user.restaurantId());
        ZoneId zone = ZoneId.of(timezone);
        LocalDate endDate = to == null ? LocalDate.now(zone) : to;
        LocalDate startDate = from == null ? endDate.minusDays(6) : from;
        if (startDate.isAfter(endDate) || ChronoUnit.DAYS.between(startDate,endDate)>366)
            throw new AppException(HttpStatus.BAD_REQUEST,"VALIDATION","Use a date range of up to 367 days");
        var params = Map.of("rid",user.restaurantId(),"zone",timezone,
                "start",Timestamp.from(startDate.atStartOfDay(zone).toInstant()),
                "end",Timestamp.from(endDate.plusDays(1).atStartOfDay(zone).toInstant()));

        var dailyMap = new TreeMap<LocalDate,Long>();
        for (LocalDate day=startDate; !day.isAfter(endDate); day=day.plusDays(1)) dailyMap.put(day,0L);
        db.query(ELIGIBLE+"SELECT (captured_at AT TIME ZONE :zone)::date AS day,sum(net) AS net FROM eligible GROUP BY 1",params,
                (org.springframework.jdbc.core.RowCallbackHandler) r -> dailyMap.put(r.getObject("day",LocalDate.class),r.getLong("net")));
        var daily = dailyMap.entrySet().stream().map(entry->new Day(entry.getKey(),entry.getValue())).toList();
        var methods = db.query(ELIGIBLE+"SELECT method,count(*) AS count,sum(gross) AS gross,sum(refunded) AS refunded,sum(net) AS net FROM eligible GROUP BY method ORDER BY method",params,
                (r,n)->new Method(r.getString("method"),r.getLong("count"),r.getLong("gross"),r.getLong("refunded"),r.getLong("net")));

        var totals=db.queryForMap(TABLES+"SELECT count(*) total,count(session_id) active,count(*) FILTER(WHERE status='FREE') free,count(bill_id) pending,coalesce(sum(outstanding),0) running FROM table_metrics",params);
        var sections=db.query(TABLES+"SELECT section,count(*) total,count(session_id) active,coalesce(sum(outstanding),0) running FROM table_metrics GROUP BY section ORDER BY section",params,
                (r,n)->new Section(r.getString("section"),r.getLong("total"),r.getLong("active"),r.getLong("running")));
        var tables=db.query(TABLES+"SELECT * FROM table_metrics WHERE session_id IS NOT NULL ORDER BY outstanding DESC,number LIMIT 12",params,
                (r,n)->new RunningTable(r.getObject("id",UUID.class),r.getInt("number"),r.getInt("capacity"),r.getString("section"),r.getString("status"),r.getTimestamp("started_at").toInstant(),r.getLong("outstanding")));
        var counts=db.queryForMap("""
          SELECT (SELECT count(*) FROM customer_order WHERE restaurant_id=:rid AND placed_at>=:start AND placed_at<:end AND status<>'CANCELLED') orders,
                 (SELECT count(*) FROM customer_order o JOIN table_session s ON s.id=o.session_id AND s.restaurant_id=o.restaurant_id JOIN dining_table t ON t.id=s.table_id AND t.restaurant_id=s.restaurant_id WHERE o.restaurant_id=:rid AND s.status<>'CLOSED' AND NOT t.out_of_service AND o.status NOT IN ('SERVED','CANCELLED')) kitchen,
                 (SELECT count(*) FROM service_request r JOIN table_session s ON s.id=r.session_id AND s.restaurant_id=r.restaurant_id WHERE r.restaurant_id=:rid AND r.status<>'RESOLVED' AND s.status<>'CLOSED') requests,
                 (SELECT coalesce(sum(total_paise),0) FROM bill WHERE restaurant_id=:rid AND status='PAID' AND paid_at>=:start AND paid_at<:end) invoices,
                 (SELECT count(*) FROM bill WHERE restaurant_id=:rid AND status='PAID' AND paid_at>=:start AND paid_at<:end) invoice_count
          """,params);
        long invoiceCount=number(counts,"invoice_count"),invoiceGross=number(counts,"invoices");
        return new DashboardSummary(startDate,endDate,timezone,
                methods.stream().mapToLong(Method::grossCapturedPaise).sum(),methods.stream().mapToLong(Method::refundedPaise).sum(),methods.stream().mapToLong(Method::collectedPaise).sum(),invoiceGross,
                number(counts,"orders"),number(counts,"kitchen"),number(totals,"active"),number(totals,"total"),number(totals,"free"),number(totals,"running"),number(totals,"pending"),number(counts,"requests"),invoiceCount==0?0:invoiceGross/invoiceCount,
                daily,methods,categories(params),sections,tables,activity(params));
    }

    private List<Category> categories(Map<String,?> params) {
        // Allocate the actual retained receipts per bill by canonical item menu-value weight.
        // Largest remainders make each bill's allocated integer paise reconcile exactly.
        return db.query(ELIGIBLE+"""
          , retained AS (SELECT bill_id,sum(net) net FROM eligible GROUP BY bill_id HAVING sum(net)>0),
          weights AS (
            SELECT r.bill_id,r.net,coalesce(c.id::text,'uncategorized') category_id,coalesce(c.name,'Uncategorized') name,
                   sum(i.qty) qty,sum(i.qty::numeric*i.unit_price_paise) weight
            FROM retained r JOIN bill b ON b.id=r.bill_id AND b.restaurant_id=:rid
            JOIN customer_order o ON o.session_id=b.session_id AND o.restaurant_id=b.restaurant_id AND o.status<>'CANCELLED'
            JOIN order_item i ON i.order_id=o.id AND i.restaurant_id=o.restaurant_id AND i.status<>'CANCELLED'
            LEFT JOIN menu_item m ON m.id=i.menu_item_id AND m.restaurant_id=i.restaurant_id
            LEFT JOIN menu_category c ON c.id=m.category_id AND c.restaurant_id=m.restaurant_id
            GROUP BY r.bill_id,r.net,c.id,c.name HAVING sum(i.qty::numeric*i.unit_price_paise)>0
          ), proportional AS (
            SELECT *,sum(weight) OVER(PARTITION BY bill_id) total_weight FROM weights
          ), scaled AS (
            SELECT *, floor(net*weight/total_weight) base,mod(net*weight,total_weight) remainder FROM proportional
          ), ranks AS (
            SELECT *, sum(base) OVER(PARTITION BY bill_id) base_sum,
                   row_number() OVER(PARTITION BY bill_id ORDER BY remainder DESC,category_id) rank FROM scaled
          ), allocation AS (
            SELECT category_id,name,qty,base+CASE WHEN rank<=net-base_sum THEN 1 ELSE 0 END AS amount FROM ranks
            UNION ALL SELECT 'uncategorized','Uncategorized',0,r.net FROM retained r WHERE NOT EXISTS(SELECT 1 FROM weights w WHERE w.bill_id=r.bill_id)
          ) SELECT category_id,name,sum(qty) qty,sum(amount) amount FROM allocation GROUP BY category_id,name ORDER BY amount DESC,category_id
          """,params,(r,n)->new Category(r.getString("category_id"),r.getString("name"),r.getLong("qty"),r.getLong("amount")));
    }

    private List<Activity> activity(Map<String,?> params) {
        // Source only actual persisted operational events, omitting actor and free-form audit metadata.
        return db.query("""
          SELECT * FROM (
            (SELECT 'order:'||o.id id,'NEW_ORDER' kind,'Order placed' title,'Table '||t.number detail,o.placed_at at
             FROM customer_order o JOIN table_session s ON s.id=o.session_id AND s.restaurant_id=o.restaurant_id JOIN dining_table t ON t.id=s.table_id AND t.restaurant_id=s.restaurant_id
             WHERE o.restaurant_id=:rid ORDER BY o.placed_at DESC,o.id LIMIT 12)
            UNION ALL
            (SELECT 'request:'||r.id,CASE WHEN r.type='BILL' THEN 'BILL_REQUEST' ELSE 'WAITER_CALL' END,CASE WHEN r.type='BILL' THEN 'Bill requested' ELSE 'Waiter requested' END,'Table '||t.number,r.created_at
             FROM service_request r JOIN table_session s ON s.id=r.session_id AND s.restaurant_id=r.restaurant_id JOIN dining_table t ON t.id=s.table_id AND t.restaurant_id=s.restaurant_id
             WHERE r.restaurant_id=:rid ORDER BY r.created_at DESC,r.id LIMIT 12)
            UNION ALL
            (SELECT 'payment:'||p.id,'PAYMENT','Payment captured','Table '||t.number,p.paid_at
             FROM payment p JOIN bill b ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id JOIN table_session s ON s.id=b.session_id AND s.restaurant_id=b.restaurant_id JOIN dining_table t ON t.id=s.table_id AND t.restaurant_id=s.restaurant_id
             WHERE p.restaurant_id=:rid AND p.status IN ('SUCCEEDED','REFUNDED') AND NOT p.captured_unallocated AND p.paid_at IS NOT NULL ORDER BY p.paid_at DESC,p.id LIMIT 12)
            UNION ALL
            (SELECT 'session:'||s.id,'CLEANED','Table session closed','Table '||t.number,s.closed_at FROM table_session s JOIN dining_table t ON t.id=s.table_id AND t.restaurant_id=s.restaurant_id WHERE s.restaurant_id=:rid AND s.status='CLOSED' AND s.closed_at IS NOT NULL ORDER BY s.closed_at DESC,s.id LIMIT 12)
          ) events ORDER BY at DESC,id LIMIT 12
          """,params,(r,n)->new Activity(r.getString("id"),r.getString("kind"),r.getString("title"),r.getString("detail"),r.getTimestamp("at").toInstant()));
    }

    private static long number(Map<String,Object> values,String key) { return ((Number)values.get(key)).longValue(); }
}
