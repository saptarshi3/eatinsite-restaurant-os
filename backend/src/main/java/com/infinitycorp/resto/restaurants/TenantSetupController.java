package com.infinitycorp.resto.restaurants;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class TenantSetupController {
 private final TenantOnboarding onboarding;
 public TenantSetupController(TenantOnboarding onboarding){this.onboarding=onboarding;}
 @GetMapping("/api/admin/tenant/setup")
 @io.swagger.v3.oas.annotations.Operation(description="Tenant-scoped initial setup facts, not a production/payment readiness certification. Tenant creation remains the existing trusted --create-restaurant operator command; no public owner-claim API.")
 public ResponseEntity<TenantOnboarding.Setup> setup(@AuthenticationPrincipal AuthUser u){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(onboarding.setup(u));}
}
