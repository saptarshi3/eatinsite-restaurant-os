package com.infinitycorp.resto.billing.api;
import com.infinitycorp.resto.billing.service.RefundService;
import com.infinitycorp.resto.common.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
@RestController
public class RefundController {
 public record Request(@Min(1) long amountPaise,@NotBlank @Size(max=300) String reason){}
 private final RefundService refunds;public RefundController(RefundService refunds){this.refunds=refunds;}
 @PostMapping("/api/admin/payments/{id}/refund") public Map<String,UUID> refund(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@RequestHeader("Idempotency-Key") String key,@Valid @RequestBody Request r){UUID request=refunds.request(u,id,r.amountPaise(),r.reason(),key);refunds.process(request);return Map.of("id",request);}
 @GetMapping("/api/admin/refunds") public List<Map<String,Object>> list(@AuthenticationPrincipal AuthUser u){return refunds.list(u);}
}
