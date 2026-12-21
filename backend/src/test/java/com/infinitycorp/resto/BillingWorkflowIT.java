package com.infinitycorp.resto;

import com.infinitycorp.resto.auth.service.AuthService;
import com.infinitycorp.resto.billing.api.BillingDtos;
import com.infinitycorp.resto.billing.service.BillingService;
import com.infinitycorp.resto.billing.service.ReceiptPdf;
import com.infinitycorp.resto.billing.service.RefundService;
import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.common.GuestSession;
import com.infinitycorp.resto.common.Role;
import com.infinitycorp.resto.menu.api.MenuDtos;
import com.infinitycorp.resto.menu.service.MenuService;
import com.infinitycorp.resto.orders.api.OrderDtos;
import com.infinitycorp.resto.orders.service.OrderService;
import com.infinitycorp.resto.reports.DashboardService;
import com.infinitycorp.resto.sessions.service.GuestTokens;
import com.infinitycorp.resto.sessions.service.SessionService;
import com.infinitycorp.resto.tables.api.TableDtos;
import com.infinitycorp.resto.tables.service.TableService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
@Testcontainers
class BillingWorkflowIT {
    @Container @ServiceConnection
    static final PostgreSQLContainer<?> PG = new PostgreSQLContainer<>("postgres:16");
    @Container
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7").withExposedPorts(6379);

