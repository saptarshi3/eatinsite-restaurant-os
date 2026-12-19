package com.infinitycorp.resto.loyalty.identity;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.staff.service.OnboardingService;
import com.fasterxml.jackson.core.*;
import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.io.IOException;
import java.util.*;
import java.util.function.Supplier;

@RestController
@RequestMapping("/api/session/loyalty")
public class LoyaltySessionController {
 public static class ExactBoolean extends JsonDeserializer<Boolean>{
  @Override public Boolean deserialize(JsonParser p,DeserializationContext c)throws IOException{if(p.currentToken()==JsonToken.VALUE_TRUE)return true;if(p.currentToken()==JsonToken.VALUE_FALSE)return false;return (Boolean)c.handleUnexpectedToken(Boolean.class,p);}
 }
 @io.swagger.v3.oas.annotations.media.Schema(name="LoyaltyOtpSend")
 public record Send(@NotBlank @Size(max=64) String phone,@NotNull @AssertTrue @JsonDeserialize(using=ExactBoolean.class) Boolean optIn,@JsonDeserialize(using=ExactBoolean.class) Boolean replaceIdentity){@Override public String toString(){return "LoyaltyOtpSend[REDACTED]";}}
 @io.swagger.v3.oas.annotations.media.Schema(name="LoyaltyOtpVerify")
 public record Verify(@NotNull UUID challengeId,@NotBlank @Size(max=64) String phone,@NotBlank @Pattern(regexp="[0-9]{6}") String code,@JsonDeserialize(using=ExactBoolean.class) Boolean nominateForBill){@Override public String toString(){return "LoyaltyOtpVerify[REDACTED]";}}
 @io.swagger.v3.oas.annotations.media.Schema(name="LoyaltyOtpSent")
 public record Sent(UUID challengeId,int expiresInSeconds){}
 private final LoyaltyDeviceTokens tokens;private final LoyaltyOtpChallenges otp;private final LoyaltyIdentityBindings bindings;private final String origin;
 public LoyaltySessionController(LoyaltyDeviceTokens tokens,LoyaltyOtpChallenges otp,LoyaltyIdentityBindings bindings,@Value("${app.public-origin:http://localhost:5173}") String origin){this.tokens=tokens;this.otp=otp;this.bindings=bindings;this.origin=origin;}

 @PostMapping("/otp/send")
 @io.swagger.v3.oas.annotations.Operation(description="Guest token required. Explicit optIn=true. Establishes a separate HttpOnly device cookie, scoped to the QR session; never returns an OTP or phone. replaceIdentity=true is required for an already linked device.")
 public ResponseEntity<Sent> send(@AuthenticationPrincipal GuestSession g,@Valid @RequestBody Send body,HttpServletRequest req,HttpServletResponse res){return guarded(g,req,res,()->{
  if(!Boolean.TRUE.equals(body.optIn()))throw new AppException(HttpStatus.BAD_REQUEST,"OPT_IN_REQUIRED","Explicit opt-in is required");tokens.requireConfigured();String phone=phone(body.phone());
  var pending=otp.send(g,credential(g,req,false),phone,Boolean.TRUE.equals(body.replaceIdentity()),req.getRemoteAddr());var d=pending.device();
  res.addHeader(HttpHeaders.SET_COOKIE,tokens.cookie(g,tokens.issue(d.claims(),d.expiresAt()),d.expiresAt()).toString());return response(new Sent(pending.challenge(),LoyaltyOtpChallenges.EXPIRY_SECONDS));
 });}

 @PostMapping("/otp/verify")
 @io.swagger.v3.oas.annotations.Operation(description="Guest token AND device cookie returned by send required. Successful single-use phone verification rotates the device credential. nominateForBill=true is an explicit bill nomination; a different account cannot displace another device's nomination.")
 public ResponseEntity<LoyaltyIdentityBindings.Status> verify(@AuthenticationPrincipal GuestSession g,@Valid @RequestBody Verify body,HttpServletRequest req,HttpServletResponse res){return guarded(g,req,res,()->{
  var claims=credential(g,req,true);bindings.current(g,claims);
  var proof=otp.verify(g,claims,body.challengeId(),phone(body.phone()),body.code(),req.getRemoteAddr());
  // Redis proof is consumed before SQL work. A SQL failure cannot make that proof reusable.
  var linked=bindings.complete(g,proof,Boolean.TRUE.equals(body.nominateForBill()));var d=linked.device();
  res.addHeader(HttpHeaders.SET_COOKIE,tokens.cookie(g,tokens.issue(d.claims(),d.expiresAt()),d.expiresAt()).toString());return response(linked.status());
 });}

 @GetMapping
 @io.swagger.v3.oas.annotations.Operation(description="Returns only this device's verified identity and own nomination flag. No device cookie means unlinked; a shared guest token alone never reveals another diner's account.")
 public ResponseEntity<LoyaltyIdentityBindings.Status> get(@AuthenticationPrincipal GuestSession g,HttpServletRequest req,HttpServletResponse res){return guarded(g,req,res,()->response(bindings.status(g,credential(g,req,false))));}

 @DeleteMapping
 @io.swagger.v3.oas.annotations.Operation(description="Revokes only this device's identity and its own bill nomination. Guest token required; other devices and nominations are untouched. Clears the HttpOnly cookie.")
 public ResponseEntity<Void> unlink(@AuthenticationPrincipal GuestSession g,HttpServletRequest req,HttpServletResponse res){return guarded(g,req,res,()->{
  var claims=credential(g,req,false);bindings.unlink(g,claims);if(claims!=null)otp.discard(claims);res.addHeader(HttpHeaders.SET_COOKIE,tokens.clear(g).toString());return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
 });}

 private LoyaltyDeviceTokens.Claims credential(GuestSession g,HttpServletRequest req,boolean required){
  String raw=null;if(req.getCookies()!=null)for(var c:req.getCookies())if(c.getName().equals(tokens.cookieName(g))){if(raw!=null)throw LoyaltyDeviceTokens.invalid();raw=c.getValue();}
  if(raw==null){if(required)throw LoyaltyDeviceTokens.invalid();return null;}return tokens.parse(g,raw);
 }
 private <T> ResponseEntity<T> guarded(GuestSession g,HttpServletRequest req,HttpServletResponse res,Supplier<ResponseEntity<T>> work){
  try{if(req.getHeader("Origin")!=null&&!origin.equals(req.getHeader("Origin")))throw AppException.forbidden("Origin is not trusted");return work.get();}
  catch(AppException failed){if(failed.status()==HttpStatus.UNAUTHORIZED)res.addHeader(HttpHeaders.SET_COOKIE,tokens.clear(g).toString());throw failed;}
 }
 private String phone(String raw){if(raw==null||raw.length()>64)throw new AppException(HttpStatus.BAD_REQUEST,"INVALID_PHONE","Use an E.164 phone number");return OnboardingService.normalize(raw);}
 private <T> ResponseEntity<T> response(T body){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);}
}
