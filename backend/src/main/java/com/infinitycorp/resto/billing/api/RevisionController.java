package com.infinitycorp.resto.billing.api;
import com.infinitycorp.resto.billing.service.*;
import com.infinitycorp.resto.common.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
@RestController
public class RevisionController {
 public record Proposal(@Min(-100000000000L) @Max(100000000000L) long proposedDeltaPaise,@NotBlank @Size(max=300) String reason){}
 public record Close(boolean accountingReviewRequired){}
 private final FinancialHistory history;private final BillingService billing;
 public RevisionController(FinancialHistory history,BillingService billing){this.history=history;this.billing=billing;}
 @PostMapping("/api/admin/bills/{id}/revisions") public Map<String,Object> open(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody BillingDtos.Reason r){billing.reopen(u,id,r.reason());return history.list(u,id).stream().filter(v->"OPEN".equals(v.get("status"))).findFirst().orElseThrow();}
 @GetMapping("/api/admin/bills/{id}/revisions") public List<Map<String,Object>> list(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return history.list(u,id);}
 @GetMapping("/api/admin/revisions/{id}/entries") public List<Map<String,Object>> entries(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return history.entries(u,id);}
 @PostMapping("/api/admin/revisions/{id}/entries") public void entry(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Proposal p){history.entry(u,id,p.proposedDeltaPaise(),p.reason());}
 @PostMapping("/api/admin/revisions/{id}/close") public void close(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@RequestBody Close p){history.close(u,id,p.accountingReviewRequired());}
}
