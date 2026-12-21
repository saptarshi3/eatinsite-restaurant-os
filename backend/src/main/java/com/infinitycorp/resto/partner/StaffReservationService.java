package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.realtime.DomainEvent;
import com.infinitycorp.resto.sessions.service.SessionService;
import com.infinitycorp.resto.tables.service.TableService;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Manages staff-facing restaurant reservations, seating handoffs, status transitions, and daily
 * reservation summaries scoped to the authenticated tenant.
 *
 * <p>Enforces bounded duration windows (up to {@value #MAX_DURATION_MINUTES} minutes), future
 * horizon checks ({@value #MAX_DAYS_AHEAD} days), and list limits ({@value #MAX_LIST_LIMIT}).
 */
@Service
public class StaffReservationService {
    private static final int DEFAULT_DURATION_MINUTES = 120;
    private static final int MAX_DURATION_MINUTES = 240;
    private static final int MAX_DAYS_AHEAD = 365;
    private static final int MAX_LIST_LIMIT = 200;

    @io.swagger.v3.oas.annotations.media.Schema(name = "ReservationView")
    public record View(
        UUID id,
        UUID tableId,
        int tableNumber,
        int tableCapacity,
        String tableSection,
        String guestName,
        String guestPhone,
        String guestEmail,
        int partySize,
        Instant startAt,
        Instant endAt,
        int durationMinutes,
        String status,
        String source,
        String notes,
        long depositPaise,
        Instant holdExpiresAt,
        Instant cancelledAt,
        String cancellationReason,
        UUID sessionId,
        Instant createdAt,
        Instant updatedAt
    ) {}

    @io.swagger.v3.oas.annotations.media.Schema(name = "ReservationSummary")
    public record Summary(
        LocalDate date,
        String timezone,
        int total,
        int upcoming,
        int expectedSoon,
        int arrived,
        int completed,
        int cancelled,
        int noShow,
        int held,
        int totalSeatedCapacity,
        int reservedSeatsForDay
    ) {}

    @io.swagger.v3.oas.annotations.media.Schema(name = "ReservationAvailableTable")
    public record AvailableTable(
        UUID tableId,
        int tableNumber,
        int capacity,
        String section
    ) {}

    @io.swagger.v3.oas.annotations.media.Schema(name = "ReservationCreateRequest")
    public record CreateRequest(
        String guestName,
        String guestPhone,
        String guestEmail,
        int partySize,
        Instant startAt,
        Integer durationMinutes,
        UUID tableId,
        String section,
        String source,
        String notes,
        boolean confirmImmediately
    ) {}

    @io.swagger.v3.oas.annotations.media.Schema(name = "ReservationUpdateRequest")
    public record UpdateRequest(
        String guestName,
        String guestPhone,
        String guestEmail,
        Integer partySize,
        Instant startAt,
        Integer durationMinutes,
        UUID tableId,
        String notes
    ) {}

    private final JdbcTemplate db;
    private final AuditService audit;
    private final ApplicationEventPublisher events;
    private final TableService tables;
    private final ReservationLifecyclePolicy policies;
    private final SessionService sessions;

    public StaffReservationService(
        JdbcTemplate db,
        AuditService audit,
        ApplicationEventPublisher events,
        TableService tables,
        ReservationLifecyclePolicy policies,
        SessionService sessions
    ) {
        this.db = db;
        this.audit = audit;
        this.events = events;
        this.tables = tables;
        this.policies = policies;
        this.sessions = sessions;
    }

    public ZoneId restaurantZone(UUID restaurantId) {
        String tz = db.queryForObject("SELECT timezone FROM restaurant WHERE id=?", String.class, restaurantId);
        return tz == null || tz.isBlank() ? ZoneId.of("Asia/Kolkata") : ZoneId.of(tz);
    }

    public Summary summary(AuthUser user, LocalDate date) {
        ZoneId zone = restaurantZone(user.restaurantId());
        LocalDate target = date == null ? LocalDate.now(zone) : date;
        Instant dayStart = target.atStartOfDay(zone).toInstant();
        Instant dayEnd = target.plusDays(1).atStartOfDay(zone).toInstant();
        Instant now = Instant.now();
        Instant soonEnd = now.plus(Duration.ofHours(2));

        var row = db.queryForMap("""
            SELECT
              count(*)::int AS total,
              count(*) FILTER (WHERE status IN ('HELD','CONFIRMED') AND lower(during) >= ?)::int AS upcoming,
              count(*) FILTER (WHERE status IN ('HELD','CONFIRMED') AND lower(during) >= ? AND lower(during) <= ?)::int AS expected_soon,
              count(*) FILTER (WHERE status = 'ARRIVED')::int AS arrived,
              count(*) FILTER (WHERE status = 'COMPLETED')::int AS completed,
              count(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled,
              count(*) FILTER (WHERE status = 'NO_SHOW')::int AS no_show,
              count(*) FILTER (WHERE status = 'HELD')::int AS held,
              coalesce(sum(party_size) FILTER (WHERE status IN ('HELD','CONFIRMED','ARRIVED')), 0)::int AS reserved_seats
            FROM reservation
            WHERE restaurant_id = ?
              AND lower(during) >= ?
              AND lower(during) < ?
            """, ts(now), ts(now), ts(soonEnd), user.restaurantId(), ts(dayStart), ts(dayEnd));

        Integer totalCap = db.queryForObject(
            "SELECT coalesce(sum(capacity),0)::int FROM dining_table WHERE restaurant_id = ? AND NOT out_of_service",
            Integer.class, user.restaurantId()
        );

        return new Summary(
            target,
            zone.getId(),
            ((Number) row.get("total")).intValue(),
            ((Number) row.get("upcoming")).intValue(),
            ((Number) row.get("expected_soon")).intValue(),
            ((Number) row.get("arrived")).intValue(),
            ((Number) row.get("completed")).intValue(),
            ((Number) row.get("cancelled")).intValue(),
            ((Number) row.get("no_show")).intValue(),
            ((Number) row.get("held")).intValue(),
            totalCap == null ? 0 : totalCap,
            ((Number) row.get("reserved_seats")).intValue()
        );
    }

    public List<View> list(AuthUser user, LocalDate fromDate, LocalDate toDate, String status, UUID tableId, String search, int limit) {
        ZoneId zone = restaurantZone(user.restaurantId());
        int safeLimit = Math.max(1, Math.min(limit <= 0 ? 100 : limit, MAX_LIST_LIMIT));
        StringBuilder sql = new StringBuilder("""
            SELECT r.id, r.table_id, t.number AS table_number, t.capacity AS table_capacity, t.section AS table_section,
              r.guest_name, r.guest_phone, r.guest_email, r.party_size,
              lower(r.during) AS start_at, upper(r.during) AS end_at,
              r.status, r.source, r.notes, r.deposit_paise, r.hold_expires_at,
              r.cancelled_at, r.cancellation_reason, s.id AS session_id,
              r.created_at, r.updated_at
            FROM reservation r
            JOIN dining_table t ON t.restaurant_id = r.restaurant_id AND t.id = r.table_id
            LEFT JOIN table_session s ON s.restaurant_id = r.restaurant_id AND s.reservation_id = r.id AND s.status <> 'CLOSED'
            WHERE r.restaurant_id = ?
            """);
        List<Object> args = new ArrayList<>();
        args.add(user.restaurantId());

        if (fromDate != null) {
            sql.append(" AND lower(r.during) >= ?");
            args.add(ts(fromDate.atStartOfDay(zone).toInstant()));
        }
        if (toDate != null) {
            sql.append(" AND lower(r.during) < ?");
            args.add(ts(toDate.plusDays(1).atStartOfDay(zone).toInstant()));
        }
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status)) {
            sql.append(" AND r.status = ?");
            args.add(status.trim().toUpperCase(Locale.ROOT));
        }
        if (tableId != null) {
            sql.append(" AND r.table_id = ?");
            args.add(tableId);
        }
        if (user.role() == Role.WAITER) {
            sql.append("""
                 AND EXISTS (
                   SELECT 1 FROM waiter_assignment wa
                   WHERE wa.restaurant_id = r.restaurant_id AND wa.table_id = r.table_id
                     AND wa.waiter_id = ? AND wa.valid_to IS NULL
                 )
                """);
            args.add(user.userId());
        }
        if (search != null && !search.isBlank()) {
            String like = "%" + search.trim().toLowerCase(Locale.ROOT) + "%";
            sql.append(" AND (lower(r.guest_name) LIKE ? OR lower(r.guest_phone) LIKE ?)");
            args.add(like);
            args.add(like);
        }
        sql.append(" ORDER BY lower(r.during) ASC, r.created_at ASC LIMIT ?");
        args.add(safeLimit);

        return db.query(sql.toString(), this::mapRow, args.toArray());
    }

    public View get(AuthUser user, UUID id) {
        StringBuilder sql = new StringBuilder("""
            SELECT r.id, r.table_id, t.number AS table_number, t.capacity AS table_capacity, t.section AS table_section,
              r.guest_name, r.guest_phone, r.guest_email, r.party_size,
              lower(r.during) AS start_at, upper(r.during) AS end_at,
              r.status, r.source, r.notes, r.deposit_paise, r.hold_expires_at,
              r.cancelled_at, r.cancellation_reason, s.id AS session_id,
              r.created_at, r.updated_at
            FROM reservation r
            JOIN dining_table t ON t.restaurant_id = r.restaurant_id AND t.id = r.table_id
            LEFT JOIN table_session s ON s.restaurant_id = r.restaurant_id AND s.reservation_id = r.id AND s.status <> 'CLOSED'
            WHERE r.restaurant_id = ? AND r.id = ?
            """);
        List<Object> args = new ArrayList<>();
        args.add(user.restaurantId());
        args.add(id);
        if (user.role() == Role.WAITER) {
            sql.append("""
                 AND EXISTS (
                   SELECT 1 FROM waiter_assignment wa
                   WHERE wa.restaurant_id = r.restaurant_id AND wa.table_id = r.table_id
                     AND wa.waiter_id = ? AND wa.valid_to IS NULL
                 )
                """);
            args.add(user.userId());
        }
        var rows = db.query(sql.toString(), this::mapRow, args.toArray());
        if (rows.isEmpty()) throw AppException.notFound("Reservation");
        return rows.getFirst();
    }

    public List<AvailableTable> availability(AuthUser user, Instant startAt, Integer durationMinutes, int partySize, String section, UUID excludeReservationId) {
        validateParty(partySize);
        int dur = normalizeDuration(durationMinutes);
        if (startAt == null) throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_BOOKING_RANGE", "Start time is required");
        Instant from = startAt.truncatedTo(ChronoUnit.MICROS);
        Instant to = from.plus(Duration.ofMinutes(dur));
        if (from.isAfter(Instant.now().plus(Duration.ofDays(MAX_DAYS_AHEAD)))) {
            throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_BOOKING_RANGE", "Reservation date is beyond booking horizon");
        }
        String normalizedSection = normalizeNullable(section);
        String sql = """
            SELECT t.id, t.number, t.capacity, t.section
            FROM dining_table t
            WHERE t.restaurant_id = ?
              AND t.capacity >= ?
              AND NOT t.out_of_service
              AND (?::text IS NULL OR coalesce(nullif(btrim(t.section),''),'Unassigned') = ?)
              AND NOT EXISTS (
                SELECT 1 FROM reservation r
                WHERE r.restaurant_id = t.restaurant_id
                  AND r.table_id = t.id
                  AND r.status IN ('HELD','CONFIRMED','ARRIVED')
                  AND (r.status <> 'HELD' OR r.hold_expires_at > now())
                  AND (?::uuid IS NULL OR r.id <> ?::uuid)
                  AND r.during && tstzrange(?, ?, '[)')
              )
            ORDER BY t.capacity ASC, t.number ASC, t.id ASC
            """;
        return db.query(
            sql,
            (r, n) -> new AvailableTable(r.getObject("id", UUID.class), r.getInt("number"), r.getInt("capacity"), r.getString("section")),
            user.restaurantId(), partySize, normalizedSection, normalizedSection, excludeReservationId, excludeReservationId, ts(from), ts(to)
        );
    }

    @Transactional
    public View create(AuthUser user, CreateRequest req) {
        requireManager(user);
        validateGuest(req.guestName(), req.guestPhone(), req.guestEmail());
        validateParty(req.partySize());
        int dur = normalizeDuration(req.durationMinutes());
        if (req.startAt() == null) throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_BOOKING_RANGE", "Reservation time is required");
        Instant from = req.startAt().truncatedTo(ChronoUnit.MICROS);
        Instant to = from.plus(Duration.ofMinutes(dur));
        if (from.isBefore(Instant.now().minus(Duration.ofMinutes(5))) || from.isAfter(Instant.now().plus(Duration.ofDays(MAX_DAYS_AHEAD)))) {
            throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_BOOKING_RANGE", "Reservation time must be in the future and within booking limits");
        }
        String source = normalizeSource(req.source());
        String notes = normalizeNullable(req.notes());
        if (notes != null && notes.length() > 500) {
            throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Notes must be at most 500 characters");
        }

        List<AvailableTable> candidates;
        if (req.tableId() != null) {
            var meta = db.queryForList("SELECT id, capacity, out_of_service FROM dining_table WHERE restaurant_id=? AND id=? FOR UPDATE", user.restaurantId(), req.tableId());
            if (meta.isEmpty()) throw AppException.notFound("Table");
            var row = meta.getFirst();
            if (Boolean.TRUE.equals(row.get("out_of_service"))) {
                throw AppException.conflict("TABLE_OUT_OF_SERVICE", "Selected table is currently out of service");
            }
            if (((Number) row.get("capacity")).intValue() < req.partySize()) {
                throw AppException.conflict("PARTY_EXCEEDS_CAPACITY", "Party size exceeds selected table capacity");
            }
            candidates = List.of(new AvailableTable(req.tableId(), 0, ((Number) row.get("capacity")).intValue(), null));
        } else {
            candidates = availability(user, from, dur, req.partySize(), req.section(), null);
            if (candidates.isEmpty()) {
                throw AppException.conflict("NO_TABLE", "No suitable table is available for the requested time and party size");
            }
        }

        reclaimExpired(user.restaurantId());
        for (AvailableTable candidate : candidates) {
            tables.lock(user.restaurantId(), candidate.tableId());
            UUID id = UUID.randomUUID();
            String status = req.confirmImmediately() ? "CONFIRMED" : "HELD";
            Instant holdExpiry = from;
            if (!req.confirmImmediately()) {
                Instant defaultExpiry = Instant.now().plus(Duration.ofHours(2));
                holdExpiry = defaultExpiry.isBefore(to) ? defaultExpiry : to;
            }
            try {
                db.update("""
                    INSERT INTO reservation(
                      id, restaurant_id, partner_key_id, table_id, guest_name, guest_phone, guest_email,
                      party_size, during, status, deposit_paise, hold_expires_at, source, notes, created_by, updated_at
                    ) VALUES (?, ?, NULL, ?, ?, ?, ?, ?, tstzrange(?, ?, '[)'), ?, 0, ?, ?, ?, ?, now())
                    """,
                    id, user.restaurantId(), candidate.tableId(),
                    req.guestName().trim(), req.guestPhone().trim(), normalizeNullable(req.guestEmail()),
                    req.partySize(), ts(from), ts(to), status, ts(holdExpiry), source, notes, user.userId()
                );
                audit.log(user, "RESERVATION_CREATED", "reservation", id.toString(),
                    Map.of("tableId", candidate.tableId().toString(), "status", status, "source", source));
                events.publishEvent(new DomainEvent.ReservationChanged(user.restaurantId(), id, candidate.tableId()));
                return get(user, id);
            } catch (DataIntegrityViolationException ex) {
                if (isOverlapViolation(ex)) {
                    if (req.tableId() != null) {
                        throw AppException.conflict("RESERVATION_CONFLICT", "Table is already reserved for an overlapping time window");
                    }
                    continue;
                }
                throw ex;
            }
        }
        throw AppException.conflict("NO_TABLE", "No suitable table is available for the requested time and party size");
    }

    @Transactional
    public View update(AuthUser user, UUID id, UpdateRequest req) {
        requireManager(user);
        var existing = lockReservation(user.restaurantId(), id);
        String currentStatus = (String) existing.get("status");
        if (!Set.of("HELD", "CONFIRMED").contains(currentStatus)) {
            throw AppException.conflict("RESERVATION_NOT_EDITABLE", "Only held or confirmed reservations can be edited");
        }

        String guestName = req.guestName() != null ? req.guestName().trim() : (String) existing.get("guest_name");
        String guestPhone = req.guestPhone() != null ? req.guestPhone().trim() : (String) existing.get("guest_phone");
        String guestEmail = req.guestEmail() != null ? normalizeNullable(req.guestEmail()) : (String) existing.get("guest_email");
        validateGuest(guestName, guestPhone, guestEmail);

        int partySize = req.partySize() != null ? req.partySize() : ((Number) existing.get("party_size")).intValue();
        validateParty(partySize);

        UUID tableId = req.tableId() != null ? req.tableId() : (UUID) existing.get("table_id");
        UUID oldTableId = (UUID) existing.get("table_id");
        var meta = db.queryForList("SELECT capacity, out_of_service FROM dining_table WHERE restaurant_id=? AND id=? FOR UPDATE", user.restaurantId(), tableId);
        if (meta.isEmpty()) throw AppException.notFound("Table");
        var t = meta.getFirst();
        if (Boolean.TRUE.equals(t.get("out_of_service"))) {
            throw AppException.conflict("TABLE_OUT_OF_SERVICE", "Selected table is currently out of service");
        }
        if (((Number) t.get("capacity")).intValue() < partySize) {
            throw AppException.conflict("PARTY_EXCEEDS_CAPACITY", "Party size exceeds selected table capacity");
        }

        var bounds = db.queryForMap("SELECT lower(during) AS s, upper(during) AS e FROM reservation WHERE restaurant_id=? AND id=?", user.restaurantId(), id);
        Instant oldStart = ((Timestamp) bounds.get("s")).toInstant();
        Instant oldEnd = ((Timestamp) bounds.get("e")).toInstant();
        int oldDur = (int) Math.max(1, Duration.between(oldStart, oldEnd).toMinutes());

        Instant from = (req.startAt() != null ? req.startAt() : oldStart).truncatedTo(ChronoUnit.MICROS);
        int dur = req.durationMinutes() != null ? normalizeDuration(req.durationMinutes()) : oldDur;
        Instant to = from.plus(Duration.ofMinutes(dur));

        String notes = req.notes() != null ? normalizeNullable(req.notes()) : (String) existing.get("notes");
        if (notes != null && notes.length() > 500) {
            throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Notes must be at most 500 characters");
        }

        try {
            db.update("""
                UPDATE reservation
                SET table_id=?, guest_name=?, guest_phone=?, guest_email=?, party_size=?,
                    during=tstzrange(?, ?, '[)'), notes=?, updated_at=now()
                WHERE restaurant_id=? AND id=?
                """,
                tableId, guestName, guestPhone, guestEmail, partySize, ts(from), ts(to), notes, user.restaurantId(), id
            );
        } catch (DataIntegrityViolationException ex) {
            if (isOverlapViolation(ex)) {
                throw AppException.conflict("RESERVATION_CONFLICT", "Table is already reserved for an overlapping time window");
            }
            throw ex;
        }

        audit.log(user, "RESERVATION_UPDATED", "reservation", id.toString(),
            Map.of("tableId", tableId.toString(), "partySize", Integer.toString(partySize)));
        events.publishEvent(new DomainEvent.ReservationChanged(user.restaurantId(), id, tableId));
        if (!oldTableId.equals(tableId)) {
            events.publishEvent(new DomainEvent.TableChanged(user.restaurantId(), oldTableId));
        }
        return get(user, id);
    }

    @Transactional
    public View confirm(AuthUser user, UUID id) {
        requireManager(user);
        var r = lockReservation(user.restaurantId(), id);
        if ("CONFIRMED".equals(r.get("status"))) return get(user, id);
        if (!"HELD".equals(r.get("status"))) {
            throw AppException.conflict("RESERVATION_NOT_CONFIRMABLE", "Only held reservations can be confirmed");
        }
        if (((Number) r.get("deposit_paise")).longValue() > 0) {
            throw AppException.conflict("DEPOSIT_REQUIRED", "A verified deposit is required before confirmation");
        }
        db.update("UPDATE reservation SET status='CONFIRMED', updated_at=now() WHERE restaurant_id=? AND id=?", user.restaurantId(), id);
        audit.log(user, "RESERVATION_CONFIRMED", "reservation", id.toString(), Map.of());
        events.publishEvent(new DomainEvent.ReservationChanged(user.restaurantId(), id, (UUID) r.get("table_id")));
        return get(user, id);
    }

    @Transactional
    public SessionService.State seatNow(AuthUser user, UUID id) {
        if (!user.isAdmin() && user.role() != Role.WAITER) {
            throw AppException.forbidden("Seating reservation requires waiter or manager");
        }
        var r = lockReservation(user.restaurantId(), id);
        UUID tableId = (UUID) r.get("table_id");
        tables.access(user, tableId);
        tables.lock(user.restaurantId(), tableId);

        if ("ARRIVED".equals(r.get("status"))) {
            UUID sid = db.queryForObject("SELECT id FROM table_session WHERE restaurant_id=? AND reservation_id=?", UUID.class, user.restaurantId(), id);
            return sessions.state(new GuestSession(sid, tableId, user.restaurantId()));
        }
        if (!"CONFIRMED".equals(r.get("status"))) {
            throw AppException.conflict("RESERVATION_NOT_CONFIRMED", "Only confirmed reservations can be seated");
        }
        var policy = policies.load(user.restaurantId());
        if (policy.arrivalEarlyMinutes() != null) {
            boolean window = Boolean.TRUE.equals(db.queryForObject(
                "SELECT clock_timestamp()>=lower(during)-make_interval(mins=>?) AND clock_timestamp()<=lower(during)+make_interval(mins=>?) AND clock_timestamp()<upper(during) FROM reservation WHERE restaurant_id=? AND id=?",
                Boolean.class, policy.arrivalEarlyMinutes(), policy.noShowGraceMinutes(), user.restaurantId(), id
            ));
            if (!window) {
                throw AppException.conflict("ARRIVAL_WINDOW", "Arrival is outside the configured arrival window");
            }
        }
        if (db.queryForObject("SELECT count(*) FROM table_session WHERE restaurant_id=? AND table_id=? AND status<>'CLOSED'", Long.class, user.restaurantId(), tableId) > 0) {
            throw AppException.conflict("TABLE_BUSY", "An open session already occupies the table");
        }
        var state = sessions.seat(user, tableId, ((Number) r.get("party_size")).intValue(), false);
        db.update("UPDATE table_session SET reservation_id=? WHERE restaurant_id=? AND id=?", id, user.restaurantId(), state.id());
        db.update("UPDATE reservation SET status='ARRIVED', updated_at=now() WHERE restaurant_id=? AND id=?", user.restaurantId(), id);
        audit.log(user, "RESERVATION_ARRIVED", "reservation", id.toString(), Map.of("sessionId", state.id().toString()));
        events.publishEvent(new DomainEvent.ReservationChanged(user.restaurantId(), id, tableId));
        return state;
    }

    @Transactional
    public View complete(AuthUser user, UUID id) {
        requireManager(user);
        var r = lockReservation(user.restaurantId(), id);
        if (!"ARRIVED".equals(r.get("status"))) {
            throw AppException.conflict("RESERVATION_NOT_COMPLETABLE", "Only arrived reservations can be marked completed");
        }
        Long openSessions = db.queryForObject(
            "SELECT count(*) FROM table_session WHERE restaurant_id=? AND reservation_id=? AND status<>'CLOSED'",
            Long.class, user.restaurantId(), id
        );
        if (openSessions != null && openSessions > 0) {
            throw AppException.conflict("SESSION_STILL_OPEN", "Free the dining table session before completing the reservation");
        }
        db.update("UPDATE reservation SET status='COMPLETED', updated_at=now() WHERE restaurant_id=? AND id=?", user.restaurantId(), id);
        audit.log(user, "RESERVATION_COMPLETED", "reservation", id.toString(), Map.of());
        events.publishEvent(new DomainEvent.ReservationChanged(user.restaurantId(), id, (UUID) r.get("table_id")));
        return get(user, id);
    }

    @Transactional
    public View markNoShow(AuthUser user, UUID id) {
        requireManager(user);
        var r = lockReservation(user.restaurantId(), id);
        if (!"CONFIRMED".equals(r.get("status"))) {
            throw AppException.conflict("RESERVATION_NOT_NO_SHOW_ELIGIBLE", "Only confirmed reservations can be marked no-show");
        }
        var policy = policies.load(user.restaurantId());
        boolean pastGrace = Boolean.TRUE.equals(db.queryForObject(
            "SELECT lower(during)+make_interval(mins=>?)<=clock_timestamp() FROM reservation WHERE restaurant_id=? AND id=?",
            Boolean.class, policy.noShowGraceMinutes(), user.restaurantId(), id
        ));
        if (!pastGrace) {
            throw AppException.conflict("NO_SHOW_WINDOW", "Cannot mark no-show before the " + policy.noShowGraceMinutes() + "-minute grace window ends");
        }
        db.update("UPDATE reservation SET status='NO_SHOW', updated_at=now() WHERE restaurant_id=? AND id=?", user.restaurantId(), id);
        audit.log(user, "RESERVATION_NO_SHOW", "reservation", id.toString(), Map.of("manual", "true"));
        events.publishEvent(new DomainEvent.ReservationChanged(user.restaurantId(), id, (UUID) r.get("table_id")));
        return get(user, id);
    }

    private void reclaimExpired(UUID rid) {
        var expired = db.query("UPDATE reservation SET status='EXPIRED', updated_at=now() WHERE restaurant_id=? AND status='HELD' AND hold_expires_at<=now() RETURNING id", (row, n) -> row.getObject(1, UUID.class), rid);
        for (UUID id : expired) audit.system(rid, "RESERVATION_HOLD_EXPIRED", "reservation", id.toString(), Map.of());
    }

    private Map<String, Object> lockReservation(UUID rid, UUID id) {
        var rows = db.queryForList("SELECT * FROM reservation WHERE restaurant_id=? AND id=? FOR UPDATE", rid, id);
        if (rows.isEmpty()) throw AppException.notFound("Reservation");
        return rows.getFirst();
    }

    private View mapRow(java.sql.ResultSet r, int n) throws SQLException {
        Instant start = r.getTimestamp("start_at").toInstant();
        Instant end = r.getTimestamp("end_at").toInstant();
        int dur = (int) Math.max(1, Duration.between(start, end).toMinutes());
        return new View(
            r.getObject("id", UUID.class),
            r.getObject("table_id", UUID.class),
            r.getInt("table_number"),
            r.getInt("table_capacity"),
            r.getString("table_section"),
            r.getString("guest_name"),
            r.getString("guest_phone"),
            r.getString("guest_email"),
            r.getInt("party_size"),
            start,
            end,
            dur,
            r.getString("status"),
            r.getString("source"),
            r.getString("notes"),
            r.getLong("deposit_paise"),
            r.getTimestamp("hold_expires_at") == null ? null : r.getTimestamp("hold_expires_at").toInstant(),
            r.getTimestamp("cancelled_at") == null ? null : r.getTimestamp("cancelled_at").toInstant(),
            r.getString("cancellation_reason"),
            r.getObject("session_id", UUID.class),
            r.getTimestamp("created_at").toInstant(),
            r.getTimestamp("updated_at") == null ? null : r.getTimestamp("updated_at").toInstant()
        );
    }

    private void requireManager(AuthUser u) {
        if (!u.isAdmin()) throw AppException.forbidden("Reservation management requires owner or manager");
    }

    private void validateParty(int count) {
        if (count < 1 || count > 50) throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_PARTY_SIZE", "Party size must be between 1 and 50");
    }

    private int normalizeDuration(Integer dur) {
        int val = dur == null ? DEFAULT_DURATION_MINUTES : dur;
        if (val < 15 || val > MAX_DURATION_MINUTES) {
            throw new AppException(HttpStatus.BAD_REQUEST, "INVALID_BOOKING_RANGE", "Duration must be between 15 and " + MAX_DURATION_MINUTES + " minutes");
        }
        return val;
    }

    private void validateGuest(String name, String phone, String email) {
        if (name == null || name.isBlank() || name.trim().length() > 120) {
            throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Guest name is required (max 120 characters)");
        }
        if (phone == null || !phone.trim().matches("\\+[1-9][0-9]{7,14}")) {
            throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Phone must be in international E.164 format (e.g. +919876543210)");
        }
        if (email != null && !email.isBlank() && (email.trim().length() > 160 || !email.contains("@"))) {
            throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Provide a valid email address");
        }
    }

    private String normalizeSource(String source) {
        if (source == null || source.isBlank()) return "STAFF";
        String up = source.trim().toUpperCase(Locale.ROOT);
        if (!Set.of("STAFF", "PHONE", "WALK_IN", "ONLINE", "PARTNER").contains(up)) {
            throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION", "Invalid reservation source");
        }
        return up;
    }

    private String normalizeNullable(String raw) {
        if (raw == null) return null;
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private Timestamp ts(Instant instant) {
        return Timestamp.from(instant);
    }

    private boolean isOverlapViolation(Throwable error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof SQLException sql && "23P01".equals(sql.getSQLState())) return true;
        }
        return false;
    }
}
