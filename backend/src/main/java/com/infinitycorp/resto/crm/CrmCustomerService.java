package com.infinitycorp.resto.crm;

import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.common.AuditService;
import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.crm.CrmDtos.*;
import com.infinitycorp.resto.loyalty.LoyaltyAccounts;
import com.infinitycorp.resto.staff.service.OnboardingService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Array;
import java.sql.Connection;
import java.sql.Date;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;

@Service
public class CrmCustomerService {
  static final long DEFAULT_VIP_SPEND_PAISE = 500_000L;
  static final int DEFAULT_FREQUENT_VISITS = 3;
  static final int DEFAULT_INACTIVE_DAYS = 30;

  private final JdbcTemplate db;
  private final LoyaltyAccounts loyaltyAccounts;
  private final AuditService audit;

  public CrmCustomerService(JdbcTemplate db, LoyaltyAccounts loyaltyAccounts, AuditService audit) {
    this.db = db;
    this.loyaltyAccounts = loyaltyAccounts;
    this.audit = audit;
  }

  static void requireAdmin(AuthUser u) {
    if (u == null || !u.isAdmin()) {
      throw AppException.forbidden("CRM administration requires owner or manager");
    }
  }

  ZoneId restaurantZone(UUID restaurantId) {
    String zone = db.queryForObject("SELECT timezone FROM restaurant WHERE id = ?", String.class, restaurantId);
    return ZoneId.of(zone);
  }

  private record BaseCustomerRow(
      UUID id,
      String normalizedPhone,
      boolean phoneVerified,
      Instant phoneVerifiedAt,
      String phoneVerificationMethod,
      UUID loyaltyAccountId,
      String fullName,
      String email,
      LocalDate dateOfBirth,
      LocalDate anniversaryDate,
      List<String> tags,
      String notes,
      long version,
      Instant createdAt,
      long visits,
      Instant firstVisitAt,
      Instant lastVisitAt,
      long totalSpendPaise,
      long pointsBalance
  ) {}

  private static final String CUSTOMER_METRICS_CTE = """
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
      attributed_bills AS (
        SELECT COALESCE(lbe.account_id, lbr.account_id, sln.account_id) AS account_id,
               b.paid_at,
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
          AND COALESCE(lbe.account_id, lbr.account_id, sln.account_id) IS NOT NULL
      ),
      visit_stats AS (
        SELECT account_id,
               COUNT(CASE WHEN net_paise > 0 THEN 1 END)::BIGINT AS visits,
               MIN(CASE WHEN net_paise > 0 THEN paid_at END) AS first_visit_at,
               MAX(CASE WHEN net_paise > 0 THEN paid_at END) AS last_visit_at,
               COALESCE(SUM(net_paise), 0)::BIGINT AS total_spend_paise
        FROM attributed_bills
        GROUP BY account_id
      ),
      points_stats AS (
        SELECT t.account_id,
               COALESCE(SUM(t.points_delta), 0)::BIGINT AS points_balance
        FROM loyalty_transaction t
        WHERE t.restaurant_id = ?
        GROUP BY t.account_id
      )
      SELECT cp.id,
             cp.normalized_phone,
             cp.phone_verified,
             cp.phone_verified_at,
             cp.phone_verification_method,
             cp.loyalty_account_id,
             cp.full_name,
             cp.email,
             cp.date_of_birth,
             cp.anniversary_date,
             COALESCE(cp.tags, ARRAY[]::text[]) AS tags,
             cp.notes,
             cp.version,
             cp.created_at,
             COALESCE(vs.visits, 0)::BIGINT AS visits,
             vs.first_visit_at,
             vs.last_visit_at,
             COALESCE(vs.total_spend_paise, 0)::BIGINT AS total_spend_paise,
             COALESCE(ps.points_balance, 0)::BIGINT AS points_balance
      FROM customer_profile cp
      LEFT JOIN loyalty_account la ON la.restaurant_id = cp.restaurant_id AND la.id = cp.loyalty_account_id
      LEFT JOIN visit_stats vs ON vs.account_id = cp.loyalty_account_id
      LEFT JOIN points_stats ps ON ps.account_id = cp.loyalty_account_id
      WHERE cp.restaurant_id = ?
      """;

  List<CustomerSummary> loadAllCustomerSummaries(
      AuthUser u,
      int inactiveDays,
      long vipSpendPaise,
      int frequentVisits
  ) {
    UUID rid = u.restaurantId();
    ZoneId tz = restaurantZone(rid);
    Instant now = Instant.now();

    List<BaseCustomerRow> rows = db.query(
        CUSTOMER_METRICS_CTE + " ORDER BY COALESCE(vs.last_visit_at, cp.created_at) DESC, cp.id ASC",
        this::mapBaseRow,
        rid, rid, rid, rid, rid
    );

    Map<UUID, Map<String, String>> consentsByCustomer = loadConsentStatusMap(rid);
    return rows.stream()
        .map(row -> toSummary(row, consentsByCustomer.get(row.id()), now, tz, inactiveDays, vipSpendPaise, frequentVisits))
        .toList();
  }

