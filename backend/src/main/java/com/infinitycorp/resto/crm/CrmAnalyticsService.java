package com.infinitycorp.resto.crm;

import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.crm.CrmDtos.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Service
public class CrmAnalyticsService {
  private final JdbcTemplate db;
  private final CrmCustomerService customers;

  public CrmAnalyticsService(JdbcTemplate db, CrmCustomerService customers) {
    this.db = db;
    this.customers = customers;
  }

  public CrmOverview overview(AuthUser u, LocalDate fromParam, LocalDate toParam, Integer inactiveDaysParam) {
    CrmCustomerService.requireAdmin(u);
    UUID rid = u.restaurantId();
    ZoneId tz = customers.restaurantZone(rid);
    String zoneName = tz.getId();

    LocalDate to = toParam == null ? LocalDate.now(tz) : toParam;
    LocalDate from = fromParam == null ? to.minusDays(29) : fromParam;
    long spanDays = ChronoUnit.DAYS.between(from, to) + 1;
    if (from.isAfter(to) || spanDays > 367) {
      throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Use a date range up to 367 days where from <= to");
    }
    int inactiveDays = CrmCustomerService.clampPositive(inactiveDaysParam, CrmCustomerService.DEFAULT_INACTIVE_DAYS, 3650);

    Timestamp rangeStart = Timestamp.from(from.atStartOfDay(tz).toInstant());
    Timestamp rangeEnd = Timestamp.from(to.plusDays(1).atStartOfDay(tz).toInstant());
    LocalDate priorFrom = from.minusDays(spanDays);
    Timestamp priorStart = Timestamp.from(priorFrom.atStartOfDay(tz).toInstant());
    Instant now = Instant.now();

    // Load all customer summaries for lifetime distributions, inactive count, active loyalty accounts, and top customers.
    List<CustomerSummary> allCustomers = customers.loadAllCustomerSummaries(
        u, inactiveDays, CrmCustomerService.DEFAULT_VIP_SPEND_PAISE, CrmCustomerService.DEFAULT_FREQUENT_VISITS
    );

    long totalIdentifiable = allCustomers.size();
    // loyalty_account has no authoritative active/inactive status column, so count customers with positive points balance.
    long customersWithPositivePointsBalance = allCustomers.stream().filter(c -> c.pointsBalance() > 0).count();
    long inactiveCustomers = allCustomers.stream().filter(c -> c.segments().contains("INACTIVE")).count();

    // Top 10 customers by lifetime attributed spend (excluding zero-spend if none? keep ordered by spend desc then visits desc).
    List<TopCustomer> topCustomers = allCustomers.stream()
        .filter(c -> c.visits() > 0 || c.totalSpendPaise() > 0)
        .sorted(Comparator.comparingLong(CustomerSummary::totalSpendPaise).reversed()
            .thenComparing(Comparator.comparingLong(CustomerSummary::visits).reversed())
            .thenComparing(CustomerSummary::id))
        .limit(10)
        .map(c -> new TopCustomer(c.id(), c.fullName(), c.normalizedPhone(), c.visits(), c.totalSpendPaise(), c.lastVisitAt()))
        .toList();

    // Visit frequency distribution across all customers with >= 1 verified visit.
    Map<String, Long> visitBuckets = new LinkedHashMap<>();
    for (String b : List.of("1", "2-3", "4-5", "6-10", "11+")) {
      visitBuckets.put(b, 0L);
    }
    for (CustomerSummary c : allCustomers) {
      if (c.visits() > 0) {
        visitBuckets.computeIfPresent(CrmMath.visitBucket(c.visits()), (k, v) -> v + 1);
      }
    }
    List<BucketCount> visitFrequencyDistribution = visitBuckets.entrySet().stream()
        .map(e -> new BucketCount(e.getKey(), e.getValue()))
        .toList();

    // Inactivity distribution across all identifiable customers.
    Map<String, Long> inactivityBuckets = new LinkedHashMap<>();
    for (String b : List.of("0-30d", "31-60d", "61-90d", "90d+", "never")) {
      inactivityBuckets.put(b, 0L);
    }
    for (CustomerSummary c : allCustomers) {
      String b = CrmMath.inactivityBucket(c.lastVisitAt(), now, tz);
      inactivityBuckets.computeIfPresent(b, (k, v) -> v + 1);
    }
    List<BucketCount> inactivityDistribution = inactivityBuckets.entrySet().stream()
        .map(e -> new BucketCount(e.getKey(), e.getValue()))
        .toList();

    // Compute exact bill-level revenue metrics and first-ever visit per customer in SQL (tenant-scoped, zero double counting).
    // 100%-refunded PAID bills (net_paise == 0) are kept for revenue totals (contributing 0) but excluded from visit counts.
    String billCte = """
        WITH bill_payments AS (
          SELECT p.restaurant_id, p.bill_id,
                 COALESCE(SUM(p.amount_paise), 0)::BIGINT AS gross_paise
          FROM payment p
          WHERE p.restaurant_id = ?
            AND p.status IN ('SUCCEEDED', 'REFUNDED')
            AND p.captured_unallocated = false
          GROUP BY p.restaurant_id, p.bill_id
        ),
        bill_refunds AS (
          SELECT pr.restaurant_id, p.bill_id,
                 COALESCE(SUM(pr.amount_paise), 0)::BIGINT AS refunded_paise
          FROM payment_refund pr
          JOIN payment p ON p.restaurant_id = pr.restaurant_id AND p.id = pr.payment_id
          WHERE pr.restaurant_id = ?
            AND pr.status = 'SUCCEEDED'
            AND p.status IN ('SUCCEEDED', 'REFUNDED')
            AND p.captured_unallocated = false
          GROUP BY pr.restaurant_id, p.bill_id
        ),
        paid_bills AS (
          SELECT b.id AS bill_id,
                 b.paid_at,
                 (b.paid_at AT TIME ZONE ?)::date AS local_day,
                 COALESCE(lbe.account_id, lbr.account_id, sln.account_id) AS account_id,
                 GREATEST(0, COALESCE(bp.gross_paise, 0) - COALESCE(br.refunded_paise, 0))::BIGINT AS net_paise
          FROM bill b
          LEFT JOIN bill_payments bp ON bp.restaurant_id = b.restaurant_id AND bp.bill_id = b.id
          LEFT JOIN bill_refunds br ON br.restaurant_id = b.restaurant_id AND br.bill_id = b.id
          LEFT JOIN loyalty_bill_earning lbe ON lbe.restaurant_id = b.restaurant_id AND lbe.bill_id = b.id
          LEFT JOIN loyalty_bill_redemption lbr ON lbr.restaurant_id = b.restaurant_id AND lbr.bill_id = b.id
          LEFT JOIN session_loyalty_nomination sln ON sln.restaurant_id = b.restaurant_id AND sln.session_id = b.session_id
          WHERE b.restaurant_id = ?
            AND b.status = 'PAID'
            AND b.paid_at IS NOT NULL
        ),
        customer_first_bill AS (
          SELECT account_id,
                 MIN(paid_at) AS first_paid_at
          FROM paid_bills
          WHERE account_id IS NOT NULL AND net_paise > 0
          GROUP BY account_id
        )
        """;

    Map<String, Object> totals = db.queryForMap(
        billCte + """
        SELECT
          COALESCE(SUM(pb.net_paise), 0)::BIGINT AS total_revenue_paise,
          COALESCE(SUM(CASE WHEN pb.account_id IS NOT NULL THEN pb.net_paise ELSE 0 END), 0)::BIGINT AS attributed_revenue_paise,
          COUNT(CASE WHEN pb.account_id IS NOT NULL AND pb.net_paise > 0 THEN 1 END)::BIGINT AS attributed_bill_count,
          COUNT(DISTINCT CASE WHEN pb.account_id IS NOT NULL AND pb.net_paise > 0 AND cfb.first_paid_at >= ? AND cfb.first_paid_at < ? THEN pb.account_id END)::BIGINT AS new_visit_customers,
          COUNT(DISTINCT CASE WHEN pb.account_id IS NOT NULL AND pb.net_paise > 0 AND cfb.first_paid_at < ? THEN pb.account_id END)::BIGINT AS returning_visit_customers
        FROM paid_bills pb
        LEFT JOIN customer_first_bill cfb ON cfb.account_id = pb.account_id
        WHERE pb.paid_at >= ? AND pb.paid_at < ?
        """,
        rid, rid, zoneName, rid,
        rangeStart, rangeEnd, rangeStart,
        rangeStart, rangeEnd
    );

    long totalRestaurantRevenuePaise = ((Number) totals.get("total_revenue_paise")).longValue();
    long attributedCustomerRevenuePaise = ((Number) totals.get("attributed_revenue_paise")).longValue();
    long anonymousRevenuePaise = Math.max(0L, totalRestaurantRevenuePaise - attributedCustomerRevenuePaise);
    long attributedBillCount = ((Number) totals.get("attributed_bill_count")).longValue();
    long returningCustomers = ((Number) totals.get("returning_visit_customers")).longValue();
    long newCustomersFromVisits = ((Number) totals.get("new_visit_customers")).longValue();

    // New customer profiles created in the selected range (decoupled from loyalty enrolment).
    Long newAccountsInRangeObj = db.queryForObject(
        "SELECT COUNT(*) FROM customer_profile WHERE restaurant_id = ? AND created_at >= ? AND created_at < ?",
        Long.class,
        rid, rangeStart, rangeEnd
    );
    long newCustomers = newAccountsInRangeObj == null ? 0L : newAccountsInRangeObj;

    long activeInRangeCustomers = returningCustomers + newCustomersFromVisits;
    int repeatCustomerRateBp = CrmMath.ratioBp(returningCustomers, activeInRangeCustomers);
    long averageOrderValuePaise = CrmMath.averagePaise(attributedCustomerRevenuePaise, attributedBillCount);
    String averageVisitsPerCustomer = CrmMath.ratioDecimal(attributedBillCount, activeInRangeCustomers);

    // Retention cohort: customers who visited (net_paise > 0) in [priorFrom, from) and returned in [from, to].
    Map<String, Object> retentionRow = db.queryForMap(
        billCte + """
        SELECT
          COUNT(DISTINCT CASE WHEN pb.paid_at >= ? AND pb.paid_at < ? THEN pb.account_id END)::BIGINT AS prior_cohort,
          COUNT(DISTINCT CASE WHEN pb.paid_at >= ? AND pb.paid_at < ? AND EXISTS (
            SELECT 1 FROM paid_bills p2
            WHERE p2.account_id = pb.account_id
              AND p2.net_paise > 0
              AND p2.paid_at >= ? AND p2.paid_at < ?
          ) THEN pb.account_id END)::BIGINT AS retained_cohort
        FROM paid_bills pb
        WHERE pb.account_id IS NOT NULL
          AND pb.net_paise > 0
          AND pb.paid_at >= ? AND pb.paid_at < ?
        """,
        rid, rid, zoneName, rid,
        priorStart, rangeStart,
        priorStart, rangeStart,
        rangeStart, rangeEnd,
        priorStart, rangeStart
    );
    long priorCohort = ((Number) retentionRow.get("prior_cohort")).longValue();
    long retainedCohort = ((Number) retentionRow.get("retained_cohort")).longValue();
    Integer retentionRateBp = priorCohort > 0 ? CrmMath.ratioBp(retainedCohort, priorCohort) : null;
    String retentionNote = priorCohort > 0
        ? retainedCohort + " of " + priorCohort + " customers from the prior " + spanDays + "-day period returned."
        : "Insufficient prior-period cohort data to compute retention rate.";

    // Loyalty points issued & redeemed in range.
    Map<String, Object> loyaltyTotals = db.queryForMap("""
        SELECT
          COALESCE(SUM(CASE WHEN transaction_type = 'EARN' AND points_delta > 0 THEN points_delta ELSE 0 END), 0)::BIGINT AS issued,
          COALESCE(SUM(CASE WHEN transaction_type = 'REDEMPTION' AND points_delta < 0 THEN -points_delta ELSE 0 END), 0)::BIGINT AS redeemed
        FROM loyalty_transaction
        WHERE restaurant_id = ? AND created_at >= ? AND created_at < ?
        """,
        rid, rangeStart, rangeEnd
    );
    long loyaltyPointsIssued = ((Number) loyaltyTotals.get("issued")).longValue();
    long loyaltyPointsRedeemed = ((Number) loyaltyTotals.get("redeemed")).longValue();

    // Time series maps initialized for every day in [from, to].
    Map<LocalDate, Long> newByDay = new LinkedHashMap<>();
    Map<LocalDate, long[]> newVsRetByDay = new LinkedHashMap<>();
    Map<LocalDate, long[]> revByDay = new LinkedHashMap<>();
    Map<LocalDate, long[]> loyaltyByDay = new LinkedHashMap<>();
    for (LocalDate d = from; !d.isAfter(to); d = d.plusDays(1)) {
      newByDay.put(d, 0L);
      newVsRetByDay.put(d, new long[2]);
      revByDay.put(d, new long[3]); // [attributed, total, attributedBills]
      loyaltyByDay.put(d, new long[2]); // [issued, redeemed]
    }

    db.query("""
        SELECT (created_at AT TIME ZONE ?)::date AS local_day, COUNT(*)::BIGINT AS cnt
        FROM customer_profile
        WHERE restaurant_id = ? AND created_at >= ? AND created_at < ?
        GROUP BY 1 ORDER BY 1
        """,
        r -> {
          LocalDate d = r.getDate("local_day").toLocalDate();
          if (newByDay.containsKey(d)) newByDay.put(d, r.getLong("cnt"));
        },
        zoneName, rid, rangeStart, rangeEnd
    );

    db.query(
        billCte + """
        SELECT pb.local_day,
               COALESCE(SUM(pb.net_paise), 0)::BIGINT AS total_paise,
               COALESCE(SUM(CASE WHEN pb.account_id IS NOT NULL THEN pb.net_paise ELSE 0 END), 0)::BIGINT AS attributed_paise,
               COUNT(CASE WHEN pb.account_id IS NOT NULL AND pb.net_paise > 0 THEN 1 END)::BIGINT AS attributed_bills,
               COUNT(DISTINCT CASE WHEN pb.account_id IS NOT NULL AND pb.net_paise > 0 AND cfb.first_paid_at >= ? AND cfb.first_paid_at < ? AND (cfb.first_paid_at AT TIME ZONE ?)::date = pb.local_day THEN pb.account_id END)::BIGINT AS new_cust,
               COUNT(DISTINCT CASE WHEN pb.account_id IS NOT NULL AND pb.net_paise > 0 AND (cfb.first_paid_at < ? OR (cfb.first_paid_at AT TIME ZONE ?)::date < pb.local_day) THEN pb.account_id END)::BIGINT AS ret_cust
        FROM paid_bills pb
        LEFT JOIN customer_first_bill cfb ON cfb.account_id = pb.account_id
        WHERE pb.paid_at >= ? AND pb.paid_at < ?
        GROUP BY pb.local_day
        ORDER BY pb.local_day
        """,
        r -> {
          LocalDate d = r.getDate("local_day").toLocalDate();
          long[] rev = revByDay.get(d);
          if (rev != null) {
            rev[0] = r.getLong("attributed_paise");
            rev[1] = r.getLong("total_paise");
            rev[2] = r.getLong("attributed_bills");
          }
          long[] nvr = newVsRetByDay.get(d);
          if (nvr != null) {
            nvr[0] = r.getLong("new_cust");
            nvr[1] = r.getLong("ret_cust");
          }
        },
        rid, rid, zoneName, rid,
        rangeStart, rangeEnd, zoneName,
        rangeStart, zoneName,
        rangeStart, rangeEnd
    );

    db.query("""
        SELECT (created_at AT TIME ZONE ?)::date AS local_day,
               COALESCE(SUM(CASE WHEN transaction_type = 'EARN' AND points_delta > 0 THEN points_delta ELSE 0 END), 0)::BIGINT AS issued,
               COALESCE(SUM(CASE WHEN transaction_type = 'REDEMPTION' AND points_delta < 0 THEN -points_delta ELSE 0 END), 0)::BIGINT AS redeemed
        FROM loyalty_transaction
        WHERE restaurant_id = ? AND created_at >= ? AND created_at < ?
        GROUP BY 1 ORDER BY 1
        """,
        r -> {
          LocalDate d = r.getDate("local_day").toLocalDate();
          long[] l = loyaltyByDay.get(d);
          if (l != null) {
            l[0] = r.getLong("issued");
            l[1] = r.getLong("redeemed");
          }
        },
        zoneName, rid, rangeStart, rangeEnd
    );

    List<DayCount> newCustomersOverTime = newByDay.entrySet().stream()
        .map(e -> new DayCount(e.getKey(), e.getValue()))
        .toList();
    List<NewVsReturningPoint> newVsReturningOverTime = newVsRetByDay.entrySet().stream()
        .map(e -> new NewVsReturningPoint(e.getKey(), e.getValue()[0], e.getValue()[1]))
        .toList();
    List<AttributedRevenuePoint> attributedRevenueOverTime = revByDay.entrySet().stream()
        .map(e -> new AttributedRevenuePoint(e.getKey(), e.getValue()[0], e.getValue()[1], e.getValue()[2]))
        .toList();
    List<LoyaltyActivityPoint> loyaltyActivityOverTime = loyaltyByDay.entrySet().stream()
        .map(e -> new LoyaltyActivityPoint(e.getKey(), e.getValue()[0], e.getValue()[1]))
        .toList();

    return new CrmOverview(
        from,
        to,
        zoneName,
        inactiveDays,
        totalIdentifiable,
        newCustomers,
        newCustomersFromVisits,
        returningCustomers,
        repeatCustomerRateBp,
        totalRestaurantRevenuePaise,
        attributedCustomerRevenuePaise,
        anonymousRevenuePaise,
        attributedBillCount,
        averageOrderValuePaise,
        averageVisitsPerCustomer,
        customersWithPositivePointsBalance,
        loyaltyPointsIssued,
        loyaltyPointsRedeemed,
        inactiveCustomers,
        retentionRateBp,
        retentionNote,
        newCustomersOverTime,
        newVsReturningOverTime,
        attributedRevenueOverTime,
        topCustomers,
        visitFrequencyDistribution,
        loyaltyActivityOverTime,
        inactivityDistribution
    );
  }

