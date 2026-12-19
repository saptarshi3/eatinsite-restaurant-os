package com.infinitycorp.resto.menu.service;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.menu.api.MenuDtos.*;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Duration;
import java.util.*;

@Service
public class MenuLocalization {
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuLocalePolicy")
 public record Policy(String defaultLocale,List<String> enabledLocales){}
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuCategoryTranslation")
 public record CategoryTranslation(String name){}
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuItemTranslation")
 public record ItemTranslation(String name,String description,String allergens){}
 private final JdbcTemplate db;private final MenuService menus;private final StringRedisTemplate redis;private final ObjectMapper json;
 public MenuLocalization(JdbcTemplate db,MenuService menus,StringRedisTemplate redis,ObjectMapper json){this.db=db;this.menus=menus;this.redis=redis;this.json=json;}
 public static String normalize(String raw){
  if(raw==null||raw.length()>35||!raw.matches("[A-Za-z]{2,8}(-[A-Za-z0-9]{1,8})*"))throw invalid("Use a valid language tag such as en-IN");
  try{Locale locale=new Locale.Builder().setLanguageTag(raw).build();if(locale.getLanguage().isBlank()||locale.getLanguage().equals("und"))throw invalid("A concrete language is required");return locale.toLanguageTag();}catch(IllformedLocaleException failed){throw invalid("Use a valid language tag");}
 }
 public Policy policy(AuthUser u){admin(u);return read(u.restaurantId());}
 private Policy read(UUID rid){var rows=db.queryForList("SELECT default_locale FROM menu_locale_policy WHERE restaurant_id=?",rid);String fallback=rows.isEmpty()?null:(String)rows.getFirst().get("default_locale");return new Policy(fallback,db.query("SELECT locale FROM menu_locale WHERE restaurant_id=? AND enabled ORDER BY locale",(r,n)->r.getString(1),rid));}
 @Transactional public Policy configure(AuthUser u,Policy request){
  admin(u);if(request==null||request.enabledLocales()==null||request.enabledLocales().size()>20)throw invalid("Supply at most 20 enabled locales");
  var enabled=new TreeSet<String>();for(String raw:request.enabledLocales())if(!enabled.add(normalize(raw)))throw invalid("Duplicate locale");
  String fallback=request.defaultLocale()==null?null:normalize(request.defaultLocale());
  if(enabled.isEmpty()?fallback!=null:fallback==null||!enabled.contains(fallback))throw invalid("Default locale must be enabled");
  lock(u.restaurantId());db.update("UPDATE menu_locale SET enabled=false WHERE restaurant_id=?",u.restaurantId());
  for(String locale:enabled)db.update("INSERT INTO menu_locale(restaurant_id,locale) VALUES (?,?) ON CONFLICT(restaurant_id,locale) DO UPDATE SET enabled=true",u.restaurantId(),locale);
  db.update("INSERT INTO menu_locale_policy(restaurant_id,default_locale) VALUES (?,?) ON CONFLICT(restaurant_id) DO UPDATE SET default_locale=excluded.default_locale",u.restaurantId(),fallback);
  menus.changed(u,"MENU_LOCALES_CHANGED",u.restaurantId());return new Policy(fallback,List.copyOf(enabled));
 }
 @Transactional public void category(AuthUser u,UUID category,String raw,CategoryTranslation request){
  admin(u);String locale=normalize(raw);String name=text(request==null?null:request.name(),80);if(name==null)throw invalid("Translated category name required");lock(u.restaurantId());enabled(u.restaurantId(),locale);reference(u.restaurantId(),category,true);
  db.update("INSERT INTO menu_category_translation(restaurant_id,category_id,locale,name) VALUES (?,?,?,?) ON CONFLICT(restaurant_id,category_id,locale) DO UPDATE SET name=excluded.name",u.restaurantId(),category,locale,name);menus.changed(u,"MENU_CATEGORY_TRANSLATED",category);
 }
 @Transactional public void item(AuthUser u,UUID item,String raw,ItemTranslation request){
  admin(u);String locale=normalize(raw);if(request==null)throw invalid("Translated fields required");String name=text(request.name(),120),description=text(request.description(),1000),allergens=text(request.allergens(),200);if(name==null&&description==null&&allergens==null)throw invalid("At least one translated field required");
  lock(u.restaurantId());enabled(u.restaurantId(),locale);reference(u.restaurantId(),item,false);
  db.update("INSERT INTO menu_item_translation(restaurant_id,item_id,locale,name,description,allergens) VALUES (?,?,?,?,?,?) ON CONFLICT(restaurant_id,item_id,locale) DO UPDATE SET name=excluded.name,description=excluded.description,allergens=excluded.allergens",u.restaurantId(),item,locale,name,description,allergens);menus.changed(u,"MENU_ITEM_TRANSLATED",item);
 }
 @Transactional public void remove(AuthUser u,UUID id,String raw,boolean category){
  admin(u);String locale=normalize(raw);lock(u.restaurantId());reference(u.restaurantId(),id,category);
  if(category)db.update("DELETE FROM menu_category_translation WHERE restaurant_id=? AND category_id=? AND locale=?",u.restaurantId(),id,locale);else db.update("DELETE FROM menu_item_translation WHERE restaurant_id=? AND item_id=? AND locale=?",u.restaurantId(),id,locale);
  menus.changed(u,"MENU_TRANSLATION_REMOVED",id);
 }
 public String resolveLocale(UUID rid,String raw){
  if(raw==null)return null;
  String requested=normalize(raw);Policy configured=read(rid);
  return configured.enabledLocales().contains(requested)?requested:configured.defaultLocale();
 }
 public List<Category> menu(UUID rid,String raw){
  if(raw==null)return menus.menu(rid); // Backward-compatible base content when no locale is supplied.
  Policy policy=read(rid);String requested=normalize(raw);String selected=policy.enabledLocales().contains(requested)?requested:policy.defaultLocale();
  if(selected==null)return menus.menu(rid);
  long version=db.queryForObject("SELECT menu_version FROM restaurant WHERE id=?",Long.class,rid);
  String key="menu-localized:"+rid+":"+version+":"+selected;
  try{String cached=redis.opsForValue().get(key);if(cached!=null)return json.readValue(cached,new TypeReference<List<Category>>(){});}catch(Exception ignored){}
  Map<UUID,Map<String,Map<String,Object>>> categories=index("SELECT category_id target,locale,name FROM menu_category_translation WHERE restaurant_id=? AND locale IN (?,?)",rid,selected,policy.defaultLocale());
  Map<UUID,Map<String,Map<String,Object>>> items=index("SELECT item_id target,locale,name,description,allergens FROM menu_item_translation WHERE restaurant_id=? AND locale IN (?,?)",rid,selected,policy.defaultLocale());
  var result=menus.menu(rid).stream().map(c->new Category(c.id(),field(categories,c.id(),selected,policy.defaultLocale(),"name",c.name()),c.sortOrder(),c.active(),c.items().stream().map(i->new Item(i.id(),i.categoryId(),field(items,i.id(),selected,policy.defaultLocale(),"name",i.name()),field(items,i.id(),selected,policy.defaultLocale(),"description",i.description()),i.pricePaise(),i.taxRateBp(),i.vegType(),i.spiceLevel(),i.mainNutrient(),field(items,i.id(),selected,policy.defaultLocale(),"allergens",i.allergens()),i.prepMinutes(),i.imageUrl(),i.available(),i.sortOrder())).toList())).toList();
  try{redis.opsForValue().set(key,json.writeValueAsString(result),Duration.ofHours(6));}catch(Exception ignored){}return result;
 }
 private Map<UUID,Map<String,Map<String,Object>>> index(String sql,UUID rid,String locale,String fallback){var result=new HashMap<UUID,Map<String,Map<String,Object>>>();for(var row:db.queryForList(sql,rid,locale,fallback))result.computeIfAbsent((UUID)row.get("target"),k->new HashMap<>()).put((String)row.get("locale"),row);return result;}
 private String field(Map<UUID,Map<String,Map<String,Object>>> values,UUID id,String selected,String fallback,String field,String base){var row=values.getOrDefault(id,Map.of());for(String locale:Arrays.asList(selected,fallback)){if(locale==null)continue;Object value=row.getOrDefault(locale,Map.of()).get(field);if(value instanceof String text&&!text.isBlank())return text;}return base;}
 private void lock(UUID rid){if(db.queryForList("SELECT id FROM restaurant WHERE id=? FOR UPDATE",rid).isEmpty())throw AppException.notFound("Restaurant");}
 private void enabled(UUID rid,String locale){if(db.queryForObject("SELECT count(*) FROM menu_locale WHERE restaurant_id=? AND locale=? AND enabled",Long.class,rid,locale)!=1)throw AppException.conflict("LOCALE_NOT_ENABLED","Enable the menu locale first");}
 private void reference(UUID rid,UUID id,boolean category){String sql=category?"SELECT count(*) FROM menu_category WHERE restaurant_id=? AND id=?":"SELECT count(*) FROM menu_item WHERE restaurant_id=? AND id=?";if(db.queryForObject(sql,Long.class,rid,id)!=1)throw AppException.notFound("Menu record");}
 private static void admin(AuthUser u){if(!u.isAdmin())throw AppException.forbidden("Owner or manager required");}
 private static String text(String value,int max){if(value==null)return null;if(value.isBlank()||value.length()>max)throw invalid("Translation must be nonblank and within field limits");return value.trim();}
 private static AppException invalid(String message){return new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION",message);}
}
