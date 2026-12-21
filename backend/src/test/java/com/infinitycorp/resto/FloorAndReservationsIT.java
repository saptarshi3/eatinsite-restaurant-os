package com.infinitycorp.resto;

import com.infinitycorp.resto.auth.service.AuthService;
import com.infinitycorp.resto.partner.StaffReservationService;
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

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.*;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev")
@Testcontainers
class FloorAndReservationsIT {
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
        r.add("app.jwt.secret", () -> "o2-test-staff-secret-thirty-two-bytes-1234");
        r.add("JWT_SESSION_SECRET", () -> "o2-test-session-secret-thirty-two-bytes-12");
        r.add("OTP_HMAC_SECRET", () -> "o2-test-otp-secret-thirty-two-bytes-12345");
        r.add("MFA_ENCRYPTION_KEY", () -> "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
        r.add("app.partner.booking.no-show-interval-ms", () -> 3600000);
        r.add("app.partner.booking.refund-interval-ms", () -> 3600000);
        r.add("app.partner.booking.expiry-interval-ms", () -> 3600000);
    }

    @Autowired TestRestTemplate http;
    @Autowired JdbcTemplate db;
    @Autowired PasswordEncoder passwords;
    @Autowired AuthService auth;

    private String seedUser(UUID rid, String role, String email, String phone) {
        UUID uid = UUID.randomUUID();
        String pass = "O2Pass!" + uid.toString().substring(0, 8);
        db.update(
            "INSERT INTO app_user(id, restaurant_id, role, full_name, email, phone, password_hash, status, shift_managed) VALUES (?, ?, ?, ?, ?, ?, ?, 'ACTIVE', false)",
            uid, rid, role, role + " User", email, phone, passwords.encode(pass)
        );
        return auth.login(email, pass, null).accessToken();
    }

