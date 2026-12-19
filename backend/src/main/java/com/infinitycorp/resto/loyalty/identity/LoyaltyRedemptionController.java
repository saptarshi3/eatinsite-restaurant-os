package com.infinitycorp.resto.loyalty.identity;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.loyalty.*;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/session/loyalty/redemption")
public class LoyaltyRedemptionController {
 @io.swagger.v3.oas.annotations.media.Schema(name="LoyaltyRedemptionRequest")
 public record Redeem(@NotNull @Min(1) @JsonDeserialize(using=LoyaltyJson.ExactLong.class) Long points,
  @NotNull @Min(0) @JsonDeserialize(using=LoyaltyJson.ExactLong.class) Long billVersion,
  @NotNull @Min(1) @JsonDeserialize(using=LoyaltyJson.ExactLong.class) Long expectedValuePaise){}
 private final LoyaltyRedemption redemption;private final LoyaltyDeviceTokens tokens;private final String origin;
 public LoyaltyRedemptionController(LoyaltyRedemption redemption,LoyaltyDeviceTokens tokens,@Value("${app.public-origin:http://localhost:5173}") String origin){this.redemption=redemption;this.tokens=tokens;this.origin=origin;}
 @io.swagger.v3.oas.annotations.Operation(description="Requires guest token and nominated device cookie. Optional points selects a whole-unit preview; omitted points previews the maximum. Returns nominal policy discount and actual payable reduction after existing rupee rounding. Due earned lots are expired before quoting. Redeem before payment request or payer shares.")
 @GetMapping("/preview") public ResponseEntity<LoyaltyRedemption.Quote> preview(@AuthenticationPrincipal GuestSession g,HttpServletRequest req,@RequestParam(required=false) Long points){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(redemption.preview(g,identity(g,req),points));}
 @io.swagger.v3.oas.annotations.Operation(description="One redemption per OPEN bill. Uses Idempotency-Key plus {points,billVersion,expectedValuePaise}. Atomic immutable ledger and post-GST discount; no spending when invoice rounding would produce zero payable reduction.")
 @PostMapping public ResponseEntity<LoyaltyRedemption.Result> redeem(@AuthenticationPrincipal GuestSession g,HttpServletRequest req,@RequestHeader("Idempotency-Key") String key,@Valid @RequestBody Redeem body){return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(redemption.redeem(g,identity(g,req),key,body.points(),body.billVersion(),body.expectedValuePaise()));}
 private LoyaltyDeviceTokens.Claims identity(GuestSession g,HttpServletRequest req){
  if(req.getHeader("Origin")!=null&&!origin.equals(req.getHeader("Origin")))throw AppException.forbidden("Origin is not trusted");
  String raw=null;if(req.getCookies()!=null)for(var c:req.getCookies())if(c.getName().equals(tokens.cookieName(g))){if(raw!=null)throw LoyaltyDeviceTokens.invalid();raw=c.getValue();}
  if(raw==null)throw LoyaltyDeviceTokens.invalid();return tokens.parse(g,raw);
 }
}