  public SegmentList segments(
      AuthUser u,
      Integer inactiveDaysParam,
      Long vipSpendPaiseParam,
      Integer frequentVisitsParam
  ) {
    CrmCustomerService.requireAdmin(u);
    int inactiveDays = CrmCustomerService.clampPositive(inactiveDaysParam, CrmCustomerService.DEFAULT_INACTIVE_DAYS, 3650);
    long vipSpendPaise = vipSpendPaiseParam == null ? CrmCustomerService.DEFAULT_VIP_SPEND_PAISE : Math.max(1L, vipSpendPaiseParam);
    int frequentVisits = CrmCustomerService.clampPositive(frequentVisitsParam, CrmCustomerService.DEFAULT_FREQUENT_VISITS, 1000);

    List<CustomerSummary> all = customers.loadAllCustomerSummaries(u, inactiveDays, vipSpendPaise, frequentVisits);

    List<SegmentSummary> list = List.of(
        buildSegment(all, "ALL", "All Customers", "All identifiable tenant customer accounts", true),
        buildSegment(all, "NEW", "New Customers", "Exactly 1 verified paid visit", false),
        buildSegment(all, "REPEAT", "Repeat Customers", "2 or more verified paid visits", false),
        buildSegment(all, "VIP", "VIP Customers", "Spend >= threshold or frequent visits >= threshold", false),
        buildSegment(all, "LOYALTY_ACTIVE", "Loyalty Active", "Positive loyalty points balance", false),
        buildSegment(all, "AT_RISK", "At Risk", "Last visit between half and full inactivity window", false),
        buildSegment(all, "INACTIVE", "Inactive", "No visit within " + inactiveDays + " days or never visited", false),
        buildSegment(all, "CONSENTED", "Marketing Consented", "Opted in on at least one marketing channel", false)
    );

    return new SegmentList(inactiveDays, vipSpendPaise, frequentVisits, list);
  }

  private static SegmentSummary buildSegment(
      List<CustomerSummary> all,
      String key,
      String label,
      String description,
      boolean includeAll
  ) {
    long count = 0;
    long spend = 0;
    for (CustomerSummary c : all) {
      if (includeAll || c.segments().contains(key)) {
        count++;
        spend += c.totalSpendPaise();
      }
    }
    return new SegmentSummary(key, label, description, count, spend);
  }
}
