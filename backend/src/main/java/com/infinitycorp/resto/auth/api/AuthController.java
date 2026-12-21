package com.infinitycorp.resto.auth.api;
import com.infinitycorp.resto.auth.service.*;
import com.infinitycorp.resto.auth.repo.AuthRepository;
import com.infinitycorp.resto.common.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import jakarta.servlet.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.http.*;
import java.time.Duration;
import java.util.Map;
/**
 * Staff authentication REST controller handling login, refresh-cookie rotation, logout,
 * authenticated profile/tenant identity lookup, and password setup/reset flows.
 *
 * <p>Access tokens are returned in the response body for in-memory storage; refresh tokens are
 * delivered in a {@code HttpOnly; Secure; SameSite=Strict} cookie scoped to {@code /api/auth}.
 */
@RestController @RequestMapping("/api/auth")
@io.swagger.v3.oas.annotations.security.SecurityScheme(name="staffBearer",type=io.swagger.v3.oas.annotations.enums.SecuritySchemeType.HTTP,scheme="bearer",bearerFormat="JWT")
@io.swagger.v3.oas.annotations.tags.Tag(name="Staff authentication")
public class AuthController {
 @io.swagger.v3.oas.annotations.media.Schema(name="AuthCredentials")
 public record Credentials(@NotBlank @Size(max=255) String identifier,@NotBlank @Size(max=72) String password,@Pattern(regexp="[0-9]{6}") String otp) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="AuthPassword")
 public record Password(@NotBlank @Size(max=128) String token,@NotBlank @Size(max=64) String newPassword) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="AuthForgot")
 public record Forgot(@NotBlank @Size(max=255) String identifier) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="AuthAccess")
 public record Access(String accessToken,String role,String name,java.util.UUID restaurantId) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="AuthMe")
 public record Me(java.util.UUID userId,java.util.UUID restaurantId,String role,String name,String email,String phone,String status,String restaurantName,String restaurantAddress,String restaurantGstin,String restaurantTimezone) {}
 private final AuthService auth;private final PasswordLinks links;private final AuthRepository users;private final AuthRateLimit limits;
 public AuthController(AuthService auth,PasswordLinks links,AuthRepository users,AuthRateLimit limits) {this.auth=auth;this.links=links;this.users=users;this.limits=limits;}
 @PostMapping("/login") public Access login(@Valid @RequestBody Credentials r,HttpServletRequest req,HttpServletResponse res) { limits.check("login:"+req.getRemoteAddr(),30);return respond(auth.login(r.identifier(),r.password(),r.otp()),res); }
 @PostMapping("/refresh") public Access refresh(@CookieValue(name="rt",defaultValue="") String token,HttpServletRequest req,HttpServletResponse res) {limits.check("refresh:"+req.getRemoteAddr(),60);return respond(auth.refresh(token),res);}
 @io.swagger.v3.oas.annotations.security.SecurityRequirement(name="staffBearer")
 @PostMapping("/logout") @ResponseStatus(HttpStatus.NO_CONTENT)
 public void logout(@AuthenticationPrincipal AuthUser user,@CookieValue(name="rt",defaultValue="") String token,@RequestParam(defaultValue="false") boolean all,HttpServletResponse res) { if(all){if(user==null)throw new AppException(HttpStatus.UNAUTHORIZED,"UNAUTHORIZED","Staff authentication required for all-session logout");auth.logout(user,token,true);}else auth.logoutCookie(token);cookie(res,"",Duration.ZERO); }
 @io.swagger.v3.oas.annotations.security.SecurityRequirement(name="staffBearer")
 @GetMapping("/me") public Me me(@AuthenticationPrincipal AuthUser user) {var u=users.id(user.userId()).filter(staff->staff.restaurantId().equals(user.restaurantId())).orElseThrow(()->AppException.notFound("Staff"));var contact=users.contact(user.userId(),user.restaurantId()).orElse(new AuthRepository.StaffContact(null,null,u.status()));var restaurant=users.restaurantIdentity(user.restaurantId());return new Me(user.userId(),user.restaurantId(),user.role().name(),u.name(),contact.email(),contact.phone(),contact.status(),restaurant.name(),restaurant.address(),restaurant.gstin(),restaurant.timezone());}
 @PostMapping("/set-password") @ResponseStatus(HttpStatus.NO_CONTENT)
 public void password(@Valid @RequestBody Password r,HttpServletRequest req) {limits.check("set-password:"+req.getRemoteAddr(),10);auth.setPassword(r.token(),r.newPassword());}
 @PostMapping("/forgot-password") @ResponseStatus(HttpStatus.ACCEPTED)
 public void forgot(@Valid @RequestBody Forgot r,HttpServletRequest req) {limits.check("forgot:"+req.getRemoteAddr(),5);links.forgot(r.identifier());}
 private Access respond(AuthService.Login result,HttpServletResponse res) {cookie(res,result.refreshRaw(),Duration.ofDays(14));return new Access(result.accessToken(),result.role(),result.name(),result.restaurantId());}
 private void cookie(HttpServletResponse res,String raw,Duration age) {res.addHeader(HttpHeaders.SET_COOKIE,ResponseCookie.from("rt",raw).httpOnly(true).secure(true).sameSite("Strict").path("/api/auth").maxAge(age).build().toString());}
}