  public CustomerPage listCustomers(
      AuthUser u,
      String query,
      String segment,
      Integer inactiveDaysParam,
      String consentChannelParam,
      String consentStatusParam,
      Long vipSpendParam,
      Integer frequentVisitsParam,
      int limit,
      int offset
  ) {
    requireAdmin(u);
    validatePagination(limit, offset);
    int inactiveDays = clampPositive(inactiveDaysParam, DEFAULT_INACTIVE_DAYS, 3650);
    long vipSpendPaise = vipSpendParam == null ? DEFAULT_VIP_SPEND_PAISE : Math.max(1L, vipSpendParam);
    int frequentVisits = clampPositive(frequentVisitsParam, DEFAULT_FREQUENT_VISITS, 1000);

    String normalizedQuery = blankToNull(query);
    String lowerQuery = normalizedQuery == null ? null : normalizedQuery.toLowerCase(Locale.ROOT);
    String normalizedSegment = blankToNull(segment);
    String upperSegment = normalizedSegment == null ? null : normalizedSegment.toUpperCase(Locale.ROOT);
    ConsentChannel filterChannel = parseOptionalChannel(consentChannelParam);
    ConsentStatus filterStatus = parseOptionalStatus(consentStatusParam);

    List<CustomerSummary> filtered = loadAllCustomerSummaries(u, inactiveDays, vipSpendPaise, frequentVisits)
        .stream()
        .filter(c -> {
          if (lowerQuery != null) {
            boolean matchesName = c.fullName() != null && c.fullName().toLowerCase(Locale.ROOT).contains(lowerQuery);
            boolean matchesPhone = c.normalizedPhone().toLowerCase(Locale.ROOT).contains(lowerQuery);
            boolean matchesEmail = c.email() != null && c.email().toLowerCase(Locale.ROOT).contains(lowerQuery);
            boolean matchesTag = c.tags().stream().anyMatch(t -> t.toLowerCase(Locale.ROOT).contains(lowerQuery));
            if (!matchesName && !matchesPhone && !matchesEmail && !matchesTag) return false;
          }
          if (upperSegment != null && !"ALL".equals(upperSegment)) {
            if (!c.segments().contains(upperSegment)) return false;
          }
          if (filterChannel != null && filterStatus != null) {
            String actual = c.consents().getOrDefault(filterChannel.name(), ConsentStatus.UNSET.name());
            if (!filterStatus.name().equals(actual)) return false;
          } else if (filterChannel != null) {
            String actual = c.consents().getOrDefault(filterChannel.name(), ConsentStatus.UNSET.name());
            if (!ConsentStatus.OPTED_IN.name().equals(actual)) return false;
          } else if (filterStatus != null) {
            boolean anyMatch = c.consents().values().stream().anyMatch(v -> filterStatus.name().equals(v));
            if (!anyMatch) return false;
          }
          return true;
        })
        .toList();

    int fromIndex = Math.min(offset, filtered.size());
    int toIndex = Math.min(filtered.size(), fromIndex + limit);
    return new CustomerPage(filtered.size(), limit, offset, filtered.subList(fromIndex, toIndex));
  }

  @Transactional
  public CustomerSummary upsertCustomer(AuthUser u, UpsertCustomerRequest req) {
    requireAdmin(u);
    String normalizedPhone = OnboardingService.normalize(req.phone());
    UUID rid = u.restaurantId();

    boolean hasProfileInput = req.fullName() != null || req.email() != null
        || req.dateOfBirth() != null || req.anniversaryDate() != null
        || req.tags() != null || req.notes() != null;

    String fullName = blankToNull(req.fullName());
    String email = blankToNull(req.email());
    String notes = blankToNull(req.notes());
    List<String> tags = sanitizeTags(req.tags());

    db.update(con -> {
      var ps = con.prepareStatement("""
          INSERT INTO customer_profile (
            restaurant_id, normalized_phone, phone_verified, loyalty_account_id,
            full_name, email, date_of_birth, anniversary_date, tags, notes, version, created_at, updated_at
          ) VALUES (?, ?, false, NULL, ?, ?, ?, ?, ?, ?, 0, now(), now())
          ON CONFLICT (restaurant_id, normalized_phone) DO UPDATE SET
            full_name = COALESCE(EXCLUDED.full_name, customer_profile.full_name),
            email = COALESCE(EXCLUDED.email, customer_profile.email),
            date_of_birth = COALESCE(EXCLUDED.date_of_birth, customer_profile.date_of_birth),
            anniversary_date = COALESCE(EXCLUDED.anniversary_date, customer_profile.anniversary_date),
            tags = CASE WHEN ? THEN EXCLUDED.tags ELSE customer_profile.tags END,
            notes = COALESCE(EXCLUDED.notes, customer_profile.notes),
            version = customer_profile.version + 1,
            updated_at = now()
          """);
      ps.setObject(1, rid);
      ps.setString(2, normalizedPhone);
      ps.setString(3, fullName);
      ps.setString(4, email);
      ps.setObject(5, req.dateOfBirth() == null ? null : Date.valueOf(req.dateOfBirth()));
      ps.setObject(6, req.anniversaryDate() == null ? null : Date.valueOf(req.anniversaryDate()));
      ps.setArray(7, createTextArray(con, tags));
      ps.setString(8, notes);
      ps.setBoolean(9, req.tags() != null);
      return ps;
    });

    UUID id = db.queryForObject(
        "SELECT id FROM customer_profile WHERE restaurant_id = ? AND normalized_phone = ?",
        UUID.class,
        rid, normalizedPhone
    );

    audit.log(u, "CRM_CUSTOMER_UPSERTED", "customer_profile", id.toString(), Map.of("hasProfile", Boolean.toString(hasProfileInput)));
    return toSummaryFromDetail(getCustomer(u, id));
  }

