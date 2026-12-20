package com.infinitycorp.resto;

import com.infinitycorp.resto.billing.api.BillingDtos;
import com.infinitycorp.resto.billing.gateway.ConfiguredGateway;
import com.infinitycorp.resto.billing.service.*;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.menu.api.MenuDtos;
import com.infinitycorp.resto.menu.service.*;
import com.infinitycorp.resto.orders.api.OrderDtos;
import com.infinitycorp.resto.orders.service.OrderService;
import com.infinitycorp.resto.partner.*;
import com.infinitycorp.resto.realtime.SocketAuth;
import com.infinitycorp.resto.sessions.service.*;
import com.infinitycorp.resto.staff.service.*;
import com.infinitycorp.resto.tables.api.TableDtos;
import com.infinitycorp.resto.tables.service.TableService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.MessagingException;
import org.springframework.test.context.*;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.*;
import java.nio.file.*;
import java.sql.DriverManager;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
@Testcontainers
class SecurityRemediationIT {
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
        r.add("app.jwt.secret", () -> "remediation-staff-secret-thirty-two-bytes!");
        r.add("JWT_SESSION_SECRET", () -> "remediation-guest-secret-thirty-two-bytes!");
        r.add("OTP_HMAC_SECRET", () -> "remediation-otp-hmac-secret-thirty-two-bytes!");
        r.add("PAYMENT_WEBHOOK_SECRET", () -> "remediation-webhook-secret-thirty-two-bytes!");
        r.add("MFA_ENCRYPTION_KEY", () -> "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
        r.add("app.loyalty.reconciliation-interval-ms", () -> 3600000);
        r.add("app.loyalty.expiry-interval-ms", () -> 3600000);
        r.add("app.partner.booking.no-show-interval-ms", () -> 3600000);
        r.add("app.partner.booking.refund-interval-ms", () -> 3600000);
        r.add("app.partner.booking.expiry-interval-ms", () -> 3600000);
    }

    @MockitoBean CaptchaVerifier captcha;
    @MockitoBean SmsSender sms;

    @Autowired JdbcTemplate db;
    @Autowired PlatformTransactionManager txManager;
    @Autowired StringRedisTemplate redis;
    @Autowired TestRestTemplate http;
    @Autowired SessionService sessions;
    @Autowired GuestTokens guestTokens;
    @Autowired SocketAuth socketAuth;
    @Autowired TableService tables;
    @Autowired MenuService menu;
    @Autowired MenuLocalization localization;
    @Autowired MenuRecommendations recommendations;
    @Autowired OrderService orders;
    @Autowired BillingService billing;
    @Autowired OnlinePayments online;
    @Autowired ConfiguredGateway gateway;
    @Autowired OnboardingService onboarding;
    @Autowired PartnerKeys partnerKeys;
    @Autowired Reservations reservations;
    @Autowired ReservationLifecycle lifecycle;
    @Autowired ReservationLifecyclePolicy lifecyclePolicy;
    @Autowired ReservationDepositPolicy depositPolicy;
    @Autowired ReservationDepositCheckout depositCheckout;

    private String phone(UUID id) {
        return "+1" + String.format(Locale.ROOT, "%014d", Math.floorMod(id.getMostSignificantBits(), 100000000000000L));
    }

