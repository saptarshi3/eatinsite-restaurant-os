package com.infinitycorp.resto.staff.api;
import com.infinitycorp.resto.staff.service.*;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MultipartFile;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import jakarta.servlet.http.HttpServletRequest;
import java.util.*;
@RestController
public class StaffController {
 @io.swagger.v3.oas.annotations.media.Schema(name="StaffSend")
 public record Send(@NotBlank @Size(max=20) String phone,@NotBlank @Size(max=128) String inviteCode,@NotBlank @Size(max=4096) String captcha) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="StaffVerify")
 public record Verify(@NotBlank @Size(max=20) String phone,@NotBlank @Size(max=128) String inviteCode,@NotBlank @Pattern(regexp="[0-9]{6}") String otp) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="StaffForm")
 public record Form(@NotBlank @Size(max=120) String fullName,@NotBlank @Email @Size(max=255) String email,@NotBlank @Size(max=20) String phone,@NotBlank @Size(max=64) String password,@NotBlank @Size(max=64) String confirmPassword,@NotBlank @Size(max=128) String inviteCode) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="StaffReason")
 public record Reason(@NotBlank @Size(max=300) String reason) {}
 private final OnboardingService onboarding;private final StaffService staff;
 public StaffController(OnboardingService onboarding,StaffService staff){this.onboarding=onboarding;this.staff=staff;}
 @PostMapping("/api/admin/invite-code/rotate") public Map<String,String> rotate(@AuthenticationPrincipal AuthUser admin){return Map.of("inviteCode",onboarding.rotate(admin));}
 @PostMapping("/api/staff/otp/send") @ResponseStatus(HttpStatus.ACCEPTED) public void send(@Valid @RequestBody Send r,HttpServletRequest req){onboarding.send(r.phone(),r.inviteCode(),r.captcha(),req.getRemoteAddr());}
 @PostMapping("/api/staff/otp/verify") public Map<String,String> verify(@Valid @RequestBody Verify r,HttpServletRequest req){return Map.of("registrationToken",onboarding.verify(r.phone(),r.inviteCode(),r.otp(),req.getRemoteAddr()));}
 @PostMapping(value="/api/staff/register",consumes="multipart/form-data") @ResponseStatus(HttpStatus.CREATED)
 public Map<String,UUID> register(@RequestHeader("X-Registration-Token") @Size(max=4096) String token,@Valid @ModelAttribute Form r,@RequestPart("document") MultipartFile doc){return Map.of("id",staff.register(token,r.inviteCode(),r.fullName(),r.email(),r.phone(),r.password(),r.confirmPassword(),doc));}
 @GetMapping("/api/admin/staff/pending") public List<StaffService.StaffView> pending(@AuthenticationPrincipal AuthUser a){return staff.list(a,true);}
 @GetMapping("/api/admin/staff") public List<StaffService.StaffView> list(@AuthenticationPrincipal AuthUser a){return staff.list(a,false);}
 @GetMapping("/api/admin/staff/summary") public Map<String,Long> summary(@AuthenticationPrincipal AuthUser a){return staff.summary(a);}
 @GetMapping("/api/admin/staff/{id}/document") public Map<String,String> document(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id){return Map.of("url",staff.document(a,id));}
 @PostMapping("/api/admin/staff/{id}/approve") @ResponseStatus(HttpStatus.NO_CONTENT) public void approve(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id){staff.review(a,id,"APPROVED",null);}
 @PostMapping("/api/admin/staff/{id}/reject") @ResponseStatus(HttpStatus.NO_CONTENT) public void reject(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id,@Valid @RequestBody Reason r){staff.review(a,id,"REJECTED",r.reason());}
 @PatchMapping("/api/admin/staff/{id}/suspend") @ResponseStatus(HttpStatus.NO_CONTENT) public void suspend(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id){staff.suspend(a,id);}
}
