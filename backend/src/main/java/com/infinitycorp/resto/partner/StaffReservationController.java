package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.sessions.service.SessionService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/reservations")
public class StaffReservationController {
    private final StaffReservationService reservations;

    public StaffReservationController(StaffReservationService reservations) {
        this.reservations = reservations;
    }

    @GetMapping("/summary")
    public StaffReservationService.Summary summary(
        @AuthenticationPrincipal AuthUser user,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return reservations.summary(user, date);
    }

    @GetMapping("/availability")
    public List<StaffReservationService.AvailableTable> availability(
        @AuthenticationPrincipal AuthUser user,
        @RequestParam Instant startAt,
        @RequestParam(required = false) Integer durationMinutes,
        @RequestParam int partySize,
        @RequestParam(required = false) String section,
        @RequestParam(required = false) UUID excludeReservationId
    ) {
        return reservations.availability(user, startAt, durationMinutes, partySize, section, excludeReservationId);
    }

    @GetMapping
    public List<StaffReservationService.View> list(
        @AuthenticationPrincipal AuthUser user,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
        @RequestParam(required = false) String status,
        @RequestParam(required = false) UUID tableId,
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "100") int limit
    ) {
        return reservations.list(user, from, to, status, tableId, search, limit);
    }

    @GetMapping("/{id}")
    public StaffReservationService.View get(
        @AuthenticationPrincipal AuthUser user,
        @PathVariable UUID id
    ) {
        return reservations.get(user, id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StaffReservationService.View create(
        @AuthenticationPrincipal AuthUser user,
        @Valid @RequestBody StaffReservationService.CreateRequest req
    ) {
        return reservations.create(user, req);
    }

    @PutMapping("/{id}")
    public StaffReservationService.View update(
        @AuthenticationPrincipal AuthUser user,
        @PathVariable UUID id,
        @Valid @RequestBody StaffReservationService.UpdateRequest req
    ) {
        return reservations.update(user, id, req);
    }

    @PostMapping("/{id}/confirm")
    public StaffReservationService.View confirm(
        @AuthenticationPrincipal AuthUser user,
        @PathVariable UUID id
    ) {
        return reservations.confirm(user, id);
    }

    @PostMapping("/{id}/seat")
    public SessionService.State seatNow(
        @AuthenticationPrincipal AuthUser user,
        @PathVariable UUID id
    ) {
        return reservations.seatNow(user, id);
    }

    @PostMapping("/{id}/complete")
    public StaffReservationService.View complete(
        @AuthenticationPrincipal AuthUser user,
        @PathVariable UUID id
    ) {
        return reservations.complete(user, id);
    }

    @PostMapping("/{id}/no-show")
    public StaffReservationService.View markNoShow(
        @AuthenticationPrincipal AuthUser user,
        @PathVariable UUID id
    ) {
        return reservations.markNoShow(user, id);
    }
}