  @Transactional
  public CustomerDetail enrolLoyalty(AuthUser u, UUID customerId) {
    requireAdmin(u);
    UUID rid = u.restaurantId();
    var rows = db.queryForList(
        "SELECT normalized_phone, loyalty_account_id FROM customer_profile WHERE restaurant_id = ? AND id = ? FOR UPDATE",
        rid, customerId
    );
    if (rows.isEmpty()) {
      throw AppException.notFound("Customer");
    }
    String normalizedPhone = (String) rows.getFirst().get("normalized_phone");
    UUID existingLoyaltyId = (UUID) rows.getFirst().get("loyalty_account_id");

    LoyaltyAccounts.Account account = loyaltyAccounts.identify(u, normalizedPhone);
    if (existingLoyaltyId != null) {
      if (existingLoyaltyId.equals(account.id())) {
        return getCustomer(u, customerId);
      }
      throw AppException.conflict("LOYALTY_ALREADY_LINKED", "Customer is already linked to a different loyalty account");
    }

    db.update(
        "UPDATE customer_profile SET loyalty_account_id = ?, version = version + 1, updated_at = now() WHERE restaurant_id = ? AND id = ?",
        account.id(), rid, customerId
    );
    audit.log(u, "CRM_LOYALTY_ENROLLED", "customer_profile", customerId.toString(), Map.of("loyaltyAccountId", account.id().toString()));
    return getCustomer(u, customerId);
  }

  public CustomerDetail getCustomer(AuthUser u, UUID customerId) {
    requireAdmin(u);
    UUID rid = u.restaurantId();
    List<BaseCustomerRow> rows = db.query(
        CUSTOMER_METRICS_CTE + " AND cp.id = ?",
        this::mapBaseRow,
        rid, rid, rid, rid, rid, customerId
    );
    if (rows.isEmpty()) {
      throw AppException.notFound("Customer");
    }
    BaseCustomerRow row = rows.getFirst();
    ZoneId tz = restaurantZone(rid);
    Instant now = Instant.now();

    long earned = 0L;
    long redeemed = 0L;
    if (row.loyaltyAccountId() != null) {
      Map<String, Object> loyaltyTotals = db.queryForMap("""
          SELECT COALESCE(SUM(CASE WHEN points_delta > 0 AND transaction_type = 'EARN' THEN points_delta ELSE 0 END), 0)::BIGINT AS earned,
                 COALESCE(SUM(CASE WHEN points_delta < 0 AND transaction_type = 'REDEMPTION' THEN -points_delta ELSE 0 END), 0)::BIGINT AS redeemed
          FROM loyalty_transaction
          WHERE restaurant_id = ? AND account_id = ?
          """, rid, row.loyaltyAccountId());
      earned = ((Number) loyaltyTotals.get("earned")).longValue();
      redeemed = ((Number) loyaltyTotals.get("redeemed")).longValue();
    }

    List<ConsentItem> consentDetails = getConsents(u, customerId);
    Map<String, String> consentMap = new LinkedHashMap<>();
    for (ConsentItem item : consentDetails) {
      consentMap.put(item.channel().name(), item.status().name());
    }
    CustomerSummary summary = toSummary(row, consentMap, now, tz, DEFAULT_INACTIVE_DAYS, DEFAULT_VIP_SPEND_PAISE, DEFAULT_FREQUENT_VISITS);

    return new CustomerDetail(
        summary.id(),
        summary.normalizedPhone(),
        summary.phoneVerified(),
        summary.phoneVerifiedAt(),
        summary.phoneVerificationMethod(),
        summary.loyaltyAccountId(),
        summary.loyaltyEnrolled(),
        summary.fullName(),
        summary.email(),
        summary.dateOfBirth(),
        summary.anniversaryDate(),
        summary.tags(),
        summary.notes(),
        summary.version(),
        summary.createdAt(),
        summary.visits(),
        summary.firstVisitAt(),
        summary.lastVisitAt(),
        summary.totalSpendPaise(),
        summary.averageOrderValuePaise(),
        summary.pointsBalance(),
        summary.isRepeat(),
        summary.segments(),
        summary.consents(),
        earned,
        redeemed,
        consentDetails
    );
  }

  @Transactional
  public CustomerDetail updateCustomer(AuthUser u, UUID customerId, UpdateCustomerRequest req) {
    requireAdmin(u);
    UUID rid = u.restaurantId();

    var existingVersions = db.query(
        "SELECT version FROM customer_profile WHERE restaurant_id = ? AND id = ? FOR UPDATE",
        (r, n) -> r.getLong("version"),
        rid, customerId
    );
    if (existingVersions.isEmpty()) {
      throw AppException.notFound("Customer");
    }

    long currentVersion = existingVersions.getFirst();
    if (req.version() != null && req.version() != currentVersion) {
      throw AppException.conflict("VERSION_CONFLICT", "Customer profile was modified by another user");
    }

    String fullName = blankToNull(req.fullName());
    String email = blankToNull(req.email());
    String notes = blankToNull(req.notes());
    List<String> tags = req.tags() == null ? List.of() : sanitizeTags(req.tags());

    db.update(con -> {
      var ps = con.prepareStatement("""
          UPDATE customer_profile
          SET full_name = ?,
              email = ?,
              date_of_birth = ?,
              anniversary_date = ?,
              tags = ?,
              notes = ?,
              version = version + 1,
              updated_at = now()
          WHERE restaurant_id = ? AND id = ?
          """);
      ps.setString(1, fullName);
      ps.setString(2, email);
      ps.setObject(3, req.dateOfBirth() == null ? null : Date.valueOf(req.dateOfBirth()));
      ps.setObject(4, req.anniversaryDate() == null ? null : Date.valueOf(req.anniversaryDate()));
      ps.setArray(5, createTextArray(con, tags));
      ps.setString(6, notes);
      ps.setObject(7, rid);
      ps.setObject(8, customerId);
      return ps;
    });

    audit.log(u, "CRM_PROFILE_UPDATED", "customer_profile", customerId.toString(), Map.of());
    return getCustomer(u, customerId);
  }

