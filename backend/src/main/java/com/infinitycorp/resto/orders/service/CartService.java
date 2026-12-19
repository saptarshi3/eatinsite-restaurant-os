package com.infinitycorp.resto.orders.service;
import com.infinitycorp.resto.orders.api.OrderDtos.*;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.jdbc.core.JdbcTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
@Service
public class CartService {
 private final JdbcTemplate db;private final StringRedisTemplate redis;private final ObjectMapper json;private final PricingService pricing;
 public CartService(JdbcTemplate db,StringRedisTemplate redis,ObjectMapper json,PricingService pricing){this.db=db;this.redis=redis;this.json=json;this.pricing=pricing;}
 private String key(GuestSession g){return "cart:"+g.sessionId()+":"+db.queryForObject("SELECT cart_version FROM table_session WHERE id=? AND restaurant_id=? AND status<>'CLOSED'",Long.class,g.sessionId(),g.restaurantId());}
 public List<Line> get(GuestSession g){try{List<Line> lines=new ArrayList<>();for(Object value:redis.opsForHash().values(key(g)))lines.add(json.readValue(value.toString(),Line.class));return lines;}catch(Exception e){throw unavailable();}}
 public void put(GuestSession g,UUID item,Cart value) {
  try{
   if(value.qty()>0)pricing.quote(g.restaurantId(),List.of(new Line(item,value.qty(),value.notes(),value.expectedUnitPricePaise())));
   String key=key(g);String serialized=json.writeValueAsString(new Line(item,value.qty(),value.notes(),value.expectedUnitPricePaise()));
   Long count=redis.execute(new DefaultRedisScript<Long>("if tonumber(ARGV[3])==0 then redis.call('HDEL',KEYS[1],ARGV[1]);return 1 end;if redis.call('HEXISTS',KEYS[1],ARGV[1])==0 and redis.call('HLEN',KEYS[1])>=30 then return 0 end;redis.call('HSET',KEYS[1],ARGV[1],ARGV[2]);redis.call('EXPIRE',KEYS[1],21600);return 1",Long.class),List.of(key),item.toString(),serialized,Integer.toString(value.qty()));if(!Long.valueOf(1).equals(count))throw AppException.conflict("CART_LIMIT","Cart contains too many items");
  }catch(AppException e){throw e;}catch(Exception e){throw unavailable();}
 }
 public void clear(GuestSession g){try{redis.delete(key(g));}catch(org.springframework.dao.DataAccessException e){throw unavailable();}}
 private AppException unavailable(){return new AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"CART_UNAVAILABLE","Cart temporarily unavailable");}
}
