package com.infinitycorp.resto.loyalty.identity;

import com.infinitycorp.resto.common.*;
import io.jsonwebtoken.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import javax.crypto.*;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;

/** Device possession is separate from a shared QR bearer; no phone/account is put in a token. */
@Component
public class LoyaltyDeviceTokens {
 public record Claims(UUID deviceId,UUID restaurantId,UUID sessionId,long generation) {}
 private final byte[] otpKey;private final javax.crypto.SecretKey signingKey;private final boolean configured,secure;
 public LoyaltyDeviceTokens(@Value("${OTP_HMAC_SECRET:}") String otpSecret,@Value("${JWT_SESSION_SECRET:}") String sessionSecret,Environment env){
  configured=otpSecret.length()>=32&&sessionSecret.length()>=32;secure=!env.matchesProfiles("dev");
  byte[] otpRoot=configured?otpSecret.getBytes(StandardCharsets.UTF_8):new byte[32];
  otpKey=mac(otpRoot,"loyalty-otp-hmac-v1");
  byte[] root=configured?sessionSecret.getBytes(StandardCharsets.UTF_8):new byte[32];
  signingKey=io.jsonwebtoken.security.Keys.hmacShaKeyFor(mac(root,"loyalty-device-signing-v1"));
 }
 public void requireConfigured(){if(!configured)throw unavailable();}
 public String tag(String value){requireConfigured();return HexFormat.of().formatHex(mac(otpKey,"loyalty-tag-v1|"+value));}
 public String digest(com.infinitycorp.resto.common.GuestSession g,Claims d,UUID challenge,String phone,String code){requireConfigured();return HexFormat.of().formatHex(mac(otpKey,"loyalty-code-v1|"+g.restaurantId()+"|"+g.sessionId()+"|"+d.deviceId()+"|"+d.generation()+"|"+challenge+"|"+phone+"|"+code));}
 public String issue(Claims d,Instant expires){requireConfigured();return Jwts.builder().issuer("resto-loyalty").subject(d.deviceId().toString()).id(UUID.randomUUID().toString()).claim("typ","loyalty-device").claim("rid",d.restaurantId().toString()).claim("sid",d.sessionId().toString()).claim("generation",d.generation()).issuedAt(new Date()).expiration(Date.from(expires)).signWith(signingKey).compact();}
 public Claims parse(GuestSession g,String raw){
  requireConfigured();
  try{
   if(raw==null||raw.length()>2048)throw new IllegalArgumentException();
   var c=Jwts.parser().verifyWith(signingKey).requireIssuer("resto-loyalty").require("typ","loyalty-device").build().parseSignedClaims(raw).getPayload();
   var d=new Claims(UUID.fromString(c.getSubject()),UUID.fromString(c.get("rid",String.class)),UUID.fromString(c.get("sid",String.class)),c.get("generation",Long.class));
   if(!g.restaurantId().equals(d.restaurantId())||!g.sessionId().equals(d.sessionId())||d.generation()<0)throw new IllegalArgumentException();return d;
  }catch(JwtException|IllegalArgumentException|ClassCastException|NullPointerException invalid){throw invalid();}
 }
 public String cookieName(GuestSession g){return (secure?"__Host-":"")+"resto_loyalty_"+g.sessionId().toString().replace("-","");}
 public ResponseCookie cookie(GuestSession g,String token,Instant expires){return ResponseCookie.from(cookieName(g),token).httpOnly(true).secure(secure).sameSite("Strict").path("/").maxAge(Math.max(0,Duration.between(Instant.now(),expires).getSeconds())).build();}
 public ResponseCookie clear(GuestSession g){return ResponseCookie.from(cookieName(g),"").httpOnly(true).secure(secure).sameSite("Strict").path("/").maxAge(0).build();}
 private byte[] mac(byte[] key,String input){try{var mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec(key,"HmacSHA256"));return mac.doFinal(input.getBytes(StandardCharsets.UTF_8));}catch(java.security.GeneralSecurityException failure){throw unavailable();}}
 public static AppException invalid(){return new AppException(HttpStatus.UNAUTHORIZED,"INVALID_LOYALTY_IDENTITY","Loyalty identity credential is invalid or expired");}
 public static AppException unavailable(){return new AppException(HttpStatus.SERVICE_UNAVAILABLE,"LOYALTY_IDENTITY_UNAVAILABLE","Loyalty verification temporarily unavailable");}
}
