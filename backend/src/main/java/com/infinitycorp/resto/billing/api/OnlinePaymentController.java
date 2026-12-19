package com.infinitycorp.resto.billing.api;
import com.infinitycorp.resto.billing.service.OnlinePayments;
import com.infinitycorp.resto.common.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
@RestController
public class OnlinePaymentController {
 public record Start(@Min(1) Long amountPaise,UUID shareId){}
 public record Simulation(boolean captured){}
 private final OnlinePayments payments;public OnlinePaymentController(OnlinePayments payments){this.payments=payments;}
 @PostMapping("/api/session/payments/start") public OnlinePayments.Checkout start(@AuthenticationPrincipal GuestSession g,@Valid @RequestBody Start r){return payments.startShare(g,r.amountPaise(),r.shareId());}
 @GetMapping("/api/session/payments") public List<Map<String,Object>> list(@AuthenticationPrincipal GuestSession g){return payments.guest(g);}
 @PostMapping("/api/session/payments/{id}/simulate") public void simulate(@AuthenticationPrincipal GuestSession g,@PathVariable UUID id,@RequestBody Simulation r){payments.simulate(g,id,r.captured());}
 @PostMapping("/api/webhooks/payment") public void webhook(@RequestBody byte[] raw,@RequestHeader(name="X-Razorpay-Signature",required=false) String signature){payments.webhook(raw,signature);}
}
