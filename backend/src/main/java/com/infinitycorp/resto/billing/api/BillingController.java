package com.infinitycorp.resto.billing.api;
import com.infinitycorp.resto.billing.api.BillingDtos.*;
import com.infinitycorp.resto.billing.service.BillingService;
import com.infinitycorp.resto.common.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import java.util.*;
/**
 * REST controller for guest bill previews/requests, staff billing operations, manual counter
 * payments, write-offs, and unauthenticated capability-token receipt retrieval.
 *
 * <p>All payment recording endpoints require an {@code Idempotency-Key} header to guard against
 * duplicate charges on network retry. Role restrictions are enforced in {@link BillingService}.
 */
@RestController
public class BillingController {
 private final BillingService billing;
 public BillingController(BillingService billing){this.billing=billing;}
 @GetMapping("/api/session/bill") public Bill guest(@AuthenticationPrincipal GuestSession g){return billing.guest(g);}
 @PostMapping("/api/session/bill/request") public Bill request(@AuthenticationPrincipal GuestSession g){return billing.request(g);}
 @GetMapping("/api/bills") public List<Bill> list(@AuthenticationPrincipal AuthUser u){return billing.list(u);}
 @GetMapping("/api/bills/{id}") public Bill staff(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return billing.staff(u,id);}
 @PostMapping("/api/bills/{id}/request") public Bill request(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody(required=false) Adjust r){return billing.requestStaff(u,id,r==null?null:r.discountPaise(),r==null?null:r.reason());}
 @PostMapping("/api/bills/{id}/reopen") public void reopen(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Reason r){billing.reopen(u,id,r.reason());}
 @GetMapping("/api/bills/{id}/payments") public List<Payment> payments(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return billing.payments(u,id);}
 @GetMapping("/api/bills/payments") public List<Payment> paymentsForBills(@AuthenticationPrincipal AuthUser u,@RequestParam(required=false) List<UUID> billIds){return billing.paymentsForBills(u,billIds==null?List.of():billIds);}
 @PostMapping("/api/bills/{id}/payments") public Paid payment(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@RequestHeader("Idempotency-Key") @Size(min=8,max=64) String key,@Valid @RequestBody Manual r){return billing.record(u,id,key,r);}
 @PostMapping("/api/bills/{id}/write-off") public void writeOff(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Reason r){billing.writeOff(u,id,r.reason());}
 @GetMapping("/api/public/receipts/{token}") public Receipt receipt(@PathVariable @Size(max=128) String token){return billing.receipt(token);}
}
