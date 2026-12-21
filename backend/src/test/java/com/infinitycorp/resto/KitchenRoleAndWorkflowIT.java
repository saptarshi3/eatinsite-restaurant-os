package com.infinitycorp.resto;

import com.infinitycorp.resto.auth.service.AuthService;
import com.infinitycorp.resto.common.Role;
import com.infinitycorp.resto.orders.service.KitchenService;
import com.infinitycorp.resto.realtime.SocketAuth;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
@Testcontainers
class KitchenRoleAndWorkflowIT {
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
        r.add("app.jwt.secret", () -> "o3-test-staff-secret-thirty-two-bytes-1234");
        r.add("JWT_SESSION_SECRET", () -> "o3-test-session-secret-thirty-two-bytes-12");
        r.add("OTP_HMAC_SECRET", () -> "o3-test-otp-secret-thirty-two-bytes-12345");
        r.add("MFA_ENCRYPTION_KEY", () -> "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
        r.add("app.partner.booking.no-show-interval-ms", () -> 3600000);
        r.add("app.partner.booking.refund-interval-ms", () -> 3600000);
        r.add("app.partner.booking.expiry-interval-ms", () -> 3600000);
    }

    @Autowired TestRestTemplate http;
    @Autowired JdbcTemplate db;
    @Autowired PasswordEncoder passwords;
    @Autowired AuthService auth;
    @Autowired SocketAuth socketAuth;

    private record SeededUser(UUID id, String token) {}

    private SeededUser seedUser(UUID rid, String role, String email, String phone) {
        UUID uid = UUID.randomUUID();
        String pass = "O3Pass!" + uid.toString().substring(0, 8);
        db.update(
            "INSERT INTO app_user(id, restaurant_id, role, full_name, email, phone, password_hash, status, shift_managed) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', false)",
            uid, rid, role, role + " User", email, phone, passwords.encode(pass)
        );
        return new SeededUser(uid, auth.login(email, pass, null).accessToken());
    }

    private HttpHeaders bearer(String token) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(token);
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    private HttpHeaders idempBearer(String token) {
        HttpHeaders h = bearer(token);
        h.set("Idempotency-Key", UUID.randomUUID().toString());
        return h;
    }

