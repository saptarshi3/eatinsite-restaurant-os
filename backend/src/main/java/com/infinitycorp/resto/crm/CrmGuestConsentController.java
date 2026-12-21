package com.infinitycorp.resto.crm;

import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.common.GuestSession;
import com.infinitycorp.resto.crm.CrmDtos.ConsentItem;
import com.infinitycorp.resto.crm.CrmDtos.GuestConsentRequest;
import com.infinitycorp.resto.loyalty.identity.LoyaltyDeviceTokens;
import com.infinitycorp.resto.loyalty.identity.LoyaltyIdentityBindings;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/session/crm/consents")
public class CrmGuestConsentController {
  private final CrmCustomerService customers;
  private final LoyaltyIdentityBindings identities;
  private final LoyaltyDeviceTokens tokens;
  private final String origin;

  public CrmGuestConsentController(
      CrmCustomerService customers,
      LoyaltyIdentityBindings identities,
      LoyaltyDeviceTokens tokens,
      @Value("${app.public-origin:http://localhost:5173}") String origin
  ) {
    this.customers = customers;
    this.identities = identities;
    this.tokens = tokens;
    this.origin = origin;
  }

  @PostMapping("/{channel}")
  public ResponseEntity<ConsentItem> recordConsent(
      @AuthenticationPrincipal GuestSession guest,
      HttpServletRequest req,
      @PathVariable String channel,
      @Valid @RequestBody GuestConsentRequest request
  ) {
    if (guest == null) {
      throw new AppException(org.springframework.http.HttpStatus.UNAUTHORIZED, "BAD_GUEST_TOKEN", "Guest session is required");
    }
    LoyaltyDeviceTokens.Claims claims = identity(guest, req);
    var device = identities.current(guest, claims);
    if (device.accountId() == null) {
      throw AppException.forbidden("Verify your phone number before updating marketing consent");
    }
    ConsentItem updated = customers.recordGuestConsent(
        guest.restaurantId(), device.accountId(), guest.sessionId(), claims.deviceId(), channel, request
    );
    return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(updated);
  }

  private LoyaltyDeviceTokens.Claims identity(GuestSession g, HttpServletRequest req) {
    if (req.getHeader("Origin") != null && !origin.equals(req.getHeader("Origin"))) {
      throw AppException.forbidden("Origin is not trusted");
    }
    String raw = null;
    if (req.getCookies() != null) {
      for (var c : req.getCookies()) {
        if (c.getName().equals(tokens.cookieName(g))) {
          if (raw != null) throw LoyaltyDeviceTokens.invalid();
          raw = c.getValue();
        }
      }
    }
    if (raw == null) throw LoyaltyDeviceTokens.invalid();
    return tokens.parse(g, raw);
  }
}
