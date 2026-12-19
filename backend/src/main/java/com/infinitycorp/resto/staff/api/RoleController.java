package com.infinitycorp.resto.staff.api;
import com.infinitycorp.resto.auth.service.PasswordLinks;
import com.infinitycorp.resto.common.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
@RestController
public class RoleController {
 public record Invite(@NotBlank @Size(max=120) String fullName,@NotBlank @Email @Size(max=255) String email,@NotBlank @Size(max=20) String phone,@NotNull Role role){}
 private final PasswordLinks links;private final AuditService audit;
 public RoleController(PasswordLinks links,AuditService audit){this.links=links;this.audit=audit;}
 @PostMapping("/api/admin/staff/invite") @org.springframework.transaction.annotation.Transactional public Map<String,UUID> invite(@AuthenticationPrincipal AuthUser u,@Valid @RequestBody Invite r){UUID id=links.inviteStaff(u,r.fullName(),r.email(),r.phone(),r.role());audit.log(u,"STAFF_INVITED","app_user",id.toString(),Map.of("role",r.role().name()));return Map.of("id",id);}
}