    @Test
    void kitchenRoleAuthorizationWorkflowTimestampsDataMinimizationAndRealtimeScoping() {
        UUID ridA = UUID.randomUUID();
        UUID ridB = UUID.randomUUID();
        db.update("INSERT INTO restaurant(id, name, timezone) VALUES (?, 'Kitchen Tenant A', 'Asia/Kolkata')", ridA);
        db.update("INSERT INTO restaurant(id, name, timezone) VALUES (?, 'Kitchen Tenant B', 'Asia/Kolkata')", ridB);

        var ownerA = seedUser(ridA, "OWNER", "ownA+" + ridA + "@test.local", "+919200000001");
        var mgrA = seedUser(ridA, "MANAGER", "mgrA+" + ridA + "@test.local", "+919200000002");
        var kitchenA = seedUser(ridA, "KITCHEN", "kitA+" + ridA + "@test.local", "+919200000003");
        var waiterA = seedUser(ridA, "WAITER", "wtrA+" + ridA + "@test.local", "+919200000004");
        var cashierA = seedUser(ridA, "CASHIER", "cshA+" + ridA + "@test.local", "+919200000005");
        var kitchenB = seedUser(ridB, "KITCHEN", "kitB+" + ridB + "@test.local", "+919200000006");

        // 1. /api/auth/me exposes KITCHEN role
        var me = http.exchange("/api/auth/me", HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())),
            new ParameterizedTypeReference<Map<String, Object>>() {});
        assertThat(me.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(me.getBody().get("role")).isEqualTo("KITCHEN");

        // 2. Role invitation matrix: OWNER & MANAGER can invite KITCHEN; MANAGER cannot invite MANAGER
        var mgrInviteKitchen = http.exchange("/api/admin/staff/invite", HttpMethod.POST,
            new HttpEntity<>(Map.of(
                "fullName", "Invited Chef",
                "email", "chef+" + ridA + "@test.local",
                "phone", "+919200000099",
                "role", "KITCHEN"
            ), bearer(mgrA.token())), String.class);
        // SMTP isn't configured in test so either 200 (created) or 503 (delivery unavailable) — never 403
        assertThat(mgrInviteKitchen.getStatusCode()).isNotEqualTo(HttpStatus.FORBIDDEN);

        var mgrInviteMgr = http.exchange("/api/admin/staff/invite", HttpMethod.POST,
            new HttpEntity<>(Map.of(
                "fullName", "Bad Escalation",
                "email", "bad+" + ridA + "@test.local",
                "phone", "+919200000098",
                "role", "MANAGER"
            ), bearer(mgrA.token())), String.class);
        assertThat(mgrInviteMgr.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        // 3. Least-privilege API denials for KITCHEN
        for (String forbiddenPath : List.of(
            "/api/bills",
            "/api/orders",
            "/api/tables",
            "/api/reservations",
            "/api/admin/staff",
            "/api/admin/dashboard/summary",
            "/api/admin/crm/overview"
        )) {
            var res = http.exchange(forbiddenPath, HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())), String.class);
            assertThat(res.getStatusCode()).as("KITCHEN must be forbidden from %s", forbiddenPath).isEqualTo(HttpStatus.FORBIDDEN);
        }

        // WAITER and CASHIER denied Kitchen APIs
        assertThat(http.exchange("/api/kitchen/orders", HttpMethod.GET, new HttpEntity<>(bearer(waiterA.token())), String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(http.exchange("/api/kitchen/metrics", HttpMethod.GET, new HttpEntity<>(bearer(cashierA.token())), String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        // 4. WebSocket SocketAuth scoping for KITCHEN
        var identity = socketAuth.authenticate("Bearer " + kitchenA.token(), null);
        assertThat(identity.role()).isEqualTo(Role.KITCHEN);
        assertThat(socketAuth.allowed(identity, "/topic/restaurant." + ridA + ".orders")).isTrue();
        assertThat(socketAuth.allowed(identity, "/topic/restaurant." + ridA + ".tables")).isFalse();
        assertThat(socketAuth.allowed(identity, "/topic/restaurant." + ridA + ".menu")).isFalse();
        assertThat(socketAuth.allowed(identity, "/topic/restaurant." + ridA + ".reservations")).isFalse();
        assertThat(socketAuth.allowed(identity, "/topic/restaurant." + ridA + ".admin")).isFalse();
        assertThat(socketAuth.allowed(identity, "/topic/restaurant." + ridA + ".alerts")).isFalse();
        assertThat(socketAuth.allowed(identity, "/topic/restaurant." + ridB + ".orders")).isFalse();

        // 5. Seed table, menu items, and place a 2-item order
        UUID tableId = http.exchange("/api/admin/tables", HttpMethod.POST,
            new HttpEntity<>(Map.of("number", 1, "capacity", 4, "section", "Main"), bearer(ownerA.token())),
            new ParameterizedTypeReference<Map<String, UUID>>() {}).getBody().get("id");
        UUID catId = http.exchange("/api/admin/menu-categories", HttpMethod.POST,
            new HttpEntity<>(Map.of("name", "Mains", "sortOrder", 1, "active", true), bearer(ownerA.token())),
            new ParameterizedTypeReference<Map<String, UUID>>() {}).getBody().get("id");
        UUID dish1 = http.exchange("/api/admin/menu-items", HttpMethod.POST,
            new HttpEntity<>(Map.of("categoryId", catId, "name", "Paneer Tikka", "pricePaise", 35000, "taxRateBp", 500, "vegType", "VEG", "spiceLevel", 1, "mainNutrient", "PROTEIN", "prepMinutes", 15, "sortOrder", 1), bearer(ownerA.token())),
            new ParameterizedTypeReference<Map<String, UUID>>() {}).getBody().get("id");
        UUID dish2 = http.exchange("/api/admin/menu-items", HttpMethod.POST,
            new HttpEntity<>(Map.of("categoryId", catId, "name", "Garlic Naan", "pricePaise", 8000, "taxRateBp", 500, "vegType", "VEG", "spiceLevel", 0, "mainNutrient", "CARBS", "prepMinutes", 10, "sortOrder", 2), bearer(ownerA.token())),
            new ParameterizedTypeReference<Map<String, UUID>>() {}).getBody().get("id");

        var placed = http.exchange("/api/tables/" + tableId + "/orders", HttpMethod.POST,
            new HttpEntity<>(Map.of("items", List.of(
                Map.of("menuItemId", dish1, "qty", 2, "notes", "No peanuts allergy"),
                Map.of("menuItemId", dish2, "qty", 3, "notes", "Extra crisp")
            )), idempBearer(ownerA.token())),
            new ParameterizedTypeReference<Map<String, Object>>() {});
        assertThat(placed.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        // 6. Kitchen queue data minimization — ZERO pricing fields
        var rawQueue = http.exchange("/api/kitchen/orders", HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())), String.class);
        assertThat(rawQueue.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(rawQueue.getBody())
            .doesNotContain("unitPricePaise")
            .doesNotContain("taxRateBp")
            .doesNotContain("subtotalPaise")
            .doesNotContain("totalPaise")
            .contains("No peanuts allergy");

        var queue = http.exchange("/api/kitchen/orders", HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())),
            new ParameterizedTypeReference<List<KitchenService.KitchenOrder>>() {}).getBody();
        assertThat(queue).hasSize(1);
        var order = queue.getFirst();
        assertThat(order.totalItems()).isEqualTo(2);
        assertThat(order.readyItems()).isEqualTo(0);
        UUID item1 = order.items().get(0).id();
        UUID item2 = order.items().get(1).id();

        // Cross-tenant KITCHEN cannot see or mutate Tenant A orders
        var otherQueue = http.exchange("/api/kitchen/orders", HttpMethod.GET, new HttpEntity<>(bearer(kitchenB.token())),
            new ParameterizedTypeReference<List<KitchenService.KitchenOrder>>() {}).getBody();
        assertThat(otherQueue).isEmpty();
        var crossMutate = http.exchange("/api/kitchen/items/" + item1 + "/status", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("status", "ACCEPTED"), bearer(kitchenB.token())), String.class);
        assertThat(crossMutate.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);

        // 7. Item-level transitions, invalid jump 409, multi-item aggregation, timestamps
        var badJump = http.exchange("/api/kitchen/items/" + item1 + "/status", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("status", "READY"), bearer(kitchenA.token())), String.class);
        assertThat(badJump.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        // Accept item1 -> aggregate stays PLACED
        assertThat(http.exchange("/api/kitchen/items/" + item1 + "/status", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("status", "ACCEPTED"), bearer(kitchenA.token())), Void.class).getStatusCode()).isEqualTo(HttpStatus.OK);
        var afterI1Accept = http.exchange("/api/kitchen/orders", HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())),
            new ParameterizedTypeReference<List<KitchenService.KitchenOrder>>() {}).getBody().getFirst();
        assertThat(afterI1Accept.status()).isEqualTo("PLACED");

        // Advance item1 to PREPARING -> KITCHEN cannot cancel once cooking started (403)
        assertThat(http.exchange("/api/kitchen/items/" + item1 + "/status", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("status", "PREPARING"), bearer(kitchenA.token())), Void.class).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(http.exchange("/api/kitchen/items/" + item1 + "/cancel", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("reason", "Too late"), bearer(kitchenA.token())), String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        // Mark item1 READY -> KITCHEN cannot mark READY -> SERVED (403)
        assertThat(http.exchange("/api/kitchen/items/" + item1 + "/status", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("status", "READY"), bearer(kitchenA.token())), Void.class).getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(http.exchange("/api/kitchen/items/" + item1 + "/status", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("status", "SERVED"), bearer(kitchenA.token())), String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        // Verify genuine timestamps persisted on item1
        var afterReady = http.exchange("/api/kitchen/orders", HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())),
            new ParameterizedTypeReference<List<KitchenService.KitchenOrder>>() {}).getBody().getFirst();
        var i1 = afterReady.items().stream().filter(x -> x.id().equals(item1)).findFirst().orElseThrow();
        assertThat(i1.acceptedAt()).isNotNull();
        assertThat(i1.preparingAt()).isNotNull();
        assertThat(i1.readyAt()).isNotNull();
        assertThat(afterReady.readyItems()).isEqualTo(1);
        assertThat(afterReady.pendingItems()).isEqualTo(1);

        // KITCHEN can cancel item2 while still PLACED with a reason
        assertThat(http.exchange("/api/kitchen/items/" + item2 + "/cancel", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("reason", "Ingredient unavailable"), bearer(kitchenA.token())), Void.class).getStatusCode()).isEqualTo(HttpStatus.OK);

        // Aggregate becomes READY once remaining active item is READY
        var afterCancel = http.exchange("/api/kitchen/orders", HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())),
            new ParameterizedTypeReference<List<KitchenService.KitchenOrder>>() {}).getBody().getFirst();
        assertThat(afterCancel.status()).isEqualTo("READY");

        // Metrics reflect genuine averagePrepSeconds (>= 0)
        var metrics = http.exchange("/api/kitchen/metrics", HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())),
            KitchenService.KitchenMetrics.class).getBody();
        assertThat(metrics.readyOrders()).isEqualTo(1);
        assertThat(metrics.averagePrepSeconds()).isNotNull();

        // OWNER can mark READY -> SERVED
        assertThat(http.exchange("/api/kitchen/items/" + item1 + "/status", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("status", "SERVED"), bearer(ownerA.token())), Void.class).getStatusCode()).isEqualTo(HttpStatus.OK);

        // 8. Suspending KITCHEN staff immediately invalidates old JWT
        assertThat(http.exchange("/api/admin/staff/" + kitchenA.id() + "/suspend", HttpMethod.PATCH,
            new HttpEntity<>(bearer(ownerA.token())), Void.class).getStatusCode()).isEqualTo(HttpStatus.NO_CONTENT);
        assertThat(http.exchange("/api/kitchen/orders", HttpMethod.GET, new HttpEntity<>(bearer(kitchenA.token())), String.class).getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }
}
