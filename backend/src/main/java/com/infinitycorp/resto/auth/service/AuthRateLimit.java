package com.infinitycorp.resto.auth.service;
import org.springframework.stereotype.Component;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import com.infinitycorp.resto.common.AppException;
import org.springframework.http.HttpStatus;
import java.util.List;
@Component
public class AuthRateLimit {
 private final StringRedisTemplate redis;
 public AuthRateLimit(StringRedisTemplate redis) {this.redis=redis;}
 public void check(String bucket,int max) {check(bucket,max,300);}
 public void check(String bucket,int max,int seconds) {
  try {
   Long n=redis.execute(new DefaultRedisScript<Long>("local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n",Long.class),List.of("auth-limit:"+Tokens.hash(bucket)),Integer.toString(seconds));
   if(n==null) throw new IllegalStateException();
   if(n>max) throw new AppException(HttpStatus.TOO_MANY_REQUESTS,"RATE_LIMITED","Too many requests");
  } catch(org.springframework.dao.DataAccessException e) {throw new AppException(HttpStatus.SERVICE_UNAVAILABLE,"AUTH_UNAVAILABLE","Authentication temporarily unavailable");}
 }
}
