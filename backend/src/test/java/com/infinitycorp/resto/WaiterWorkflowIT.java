package com.infinitycorp.resto;

import com.infinitycorp.resto.auth.service.AuthService;
import com.infinitycorp.resto.orders.api.OrderDtos;
import com.infinitycorp.resto.orders.service.KitchenService;
import com.infinitycorp.resto.tables.api.TableDtos;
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
class WaiterWorkflowIT {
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
        r.add("app.jwt.secret", () -> "o4-test-staff-secret-thirty-two-bytes-1234");
        r.add("JWT_SESSION_SECRET", () -> "o4-test-session-secret-thirty-two-bytes-12");
        r.add("OTP_HMAC_SECRET", () -> "o4-test-otp-secret-thirty-two-bytes-12345");
        r.add("MFA_ENCRYPTION_KEY", () -> "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
        r.add("app.partner.booking.no-show-interval-ms", () -> 3600000);
        r.add("app.partner.booking.refund-interval-ms", () -> 3600000);
        r.add("app.partner.booking.expiry-interval-ms", () -> 3600000);
    }

    @Autowired TestRestTemplate http;
    @Autowired JdbcTemplate db;
    @Autowired PasswordEncoder passwords;
    @Autowired AuthService auth;

    private record SeededUser(UUID id, String email, String phone, String token) {}

    private SeededUser seedUser(UUID rid, String role, String email, String phone) {
        UUID uid = UUID.randomUUID();
        String pass = "O4Pass!" + uid.toString().substring(0, 8);
        db.update(
            "INSERT INTO app_user(id, restaurant_id, role, full_name, email, phone, password_hash, status, shift_managed) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', false)",
            uid, rid, role, role + " User", email, phone, passwords.encode(pass)
        );
        return new SeededUser(uid, email, phone, auth.login(email, pass, null).accessToken());
    }

    private HttpHeaders bearer(String token) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(token);
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    private HttpHeaders idempBearer(String token, String key) {
        HttpHeaders h = bearer(token);
        h.set("Idempotency-Key", key);
        return h;
    }

