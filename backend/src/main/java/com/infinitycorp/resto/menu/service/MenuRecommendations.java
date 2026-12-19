package com.infinitycorp.resto.menu.service;

import com.infinitycorp.resto.common.AppException;
import com.infinitycorp.resto.menu.api.MenuDtos.Item;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.time.Duration;
import java.util.*;

@Service
public class MenuRecommendations {
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuSuggestion")
 public record Suggestion(Item item,String reason,long paidQuantity,long coOrderedBatches){}
 private record Ranked(UUID id,long quantity,long pairs){}
 private final MenuLocalization localization;private final JdbcTemplate db;private final MenuService menu;private final StringRedisTemplate redis;private final ObjectMapper json;private final int days;
 public MenuRecommendations(MenuLocalization localization,JdbcTemplate db,MenuService menu,StringRedisTemplate redis,ObjectMapper json,@Value("${app.menu.recommendation-lookback-days:90}") int days){if(days<1||days>365)throw new IllegalArgumentException("Recommendation history must be 1-365 days");this.localization=localization;this.db=db;this.menu=menu;this.redis=redis;this.json=json;this.days=days;}
 public List<Suggestion> suggestions(UUID rid,UUID context){return suggestions(rid,context,null);}
 public List<Suggestion> suggestions(UUID rid,UUID context,String rawLocale){
  String locale=localization.resolveLocale(rid,rawLocale);
  if(context!=null&&db.queryForObject("SELECT count(*) FROM menu_item WHERE restaurant_id=? AND id=?",Long.class,rid,context)!=1)throw AppException.notFound("Menu item");
  long version=db.queryForObject("SELECT menu_version FROM restaurant WHERE id=?",Long.class,rid);
  String key="menu-suggestions:"+rid+":"+version+":"+locale+":"+days+":"+context;
  List<Ranked> ranking=null;
  try{String cached=redis.opsForValue().get(key);if(cached!=null)ranking=json.readValue(cached,new TypeReference<List<Ranked>>(){});}catch(Exception ignored){}
  if(ranking==null){
   ranking=db.query("""
    WITH history AS (
     SELECT o.id,i.menu_item_id,i.qty FROM customer_order o
     JOIN bill b ON b.restaurant_id=o.restaurant_id AND b.session_id=o.session_id AND b.status='PAID'
     JOIN order_item i ON i.restaurant_id=o.restaurant_id AND i.order_id=o.id AND i.status<>'CANCELLED'
     WHERE o.restaurant_id=? AND o.status<>'CANCELLED' AND o.placed_at>=CURRENT_TIMESTAMP-make_interval(days=>?)
    )
    SELECT m.id,coalesce(sum(h.qty),0)::bigint quantity,
     count(DISTINCT h.id) FILTER(WHERE EXISTS(SELECT 1 FROM history a WHERE a.id=h.id AND a.menu_item_id=?)) pairs
    FROM menu_item m JOIN menu_category c ON c.restaurant_id=m.restaurant_id AND c.id=m.category_id AND c.is_active
    LEFT JOIN history h ON h.menu_item_id=m.id
    WHERE m.restaurant_id=? AND m.is_available AND (?::uuid IS NULL OR m.id<>?::uuid)
    GROUP BY m.id ORDER BY pairs DESC,quantity DESC,m.sort_order,lower(m.name),m.id LIMIT 12
    """,(r,n)->new Ranked(r.getObject("id",UUID.class),r.getLong("quantity"),r.getLong("pairs")),rid,days,context,rid,context,context);
   try{redis.opsForValue().set(key,json.writeValueAsString(ranking),Duration.ofSeconds(60));}catch(Exception ignored){}
  }
  // Always re-read current menu version/availability; no cached recommendation can resurrect an unavailable dish.
  Map<UUID,Item> available=new HashMap<>();for(var category:localization.menu(rid,locale))for(var item:category.items())if(item.available())available.put(item.id(),item);
  var result=new ArrayList<Suggestion>();for(var r:ranking){var item=available.get(r.id());if(item!=null)result.add(new Suggestion(item,r.pairs()>0?"FREQUENTLY_ORDERED_TOGETHER":r.quantity()>0?"POPULAR_PAID_ORDERS":"MENU_ORDER",r.quantity(),r.pairs()));}return List.copyOf(result);
 }
}
