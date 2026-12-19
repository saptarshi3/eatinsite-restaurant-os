package com.infinitycorp.resto.loyalty;

import com.infinitycorp.resto.common.AuthUser;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/admin/loyalty")
public class LoyaltyController {
 public record Identify(@NotBlank @Size(max=64) String phone){@Override public String toString(){return "Identify[phone=REDACTED]";}}
 public record Adjustment(@NotNull @JsonDeserialize(using=LoyaltyJson.ExactLong.class) Long pointsDelta,@NotBlank @Size(max=300) String reason,UUID orderId,UUID billId){}
 private final LoyaltyPolicy policy;private final LoyaltyAccounts accounts;
 public LoyaltyController(LoyaltyPolicy policy,LoyaltyAccounts accounts){this.policy=policy;this.accounts=accounts;}
 @GetMapping("/policy") public ResponseEntity<LoyaltyPolicy.Policy> policy(@AuthenticationPrincipal AuthUser u){return response(policy.read(u));}
 @PutMapping("/policy") public ResponseEntity<LoyaltyPolicy.Policy> policy(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody LoyaltyPolicy.Policy p){return response(policy.update(u,p));}
 @PostMapping("/accounts") public ResponseEntity<LoyaltyAccounts.Account> identify(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody Identify r){return response(accounts.identify(u,r.phone()));}
 @GetMapping("/accounts/{id}") public ResponseEntity<LoyaltyAccounts.Account> account(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return response(accounts.read(u,id));}
 @GetMapping("/accounts/{id}/transactions") public ResponseEntity<List<LoyaltyAccounts.Entry>> entries(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return response(accounts.transactions(u,id));}
 @PostMapping("/accounts/{id}/adjustments") public ResponseEntity<LoyaltyAccounts.Entry> adjust(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@RequestHeader(value="Idempotency-Key",required=false) String key,@Valid @RequestBody Adjustment r){return response(accounts.adjust(u,id,r.pointsDelta(),r.reason(),key,r.orderId(),r.billId()));}
 private <T> ResponseEntity<T> response(T value){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(value);}
}
