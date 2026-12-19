package com.infinitycorp.resto.partner;
import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.sessions.service.SessionService;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
@RestController
public class ReservationLifecycleController {
 public record Cancellation(@NotBlank @Size(max=300) String reason){}
 public record DepositRefund(@NotNull @Min(1) @com.fasterxml.jackson.databind.annotation.JsonDeserialize(using=ReservationDepositPolicyController.PaiseDeserializer.class) Long amountPaise){}
 private final ReservationLifecycle lifecycle;private final ReservationLifecyclePolicy policies;private final ReservationRefunds refunds;private final ReservationDepositSettlement settlement;
 public ReservationLifecycleController(ReservationLifecycle lifecycle,ReservationLifecyclePolicy policies,ReservationRefunds refunds,ReservationDepositSettlement settlement){this.lifecycle=lifecycle;this.policies=policies;this.refunds=refunds;this.settlement=settlement;}
 @GetMapping("/api/admin/reservation-lifecycle-policy") public ReservationLifecyclePolicy.Policy policy(@AuthenticationPrincipal AuthUser u){return policies.read(u);}
 @PutMapping("/api/admin/reservation-lifecycle-policy") public ReservationLifecyclePolicy.Policy policy(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody ReservationLifecyclePolicy.Policy p){return policies.update(u,p);}
 @PostMapping("/api/partner/reservations/{id}/cancel") public Map<String,Object> cancelPartner(@AuthenticationPrincipal PartnerPrincipal p,@PathVariable UUID id,@Valid @RequestBody Cancellation r){return lifecycle.cancelPartner(p,id,r.reason());}
 @PostMapping("/api/reservations/{id}/cancel") public Map<String,Object> cancelStaff(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Cancellation r){return lifecycle.cancelStaff(u,id,r.reason());}
 @PostMapping("/api/reservations/{id}/arrive") public SessionService.State arrive(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return lifecycle.arrive(u,id);}
 @PostMapping("/api/partner/reservations/{id}/confirm-zero-deposit") public Map<String,Object> confirmPartner(@AuthenticationPrincipal PartnerPrincipal p,@PathVariable UUID id){return lifecycle.confirmZeroPartner(p,id);}
 @PostMapping("/api/reservations/{id}/confirm-zero-deposit") public Map<String,Object> confirmStaff(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return lifecycle.confirmZeroStaff(u,id);}
 @PostMapping("/api/admin/reservations/{id}/deposit-refund") public Map<String,Object> refund(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@RequestHeader(value="Idempotency-Key",required=false) String key,@Valid @RequestBody DepositRefund r){return refunds.request(u,id,r.amountPaise(),key);}
 @PostMapping("/api/admin/reservation-deposit-refunds/{id}/reconcile") public Map<String,Object> recover(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return refunds.recover(u,id);}
 @PostMapping("/api/webhooks/reservation-deposit") public void webhook(@RequestBody byte[] raw,@RequestHeader(value="X-Razorpay-Signature",required=false) String signature){settlement.webhook(raw,signature);}
}