  public TimelinePage getTimeline(AuthUser u, UUID customerId, int limit, int offset) {
    requireAdmin(u);
    validatePagination(limit, offset);
    UUID rid = u.restaurantId();
    UUID loyaltyAccountId = loadCustomerLoyaltyAccountId(rid, customerId);

    String unionSql = """
        WITH timeline AS (
          SELECT b.id AS id,
                 'BILL' AS type,
                 b.paid_at AS occurred_at,
                 COALESCE('Bill ' || b.invoice_no, 'Settled bill') AS title,
                 CASE WHEN v.source='CRM_OTP' THEN 'Verified CRM visit'
                      ELSE 'Legacy loyalty attribution' END AS subtitle,
                 v.retained_paise::BIGINT AS amount_paise,
                 NULL::BIGINT AS points_delta,
                 NULL::TEXT AS channel,
                 b.status::TEXT AS status,
                 b.id AS reference_id
          FROM crm_visit_financials v
          JOIN bill b ON b.restaurant_id=v.restaurant_id AND b.id=v.bill_id
          WHERE v.restaurant_id = ?
            AND b.status = 'PAID'
            AND b.paid_at IS NOT NULL
            AND ?::UUID IS NOT NULL
            AND v.customer_id = ?::UUID

          UNION ALL

          SELECT lt.id AS id,
                 'LOYALTY' AS type,
                 lt.created_at AS occurred_at,
                 CASE lt.transaction_type
                   WHEN 'EARN' THEN 'Loyalty points earned'
                   WHEN 'REDEMPTION' THEN 'Loyalty points redeemed'
                   WHEN 'REVERSAL' THEN 'Loyalty points reversed'
                   ELSE 'Loyalty adjustment'
                 END AS title,
                 lt.reason AS subtitle,
                 NULL::BIGINT AS amount_paise,
                 lt.points_delta AS points_delta,
                 NULL::TEXT AS channel,
                 lt.transaction_type::TEXT AS status,
                 lt.bill_id AS reference_id
          FROM loyalty_transaction lt
          WHERE lt.restaurant_id = ? AND ?::UUID IS NOT NULL AND lt.account_id = ?::UUID

          UNION ALL

          SELECT ce.id AS id,
                 'CONSENT' AS type,
                 ce.created_at AS occurred_at,
                 ce.channel || ' consent updated' AS title,
                 ce.previous_status || ' -> ' || ce.new_status || ' (' || ce.source
                   || CASE WHEN ce.purpose IS NOT NULL THEN ', ' || ce.purpose ELSE '' END
                   || CASE WHEN ce.evidence_ref IS NOT NULL THEN ', ref=' || ce.evidence_ref ELSE '' END
                   || ')' AS subtitle,
                 NULL::BIGINT AS amount_paise,
                 NULL::BIGINT AS points_delta,
                 ce.channel::TEXT AS channel,
                 ce.new_status::TEXT AS status,
                 ce.id AS reference_id
          FROM customer_consent_event ce
          WHERE ce.restaurant_id = ? AND ce.customer_id = ?

          UNION ALL

          SELECT e.id,'ATTRIBUTION',e.created_at,
                 CASE WHEN e.previous_customer_id IS NULL THEN 'Visit attributed' ELSE 'Attribution corrected' END,
                 e.reason,NULL::BIGINT,NULL::BIGINT,NULL::TEXT,'VERIFIED',e.session_id
          FROM crm_attribution_event e
          WHERE e.restaurant_id=? AND (e.customer_id=? OR e.previous_customer_id=?)

          UNION ALL

          SELECT o.id,'ORDER',o.placed_at,'Order placed', 'Batch ' || o.batch_no,
                 NULL::BIGINT,NULL::BIGINT,NULL::TEXT,o.status,o.id
          FROM customer_order o JOIN crm_resolved_session_customer a
            ON a.restaurant_id=o.restaurant_id AND a.session_id=o.session_id
          WHERE a.restaurant_id=? AND a.customer_id=?
        )
        """;

    Long total = db.queryForObject(
        unionSql + " SELECT COUNT(*) FROM timeline",
        Long.class,
        rid, customerId, customerId, rid, loyaltyAccountId, loyaltyAccountId, rid, customerId,
        rid,customerId,customerId,rid,customerId
    );

    List<TimelineItem> items = db.query(
        unionSql + " SELECT * FROM timeline ORDER BY occurred_at DESC, id DESC LIMIT ? OFFSET ?",
        (r, n) -> new TimelineItem(
            r.getObject("id", UUID.class),
            r.getString("type"),
            r.getTimestamp("occurred_at").toInstant(),
            r.getString("title"),
            r.getString("subtitle"),
            (Long) r.getObject("amount_paise"),
            (Long) r.getObject("points_delta"),
            r.getString("channel"),
            r.getString("status"),
            r.getObject("reference_id", UUID.class)
        ),
        rid, customerId, customerId, rid, loyaltyAccountId, loyaltyAccountId, rid, customerId,
        rid,customerId,customerId,rid,customerId, limit, offset
    );

    return new TimelinePage(total == null ? 0L : total, limit, offset, items);
  }