    @DynamicPropertySource
    static void props(DynamicPropertyRegistry r) {
        r.add("spring.flyway.url", PG::getJdbcUrl);
        r.add("spring.flyway.user", PG::getUsername);
        r.add("spring.flyway.password", PG::getPassword);
        r.add("spring.data.redis.host", REDIS::getHost);
        r.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
        r.add("spring.data.redis.password", () -> "");
        r.add("app.jwt.secret", () -> "o5-billing-test-staff-key-thirty-two-bytes");
        r.add("JWT_SESSION_SECRET", () -> "o5-billing-test-guest-key-thirty-two-bytes");
        r.add("OTP_HMAC_SECRET", () -> "o5-billing-test-otp-key-thirty-two-bytes");
        r.add("PAYMENT_WEBHOOK_SECRET", () -> "o5-billing-test-webhook-key-thirty-two-bytes");
        r.add("MFA_ENCRYPTION_KEY", () -> "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
        r.add("app.partner.booking.refund-interval-ms", () -> 3600000);
    }

    @Autowired JdbcTemplate db;
    @Autowired PasswordEncoder passwords;
    @Autowired MenuService menu;
    @Autowired TableService tables;
    @Autowired SessionService sessions;
    @Autowired GuestTokens tokens;
    @Autowired OrderService orders;
    @Autowired BillingService billing;
    @Autowired RefundService refunds;
    @Autowired ReceiptPdf receiptPdf;
    @Autowired DashboardService dashboards;
    @Autowired AuthService auth;
    @LocalServerPort int port;

    record Fixture(AuthUser owner, AuthUser manager, AuthUser cashier, AuthUser waiter, AuthUser kitchen,
                   UUID table, GuestSession guest, UUID dish, String cashierEmail, String waiterEmail, String kitchenEmail) {}

    Fixture seed(String name) {
        UUID rid = UUID.randomUUID();
        db.update("INSERT INTO restaurant(id,name,address) VALUES (?,?,?)", rid, name, "12 MG Road, Bengaluru");
        AuthUser owner = user(rid, Role.OWNER);
        AuthUser manager = user(rid, Role.MANAGER);
        AuthUser cashier = user(rid, Role.CASHIER);
        AuthUser waiter = user(rid, Role.WAITER);
        AuthUser kitchen = user(rid, Role.KITCHEN);
        UUID cat = menu.category(owner, null, new MenuDtos.CategoryRequest("Mains", 0, true));
        UUID dish = menu.item(owner, null, new MenuDtos.ItemRequest(cat, "Paneer Tikka", "Grilled", 20000L, 500,
                MenuDtos.VegType.VEG, 1, MenuDtos.Nutrient.PROTEIN, "", 12, 0));
        UUID table = tables.save(owner, null, new TableDtos.Request(1, 4, "Main Hall"));
        tables.assign(owner, table, waiter.userId());
        String qr = db.queryForObject("SELECT qr_token FROM dining_table WHERE id=?", String.class, table);
        GuestSession guest = tokens.parse(sessions.scanOnce(qr, null).guestToken());
        orders.place(guest, UUID.randomUUID().toString(), List.of(new OrderDtos.Line(dish, 2, null, 20000L)), null);
        return new Fixture(owner, manager, cashier, waiter, kitchen, table, guest, dish,
                db.queryForObject("SELECT email FROM app_user WHERE id=?", String.class, cashier.userId()),
                db.queryForObject("SELECT email FROM app_user WHERE id=?", String.class, waiter.userId()),
                db.queryForObject("SELECT email FROM app_user WHERE id=?", String.class, kitchen.userId()));
    }

    AuthUser user(UUID rid, Role role) {
        UUID id = UUID.randomUUID();
        String phone = "+91" + String.format("%010d", Math.abs(id.getMostSignificantBits()) % 10_000_000_000L);
        db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,password_hash,status) VALUES (?,?,?,?,?,?,?,'ACTIVE')",
                id, rid, role.name(), "Test " + role, id + "@example.invalid", phone, passwords.encode("O5-Test-Password-123!"));
        return new AuthUser(id, rid, role);
    }

    @Test
    void fullBillingLifecyclePaymentsRefundsReceiptsAndSecurity() throws Exception {
        // Verify V37 migration columns exist
        assertThat(db.queryForObject("SELECT count(*) FROM information_schema.columns WHERE table_name='payment_refund' AND column_name='settled_at'", Long.class)).isEqualTo(1L);
        assertThat(db.queryForObject("SELECT count(*) FROM information_schema.columns WHERE table_name='bill' AND column_name='discount_reason'", Long.class)).isEqualTo(1L);

        var a = seed("Tenant A Bistro");
        var b = seed("Tenant B Cafe");

        var openBill = billing.guest(a.guest());
        assertThat(openBill.status()).isEqualTo("OPEN");
        // 2 * 20000 = 40000 net + 2000 tax (5%) = 42000 total
        assertThat(openBill.totals().subtotalPaise()).isEqualTo(40000L);
        assertThat(openBill.totals().taxPaise()).isEqualTo(2000L);
        assertThat(openBill.totals().totalPaise()).isEqualTo(42000L);

        // Cashier cannot apply manager-only discount
        assertThatThrownBy(() -> billing.requestStaff(a.cashier(), openBill.id(), 2000L, "Unauthorized"))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);

        // Manager applies discount with audited reason and finalizes bill
        var requested = billing.requestStaff(a.manager(), openBill.id(), 2000L, "Birthday courtesy");
        assertThat(requested.status()).isEqualTo("PAYMENT_REQUESTED");
        assertThat(requested.totals().discountPaise()).isEqualTo(2000L);
        assertThat(requested.totals().totalPaise()).isEqualTo(40000L);
        assertThat(requested.discountReason()).isEqualTo("Birthday courtesy");

        // Bill request must NOT close session
        String sessionStatus = db.queryForObject("SELECT status FROM table_session WHERE id=?", String.class, a.guest().sessionId());
        assertThat(sessionStatus).isEqualTo("PAYMENT_PENDING");

        // Waiter and Kitchen cannot record payments
        assertThatThrownBy(() -> billing.record(a.waiter(), openBill.id(), "waiter-key-01",
                new BillingDtos.Manual(BillingDtos.Method.CASH, 10000L, null)))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);
        assertThatThrownBy(() -> billing.record(a.kitchen(), openBill.id(), "kitchen-key-01",
                new BillingDtos.Manual(BillingDtos.Method.CASH, 10000L, null)))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);

        // Cross-tenant payment rejected (404)
        assertThatThrownBy(() -> billing.record(b.cashier(), openBill.id(), "cross-key-001",
                new BillingDtos.Manual(BillingDtos.Method.CASH, 10000L, null)))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.NOT_FOUND);

        // Overpayment rejected
        assertThatThrownBy(() -> billing.record(a.cashier(), openBill.id(), "overpay-key-01",
                new BillingDtos.Manual(BillingDtos.Method.CASH, 40001L, null)))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.CONFLICT);

        // Partial 1: Cash 15000
        var p1 = billing.record(a.cashier(), openBill.id(), "cash-part-0001",
                new BillingDtos.Manual(BillingDtos.Method.CASH, 15000L, "Drawer A"));
        assertThat(p1.bill().status()).isEqualTo("PAYMENT_REQUESTED");
        assertThat(p1.bill().paidPaise()).isEqualTo(15000L);
        assertThat(p1.bill().duePaise()).isEqualTo(25000L);
        assertThat(db.queryForObject("SELECT status FROM table_session WHERE id=?", String.class, a.guest().sessionId()))
                .isEqualTo("PAYMENT_PENDING");

        // Partial 2: UPI_QR 15000 + idempotent retry returns same payment
        var p2 = billing.record(a.cashier(), openBill.id(), "upi-part-00002",
                new BillingDtos.Manual(BillingDtos.Method.UPI_QR, 15000L, "UTR123456"));
        var p2Retry = billing.record(a.cashier(), openBill.id(), "upi-part-00002",
                new BillingDtos.Manual(BillingDtos.Method.UPI_QR, 15000L, "UTR123456"));
        assertThat(p2Retry.payment().id()).isEqualTo(p2.payment().id());
        assertThat(p2.payment().method()).isEqualTo("UPI_QR");
        assertThat(p2.bill().paidPaise()).isEqualTo(30000L);
        assertThat(p2.bill().duePaise()).isEqualTo(10000L);

        // Conflicting reuse of idempotency key rejected
        assertThatThrownBy(() -> billing.record(a.cashier(), openBill.id(), "upi-part-00002",
                new BillingDtos.Manual(BillingDtos.Method.CARD, 15000L, null)))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.CONFLICT);

        // Final payment: Card 10000 -> Bill settled, invoice issued, session NEEDS_CLEANING
        var p3 = billing.record(a.cashier(), openBill.id(), "card-final-003",
                new BillingDtos.Manual(BillingDtos.Method.CARD, 10000L, "POS-7788"));
        assertThat(p3.bill().status()).isEqualTo("PAID");
        assertThat(p3.bill().invoiceNo()).startsWith("INV/");
        assertThat(p3.bill().paidPaise()).isEqualTo(40000L);
        assertThat(p3.bill().duePaise()).isZero();
        assertThat(p3.bill().receiptUrl()).isNotBlank();
        assertThat(db.queryForObject("SELECT status FROM table_session WHERE id=?", String.class, a.guest().sessionId()))
                .isEqualTo("NEEDS_CLEANING");

        // Receipt JSON & PDF work
        String token = p3.bill().receiptUrl().substring(p3.bill().receiptUrl().lastIndexOf('/') + 1);
        var receipt = billing.receipt(token);
        assertThat(receipt.restaurantName()).isEqualTo("Tenant A Bistro");
        assertThat(receipt.invoiceNo()).isEqualTo(p3.bill().invoiceNo());
        assertThat(receipt.totals().discountPaise()).isEqualTo(2000L);
        assertThat(receipt.totals().totalPaise()).isEqualTo(40000L);
        byte[] pdfBytes = receiptPdf.render(receipt);
        assertThat(pdfBytes.length).isGreaterThan(500);
        assertThat(new String(pdfBytes, 0, 4)).isEqualTo("%PDF");

        // Refund authorization: Cashier, Waiter, Kitchen cannot refund
        assertThatThrownBy(() -> refunds.request(a.cashier(), p1.payment().id(), 5000L, "Cashier attempt", "ref-cashier-001"))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);
        assertThatThrownBy(() -> refunds.request(a.waiter(), p1.payment().id(), 5000L, "Waiter attempt", "ref-waiter-0001"))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.FORBIDDEN);

        // Cross-tenant refund rejected
        assertThatThrownBy(() -> refunds.request(b.owner(), p1.payment().id(), 5000L, "Cross tenant", "ref-cross-00001"))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.NOT_FOUND);

        // Refund exceeding captured amount rejected
        assertThatThrownBy(() -> refunds.request(a.owner(), p1.payment().id(), 15001L, "Too much", "ref-over-000001"))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.CONFLICT);

        // Missing reason rejected
        assertThatThrownBy(() -> refunds.request(a.owner(), p1.payment().id(), 5000L, "   ", "ref-noreason-01"))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.BAD_REQUEST);

        // Partial manual cash refund succeeds and records settled_at timestamp
        UUID refId = refunds.request(a.owner(), p1.payment().id(), 5000L, "Partial item issue", "ref-ok-00000001");
        UUID refRetry = refunds.request(a.owner(), p1.payment().id(), 5000L, "Partial item issue", "ref-ok-00000001");
        assertThat(refRetry).isEqualTo(refId);
        var refRow = db.queryForMap("SELECT status, settled_at FROM payment_refund WHERE id=?", refId);
        assertThat(refRow.get("status")).isEqualTo("SUCCEEDED");
        assertThat(refRow.get("settled_at")).isNotNull();

        // Original payment record preserved; remaining refundable is 10000
        assertThat(db.queryForObject("SELECT status FROM payment WHERE id=?", String.class, p1.payment().id())).isEqualTo("SUCCEEDED");
        assertThatThrownBy(() -> refunds.request(a.owner(), p1.payment().id(), 10001L, "Exceeds remaining", "ref-rem-0000001"))
                .isInstanceOf(AppException.class)
                .extracting("status").isEqualTo(HttpStatus.CONFLICT);

        // Dashboard reconciles O.1 definitions strictly: gross 40000, refunded 5000, collected 35000
        var dash = dashboards.summary(a.owner(), null, null);
        assertThat(dash.grossCapturedPaise()).isEqualTo(40000L);
        assertThat(dash.refundedPaise()).isEqualTo(5000L);
        assertThat(dash.collectedPaise()).isEqualTo(35000L);
        assertThat(dash.paidInvoiceGrossPaise()).isEqualTo(40000L);

        // HTTP security checks: Cashier denied admin endpoints; Kitchen denied bills
        String cashierToken = auth.login(a.cashierEmail(), "O5-Test-Password-123!").accessToken();
        String waiterToken = auth.login(a.waiterEmail(), "O5-Test-Password-123!").accessToken();
        String kitchenToken = auth.login(a.kitchenEmail(), "O5-Test-Password-123!").accessToken();
        var client = HttpClient.newHttpClient();
        assertThat(get(client, "/api/admin/refunds", cashierToken)).isEqualTo(403);
        assertThat(get(client, "/api/admin/dashboard/summary", cashierToken)).isEqualTo(403);
        assertThat(get(client, "/api/bills", cashierToken)).isEqualTo(200);
        assertThat(get(client, "/api/bills", waiterToken)).isEqualTo(200);
        assertThat(get(client, "/api/bills", kitchenToken)).isEqualTo(403);
    }

    private int get(HttpClient client, String path, String token) throws Exception {
        var req = HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .header("Authorization", "Bearer " + token)
                .GET().build();
        return client.send(req, HttpResponse.BodyHandlers.discarding()).statusCode();
    }
}
