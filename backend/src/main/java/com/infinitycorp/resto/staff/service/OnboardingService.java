package com.infinitycorp.resto.staff.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.Tokens;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import java.util.*;
import java.time.*;
import javax.crypto.*;
import javax.crypto.spec.SecretKeySpec;
@Service
public class OnboardingService {
 private final JdbcTemplate db;private final StringRedisTemplate redis;private final CaptchaVerifier captcha;private final SmsSender sms;private final byte[] hmacKey;private final javax.crypto.SecretKey jwtKey;private final AuditService audit;private final boolean signingConfigured;
 public OnboardingService(JdbcTemplate db,StringRedisTemplate redis,CaptchaVerifier captcha,SmsSender sms,AuditService audit,@Value("${OTP_HMAC_SECRET:}") String secret,@Value("${JWT_SESSION_SECRET:}") String jwtSecret) {
  signingConfigured=jwtSecret.length()>=32;this.db=db;this.redis=redis;this.captcha=captcha;this.sms=sms;this.audit=audit;hmacKey=secret.getBytes(java.nio.charset.StandardCharsets.UTF_8);jwtKey=io.jsonwebtoken.security.Keys.hmacShaKeyFor((jwtSecret.isBlank()?"unconfigured-guest-key-do-not-issue-tokens":jwtSecret).getBytes(java.nio.charset.StandardCharsets.UTF_8));
 }
 public static String normalize(String phone) {String normalized=phone.replaceAll("[\\s()-]","");if(!normalized.matches("\\+[1-9][0-9]{7,14}"))throw bad("INVALID_PHONE","Use an E.164 phone number");return normalized;}
 @Transactional
 public String rotate(AuthUser admin) {
  String raw=Tokens.random();int changed=db.update("UPDATE restaurant SET waiter_invite_hash=?,waiter_invite_code=NULL WHERE id=?",Tokens.hash(raw),admin.restaurantId());if(changed!=1)throw AppException.notFound("Restaurant");audit.log(admin,"WAITER_INVITE_ROTATED","restaurant",admin.restaurantId().toString(),Map.of());return raw;
 }
 public UUID invitation(String raw) {return db.query("SELECT id FROM restaurant WHERE waiter_invite_hash=?",(r,n)->r.getObject(1,UUID.class),Tokens.hash(raw)).stream().findFirst().orElseThrow(()->bad("BAD_INVITE","Invalid invitation"));}
 private String key(String phone,String invite) {return "otp:"+Tokens.hash(phone+":"+Tokens.hash(invite));}
 private String digest(String phone,String otp) {if(hmacKey.length<32)throw unavailable();try{var mac=Mac.getInstance("HmacSHA256");mac.init(new SecretKeySpec(hmacKey,"HmacSHA256"));return HexFormat.of().formatHex(mac.doFinal((phone+":"+otp).getBytes(java.nio.charset.StandardCharsets.UTF_8)));}catch(java.security.GeneralSecurityException e){throw unavailable();}}
 public void send(String phone,String invite,String captchaToken,String ip) {
  limit("otp-pre-ip:"+ip,30,300);
  phone=normalize(phone);
  if(!captcha.verify(captchaToken,ip))throw bad("CAPTCHA","CAPTCHA verification failed");
  UUID restaurant;
  try{restaurant=invitation(invite);}catch(AppException rejected){if("BAD_INVITE".equals(rejected.code()))return;throw rejected;}
  limit("otp-phone:"+phone,3,3600);limit("otp-ip:"+ip,10,3600);
  limit("otp-restaurant:"+restaurant,100,3600);limit("otp-global",500,3600);
  String otp=String.format(Locale.ROOT,"%06d",new java.security.SecureRandom().nextInt(1000000));String key=key(phone,invite);
  try {
   var script=new DefaultRedisScript<Long>("if redis.call('EXISTS',KEYS[2])==1 then return 0 end; redis.call('SET',KEYS[2],'1','EX',60); redis.call('HSET',KEYS[1],'digest',ARGV[1],'tries','0');redis.call('EXPIRE',KEYS[1],300);return 1",Long.class);
   Long ok=redis.execute(script,List.of(key,key+":cool"),digest(phone,otp));if(!Long.valueOf(1).equals(ok))throw new AppException(HttpStatus.TOO_MANY_REQUESTS,"OTP_COOLDOWN","Wait before requesting another code");
   try{sms.send(phone,otp);}catch(RuntimeException failure){redis.delete(key);throw failure;}
  }catch(org.springframework.dao.DataAccessException e){throw unavailable();}
 }
 @Transactional
 public String verify(String phone,String invite,String otp,String ip) {
  if(!signingConfigured)throw unavailable();
  limit("otp-verify:"+ip,30,600);
  phone=normalize(phone);UUID rid;
  try{rid=invitation(invite);}catch(AppException rejected){throw bad("BAD_OTP","Wrong or expired code");}
  Long success;
  try {
   var script=new DefaultRedisScript<Long>("if redis.call('EXISTS',KEYS[1])==0 then return 0 end;local n=redis.call('HINCRBY',KEYS[1],'tries',1);if n>5 then redis.call('DEL',KEYS[1]);return 0 end;if redis.call('HGET',KEYS[1],'digest')==ARGV[1] then redis.call('DEL',KEYS[1]);return 1 end;return 0",Long.class);
   success=redis.execute(script,List.of(key(phone,invite)),digest(phone,otp));
  }catch(org.springframework.dao.DataAccessException e){throw unavailable();}
  if(!Long.valueOf(1).equals(success))throw bad("BAD_OTP","Wrong or expired code");
  UUID id=UUID.randomUUID();Instant expiry=Instant.now().plusSeconds(900);
  String token=io.jsonwebtoken.Jwts.builder().issuer("resto").subject(id.toString()).claim("typ","reg").claim("rid",rid.toString()).claim("phone",phone).claim("iv",Tokens.hash(invite)).expiration(Date.from(expiry)).signWith(jwtKey).compact();
  db.update("INSERT INTO registration_proof(id,restaurant_id,token_hash,phone,invitation_hash,expires_at) VALUES (?,?,?,?,?,?)",id,rid,Tokens.hash(token),phone,Tokens.hash(invite),java.sql.Timestamp.from(expiry));return token;
 }
 public io.jsonwebtoken.Claims proof(String token) {
  if(!signingConfigured)throw unavailable();
  try{return io.jsonwebtoken.Jwts.parser().verifyWith(jwtKey).requireIssuer("resto").require("typ","reg").build().parseSignedClaims(token).getPayload();}
  catch(io.jsonwebtoken.JwtException|IllegalArgumentException e){throw bad("BAD_REGISTRATION_TOKEN","Registration proof is invalid or expired");}
 }
 private void limit(String bucket,int max,int seconds) {
  try {Long count=redis.execute(new DefaultRedisScript<Long>("local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end;return n",Long.class),List.of("rate:"+Tokens.hash(bucket)),Integer.toString(seconds));if(count==null)throw unavailable();if(count>max)throw new AppException(HttpStatus.TOO_MANY_REQUESTS,"RATE_LIMITED","Too many attempts");}
  catch(org.springframework.dao.DataAccessException e){throw unavailable();}
 }
 private static AppException bad(String code,String detail){return new AppException(HttpStatus.BAD_REQUEST,code,detail);}
 private static AppException unavailable(){return new AppException(HttpStatus.SERVICE_UNAVAILABLE,"OTP_UNAVAILABLE","Verification temporarily unavailable");}
}