  public List<ConsentItem> getConsents(AuthUser u, UUID customerId) {
    requireAdmin(u);
    UUID rid = u.restaurantId();
    loadCustomerLoyaltyAccountId(rid, customerId);

    Map<ConsentChannel, ConsentItem> found = new EnumMap<>(ConsentChannel.class);
    db.query("""
        SELECT channel, status, source, purpose, evidence_ref, evidence_description,
               initiation_mode, captured_by, captured_at, consented_at, revoked_at, updated_at
        FROM customer_marketing_consent
        WHERE restaurant_id = ? AND customer_id = ?
        """,
        r -> {
          ConsentChannel ch = ConsentChannel.valueOf(r.getString("channel"));
          ConsentStatus st = ConsentStatus.valueOf(r.getString("status"));
          found.put(ch, mapConsentItem(r, ch, st));
        },
        rid, customerId
    );

    List<ConsentItem> result = new ArrayList<>(ConsentChannel.values().length);
    for (ConsentChannel ch : ConsentChannel.values()) {
      result.add(found.getOrDefault(ch, new ConsentItem(ch, ConsentStatus.UNSET, null, null, null, null, null, null, null, null, null, null)));
    }
    return result;
  }

  @Transactional
  public ConsentItem updateConsent(AuthUser u, UUID customerId, String channelParam, UpdateConsentRequest req) {
    requireAdmin(u);
    UUID rid = u.restaurantId();
    UUID loyaltyAccountId = loadCustomerLoyaltyAccountId(rid, customerId);
    ConsentChannel channel = parseRequiredChannel(channelParam);
    ConsentStatus newStatus = req.status();

    String source = blankToNull(req.source());
    String purpose = blankToNull(req.purpose());
    String evidenceRef = blankToNull(req.evidenceRef());
    String evidenceDescription = blankToNull(req.evidenceDescription());
    Instant now = Instant.now();
    Instant capturedAt = req.capturedAt();

    if (newStatus == ConsentStatus.OPTED_IN) {
      if (source == null || "ADMIN_MANUAL".equalsIgnoreCase(source)) {
        throw new AppException(HttpStatus.BAD_REQUEST, "CONSENT_SOURCE_INVALID",
            "OPTED_IN requires a verified evidence source and cannot use ADMIN_MANUAL as sole source");
      }
      if (purpose == null) {
        throw new AppException(HttpStatus.BAD_REQUEST, "CONSENT_PURPOSE_REQUIRED",
            "OPTED_IN requires a consent purpose");
      }
      if (evidenceRef == null && evidenceDescription == null) {
        throw new AppException(HttpStatus.BAD_REQUEST, "CONSENT_EVIDENCE_REQUIRED",
            "OPTED_IN requires either evidenceRef or evidenceDescription");
      }
      if (capturedAt == null) {
        throw new AppException(HttpStatus.BAD_REQUEST, "CONSENT_CAPTURED_AT_REQUIRED",
            "OPTED_IN requires capturedAt timestamp");
      }
    } else if (newStatus == ConsentStatus.OPTED_OUT) {
      if (source == null) source = "ADMIN_WITHDRAWAL";
      if (capturedAt == null) capturedAt = now;
    } else {
      if (source == null) source = "ADMIN_RESET";
      if (capturedAt == null) capturedAt = now;
    }

    return upsertConsentRow(
        rid, customerId, loyaltyAccountId, channel, newStatus,
        source, purpose, evidenceRef, evidenceDescription,
        "STAFF_CAPTURED", u.userId(), capturedAt, now, u
    );
  }

  @Transactional
  public ConsentItem recordGuestConsent(
      UUID rid,
      UUID loyaltyAccountId,
      UUID sessionId,
      UUID deviceId,
      String channelParam,
      GuestConsentRequest req
  ) {
    ConsentChannel channel = parseRequiredChannel(channelParam);
    var rows = db.queryForList(
        "SELECT id FROM customer_profile WHERE restaurant_id = ? AND loyalty_account_id = ? FOR UPDATE",
        rid, loyaltyAccountId
    );
    if (rows.isEmpty()) {
      throw AppException.notFound("Customer");
    }
    UUID customerId = (UUID) rows.getFirst().get("id");
    ConsentStatus newStatus = req.status();
    String purpose = blankToNull(req.purpose());
    Instant now = Instant.now();
    String source;
    String evidenceRef;
    String evidenceDescription;

    if (newStatus == ConsentStatus.OPTED_IN) {
      if (purpose == null) {
        throw new AppException(HttpStatus.BAD_REQUEST, "CONSENT_PURPOSE_REQUIRED",
            "OPTED_IN requires a consent purpose");
      }
      source = "GUEST_SESSION_VERIFIED";
      evidenceRef = "session:" + sessionId + ":device:" + deviceId;
      evidenceDescription = "Customer opted in via verified dining session";
    } else if (newStatus == ConsentStatus.OPTED_OUT) {
      source = "GUEST_SELF_SERVICE";
      evidenceRef = "session:" + sessionId + ":device:" + deviceId;
      evidenceDescription = "Customer opted out via verified dining session";
    } else {
      source = "GUEST_RESET";
      evidenceRef = "session:" + sessionId + ":device:" + deviceId;
      evidenceDescription = null;
    }

    return upsertConsentRow(
        rid, customerId, loyaltyAccountId, channel, newStatus,
        source, purpose, evidenceRef, evidenceDescription,
        "CUSTOMER_INITIATED", null, now, now, null
    );
  }