    @Test
    void waiterOrderingKitchenIntegrationScopingAndBillingBoundaries() {
        UUID ridA = UUID.randomUUID();
        UUID ridB = UUID.randomUUID();
        db.update("INSERT INTO restaurant(id, name, timezone) VALUES (?, 'Waiter Tenant A', 'Asia/Kolkata')", ridA);
        db.update("INSERT INTO restaurant(id, name, timezone) VALUES (?, 'Waiter Tenant B', 'Asia/Kolkata')", ridB);

        var ownerA = seedUser(ridA, "OWNER", "ownA+" + ridA + "@test.local", "+919300000001");
        var waiterA = seedUser(ridA, "WAITER", "wtrA+" + ridA + "@test.local", "+919300000002");
        var waiterB = seedUser(ridA, "WAITER", "wtrB+" + ridA + "@test.local", "+919300000003");
        var kitchenA = seedUser(ridA, "KITCHEN", "kitA+" + ridA + "@test.local", "+919300000004");
        var ownerB = seedUser(ridB, "OWNER", "ownB+" + ridB + "@test.local", "+919300000005");

        // 1. /api/auth/me exposes real non-sensitive contact info for waiter
        var meRes = http.exchange("/api/auth/me", HttpMethod.GET,
            new HttpEntity<>(bearer(waiterA.token())),
            new ParameterizedTypeReference<Map<String, Object>>() {});
        assertThat(meRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(meRes.getBody()).containsEntry("email", waiterA.email());
        assertThat(meRes.getBody()).containsEntry("phone", waiterA.phone());
        assertThat(meRes.getBody()).containsEntry("status", "ACTIVE");
        assertThat(meRes.getBody()).doesNotContainKey("passwordHash");

        // 2. Seed tables and menu in Tenant A
        UUID table1 = UUID.randomUUID();
        UUID table2 = UUID.randomUUID();
        UUID tableB = UUID.randomUUID();
        db.update("INSERT INTO dining_table(id, restaurant_id, number, capacity, section, qr_token) VALUES (?, ?, 1, 4, 'Main', ?)",
            table1, ridA, "qr-w1-" + table1);
        db.update("INSERT INTO dining_table(id, restaurant_id, number, capacity, section, qr_token) VALUES (?, ?, 2, 6, 'Patio', ?)",
            table2, ridA, "qr-w2-" + table2);
        db.update("INSERT INTO dining_table(id, restaurant_id, number, capacity, section, qr_token) VALUES (?, ?, 1, 4, 'Main', ?)",
            tableB, ridB, "qr-wb-" + tableB);

        // Assign table1 -> waiterA, table2 -> waiterB
        db.update("INSERT INTO waiter_assignment(restaurant_id, table_id, waiter_id) VALUES (?, ?, ?)", ridA, table1, waiterA.id());
        db.update("INSERT INTO waiter_assignment(restaurant_id, table_id, waiter_id) VALUES (?, ?, ?)", ridA, table2, waiterB.id());

        UUID catId = UUID.randomUUID();
        UUID item1 = UUID.randomUUID();
        UUID item2 = UUID.randomUUID();
        db.update("INSERT INTO menu_category(id, restaurant_id, name, sort_order, is_active) VALUES (?, ?, 'Mains', 0, true)", catId, ridA);
        db.update("INSERT INTO menu_item(id, restaurant_id, category_id, name, description, price_paise, tax_rate_bp, veg_type, spice_level, main_nutrient, prep_minutes, is_available, sort_order) VALUES (?, ?, ?, 'Butter Paneer', 'Creamy', 32000, 500, 'VEG', 1, 'PROTEIN', 15, true, 0)",
            item1, ridA, catId);
        db.update("INSERT INTO menu_item(id, restaurant_id, category_id, name, description, price_paise, tax_rate_bp, veg_type, spice_level, main_nutrient, prep_minutes, is_available, sort_order) VALUES (?, ?, ?, 'Garlic Naan', 'Fresh', 8000, 500, 'VEG', 0, 'CARBS', 6, true, 1)",
            item2, ridA, catId);

        // 3. Table list scoping: waiterA sees ONLY table1
        var waiterATables = http.exchange("/api/tables", HttpMethod.GET,
            new HttpEntity<>(bearer(waiterA.token())),
            new ParameterizedTypeReference<List<TableDtos.View>>() {});
        assertThat(waiterATables.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(waiterATables.getBody()).extracting(TableDtos.View::id).containsExactly(table1);

        // Owner sees both tables in Tenant A
        var ownerATables = http.exchange("/api/tables", HttpMethod.GET,
            new HttpEntity<>(bearer(ownerA.token())),
            new ParameterizedTypeReference<List<TableDtos.View>>() {});
        assertThat(ownerATables.getBody()).extracting(TableDtos.View::id).containsExactlyInAnyOrder(table1, table2);

        // 4. Seat table1 and test quote API
        assertThat(http.exchange("/api/tables/" + table1 + "/seat", HttpMethod.POST,
            new HttpEntity<>(Map.of("partySize", 3), bearer(waiterA.token())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.OK);

        var orderPayload = Map.of("items", List.of(
            Map.of("menuItemId", item1, "qty", 2, "notes", "No onions", "expectedUnitPricePaise", 32000),
            Map.of("menuItemId", item2, "qty", 3, "notes", "Extra crisp", "expectedUnitPricePaise", 8000)
        ));

        var quoteRes = http.exchange("/api/tables/" + table1 + "/orders/quote", HttpMethod.POST,
            new HttpEntity<>(orderPayload, bearer(waiterA.token())),
            OrderDtos.Quote.class);
        assertThat(quoteRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(quoteRes.getBody().subtotalPaise()).isEqualTo(88000L);
        assertThat(quoteRes.getBody().taxPaise()).isEqualTo(4400L);
        assertThat(quoteRes.getBody().totalPaise()).isEqualTo(92400L);

        // Mismatched expected price rejected with 409
        var badPricePayload = Map.of("items", List.of(
            Map.of("menuItemId", item1, "qty", 1, "expectedUnitPricePaise", 100)
        ));
        assertThat(http.exchange("/api/tables/" + table1 + "/orders/quote", HttpMethod.POST,
            new HttpEntity<>(badPricePayload, bearer(waiterA.token())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.CONFLICT);

        // Waiter cannot quote or order on unassigned table2 or cross-tenant tableB
        assertThat(http.exchange("/api/tables/" + table2 + "/orders", HttpMethod.POST,
            new HttpEntity<>(orderPayload, idempBearer(waiterA.token(), UUID.randomUUID().toString())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(http.exchange("/api/tables/" + tableB + "/orders", HttpMethod.POST,
            new HttpEntity<>(orderPayload, idempBearer(waiterA.token(), UUID.randomUUID().toString())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.NOT_FOUND);

        // 5. Submit order with idempotency key and verify duplicate retry returns same order
        String idemKey = "o4-order-" + UUID.randomUUID();
        var created1 = http.exchange("/api/tables/" + table1 + "/orders", HttpMethod.POST,
            new HttpEntity<>(orderPayload, idempBearer(waiterA.token(), idemKey)), OrderDtos.Order.class);
        var created2 = http.exchange("/api/tables/" + table1 + "/orders", HttpMethod.POST,
            new HttpEntity<>(orderPayload, idempBearer(waiterA.token(), idemKey)), OrderDtos.Order.class);
        assertThat(created1.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created2.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(created1.getBody().id()).isEqualTo(created2.getBody().id());
        assertThat(created1.getBody().items()).hasSize(2);
        assertThat(created1.getBody().placedBy()).isEqualTo("WAITER");
        UUID orderId = created1.getBody().id();

        // 6. Kitchen integration: order appears in Kitchen queue
        var kitchenOrders = http.exchange("/api/kitchen/orders", HttpMethod.GET,
            new HttpEntity<>(bearer(kitchenA.token())),
            new ParameterizedTypeReference<List<KitchenService.KitchenOrder>>() {});
        assertThat(kitchenOrders.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(kitchenOrders.getBody()).extracting(KitchenService.KitchenOrder::id).contains(orderId);

        // 7. Permission boundary: Waiter CANNOT perform Kitchen-only transitions
        for (String forbiddenStatus : List.of("ACCEPTED", "PREPARING", "READY")) {
            assertThat(http.exchange("/api/orders/" + orderId + "/status", HttpMethod.PATCH,
                new HttpEntity<>(Map.of("status", forbiddenStatus), bearer(waiterA.token())), String.class).getStatusCode())
                .isEqualTo(HttpStatus.FORBIDDEN);
        }
        assertThat(http.exchange("/api/kitchen/orders", HttpMethod.GET,
            new HttpEntity<>(bearer(waiterA.token())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(http.exchange("/api/admin/staff", HttpMethod.GET,
            new HttpEntity<>(bearer(waiterA.token())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);
        assertThat(http.exchange("/api/admin/crm/overview", HttpMethod.GET,
            new HttpEntity<>(bearer(waiterA.token())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.FORBIDDEN);

        // 8. Kitchen progresses all items to READY; Waiter sees READY and marks SERVED
        var items = kitchenOrders.getBody().stream().filter(o -> o.id().equals(orderId)).findFirst().orElseThrow().items();
        for (var item : items) {
            for (String next : List.of("ACCEPTED", "PREPARING", "READY")) {
                assertThat(http.exchange("/api/kitchen/items/" + item.id() + "/status", HttpMethod.PATCH,
                    new HttpEntity<>(Map.of("status", next), bearer(kitchenA.token())), String.class).getStatusCode())
                    .isEqualTo(HttpStatus.OK);
            }
        }
        var waiterOrders = http.exchange("/api/orders", HttpMethod.GET,
            new HttpEntity<>(bearer(waiterA.token())),
            new ParameterizedTypeReference<List<OrderDtos.Order>>() {});
        assertThat(waiterOrders.getBody()).anyMatch(o -> o.id().equals(orderId) && "READY".equals(o.status()));

        assertThat(http.exchange("/api/orders/" + orderId + "/status", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("status", "SERVED"), bearer(waiterA.token())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.OK);

        // 9. Bill preparation request allowed, recording payment forbidden for WAITER
        UUID billId = db.queryForObject("SELECT id FROM bill WHERE restaurant_id=? AND session_id=?",
            UUID.class, ridA, created1.getBody().sessionId());
        var reqBill = http.exchange("/api/bills/" + billId + "/request", HttpMethod.POST,
            new HttpEntity<>("{}", bearer(waiterA.token())), String.class);
        assertThat(reqBill.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(db.queryForObject("SELECT status FROM bill WHERE id=?", String.class, billId))
            .isEqualTo("PAYMENT_REQUESTED");

        var payAttempt = http.exchange("/api/bills/" + billId + "/payments", HttpMethod.POST,
            new HttpEntity<>(Map.of("method", "CASH", "amountPaise", 92400), idempBearer(waiterA.token(), UUID.randomUUID().toString())),
            String.class);
        assertThat(payAttempt.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        // Cross-tenant owner cannot access table1 orders
        assertThat(http.exchange("/api/orders?tableId=" + table1, HttpMethod.GET,
            new HttpEntity<>(bearer(ownerB.token())), String.class).getStatusCode())
            .isEqualTo(HttpStatus.NOT_FOUND);
    }
}
