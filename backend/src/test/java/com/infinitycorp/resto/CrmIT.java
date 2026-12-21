package com.infinitycorp.resto;

import com.infinitycorp.resto.auth.service.AuthService;
import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.common.Role;
import com.infinitycorp.resto.crm.*;
import com.infinitycorp.resto.crm.CrmDtos.*;
import com.infinitycorp.resto.loyalty.LoyaltyPolicy;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataAccessException;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
@Testcontainers
class CrmIT {
  @Container @ServiceConnection static final PostgreSQLContainer<?> PG = new PostgreSQLContainer<>("postgres:16");
  @Container static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7").withExposedPorts(6379);

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry r) {
    r.add("spring.flyway.url", PG::getJdbcUrl);
    r.add("spring.flyway.user", PG::getUsername);
    r.add("spring.flyway.password", PG::getPassword);
    r.add("spring.data.redis.host", REDIS::getHost);
    r.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
    r.add("spring.data.redis.password", () -> "");
    r.add("app.jwt.secret", () -> "crm-test-staff-secret-thirty-two-bytes-123");
    r.add("JWT_SESSION_SECRET", () -> "crm-test-session-secret-thirty-two-bytes-1");
    r.add("OTP_HMAC_SECRET", () -> "crm-test-otp-secret-thirty-two-bytes-1234");
    r.add("MFA_ENCRYPTION_KEY", () -> "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
    r.add("app.partner.booking.no-show-interval-ms", () -> 3600000);
    r.add("app.partner.booking.refund-interval-ms", () -> 3600000);
    r.add("app.partner.booking.expiry-interval-ms", () -> 3600000);
  }

  private static final String PASSWORD = "Crm-test-password-123!";

  @Autowired JdbcTemplate db;
  @Autowired CrmCustomerService customers;
  @Autowired CrmAnalyticsService analytics;
  @Autowired LoyaltyPolicy loyaltyPolicy;
  @Autowired AuthService auth;
  @Autowired PasswordEncoder passwords;
  @Autowired TestRestTemplate http;
  @Autowired PlatformTransactionManager txManager;
  @Autowired CrmAttributionService attribution;

  AuthUser fixture() {
    UUID rid = UUID.randomUUID();
    db.update("INSERT INTO restaurant(id, name, timezone) VALUES (?, ?, 'Asia/Kolkata')", rid, "CRM test restaurant");
    return staff(rid, Role.OWNER);
  }

  AuthUser staff(UUID rid, Role role) {
    UUID id = UUID.randomUUID();
    String phone = "+1" + String.format(Locale.ROOT, "%014d", Math.floorMod(id.getMostSignificantBits(), 100000000000000L));
    db.update(
        "INSERT INTO app_user(id, restaurant_id, role, full_name, email, phone, password_hash, status) VALUES (?, ?, ?, 'Synthetic Staff', ?, ?, ?, 'ACTIVE')",
        id, rid, role.name(), id + "@example.invalid", phone, passwords.encode(PASSWORD)
    );
    return new AuthUser(id, rid, role);
  }

  UUID createPaidBill(UUID rid, long grossPaise, long refundedPaise, long failedPaise, Instant paidAt, String invoiceNo) {
    UUID tableId = UUID.randomUUID();
    int tableNo = Math.abs(tableId.hashCode() % 10000) + 1;
    db.update(
        "INSERT INTO dining_table(id, restaurant_id, number, capacity, qr_token) VALUES (?, ?, ?, 4, ?)",
        tableId, rid, tableNo, "qr-" + tableId
    );
    UUID sessionId = UUID.randomUUID();
    db.update(
        "INSERT INTO table_session(id, restaurant_id, table_id, status, source, started_at, closed_at) VALUES (?, ?, ?, 'CLOSED', 'QR', ?, ?)",
        sessionId, rid, tableId, Timestamp.from(paidAt), Timestamp.from(paidAt)
    );
    UUID billId = UUID.randomUUID();
    db.update(
        "INSERT INTO bill(id, restaurant_id, session_id, status, subtotal_paise, total_paise, invoice_no, paid_at) VALUES (?, ?, ?, 'PAID', ?, ?, ?, ?)",
        billId, rid, sessionId, grossPaise, grossPaise, invoiceNo, Timestamp.from(paidAt)
    );
    // Split payment across two rows to verify no double counting.
    long part1 = grossPaise / 2;
    long part2 = grossPaise - part1;
    UUID p1 = UUID.randomUUID();
    if (part1 > 0) {
      db.update(
          "INSERT INTO payment(id, restaurant_id, bill_id, method, amount_paise, status, paid_at, captured_unallocated) VALUES (?, ?, ?, 'CARD', ?, 'SUCCEEDED', ?, false)",
          p1, rid, billId, part1, Timestamp.from(paidAt)
      );
    }
    if (part2 > 0) {
      db.update(
          "INSERT INTO payment(id, restaurant_id, bill_id, method, amount_paise, status, paid_at, captured_unallocated) VALUES (?, ?, ?, 'UPI_QR', ?, 'SUCCEEDED', ?, false)",
          UUID.randomUUID(), rid, billId, part2, Timestamp.from(paidAt)
      );
    }
    if (failedPaise > 0) {
      db.update(
          "INSERT INTO payment(id, restaurant_id, bill_id, method, amount_paise, status, captured_unallocated) VALUES (?, ?, ?, 'ONLINE', ?, 'FAILED', false)",
          UUID.randomUUID(), rid, billId, failedPaise
      );
      db.update(
          "INSERT INTO payment(id, restaurant_id, bill_id, method, amount_paise, status, captured_unallocated) VALUES (?, ?, ?, 'ONLINE', ?, 'SUCCEEDED', true)",
          UUID.randomUUID(), rid, billId, failedPaise
      );
    }
    if (refundedPaise > 0) {
      UUID actor = db.queryForObject("SELECT id FROM app_user WHERE restaurant_id = ? LIMIT 1", UUID.class, rid);
      db.update(
          "INSERT INTO payment_refund(id, restaurant_id, payment_id, amount_paise, reason, idempotency_key, status, requested_by) VALUES (?, ?, ?, ?, 'Partial refund', ?, 'SUCCEEDED', ?)",
          UUID.randomUUID(), rid, p1, refundedPaise, "ref-" + UUID.randomUUID(), actor
      );
    }
    return billId;
  }

  void addFailedOrPendingRefund(UUID rid, UUID billId, long amountPaise, String status) {
    UUID paymentId = db.queryForObject("SELECT id FROM payment WHERE restaurant_id = ? AND bill_id = ? AND status = 'SUCCEEDED' LIMIT 1", UUID.class, rid, billId);
    UUID actor = db.queryForObject("SELECT id FROM app_user WHERE restaurant_id = ? LIMIT 1", UUID.class, rid);
    db.update(
        "INSERT INTO payment_refund(id, restaurant_id, payment_id, amount_paise, reason, idempotency_key, status, requested_by) VALUES (?, ?, ?, ?, 'Non-succeeded refund', ?, ?, ?)",
        UUID.randomUUID(), rid, paymentId, amountPaise, "ref-" + UUID.randomUUID(), status, actor
    );
  }

  void linkBillEarn(UUID rid, UUID billId, UUID accountId, long spendPaise, long points, Instant at) {
    UUID txId = UUID.randomUUID();
    db.update(
        "INSERT INTO loyalty_transaction(id, restaurant_id, account_id, transaction_type, points_delta, idempotency_key, reason, bill_id, created_at) VALUES (?, ?, ?, 'EARN', ?, ?, 'Bill earn', ?, ?)",
        txId, rid, accountId, points, "earn:" + txId, billId, Timestamp.from(at)
    );
    db.update(
        "INSERT INTO loyalty_bill_earning(restaurant_id, bill_id, account_id, transaction_id, eligible_spend_paise, earn_spend_paise, earn_points, created_at) VALUES (?, ?, ?, ?, ?, 10000, ?, ?)",
        rid, billId, accountId, txId, spendPaise, points, Timestamp.from(at)
    );
  }

  HttpHeaders authHeaders(AuthUser u) {
    var h = new HttpHeaders();
    h.setBearerAuth(auth.login(u.userId() + "@example.invalid", PASSWORD).accessToken());
    return h;
  }

  <T> T runtime(java.util.function.Supplier<T> work) {
    return new TransactionTemplate(txManager).execute(status -> {
      db.execute("SET LOCAL ROLE resto_runtime");
      return work.get();
    });
  }

  @Test
  void crm2HttpPermissionsAndTenantScope() {
    var owner=fixture();
    for(var role:java.util.List.of(Role.WAITER,Role.CASHIER,Role.KITCHEN)) {
      var staff=staff(owner.restaurantId(),role);
      assertThat(http.exchange("/api/admin/crm/attribution-sessions",HttpMethod.GET,new HttpEntity<>(authHeaders(staff)),String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
    }
    assertThat(http.exchange("/api/admin/crm/customers/"+UUID.randomUUID()+"/transaction-summary",HttpMethod.GET,
            new HttpEntity<>(authHeaders(owner)),String.class).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(http.exchange("/api/admin/crm/attribution-sessions?limit=101",HttpMethod.GET,
            new HttpEntity<>(authHeaders(owner)),String.class).getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    UUID customer=UUID.randomUUID(),proof=UUID.randomUUID();
    UUID bill=createPaidBill(owner.restaurantId(),50000,10000,0,Instant.now(),"CRM2-TIMELINE");
    UUID session=db.queryForObject("SELECT session_id FROM bill WHERE id=?",UUID.class,bill);
    db.update("INSERT INTO customer_profile(id,restaurant_id,normalized_phone) VALUES (?,?,'+919000000111')",customer,owner.restaurantId());
    db.update("INSERT INTO crm_identity_proof(id,restaurant_id,customer_id,session_id,expires_at) VALUES (?,?,?,?,clock_timestamp()+interval '5 minutes')",proof,owner.restaurantId(),customer,session);
    attribution.attribute(owner,session,customer,proof,-1,"Verified historical fixture");
    assertThat(customers.getTimeline(owner,customer,25,0).items()).extracting(CrmDtos.TimelineItem::type).contains("ATTRIBUTION","BILL");
  }

  @Test
  void authenticatedApiContractIncludesCrmAttribution() throws Exception {
    var response=http.exchange("/v3/api-docs",HttpMethod.GET,new HttpEntity<>(authHeaders(fixture())),String.class);
    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    var contract=new com.fasterxml.jackson.databind.ObjectMapper().readTree(response.getBody());
    assertThat(contract.path("paths").has("/api/admin/crm/customers/{id}/transaction-summary")).isTrue();
    String export=System.getProperty("crm2.openapi.export");
    if(export!=null) java.nio.file.Files.writeString(java.nio.file.Path.of(export),response.getBody());
  }

  @Test
  void tenantIsolationDecoupledIdentityConsentEvidenceAndRevenueAttribution() {
    AuthUser ownerA = fixture();
    AuthUser ownerB = fixture();
    AuthUser waiterA = staff(ownerA.restaurantId(), Role.WAITER);
    AuthUser cashierA = staff(ownerA.restaurantId(), Role.CASHIER);
    loyaltyPolicy.update(ownerA, new LoyaltyPolicy.Policy(true, 10000L, 1L, 1L, 100L, LoyaltyPolicy.Expiry.NEVER, null));

    // Decision 1: Create CRM customer WITHOUT auto-enrolling in loyalty
    CustomerSummary alice = customers.upsertCustomer(
        ownerA,
        new UpsertCustomerRequest("+919876543210", "Alice Sharma", "alice@example.com", LocalDate.of(1992, 5, 10), null, List.of("regular", "vegan"), "Window table")
    );
    assertThat(alice.fullName()).isEqualTo("Alice Sharma");
    assertThat(alice.tags()).containsExactlyInAnyOrder("regular", "vegan");
    assertThat(alice.loyaltyEnrolled()).isFalse();
    assertThat(alice.loyaltyAccountId()).isNull();
    assertThat(alice.phoneVerified()).isFalse();
    assertThat(db.queryForObject("SELECT COUNT(*) FROM loyalty_account WHERE restaurant_id = ?", Long.class, ownerA.restaurantId())).isZero();

    // Unlinked customer timeline works (0 bills, 0 loyalty)
    assertThat(customers.getTimeline(ownerA, alice.id(), 50, 0).total()).isZero();

    // Tenant B cannot see, mutate, or enrol Alice
    assertThatThrownBy(() -> customers.getCustomer(ownerB, alice.id())).isInstanceOf(AppException.class);
    assertThatThrownBy(() -> customers.updateCustomer(ownerB, alice.id(), new UpdateCustomerRequest("Mallory", null, null, null, List.of(), null, null)))
        .isInstanceOf(AppException.class);
    assertThatThrownBy(() -> customers.enrolLoyalty(ownerB, alice.id())).isInstanceOf(AppException.class);
    assertThat(customers.listCustomers(ownerB, null, null, 30, null, null, null, null, 50, 0).total()).isZero();

    // RBAC checks: unauth 401, waiter 403, cashier 403
    assertThat(http.getForEntity("/api/admin/crm/overview", String.class).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    assertThat(http.exchange("/api/admin/crm/overview", HttpMethod.GET, new HttpEntity<>(authHeaders(waiterA)), String.class).getStatusCode())
        .isEqualTo(HttpStatus.FORBIDDEN);
    assertThat(http.exchange("/api/admin/crm/customers", HttpMethod.GET, new HttpEntity<>(authHeaders(cashierA)), String.class).getStatusCode())
        .isEqualTo(HttpStatus.FORBIDDEN);

    // Explicit loyalty enrolment links customer_profile -> loyalty_account (idempotent)
    CustomerDetail enrolled = customers.enrolLoyalty(ownerA, alice.id());
    assertThat(enrolled.loyaltyEnrolled()).isTrue();
    assertThat(enrolled.loyaltyAccountId()).isNotNull();
    CustomerDetail enrolledAgain = customers.enrolLoyalty(ownerA, alice.id());
    assertThat(enrolledAgain.loyaltyAccountId()).isEqualTo(enrolled.loyaltyAccountId());
    UUID aliceLoyaltyId = enrolled.loyaltyAccountId();

    // Profile update + optimistic concurrency check
    CustomerDetail updated = customers.updateCustomer(
        ownerA,
        alice.id(),
        new UpdateCustomerRequest("Alice S.", "alice.s@example.com", LocalDate.of(1992, 5, 10), null, List.of("vip-guest"), "Prefers quiet booth", enrolled.version())
    );
    assertThat(updated.version()).isEqualTo(enrolled.version() + 1);
    assertThatThrownBy(() -> customers.updateCustomer(
        ownerA, alice.id(), new UpdateCustomerRequest("Stale", null, null, null, List.of(), null, enrolled.version())
    )).isInstanceOf(AppException.class);

    // Decision 2: Reject OPTED_IN with ADMIN_MANUAL or missing evidence/purpose/capturedAt
    Instant capturedAt = Instant.now();
    assertThatThrownBy(() -> customers.updateConsent(
        ownerA, alice.id(), "SMS",
        new UpdateConsentRequest(ConsentStatus.OPTED_IN, "ADMIN_MANUAL", "PROMOTIONS", "form-1", null, capturedAt)
    )).isInstanceOf(AppException.class);
    assertThatThrownBy(() -> customers.updateConsent(
        ownerA, alice.id(), "SMS",
        new UpdateConsentRequest(ConsentStatus.OPTED_IN, "PAPER_FORM", null, "form-1", null, capturedAt)
    )).isInstanceOf(AppException.class);
    assertThatThrownBy(() -> customers.updateConsent(
        ownerA, alice.id(), "SMS",
        new UpdateConsentRequest(ConsentStatus.OPTED_IN, "PAPER_FORM", "PROMOTIONS", null, null, capturedAt)
    )).isInstanceOf(AppException.class);
    assertThatThrownBy(() -> customers.updateConsent(
        ownerA, alice.id(), "SMS",
        new UpdateConsentRequest(ConsentStatus.OPTED_IN, "PAPER_FORM", "PROMOTIONS", "form-1", null, null)
    )).isInstanceOf(AppException.class);

    // Valid evidence-backed OPTED_IN succeeds + immutable audit event
    ConsentItem sms = customers.updateConsent(
        ownerA, alice.id(), "SMS",
        new UpdateConsentRequest(ConsentStatus.OPTED_IN, "PAPER_FORM", "PROMOTIONS", "FORM-2026-001", "Signed dining card", capturedAt)
    );
    assertThat(sms.status()).isEqualTo(ConsentStatus.OPTED_IN);
    assertThat(sms.source()).isEqualTo("PAPER_FORM");
    assertThat(sms.purpose()).isEqualTo("PROMOTIONS");
    assertThat(sms.evidenceRef()).isEqualTo("FORM-2026-001");
    assertThat(sms.initiationMode()).isEqualTo("STAFF_CAPTURED");
    assertThat(sms.capturedBy()).isEqualTo(ownerA.userId());
    assertThat(sms.consentedAt()).isNotNull();
    assertThatThrownBy(() -> runtime(() -> db.update("DELETE FROM customer_consent_event"))).isInstanceOf(DataAccessException.class);
    assertThatThrownBy(() -> runtime(() -> db.update("UPDATE customer_consent_event SET source = 'tampered'"))).isInstanceOf(DataAccessException.class);

    // Immediate OPTED_OUT works without evidence
    ConsentItem smsOut = customers.updateConsent(
        ownerA, alice.id(), "SMS",
        new UpdateConsentRequest(ConsentStatus.OPTED_OUT, null, null, null, null, null)
    );
    assertThat(smsOut.status()).isEqualTo(ConsentStatus.OPTED_OUT);
    assertThat(smsOut.revokedAt()).isNotNull();

    // Bills: 1 attributed to Alice (gross 100000, succeeded refund 20000, failed/pending refund 9999, failed/unallocated 50000) -> net 80000
    //        1 fully refunded bill attributed to Alice (gross 30000, refunded 30000) -> net 0, NOT counted as visit
    //        1 anonymous QR bill (gross 50000, refunded 0) -> net 50000
    Instant now = Instant.now();
    UUID aliceBill = createPaidBill(ownerA.restaurantId(), 100_000, 20_000, 50_000, now, "INV/26-27/000001");
    addFailedOrPendingRefund(ownerA.restaurantId(), aliceBill, 5_000, "FAILED");
    addFailedOrPendingRefund(ownerA.restaurantId(), aliceBill, 4_999, "PENDING");
    linkBillEarn(ownerA.restaurantId(), aliceBill, aliceLoyaltyId, 100_000, 10, now);

    UUID fullRefundBill = createPaidBill(ownerA.restaurantId(), 30_000, 30_000, 0, now, "INV/26-27/000003");
    linkBillEarn(ownerA.restaurantId(), fullRefundBill, aliceLoyaltyId, 30_000, 3, now);

    createPaidBill(ownerA.restaurantId(), 50_000, 0, 0, now, "INV/26-27/000002");

    LocalDate todayIst = LocalDate.now(ZoneId.of("Asia/Kolkata"));
    CrmOverview ov = analytics.overview(ownerA, todayIst.minusDays(7), todayIst, 30);
    assertThat(ov.totalRestaurantRevenuePaise()).isEqualTo(130_000L);
    assertThat(ov.attributedCustomerRevenuePaise()).isEqualTo(80_000L);
    assertThat(ov.anonymousRevenuePaise()).isEqualTo(50_000L);
    assertThat(ov.attributedBillCount()).isEqualTo(1L);
    assertThat(ov.averageOrderValuePaise()).isEqualTo(80_000L);
    assertThat(ov.totalIdentifiableCustomers()).isEqualTo(1L);
    assertThat(ov.newCustomersFromVisits()).isEqualTo(1L);
    assertThat(ov.customersWithPositivePointsBalance()).isEqualTo(1L);
    assertThat(ov.loyaltyPointsIssued()).isEqualTo(13L);
    assertThat(ov.retentionRateBp()).isNull();

    // vipSpendPaise accepts Long > Integer.MAX_VALUE on /customers
    assertThat(customers.listCustomers(ownerA, null, "VIP", 30, null, null, 3_000_000_000L, 10, 50, 0).total()).isZero();

    // Pagination bounds validation
    assertThatThrownBy(() -> customers.listCustomers(ownerA, null, null, 30, null, null, null, null, 0, 0)).isInstanceOf(AppException.class);
    assertThatThrownBy(() -> customers.listCustomers(ownerA, null, null, 30, null, null, null, null, 201, 0)).isInstanceOf(AppException.class);
    assertThatThrownBy(() -> customers.listCustomers(ownerA, null, null, 30, null, null, null, null, 50, -1)).isInstanceOf(AppException.class);

    // Unified timeline has BILL (2) + LOYALTY (2) + CONSENT (2)
    TimelinePage tl = customers.getTimeline(ownerA, alice.id(), 50, 0);
    assertThat(tl.total()).isEqualTo(6L);
    assertThat(tl.items()).extracting(TimelineItem::type).contains("BILL", "LOYALTY", "CONSENT");

    // Segments
    SegmentList segs = analytics.segments(ownerA, 30, 50_000L, 3);
    assertThat(segs.segments()).anyMatch(s -> s.key().equals("VIP") && s.customerCount() == 1 && s.totalSpendPaise() == 80_000L);
    assertThat(segs.segments()).anyMatch(s -> s.key().equals("CONSENTED") && s.customerCount() == 0);

    // Consent overview page reflects immediate OPTED_OUT
    ConsentOverviewPage consentPage = customers.listConsents(ownerA, "SMS", "OPTED_OUT", 50, 0);
    assertThat(consentPage.total()).isEqualTo(1L);
    assertThat(consentPage.summary()).anyMatch(s -> s.channel() == ConsentChannel.SMS && s.optedOut() == 1);
  }
}
