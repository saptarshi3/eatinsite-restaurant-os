package com.infinitycorp.resto.billing.api;
import com.infinitycorp.resto.billing.service.*;
import com.infinitycorp.resto.common.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
@RestController
public class SplitController {
 public record Allocation(@NotBlank String mode,@NotEmpty @Size(max=20) List<SplitService.Payer> payers){}
 private final SplitService splits;private final BillingService bills;
 public SplitController(SplitService splits,BillingService bills){this.splits=splits;this.bills=bills;}
 @GetMapping("/api/bills/{id}/shares") public List<SplitService.Share> list(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return splits.list(u,id);}
 @GetMapping("/api/session/shares") public List<SplitService.Share> guest(@AuthenticationPrincipal GuestSession g){return splits.guest(g);}
 @DeleteMapping("/api/bills/{id}/shares") public void clear(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){splits.clear(u,id);}
 @PostMapping("/api/bills/{id}/shares") public List<SplitService.Share> create(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Allocation r){return splits.allocate(u,id,r.mode(),r.payers());}
 @PostMapping("/api/bills/{id}/shares/{share}/payments") public BillingDtos.Paid pay(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@PathVariable UUID share,@RequestHeader("Idempotency-Key") String key,@Valid @RequestBody BillingDtos.Manual r){return bills.recordAllocated(u,id,key,r,share);}
}
