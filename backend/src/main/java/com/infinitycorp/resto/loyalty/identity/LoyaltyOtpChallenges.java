package com.infinitycorp.resto.loyalty.identity;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.AuthRateLimit;
import com.infinitycorp.resto.staff.service.SmsSender;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import java.time.Duration;
import java.security.SecureRandom;
import java.util.*;

@Service
public class LoyaltyOtpChallenges {
 public static final int EXPIRY_SECONDS=300;
 public record Pending(LoyaltyIdentityBindings.Device device,UUID challenge) {}
 public record Proof(LoyaltyDeviceTokens.Claims device,String phone,boolean replacement){@Override public String toString(){return "VerifiedPhoneProof[REDACTED]";}}
 private final StringRedisTemplate redis;private final AuthRateLimit limits;private final SmsSender sms;private final LoyaltyDeviceTokens tokens;private final LoyaltyIdentityBindings bindings;
 private final SecureRandom random=new SecureRandom();private final int phoneLimit,ipLimit,sessionLimit,verifyIpLimit,verifySessionLimit,globalLimit;
 public LoyaltyOtpChallenges(StringRedisTemplate redis,AuthRateLimit limits,SmsSender sms,LoyaltyDeviceTokens tokens,LoyaltyIdentityBindings bindings,Environment env){this.redis=redis;this.limits=limits;this.sms=sms;this.tokens=tokens;this.bindings=bindings;phoneLimit=limit(env,"send-phone-limit",3);ipLimit=limit(env,"send-ip-limit",10);sessionLimit=limit(env,"send-session-limit",10);verifyIpLimit=limit(env,"verify-ip-limit",30);verifySessionLimit=limit(env,"verify-session-limit",30);globalLimit=limit(env,"send-global-limit",500);}
 private int limit(Environment env,String property,int fallback){int n=env.getProperty("app.loyalty.identity."+property,Integer.class,fallback);if(n<1||n>10000)throw new IllegalArgumentException("Invalid loyalty verification rate limit");return n;}
 public String key(LoyaltyDeviceTokens.Claims d){return "loyalty-otp:{"+d.deviceId()+"}:"+d.generation();}
 @org.springframework.transaction.annotation.Transactional(propagation=org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
 public Pending send(GuestSession g,LoyaltyDeviceTokens.Claims claims,String phone,boolean replacement,String ip){
  tokens.requireConfigured();
  limits.check("loyalty-send-ip:"+tokens.tag("ip|"+ip),ipLimit,3600);limits.check("loyalty-send-session:"+g.sessionId(),sessionLimit,3600);
  // Rate-denied requests must not allocate unbounded pending identity rows.
  var device=bindings.prepare(g,claims,replacement);var d=device.claims();
  String cool="loyalty-otp-cool:"+tokens.tag("phone|"+phone);UUID id=UUID.randomUUID();String code=String.format(Locale.ROOT,"%06d",random.nextInt(1000000));
  try{
   if(!Boolean.TRUE.equals(redis.opsForValue().setIfAbsent(cool,"1",Duration.ofSeconds(60))))throw new AppException(HttpStatus.TOO_MANY_REQUESTS,"OTP_COOLDOWN","Wait before requesting another verification code");
   limits.check("loyalty-send-phone:"+tokens.tag("phone|"+phone),phoneLimit,3600);limits.check("loyalty-send-global",globalLimit,3600);
   Long saved=redis.execute(new DefaultRedisScript<Long>("redis.call('DEL',KEYS[1]);redis.call('HSET',KEYS[1],'challenge',ARGV[1],'digest',ARGV[2],'tries','0','replace',ARGV[3]);redis.call('EXPIRE',KEYS[1],300);return 1",Long.class),List.of(key(d)),id.toString(),tokens.digest(g,d,id,phone,code),replacement?"1":"0");if(!Long.valueOf(1).equals(saved))throw LoyaltyDeviceTokens.unavailable();
  }catch(org.springframework.dao.DataAccessException failure){throw LoyaltyDeviceTokens.unavailable();}
  // No database transaction is held while talking to the delivery provider.
  try{sms.send(phone,code);}catch(RuntimeException failed){try{redis.execute(new DefaultRedisScript<Long>("if redis.call('HGET',KEYS[1],'challenge')==ARGV[1] then return redis.call('DEL',KEYS[1]) end;return 0",Long.class),List.of(key(d)),id.toString());}catch(RuntimeException ignored){}throw LoyaltyDeviceTokens.unavailable();}
  return new Pending(device,id);
 }
 @org.springframework.transaction.annotation.Transactional(propagation=org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
 public Proof verify(GuestSession g,LoyaltyDeviceTokens.Claims d,UUID challenge,String phone,String code,String ip){
  tokens.requireConfigured();limits.check("loyalty-verify-ip:"+tokens.tag("ip|"+ip),verifyIpLimit,600);limits.check("loyalty-verify-session:"+g.sessionId(),verifySessionLimit,600);
  Long result;
  try{result=redis.execute(new DefaultRedisScript<Long>("if redis.call('HGET',KEYS[1],'challenge')~=ARGV[1] then return 0 end;local n=redis.call('HINCRBY',KEYS[1],'tries',1);if n>5 then redis.call('DEL',KEYS[1]);return 0 end;if redis.call('HGET',KEYS[1],'digest')==ARGV[2] then local r=redis.call('HGET',KEYS[1],'replace');redis.call('DEL',KEYS[1]);if r=='1' then return 2 else return 1 end end;if n>=5 then redis.call('DEL',KEYS[1]) end;return 0",Long.class),List.of(key(d)),challenge.toString(),tokens.digest(g,d,challenge,phone,code));}catch(org.springframework.dao.DataAccessException failure){throw LoyaltyDeviceTokens.unavailable();}
  if(result==null)throw LoyaltyDeviceTokens.unavailable();if(result!=1&&result!=2)throw new AppException(HttpStatus.BAD_REQUEST,"BAD_LOYALTY_OTP","Wrong or expired verification code");return new Proof(d,phone,result==2);
 }
 public void discard(LoyaltyDeviceTokens.Claims d){try{redis.delete(key(d));}catch(org.springframework.dao.DataAccessException ignored){/* SQL revocation/generation remains authoritative. */}}
}