  private ConsentItem upsertConsentRow(
      UUID rid,
      UUID customerId,
      UUID loyaltyAccountId,
      ConsentChannel channel,
      ConsentStatus newStatus,
      String source,
      String purpose,
      String evidenceRef,
      String evidenceDescription,
      String initiationMode,
      UUID actorId,
      Instant capturedAt,
      Instant now,
      AuthUser auditActor
  ) {
    String previousStatus = db.query(
        "SELECT status FROM customer_marketing_consent WHERE restaurant_id = ? AND customer_id = ? AND channel = ? FOR UPDATE",
        (r, n) -> r.getString("status"),
        rid, customerId, channel.name()
    ).stream().findFirst().orElse(ConsentStatus.UNSET.name());

    Timestamp nowTs = Timestamp.from(now);
    Timestamp capturedTs = Timestamp.from(capturedAt);
    Timestamp consentedAt = newStatus == ConsentStatus.OPTED_IN ? nowTs : null;
    Timestamp revokedAt = newStatus == ConsentStatus.OPTED_OUT ? nowTs : null;

    db.update("""
        INSERT INTO customer_marketing_consent (
          restaurant_id, customer_id, loyalty_account_id, channel, status, source,
          purpose, evidence_ref, evidence_description, initiation_mode, captured_by, captured_at,
          consented_at, revoked_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (restaurant_id, customer_id, channel) DO UPDATE SET
          loyalty_account_id = EXCLUDED.loyalty_account_id,
          status = EXCLUDED.status,
          source = EXCLUDED.source,
          purpose = EXCLUDED.purpose,
          evidence_ref = EXCLUDED.evidence_ref,
          evidence_description = EXCLUDED.evidence_description,
          initiation_mode = EXCLUDED.initiation_mode,
          captured_by = EXCLUDED.captured_by,
          captured_at = EXCLUDED.captured_at,
          consented_at = CASE
            WHEN EXCLUDED.status = 'OPTED_IN' THEN EXCLUDED.consented_at
            WHEN EXCLUDED.status = 'UNSET' THEN NULL
            ELSE customer_marketing_consent.consented_at
          END,
          revoked_at = CASE
            WHEN EXCLUDED.status = 'OPTED_OUT' THEN EXCLUDED.revoked_at
            ELSE customer_marketing_consent.revoked_at
          END,
          updated_at = EXCLUDED.updated_at
        """,
        rid, customerId, loyaltyAccountId, channel.name(), newStatus.name(), source,
        purpose, evidenceRef, evidenceDescription, initiationMode, actorId, capturedTs,
        consentedAt, revokedAt, nowTs
    );

    db.update("""
        INSERT INTO customer_consent_event (
          restaurant_id, customer_id, loyalty_account_id, channel, previous_status, new_status,
          source, purpose, evidence_ref, evidence_description, initiation_mode, actor_id, captured_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        rid, customerId, loyaltyAccountId, channel.name(), previousStatus, newStatus.name(),
        source, purpose, evidenceRef, evidenceDescription, initiationMode, actorId, capturedTs
    );

    Map<String, String> details = new LinkedHashMap<>();
    details.put("channel", channel.name());
    details.put("previousStatus", previousStatus);
    details.put("newStatus", newStatus.name());
    details.put("source", source);
    details.put("initiationMode", initiationMode);
    if (auditActor != null) {
      audit.log(auditActor, "CRM_CONSENT_UPDATED", "customer_profile", customerId.toString(), details);
    } else {
      audit.system(rid, "CRM_CONSENT_UPDATED", "customer_profile", customerId.toString(), details);
    }

    return db.queryForObject("""
        SELECT channel, status, source, purpose, evidence_ref, evidence_description,
               initiation_mode, captured_by, captured_at, consented_at, revoked_at, updated_at
        FROM customer_marketing_consent
        WHERE restaurant_id = ? AND customer_id = ? AND channel = ?
        """,
        (r, n) -> mapConsentItem(r, ConsentChannel.valueOf(r.getString("channel")), ConsentStatus.valueOf(r.getString("status"))),
        rid, customerId, channel.name()
    );
  }

  public ConsentOverviewPage listConsents(
      AuthUser u,
      String channelParam,
      String statusParam,
      int limit,
      int offset
  ) {
    requireAdmin(u);
    validatePagination(limit, offset);
    UUID rid = u.restaurantId();
    ConsentChannel filterChannel = parseOptionalChannel(channelParam);
    ConsentStatus filterStatus = parseOptionalStatus(statusParam);

    Long totalCustomersObj = db.queryForObject(
        "SELECT COUNT(*) FROM customer_profile WHERE restaurant_id = ?",
        Long.class,
        rid
    );
    long totalCustomers = totalCustomersObj == null ? 0L : totalCustomersObj;

    Map<ConsentChannel, long[]> counts = new EnumMap<>(ConsentChannel.class);
    for (ConsentChannel ch : ConsentChannel.values()) {
      counts.put(ch, new long[3]); // [optedIn, optedOut, explicitUnset]
    }
    db.query("""
        SELECT channel, status, COUNT(*)::BIGINT AS cnt
        FROM customer_marketing_consent
        WHERE restaurant_id = ?
        GROUP BY channel, status
        """,
        r -> {
          ConsentChannel ch = ConsentChannel.valueOf(r.getString("channel"));
          ConsentStatus st = ConsentStatus.valueOf(r.getString("status"));
          long cnt = r.getLong("cnt");
          long[] arr = counts.get(ch);
          if (st == ConsentStatus.OPTED_IN) arr[0] += cnt;
          else if (st == ConsentStatus.OPTED_OUT) arr[1] += cnt;
          else arr[2] += cnt;
        },
        rid
    );

    List<ConsentChannelSummary> summary = new ArrayList<>();
    for (ConsentChannel ch : ConsentChannel.values()) {
      long[] arr = counts.get(ch);
      long unset = Math.max(0L, totalCustomers - arr[0] - arr[1]);
      summary.add(new ConsentChannelSummary(ch, arr[0], arr[1], unset));
    }

    StringBuilder sql = new StringBuilder("""
        SELECT cp.id AS customer_id,
               cp.normalized_phone,
               cp.full_name,
               cp.email,
               ch.channel,
               COALESCE(cmc.status, 'UNSET') AS status,
               cmc.source,
               cmc.purpose,
               cmc.evidence_ref,
               cmc.evidence_description,
               cmc.initiation_mode,
               cmc.captured_by,
               cmc.captured_at,
               cmc.consented_at,
               cmc.revoked_at,
               cmc.updated_at
        FROM customer_profile cp
        CROSS JOIN (VALUES ('SMS'), ('EMAIL'), ('WHATSAPP'), ('PUSH')) AS ch(channel)
        LEFT JOIN customer_marketing_consent cmc
          ON cmc.restaurant_id = cp.restaurant_id
         AND cmc.customer_id = cp.id
         AND cmc.channel = ch.channel
        WHERE cp.restaurant_id = ?
        """);
    List<Object> args = new ArrayList<>();
    args.add(rid);
    if (filterChannel != null) {
      sql.append(" AND ch.channel = ?");
      args.add(filterChannel.name());
    }
    if (filterStatus != null) {
      sql.append(" AND COALESCE(cmc.status, 'UNSET') = ?");
      args.add(filterStatus.name());
    }

    Long totalRows = db.queryForObject(
        "SELECT COUNT(*) FROM (" + sql + ") sub",
        Long.class,
        args.toArray()
    );

    List<Object> pageArgs = new ArrayList<>(args);
    pageArgs.add(limit);
    pageArgs.add(offset);

    List<ConsentCustomerRow> items = db.query(
        sql + " ORDER BY COALESCE(cmc.updated_at, cp.created_at) DESC, cp.id ASC, ch.channel ASC LIMIT ? OFFSET ?",
        (r, n) -> new ConsentCustomerRow(
            r.getObject("customer_id", UUID.class),
            r.getString("normalized_phone"),
            r.getString("full_name"),
            r.getString("email"),
            ConsentChannel.valueOf(r.getString("channel")),
            ConsentStatus.valueOf(r.getString("status")),
            r.getString("source"),
            r.getString("purpose"),
            r.getString("evidence_ref"),
            r.getString("evidence_description"),
            r.getString("initiation_mode"),
            r.getObject("captured_by", UUID.class),
            toInstant(r.getTimestamp("captured_at")),
            toInstant(r.getTimestamp("consented_at")),
            toInstant(r.getTimestamp("revoked_at")),
            toInstant(r.getTimestamp("updated_at"))
        ),
        pageArgs.toArray()
    );

    return new ConsentOverviewPage(summary, totalRows == null ? 0L : totalRows, limit, offset, items);
  }

  private UUID loadCustomerLoyaltyAccountId(UUID rid, UUID customerId) {
    var rows = db.query(
        "SELECT loyalty_account_id FROM customer_profile WHERE restaurant_id = ? AND id = ?",
        (r, n) -> Optional.ofNullable(r.getObject("loyalty_account_id", UUID.class)),
        rid, customerId
    );
    if (rows.isEmpty()) {
      throw AppException.notFound("Customer");
    }
    return rows.getFirst().orElse(null);
  }

  private Map<UUID, Map<String, String>> loadConsentStatusMap(UUID rid) {
    Map<UUID, Map<String, String>> result = new HashMap<>();
    db.query("""
        SELECT customer_id, channel, status
        FROM customer_marketing_consent
        WHERE restaurant_id = ?
        """,
        r -> {
          UUID customerId = r.getObject("customer_id", UUID.class);
          result.computeIfAbsent(customerId, ignored -> defaultConsentMap())
              .put(r.getString("channel"), r.getString("status"));
        },
        rid
    );
    return result;
  }

  private static ConsentItem mapConsentItem(ResultSet r, ConsentChannel ch, ConsentStatus st) throws SQLException {
    return new ConsentItem(
        ch,
        st,
        r.getString("source"),
        r.getString("purpose"),
        r.getString("evidence_ref"),
        r.getString("evidence_description"),
        r.getString("initiation_mode"),
        r.getObject("captured_by", UUID.class),
        toInstant(r.getTimestamp("captured_at")),
        toInstant(r.getTimestamp("consented_at")),
        toInstant(r.getTimestamp("revoked_at")),
        toInstant(r.getTimestamp("updated_at"))
    );
  }

  private static Map<String, String> defaultConsentMap() {
    Map<String, String> map = new LinkedHashMap<>();
    for (ConsentChannel ch : ConsentChannel.values()) {
      map.put(ch.name(), ConsentStatus.UNSET.name());
    }
    return map;
  }

  private CustomerSummary toSummary(
      BaseCustomerRow row,
      Map<String, String> rawConsents,
      Instant now,
      ZoneId tz,
      int inactiveDays,
      long vipSpendPaise,
      int frequentVisits
  ) {
    Map<String, String> consents = rawConsents == null ? defaultConsentMap() : rawConsents;
    boolean hasOptedIn = consents.values().stream().anyMatch(v -> ConsentStatus.OPTED_IN.name().equals(v));
    long aov = CrmMath.averagePaise(row.totalSpendPaise(), row.visits());
    List<String> segments = CrmMath.computeSegments(
        row.visits(),
        row.totalSpendPaise(),
        row.pointsBalance(),
        row.lastVisitAt(),
        now,
        tz,
        inactiveDays,
        vipSpendPaise,
        frequentVisits,
        hasOptedIn
    );
    return new CustomerSummary(
        row.id(),
        row.normalizedPhone(),
        row.phoneVerified(),
        row.phoneVerifiedAt(),
        row.phoneVerificationMethod(),
        row.loyaltyAccountId(),
        row.loyaltyAccountId() != null,
        row.fullName(),
        row.email(),
        row.dateOfBirth(),
        row.anniversaryDate(),
        row.tags(),
        row.notes(),
        row.version(),
        row.createdAt(),
        row.visits(),
        row.firstVisitAt(),
        row.lastVisitAt(),
        row.totalSpendPaise(),
        aov,
        row.pointsBalance(),
        row.visits() >= 2,
        segments,
        consents
    );
  }

  private static CustomerSummary toSummaryFromDetail(CustomerDetail d) {
    return new CustomerSummary(
        d.id(), d.normalizedPhone(), d.phoneVerified(), d.phoneVerifiedAt(), d.phoneVerificationMethod(),
        d.loyaltyAccountId(), d.loyaltyEnrolled(), d.fullName(), d.email(), d.dateOfBirth(),
        d.anniversaryDate(), d.tags(), d.notes(), d.version(), d.createdAt(),
        d.visits(), d.firstVisitAt(), d.lastVisitAt(), d.totalSpendPaise(),
        d.averageOrderValuePaise(), d.pointsBalance(), d.isRepeat(), d.segments(), d.consents()
    );
  }

  private BaseCustomerRow mapBaseRow(ResultSet r, int n) throws SQLException {
    Array tagsArray = r.getArray("tags");
    List<String> tags = List.of();
    if (tagsArray != null) {
      String[] raw = (String[]) tagsArray.getArray();
      if (raw != null) {
        tags = Arrays.asList(raw);
      }
    }
    Date dob = r.getDate("date_of_birth");
    Date ann = r.getDate("anniversary_date");
    return new BaseCustomerRow(
        r.getObject("id", UUID.class),
        r.getString("normalized_phone"),
        r.getBoolean("phone_verified"),
        toInstant(r.getTimestamp("phone_verified_at")),
        r.getString("phone_verification_method"),
        r.getObject("loyalty_account_id", UUID.class),
        r.getString("full_name"),
        r.getString("email"),
        dob == null ? null : dob.toLocalDate(),
        ann == null ? null : ann.toLocalDate(),
        tags,
        r.getString("notes"),
        r.getLong("version"),
        toInstant(r.getTimestamp("created_at")),
        r.getLong("visits"),
        toInstant(r.getTimestamp("first_visit_at")),
        toInstant(r.getTimestamp("last_visit_at")),
        r.getLong("total_spend_paise"),
        r.getLong("points_balance")
    );
  }

  private static Array createTextArray(Connection con, List<String> values) throws SQLException {
    return con.createArrayOf("text", values.toArray(String[]::new));
  }

  private static List<String> sanitizeTags(List<String> raw) {
    if (raw == null || raw.isEmpty()) return List.of();
    LinkedHashSet<String> cleaned = new LinkedHashSet<>();
    for (String t : raw) {
      if (t != null) {
        String trimmed = t.trim();
        if (!trimmed.isEmpty() && trimmed.length() <= 40) {
          cleaned.add(trimmed);
        }
      }
    }
    return new ArrayList<>(cleaned);
  }

  private static void validatePagination(int limit, int offset) {
    if (limit < 1 || limit > 200 || offset < 0 || offset > 100_000) {
      throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Use limit 1-200 and offset 0-100000");
    }
  }

  static int clampPositive(Integer value, int fallback, int max) {
    if (value == null) return fallback;
    if (value < 1 || value > max) {
      throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Parameter must be between 1 and " + max);
    }
    return value;
  }

  static String blankToNull(String value) {
    if (value == null) return null;
    String trimmed = value.trim();
    return trimmed.isEmpty() ? null : trimmed;
  }

  private static Instant toInstant(Timestamp ts) {
    return ts == null ? null : ts.toInstant();
  }

  private static ConsentChannel parseRequiredChannel(String raw) {
    if (raw == null || raw.isBlank()) {
      throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_CHANNEL", "Consent channel is required");
    }
    try {
      return ConsentChannel.valueOf(raw.trim().toUpperCase(Locale.ROOT));
    } catch (IllegalArgumentException ex) {
      throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_CHANNEL", "Channel must be SMS, EMAIL, WHATSAPP, or PUSH");
    }
  }

  private static ConsentChannel parseOptionalChannel(String raw) {
    String clean = blankToNull(raw);
    return clean == null ? null : parseRequiredChannel(clean);
  }

  private static ConsentStatus parseOptionalStatus(String raw) {
    String clean = blankToNull(raw);
    if (clean == null) return null;
    try {
      return ConsentStatus.valueOf(clean.trim().toUpperCase(Locale.ROOT));
    } catch (IllegalArgumentException ex) {
      throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_CONSENT_STATUS", "Status must be OPTED_IN, OPTED_OUT, or UNSET");
    }
  }
}