    private HttpHeaders bearer(String token) {
        HttpHeaders h = new HttpHeaders();
        h.setBearerAuth(token);
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    @Test
    void floorSectionsPartySizeWaiterUnassignAndReservationsWorkWithTenantIsolationAndConcurrency() throws Exception {
        UUID ridA = UUID.randomUUID();
        UUID ridB = UUID.randomUUID();
        db.update(
            "INSERT INTO restaurant(id, name, timezone, reservation_cancel_cutoff_minutes, reservation_arrival_early_minutes, reservation_no_show_grace_minutes) VALUES (?, 'Tenant A', 'Asia/Kolkata', 60, 30, 15)",
            ridA
        );
        db.update(
            "INSERT INTO restaurant(id, name, timezone, reservation_cancel_cutoff_minutes, reservation_arrival_early_minutes, reservation_no_show_grace_minutes) VALUES (?, 'Tenant B', 'Asia/Kolkata', 60, 30, 15)",
            ridB
        );

        String managerA = seedUser(ridA, "MANAGER", "mgrA+" + ridA + "@test.local", "+919100000001");
        String waiterA = seedUser(ridA, "WAITER", "wtrA+" + ridA + "@test.local", "+919100000002");
        String cashierA = seedUser(ridA, "CASHIER", "cshA+" + ridA + "@test.local", "+919100000003");
        String managerB = seedUser(ridB, "MANAGER", "mgrB+" + ridB + "@test.local", "+919100000004");
        UUID waiterAId = db.queryForObject("SELECT id FROM app_user WHERE restaurant_id=? AND role='WAITER'", UUID.class, ridA);

        // 1. Create tables & duplicate rejection
        var createRes = http.exchange("/api/admin/tables", HttpMethod.POST,
            new HttpEntity<>(Map.of("number", 1, "capacity", 4, "section", "Main Hall"), bearer(managerA)),
            new ParameterizedTypeReference<Map<String, UUID>>() {});
        assertThat(createRes.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        UUID table1 = createRes.getBody().get("id");

        var dupRes = http.exchange("/api/admin/tables", HttpMethod.POST,
            new HttpEntity<>(Map.of("number", 1, "capacity", 4, "section", "Main Hall"), bearer(managerA)),
            String.class);
        assertThat(dupRes.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        var create2Res = http.exchange("/api/admin/tables", HttpMethod.POST,
            new HttpEntity<>(Map.of("number", 2, "capacity", 6, "section", "Main Hall"), bearer(managerA)),
            new ParameterizedTypeReference<Map<String, UUID>>() {});
        assertThat(create2Res.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        UUID table2 = create2Res.getBody().get("id");

        // 2. Section rename & summary
        var renameRes = http.exchange("/api/admin/tables/sections/rename", HttpMethod.PUT,
            new HttpEntity<>(Map.of("fromSection", "Main Hall", "toSection", "Garden"), bearer(managerA)),
            new ParameterizedTypeReference<Map<String, Integer>>() {});
        assertThat(renameRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(renameRes.getBody().get("updatedTables")).isEqualTo(2);

        var sectionsRes = http.exchange("/api/tables/sections", HttpMethod.GET,
            new HttpEntity<>(bearer(managerA)),
            new ParameterizedTypeReference<List<TableDtos.SectionSummary>>() {});
        assertThat(sectionsRes.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(sectionsRes.getBody()).hasSize(1);
        assertThat(sectionsRes.getBody().getFirst().section()).isEqualTo("Garden");
        assertThat(sectionsRes.getBody().getFirst().totalCapacity()).isEqualTo(10);

        // Cross-tenant section rename rejected
        var crossRename = http.exchange("/api/admin/tables/sections/rename", HttpMethod.PUT,
            new HttpEntity<>(Map.of("fromSection", "Garden", "toSection", "Stolen"), bearer(managerB)),
            String.class);
        assertThat(crossRename.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);

        // 3. Assign waiter, check workload, seat guests, update party size, capacity guard, out-of-service guard, unassign
        var assignRes = http.exchange("/api/admin/tables/" + table1 + "/waiter", HttpMethod.PUT,
            new HttpEntity<>(Map.of("waiterId", waiterAId), bearer(managerA)), String.class);
        assertThat(assignRes.getStatusCode()).isEqualTo(HttpStatus.OK);

        var workloads = http.exchange("/api/tables/waiter-workloads", HttpMethod.GET,
            new HttpEntity<>(bearer(managerA)),
            new ParameterizedTypeReference<List<TableDtos.WaiterWorkload>>() {});
        assertThat(workloads.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(workloads.getBody().getFirst().assignedTableCount()).isEqualTo(1);

        var seatRes = http.exchange("/api/tables/" + table1 + "/seat", HttpMethod.POST,
            new HttpEntity<>(Map.of("partySize", 3, "holdOnly", false), bearer(managerA)), String.class);
        assertThat(seatRes.getStatusCode()).isEqualTo(HttpStatus.OK);

        var updateParty = http.exchange("/api/tables/" + table1 + "/party-size", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("partySize", 4), bearer(waiterA)), String.class);
        assertThat(updateParty.getStatusCode()).isEqualTo(HttpStatus.OK);

        // Cannot reduce capacity below seated party size (4)
        var capGuard = http.exchange("/api/admin/tables/" + table1, HttpMethod.PUT,
            new HttpEntity<>(Map.of("number", 1, "capacity", 2, "section", "Garden"), bearer(managerA)), String.class);
        assertThat(capGuard.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        // Cannot mark occupied table out of service
        var oosGuard = http.exchange("/api/admin/tables/" + table1 + "/out-of-service", HttpMethod.PATCH,
            new HttpEntity<>(Map.of("outOfService", true), bearer(managerA)), String.class);
        assertThat(oosGuard.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        // Unassign waiter preserves active session & party size
        var unassignRes = http.exchange("/api/admin/tables/" + table1 + "/waiter", HttpMethod.DELETE,
            new HttpEntity<>(bearer(managerA)), String.class);
        assertThat(unassignRes.getStatusCode()).isEqualTo(HttpStatus.OK);

        var tablesAfter = http.exchange("/api/tables", HttpMethod.GET,
            new HttpEntity<>(bearer(managerA)),
            new ParameterizedTypeReference<List<TableDtos.View>>() {});
        var t1View = tablesAfter.getBody().stream().filter(t -> t.id().equals(table1)).findFirst().orElseThrow();
        assertThat(t1View.waiterId()).isNull();
        assertThat(t1View.partySize()).isEqualTo(4);
        assertThat(t1View.remainingSeats()).isEqualTo(0);
        assertThat(t1View.sessionStatus()).isEqualTo("OCCUPIED");

        // Free table 1
        assertThat(http.exchange("/api/tables/" + table1 + "/free", HttpMethod.POST,
            new HttpEntity<>(bearer(managerA)), String.class).getStatusCode()).isEqualTo(HttpStatus.OK);

        // 4. Reservations: create, availability, overlap conflict, edit, confirm, cancel, RBAC, tenant isolation
        Instant start = Instant.now().plus(3, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MINUTES);
        var createResv = http.exchange("/api/reservations", HttpMethod.POST,
            new HttpEntity<>(Map.of(
                "guestName", "Ananya Rao",
                "guestPhone", "+919876543210",
                "guestEmail", "ananya@example.com",
                "partySize", 4,
                "startAt", start.toString(),
                "durationMinutes", 90,
                "tableId", table2,
                "source", "PHONE",
                "notes", "Window preference",
                "confirmImmediately", false
            ), bearer(managerA)), StaffReservationService.View.class);
        assertThat(createResv.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        UUID resvId = createResv.getBody().id();
        assertThat(createResv.getBody().status()).isEqualTo("HELD");
        assertThat(createResv.getBody().tableId()).isEqualTo(table2);

        // Cashier denied access
        assertThat(http.exchange("/api/reservations", HttpMethod.GET,
            new HttpEntity<>(bearer(cashierA)), String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        // Tenant B cannot view or cancel Tenant A reservation
        assertThat(http.exchange("/api/reservations/" + resvId, HttpMethod.GET,
            new HttpEntity<>(bearer(managerB)), String.class).getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);

        // Waiter cannot create reservation
        assertThat(http.exchange("/api/reservations", HttpMethod.POST,
            new HttpEntity<>(Map.of(
                "guestName", "Bad", "guestPhone", "+919876543211", "partySize", 2,
                "startAt", start.toString(), "durationMinutes", 60, "tableId", table1
            ), bearer(waiterA)), String.class).getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN);

        // Confirm reservation
        var confirmed = http.exchange("/api/reservations/" + resvId + "/confirm", HttpMethod.POST,
            new HttpEntity<>(bearer(managerA)), StaffReservationService.View.class);
        assertThat(confirmed.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(confirmed.getBody().status()).isEqualTo("CONFIRMED");

        // Overlapping reservation on same table rejected
        var overlap = http.exchange("/api/reservations", HttpMethod.POST,
            new HttpEntity<>(Map.of(
                "guestName", "Overlap Guest", "guestPhone", "+919876543212", "partySize", 2,
                "startAt", start.plus(30, ChronoUnit.MINUTES).toString(),
                "durationMinutes", 60, "tableId", table2, "confirmImmediately", true
            ), bearer(managerA)), String.class);
        assertThat(overlap.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        // Cannot mark no-show before grace window ends
        var earlyNoShow = http.exchange("/api/reservations/" + resvId + "/no-show", HttpMethod.POST,
            new HttpEntity<>(bearer(managerA)), String.class);
        assertThat(earlyNoShow.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);

        // Availability excludes table2 at start time
        var avail = http.exchange("/api/reservations/availability?startAt=" + start + "&durationMinutes=90&partySize=2",
            HttpMethod.GET, new HttpEntity<>(bearer(managerA)),
            new ParameterizedTypeReference<List<StaffReservationService.AvailableTable>>() {});
        assertThat(avail.getBody()).extracting(StaffReservationService.AvailableTable::tableId)
            .contains(table1).doesNotContain(table2);

        // Summary reflects reservation
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
        var summary = http.exchange("/api/reservations/summary?date=" + today, HttpMethod.GET,
            new HttpEntity<>(bearer(managerA)), StaffReservationService.Summary.class);
        assertThat(summary.getStatusCode()).isEqualTo(HttpStatus.OK);

        // Edit notes & party size
        var updated = http.exchange("/api/reservations/" + resvId, HttpMethod.PUT,
            new HttpEntity<>(Map.of("partySize", 5, "notes", "Birthday cake"), bearer(managerA)),
            StaffReservationService.View.class);
        assertThat(updated.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(updated.getBody().partySize()).isEqualTo(5);
        assertThat(updated.getBody().notes()).isEqualTo("Birthday cake");

        // Cancel reservation
        var cancelled = http.exchange("/api/reservations/" + resvId + "/cancel", HttpMethod.POST,
            new HttpEntity<>(Map.of("reason", "Guest called to cancel"), bearer(managerA)), String.class);
        assertThat(cancelled.getStatusCode()).isEqualTo(HttpStatus.OK);

        // 5. Concurrent reservation race on table1 -> exactly 1 succeeds (201), 1 conflicts (409)
        Instant raceStart = Instant.now().plus(6, ChronoUnit.HOURS).truncatedTo(ChronoUnit.MINUTES);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch gate = new CountDownLatch(1);
        Callable<Integer> attempt = () -> {
            gate.await();
            var r = http.exchange("/api/reservations", HttpMethod.POST,
                new HttpEntity<>(Map.of(
                    "guestName", "Race Guest", "guestPhone", "+919876543299", "partySize", 2,
                    "startAt", raceStart.toString(), "durationMinutes", 90,
                    "tableId", table1, "confirmImmediately", true
                ), bearer(managerA)), String.class);
            return r.getStatusCode().value();
        };
        Future<Integer> f1 = pool.submit(attempt);
        Future<Integer> f2 = pool.submit(attempt);
        gate.countDown();
        List<Integer> statuses = List.of(f1.get(15, TimeUnit.SECONDS), f2.get(15, TimeUnit.SECONDS));
        pool.shutdownNow();
        assertThat(statuses).containsExactlyInAnyOrder(201, 409);
    }
}
