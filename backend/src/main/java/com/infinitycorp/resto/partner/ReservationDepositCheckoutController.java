package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.common.AppException;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
public class ReservationDepositCheckoutController {
    private final ReservationDepositCheckout checkout;
    public ReservationDepositCheckoutController(ReservationDepositCheckout checkout) { this.checkout = checkout; }

    @PostMapping("/api/partner/reservations/{reservationId}/deposit-checkout")
    public ResponseEntity<ReservationDepositCheckout.DepositCheckout> start(
            @AuthenticationPrincipal PartnerPrincipal partner, @PathVariable UUID reservationId,
            @RequestHeader(value="Idempotency-Key", required=false) String key,
            @RequestBody(required=false) Map<String,Object> body) {
        if (body != null && !body.isEmpty()) throw new AppException(HttpStatus.BAD_REQUEST, "VALIDATION",
                "Deposit checkout accepts no request body fields");
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(checkout.start(partner, reservationId, key));
    }
}