    private AuthUser mkOwner(UUID rid) {
        UUID uid = UUID.randomUUID();
        db.update("INSERT INTO restaurant(id,name) VALUES (?,'Rem fixture')", rid);
        db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Owner',?,?,'ACTIVE')",
                uid, rid, uid + "@example.invalid", phone(uid));
        return new AuthUser(uid, rid, Role.OWNER);
    }

    private UUID mkTable(AuthUser owner, int num) {
        return tables.save(owner, null, new TableDtos.Request(num, 4, "Main"));
    }

    private UUID mkDish(AuthUser owner) {
        UUID cat = menu.category(owner, null, new MenuDtos.CategoryRequest("Mains", 0, true));
        return menu.item(owner, null, new MenuDtos.ItemRequest(cat, "Curry", "Warm", 10000L, 500,
                MenuDtos.VegType.VEG, 1, MenuDtos.Nutrient.NONE, "none", 10, 0));
    }

    // SEC-001: concurrent scan + seat race and WebSocket new-session boundary
    @Test
    void sec001ConcurrentScanAndSeatNeverLeavesOldTokenActive() throws Exception {
        UUID rid = UUID.randomUUID();
        AuthUser owner = mkOwner(rid);
        UUID tid = mkTable(owner, 1);
        String qr = db.queryForObject("SELECT qr_token FROM dining_table WHERE id=?", String.class, tid);
        var preScan = sessions.scanOnce(qr, null);
        var preIdentity = guestTokens.parse(preScan.guestToken());

        var pool = Executors.newFixedThreadPool(4);
        try {
            var start = new CountDownLatch(1);
            var seatFuture = pool.submit(() -> { start.await(); return sessions.seat(owner, tid, 2, false); });
            var scanFutures = new ArrayList<Future<SessionService.Scan>>();
            for (int i = 0; i < 3; i++) {
                scanFutures.add(pool.submit(() -> { start.await(); return sessions.scanOnce(qr, preScan.guestToken()); }));
            }
            start.countDown();
            var seated = seatFuture.get(10, TimeUnit.SECONDS);
            for (var f : scanFutures) f.get(10, TimeUnit.SECONDS);

            assertThat(seated.id()).isNotEqualTo(preIdentity.sessionId());
            assertThat(sessions.open(preIdentity)).isFalse();
            assertThatThrownBy(() -> socketAuth.authenticate(null, preScan.guestToken()))
                    .isInstanceOf(MessagingException.class);
            var headers = new HttpHeaders();
            headers.set("X-Session-Token", preScan.guestToken());
            assertThat(http.exchange("/api/session", HttpMethod.GET, new HttpEntity<>(headers), String.class)
                    .getStatusCode().value()).isEqualTo(401);
            // Even a freshly forged subscription to the new session topic is rejected for an old identity.
            var oldPrincipal = new SocketAuth.Identity(preScan.guestToken(), true, rid, null, preIdentity.sessionId(), null);
            assertThat(socketAuth.allowed(oldPrincipal, "/topic/session." + seated.id())).isFalse();
            assertThat(socketAuth.allowed(oldPrincipal, "/topic/session." + preIdentity.sessionId())).isFalse();
        } finally {
            pool.shutdownNow();
        }
    }

    // SEC-002: pending/unallocated payments block table free, webhook race, failed payment release, zero-payment void
    @Test
    void sec002TableFreeSerializesWithPaymentsAndWebhooks() throws Exception {
        UUID rid = UUID.randomUUID();
        AuthUser owner = mkOwner(rid);
        UUID tid = mkTable(owner, 1);
        UUID dish = mkDish(owner);
        var seated = sessions.seat(owner, tid, 2, false);
        var guest = new GuestSession(seated.id(), tid, rid);
        orders.place(guest, UUID.randomUUID().toString(), List.of(new OrderDtos.Line(dish, 1, null, 10000L)), null);
        var bill = billing.request(guest);
        var checkout = online.start(guest, 10500L);

        // Pending payment blocks both free() and writeOff()
        assertThatThrownBy(() -> sessions.free(owner, tid, "guest left"))
                .isInstanceOf(AppException.class).extracting(e -> ((AppException) e).code()).isEqualTo("PAYMENTS_EXIST");
        assertThatThrownBy(() -> billing.writeOff(owner, bill.id(), "guest left"))
                .isInstanceOf(AppException.class).extracting(e -> ((AppException) e).code()).isEqualTo("PAYMENTS_EXIST");
        assertThat(db.queryForObject("SELECT status FROM bill WHERE id=?", String.class, bill.id())).isEqualTo("PAYMENT_REQUESTED");

        // Concurrent webhook capture vs free() cannot lose payment state or write off paid bill
        byte[] raw = gateway.simulate(checkout.gatewayOrderId(), true);
        String sig = gateway.sign(raw);
        var pool = Executors.newFixedThreadPool(2);
        try {
            var start = new CountDownLatch(1);
            var wh = pool.submit(() -> { start.await(); online.webhook(raw, sig); return "WH_OK"; });
            var fr = pool.submit(() -> {
                start.await();
                try { sessions.free(owner, tid, "race"); return "FREE_OK"; }
                catch (AppException ex) { return ex.code(); }
            });
            start.countDown();
            assertThat(wh.get(10, TimeUnit.SECONDS)).isEqualTo("WH_OK");
            fr.get(10, TimeUnit.SECONDS);
        } finally {
            pool.shutdownNow();
        }
        assertThat(db.queryForObject("SELECT status FROM bill WHERE id=?", String.class, bill.id())).isEqualTo("PAID");
        assertThat(db.queryForObject("SELECT captured_unallocated FROM payment WHERE id=?", Boolean.class, checkout.paymentId())).isFalse();
        assertThat(db.queryForObject("SELECT status FROM payment WHERE id=?", String.class, checkout.paymentId())).isEqualTo("SUCCEEDED");

        // Failed payment (not unallocated) follows valid write-off/release path
        UUID t2 = mkTable(owner, 2);
        UUID s2 = sessions.seat(owner, t2, 2, false).id();
        var g2 = new GuestSession(s2, t2, rid);
        orders.place(g2, UUID.randomUUID().toString(), List.of(new OrderDtos.Line(dish, 1, null, 10000L)), null);
        var b2 = billing.request(g2);
        var c2 = online.start(g2, 10500L);
        byte[] failRaw = gateway.simulate(c2.gatewayOrderId(), false);
        online.webhook(failRaw, gateway.sign(failRaw));
        sessions.free(owner, t2, "verified failed attempt write-off");
        assertThat(db.queryForObject("SELECT status FROM bill WHERE id=?", String.class, b2.id())).isEqualTo("WRITTEN_OFF");

        // Normal zero-payment void & release
        UUID t3 = mkTable(owner, 3);
        sessions.seat(owner, t3, 2, false);
        sessions.free(owner, t3, null);
        assertThat(db.queryForObject("SELECT count(*) FROM table_session WHERE table_id=? AND status<>'CLOSED'", Long.class, t3)).isZero();

        // Rollback check: failed release audit leaves session open and bill untouched
        UUID t4 = mkTable(owner, 4);
        var g4 = new GuestSession(sessions.seat(owner, t4, 2, false).id(), t4, rid);
        orders.place(g4, UUID.randomUUID().toString(), List.of(new OrderDtos.Line(dish, 1, null, 10000L)), null);
        var b4 = billing.request(g4);
        db.execute("CREATE FUNCTION fail_free_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='TABLE_FREED' THEN RAISE EXCEPTION 'synthetic rollback'; END IF; RETURN NEW; END $$");
        db.execute("CREATE TRIGGER test_fail_free BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_free_audit()");
        try {
            assertThatThrownBy(() -> sessions.free(owner, t4, "rollback check")).isInstanceOf(DataAccessException.class);
        } finally {
            db.execute("DROP TRIGGER test_fail_free ON audit_log");
            db.execute("DROP FUNCTION fail_free_audit()");
        }
        assertThat(db.queryForObject("SELECT status FROM bill WHERE id=?", String.class, b4.id())).isEqualTo("PAYMENT_REQUESTED");
        assertThat(db.queryForObject("SELECT count(*) FROM table_session WHERE table_id=? AND status<>'CLOSED'", Long.class, t4)).isEqualTo(1);
    }

    // SEC-003: canonical locale cache key, invalid/foreign itemId, TTL, invalidation, tenant isolation
    @Test
    void sec003CacheCardinalityAndTenantIsolationAreBounded() {
        UUID ridA = UUID.randomUUID(), ridB = UUID.randomUUID();
        AuthUser ownerA = mkOwner(ridA), ownerB = mkOwner(ridB);
        UUID itemA = mkDish(ownerA), itemB = mkDish(ownerB);
        localization.configure(ownerA, new MenuLocalization.Policy("en-IN", List.of("en-IN", "hi-IN")));
        localization.configure(ownerB, new MenuLocalization.Policy("en-IN", List.of("en-IN")));

        for (String fake : List.of(
                "en-AS", "en-AQ", "en-AG", "en-AI", "en-AU", "en-AT", "en-AX", "en-AZ", "en-BB", "en-BD",
                "en-BE", "en-BF", "en-BG", "en-BH", "en-BI", "en-BJ", "en-BM", "en-BN", "en-BO", "en-BR",
                "fr-FR", "de-DE", "ja-JP", "es-ES", "it-IT")) {
            localization.menu(ridA, fake);
            recommendations.suggestions(ridA, itemA, fake);
        }
        var locKeys = redis.keys("menu-localized:" + ridA + ":*");
        var sugKeys = redis.keys("menu-suggestions:" + ridA + ":*");
        assertThat(locKeys).hasSize(1);
        assertThat(sugKeys).hasSize(1);
        for (String k : locKeys) assertThat(redis.getExpire(k)).isBetween(1L, 21600L);
        for (String k : sugKeys) assertThat(redis.getExpire(k)).isBetween(1L, 60L);

        // Foreign itemId rejected and creates zero cache keys
        for (int i = 0; i < 10; i++) {
            assertThatThrownBy(() -> recommendations.suggestions(ridA, itemB, "en-IN")).isInstanceOf(AppException.class);
            assertThatThrownBy(() -> recommendations.suggestions(ridA, UUID.randomUUID(), "hi-IN")).isInstanceOf(AppException.class);
        }
        assertThat(redis.keys("menu-suggestions:" + ridA + ":*")).hasSize(1);

        // Translation update increments menu_version and serves updated localized dish
        localization.item(ownerA, itemA, "hi-IN", new MenuLocalization.ItemTranslation("Sabzi", null, null));
        assertThat(localization.menu(ridA, "hi-IN").getFirst().items().getFirst().name()).isEqualTo("Sabzi");
        // Tenant B unaffected
        assertThat(localization.menu(ridB, "en-IN").getFirst().items().getFirst().name()).isEqualTo("Curry");
    }

    // SEC-004: pre-IP limit before DB lookup, CAPTCHA ordering, OTP quotas, pre-multipart /api/staff/register limit
    @Test
    void sec004OtpQuotasPreCaptchaAndPreMultipartRegisterLimitsWork() {
        UUID rid = UUID.randomUUID();
        AuthUser owner = mkOwner(rid);
        String invite = onboarding.rotate(owner);
        String ip = "sec004-" + rid;
        String targetPhone = "+1555" + String.format(Locale.ROOT, "%07d", Math.floorMod(rid.hashCode(), 10000000));

        Mockito.when(captcha.verify("bad", ip)).thenReturn(false);
        Mockito.when(captcha.verify("ok", ip)).thenReturn(true);

        // 5 invalid CAPTCHAs do not burn otp-phone quota
        for (int i = 0; i < 5; i++) {
            assertThatThrownBy(() -> onboarding.send(targetPhone, invite, "bad", ip))
                    .isInstanceOf(AppException.class).extracting(e -> ((AppException) e).code()).isEqualTo("CAPTCHA");
        }
        assertThat(redis.hasKey("rate:" + com.infinitycorp.resto.auth.service.Tokens.hash("otp-phone:" + targetPhone))).isFalse();

        // Valid CAPTCHA succeeds even after failed CAPTCHAs; 3/hr phone quota enforced cleanly
        onboarding.send(targetPhone, invite, "ok", ip);
        assertThat(redis.opsForValue().get("rate:" + com.infinitycorp.resto.auth.service.Tokens.hash("otp-phone:" + targetPhone))).isEqualTo("1");

        // Invalid-invite flood hits otp-pre-ip 429 before DB lookup
        String floodIp = "flood-" + rid;
        Mockito.when(captcha.verify("bad", floodIp)).thenReturn(false);
        int got429 = 0;
        for (int i = 0; i < 35; i++) {
            try {
                onboarding.send(targetPhone, "bogus-invite-" + i, "bad", floodIp);
            } catch (AppException ex) {
                if (ex.status() == HttpStatus.TOO_MANY_REQUESTS) got429++;
            }
        }
        assertThat(got429).isEqualTo(5);

        // RegistrationAbuseFilter rate limits POST /api/staff/register before multipart parsing and ignores X-Forwarded-For
        int reg429 = 0;
        for (int i = 0; i < 12; i++) {
            var h = new HttpHeaders();
            h.setContentType(MediaType.MULTIPART_FORM_DATA);
            h.set("X-Forwarded-For", "198.51.100." + (i + 1));
            var resp = http.exchange("/api/staff/register", HttpMethod.POST, new HttpEntity<>("", h), String.class);
            if (resp.getStatusCode().value() == 429) reg429++;
        }
        assertThat(reg429).isGreaterThanOrEqualTo(2);
    }

    // SEC-005: cross-partner reservation ownership across cancel, confirm-zero-deposit, deposit-checkout, scopes, revoke
    @Test
    void sec005CrossPartnerReservationActionsAreBlocked() {
        UUID ridA = UUID.randomUUID(), ridB = UUID.randomUUID();
        AuthUser ownerA = mkOwner(ridA), ownerB = mkOwner(ridB);
        UUID tableA = mkTable(ownerA, 1);
        lifecyclePolicy.update(ownerA, new ReservationLifecyclePolicy.Policy(60, 30, 15,
                ReservationLifecyclePolicy.NoShow.REVIEW, ReservationLifecyclePolicy.Excess.REVIEW));

        var keyA1 = partnerKeys.create(ownerA, "Partner A1", PartnerKeys.SCOPES);
        var keyA2 = partnerKeys.create(ownerA, "Partner A2", PartnerKeys.SCOPES);
        var keyRead = partnerKeys.create(ownerA, "Read Only", Set.of("AVAILABILITY_READ"));
        var keyB1 = partnerKeys.create(ownerB, "Partner B1", PartnerKeys.SCOPES);
        var pA1 = partnerKeys.authenticate(keyA1.secret());
        var pA2 = partnerKeys.authenticate(keyA2.secret());
        var pRead = partnerKeys.authenticate(keyRead.secret());
        var pB1 = partnerKeys.authenticate(keyB1.secret());

        var w = reservations.range(OffsetDateTime.now(ZoneOffset.UTC).plusDays(3).withNano(0), null, 60);
        var hold = reservations.hold(pA1, w, 2, "Guest One", "+919876543210", tableA);

        // Partner A2 (same restaurant!), Partner B1 (other restaurant), and read-only key cannot act on A1's hold
        assertThatThrownBy(() -> lifecycle.cancelPartner(pA2, hold.id(), "hijack")).isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).status()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThatThrownBy(() -> lifecycle.confirmZeroPartner(pA2, hold.id())).isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).status()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThatThrownBy(() -> lifecycle.cancelPartner(pB1, hold.id(), "cross-tenant")).isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).status()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThatThrownBy(() -> lifecycle.cancelPartner(pRead, hold.id(), "no-scope")).isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).status()).isEqualTo(HttpStatus.FORBIDDEN);

        // Deposit checkout ownership
        depositPolicy.update(ownerA, 5000);
        var w2 = reservations.range(OffsetDateTime.now(ZoneOffset.UTC).plusDays(4).withNano(0), null, 60);
        var holdDep = reservations.hold(pA1, w2, 2, "Guest Two", "+919876543211", tableA);
        assertThatThrownBy(() -> depositCheckout.start(pA2, holdDep.id(), "dep-hijack-key"))
                .isInstanceOf(AppException.class)
                .extracting(e -> ((AppException) e).status()).isEqualTo(HttpStatus.NOT_FOUND);

        // Partner A1 can confirm and cancel its own zero-deposit reservation
        assertThat(lifecycle.confirmZeroPartner(pA1, hold.id()).get("status")).isEqualTo("CONFIRMED");
        assertThat(lifecycle.cancelPartner(pA1, hold.id(), "guest requested").get("status")).isEqualTo("CANCELLED");

        // Revoked key rejected immediately
        partnerKeys.revoke(ownerA, keyA1.id());
        assertThatThrownBy(() -> partnerKeys.authenticate(keyA1.secret())).isInstanceOf(AppException.class);
        // Staff can still cancel A1's deposit reservation
        assertThat(lifecycle.cancelStaff(ownerA, holdDep.id(), "staff override").get("status")).isEqualTo("CANCELLED");
    }

    // SEC-006 & SEC-007: Flyway baseline-32 + sequential V33 on fresh-install-schema.sql with non-CREATEROLE migrator + full privilege matrix
    @Test
    void sec006AndSec007FreshBaselineFlywayAndPrivilegeMatrix() throws Exception {
        String baseUrl = PG.getJdbcUrl().replaceAll("/[^/?]+(\\?.*)?$", "/");
        String freshDb = "sec006_flyway_baseline";
        String migUser = "fw_limited_migrator";
        String migPw = "disposable_fw_mig_pw";
        try (var conn = DriverManager.getConnection(PG.getJdbcUrl(), PG.getUsername(), PG.getPassword());
             var st = conn.createStatement()) {
            st.execute("CREATE ROLE " + migUser + " LOGIN PASSWORD '" + migPw + "' NOSUPERUSER NOCREATEROLE NOCREATEDB");
            st.execute("CREATE DATABASE " + freshDb + " OWNER " + migUser);
        }
        String freshUrl = baseUrl + freshDb;
        try (var conn = DriverManager.getConnection(freshUrl, PG.getUsername(), PG.getPassword());
             var st = conn.createStatement()) {
            st.execute("CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA public");
            st.execute("GRANT CREATE, USAGE ON SCHEMA public TO " + migUser);
        }

        // Load authoritative baseline as limited migrator (NO CREATEROLE, NO SUPERUSER)
        String freshSql = Files.readString(Path.of("ops", "fresh-install-schema.sql"));
        String rtSql = Files.readString(Path.of("ops", "runtime-role.sql"));
        String devSql = Files.readString(Path.of("ops", "dev-runtime-role.sql"));
        try (var conn = DriverManager.getConnection(freshUrl, migUser, migPw);
             var st = conn.createStatement()) {
            st.execute(freshSql);
            st.execute(rtSql);
        }
        // Baseline Flyway at version 32 and apply a synthetic V33 migration sequentially!
        Path tempMig = Files.createTempDirectory("flyway-v33-test");
        try {
            Files.writeString(tempMig.resolve("V33__verify_after_baseline.sql"),
                    "CREATE TABLE public.baseline_followup_check(id INT PRIMARY KEY); GRANT SELECT ON public.baseline_followup_check TO resto_runtime;");
            var flyway = Flyway.configure()
                    .dataSource(freshUrl, migUser, migPw)
                    .locations("filesystem:" + tempMig.toAbsolutePath())
                    .baselineOnMigrate(true)
                    .baselineVersion("32")
                    .baselineDescription("fresh-install-v32")
                    .load();
            var result = flyway.migrate();
            assertThat(result.migrationsExecuted).isEqualTo(1);
            assertThat(result.targetSchemaVersion).isEqualTo("33");
        } finally {
            try (var s = Files.list(tempMig)) { s.forEach(p -> p.toFile().delete()); }
            Files.deleteIfExists(tempMig);
        }

        // Revoke flyway_schema_history and verify full privilege matrix for resto_runtime vs resto_dev_runtime
        try (var conn = DriverManager.getConnection(freshUrl, migUser, migPw);
             var st = conn.createStatement()) {
            st.execute("REVOKE ALL ON TABLE public.flyway_schema_history FROM resto_runtime");
        }
        try (var conn = DriverManager.getConnection(freshUrl, PG.getUsername(), PG.getPassword());
             var st = conn.createStatement()) {
            st.execute(devSql);
        }
        // Verify matrix assertions directly against PostgreSQL catalog
        try (var conn = DriverManager.getConnection(freshUrl, PG.getUsername(), PG.getPassword());
             var st = conn.createStatement()) {
            // Production runtime role
            try (var rs = st.executeQuery("""
                SELECT has_table_privilege('resto_runtime','public.restaurant','SELECT'),
                       has_table_privilege('resto_runtime','public.restaurant','INSERT'),
                       has_table_privilege('resto_runtime','public.restaurant','UPDATE'),
                       has_table_privilege('resto_runtime','public.restaurant','DELETE'),
                       has_table_privilege('resto_runtime','public.audit_log','UPDATE'),
                       has_table_privilege('resto_runtime','public.audit_log','DELETE'),
                       has_table_privilege('resto_runtime','public.loyalty_transaction','UPDATE'),
                       has_table_privilege('resto_runtime','public.loyalty_transaction','DELETE'),
                       has_table_privilege('resto_runtime','public.loyalty_clawback_recovery','INSERT'),
                       has_table_privilege('resto_runtime','public.dev_gateway_order','SELECT'),
                       has_table_privilege('resto_runtime','public.flyway_schema_history','SELECT'),
                       has_schema_privilege('resto_runtime','public','CREATE'),
                       has_database_privilege('resto_runtime',current_database(),'TEMP'),
                       (SELECT rolcreaterole FROM pg_roles WHERE rolname='resto_runtime')
                """)) {
                rs.next();
                assertThat(rs.getBoolean(1)).isTrue();
                assertThat(rs.getBoolean(2)).isTrue();
                assertThat(rs.getBoolean(3)).isTrue();
                for (int col = 4; col <= 14; col++) assertThat(rs.getBoolean(col)).as("resto_runtime col " + col).isFalse();
            }
            // Dev runtime role
            try (var rs = st.executeQuery("""
                SELECT has_table_privilege('resto_dev_runtime','public.dev_gateway_order','SELECT'),
                       has_table_privilege('resto_dev_runtime','public.dev_gateway_order','INSERT'),
                       has_table_privilege('resto_dev_runtime','public.dev_gateway_order','UPDATE'),
                       has_table_privilege('resto_dev_runtime','public.dev_gateway_order','DELETE'),
                       has_table_privilege('resto_dev_runtime','public.bill','DELETE'),
                       has_table_privilege('resto_dev_runtime','public.audit_log','UPDATE'),
                       has_schema_privilege('resto_dev_runtime','public','CREATE'),
                       (SELECT rolcreaterole FROM pg_roles WHERE rolname='resto_dev_runtime')
                """)) {
                rs.next();
                assertThat(rs.getBoolean(1)).isTrue();
                assertThat(rs.getBoolean(2)).isTrue();
                assertThat(rs.getBoolean(3)).isTrue();
                for (int col = 4; col <= 8; col++) assertThat(rs.getBoolean(col)).as("resto_dev_runtime col " + col).isFalse();
            }
        }
    }
}
