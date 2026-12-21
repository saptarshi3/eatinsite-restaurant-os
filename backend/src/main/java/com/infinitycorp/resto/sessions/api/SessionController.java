package com.infinitycorp.resto.sessions.api;
import com.infinitycorp.resto.sessions.service.*;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.menu.service.MenuService;
import com.infinitycorp.resto.menu.api.MenuDtos.Category;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
/**
 * Handles public QR table scans, join-code authentication, active guest session operations, and
 * staff table-seating / party-size / release endpoints.
 *
 * <p>Public QR routes are guarded by {@link QrScanFacade} rate limits; {@code /api/session/**}
 * routes require an authenticated {@link GuestSession} via {@code X-Session-Token}.
 */
@RestController
public class SessionController {
 @io.swagger.v3.oas.annotations.media.Schema(name="SessionJoin")
 public record Join(@NotBlank @Pattern(regexp="[A-Z2-9]{6}") String code) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="SessionSeat")
 public record Seat(@Min(1) @Max(50) int partySize,boolean holdOnly) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="SessionFree")
 public record Free(@Size(max=300) String writeOffReason) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="SessionPartySize")
 public record PartySize(@Min(1) @Max(50) int partySize) {}
 private final SessionService sessions;private final QrScanFacade scans;private final com.infinitycorp.resto.menu.service.MenuLocalization menu;
 public SessionController(SessionService sessions,QrScanFacade scans,com.infinitycorp.resto.menu.service.MenuLocalization menu){this.sessions=sessions;this.scans=scans;this.menu=menu;}
 @GetMapping("/api/public/t/{token}") public SessionService.Scan scan(@PathVariable @Size(max=128) String token,@RequestHeader(name="X-Session-Token",required=false) String old,HttpServletRequest req){return scans.scan(token,old,req.getRemoteAddr());}
 @PostMapping("/api/public/t/{token}/join") public SessionService.Scan join(@PathVariable @Size(max=128) String token,@Valid @RequestBody Join r,HttpServletRequest req){return scans.join(token,r.code(),req.getRemoteAddr());}
 @GetMapping("/api/session") public SessionService.State current(@AuthenticationPrincipal GuestSession g){return sessions.state(g);}
 @PostMapping("/api/session/heartbeat") public void heartbeat(@AuthenticationPrincipal GuestSession g){sessions.touch(g);}
 @GetMapping("/api/session/join-code") public Map<String,String> code(@AuthenticationPrincipal GuestSession g){return Map.of("code",sessions.code(g));}
 @GetMapping("/api/session/menu") public List<Category> menu(@AuthenticationPrincipal GuestSession g,@RequestParam(required=false) String locale){return menu.menu(g.restaurantId(),locale);}
 @PostMapping("/api/tables/{id}/seat") public SessionService.State seat(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Seat r){return sessions.seat(u,id,r.partySize(),r.holdOnly());}
 @PatchMapping("/api/tables/{id}/party-size") public SessionService.State updatePartySize(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody PartySize r){return sessions.updatePartySize(u,id,r.partySize());}
 @PostMapping("/api/tables/{id}/free") public void free(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody(required=false) Free r){sessions.free(u,id,r==null?null:r.writeOffReason());}
}
