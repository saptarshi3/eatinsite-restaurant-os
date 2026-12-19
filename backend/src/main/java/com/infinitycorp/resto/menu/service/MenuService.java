package com.infinitycorp.resto.menu.service;
import com.infinitycorp.resto.menu.api.MenuDtos.*;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
import java.time.Duration;
@Service
public class MenuService {
 private final org.springframework.context.ApplicationEventPublisher events;
 private final JdbcTemplate db;private final StringRedisTemplate redis;private final ObjectMapper json;private final StorageService storage;private final AuditService audit;
 public MenuService(JdbcTemplate db,StringRedisTemplate redis,ObjectMapper json,StorageService storage,AuditService audit,org.springframework.context.ApplicationEventPublisher events){this.events=events;this.db=db;this.redis=redis;this.json=json;this.storage=storage;this.audit=audit;}
 public List<Category> menu(UUID rid) {
  Long version=db.queryForObject("SELECT menu_version FROM restaurant WHERE id=?",Long.class,rid);String key="menu:"+rid+":"+version;
  try {String cached=redis.opsForValue().get(key);if(cached!=null)return json.readValue(cached,new com.fasterxml.jackson.core.type.TypeReference<List<Category>>(){});}catch(Exception ignored) {}
  var result=categories(rid,false);
  try{redis.opsForValue().set(key,json.writeValueAsString(result),Duration.ofHours(6));}catch(Exception ignored){}return result;
 }
 public List<Category> categories(UUID rid,boolean admin) {
  List<Item> items=items(rid);return db.query("SELECT * FROM menu_category WHERE restaurant_id=?"+(admin?"":" AND is_active=true")+" ORDER BY sort_order,name",(r,n)->{UUID categoryId=r.getObject("id",UUID.class);return new Category(categoryId,r.getString("name"),r.getInt("sort_order"),r.getBoolean("is_active"),items.stream().filter(i->i.categoryId().equals(categoryId)).toList());},rid);
 }
 public List<Item> items(UUID rid) {return db.query("SELECT * FROM menu_item WHERE restaurant_id=? ORDER BY sort_order,name",(r,n)->new Item(r.getObject("id",UUID.class),r.getObject("category_id",UUID.class),r.getString("name"),r.getString("description"),r.getLong("price_paise"),r.getInt("tax_rate_bp"),r.getString("veg_type"),r.getInt("spice_level"),r.getString("main_nutrient"),r.getString("allergens"),r.getInt("prep_minutes"),storage.imageUrl(r.getString("image_key")),r.getBoolean("is_available"),r.getInt("sort_order")),rid);}
 @Transactional
 public UUID category(AuthUser admin,UUID id,CategoryRequest r) {
  if(id==null){id=UUID.randomUUID();db.update("INSERT INTO menu_category(id,restaurant_id,name,sort_order,is_active) VALUES (?,?,?,?,?)",id,admin.restaurantId(),r.name().trim(),r.sortOrder(),r.active());}
  else require(db.update("UPDATE menu_category SET name=?,sort_order=?,is_active=? WHERE id=? AND restaurant_id=?",r.name().trim(),r.sortOrder(),r.active(),id,admin.restaurantId()));
  changed(admin,"CATEGORY_CHANGED",id);return id;
 }
 @Transactional
 public void deactivate(AuthUser admin,UUID id){require(db.update("UPDATE menu_category SET is_active=false WHERE id=? AND restaurant_id=?",id,admin.restaurantId()));changed(admin,"CATEGORY_DEACTIVATED",id);}
 @Transactional
 public UUID item(AuthUser admin,UUID id,ItemRequest r) {
  if(db.queryForObject("SELECT count(*) FROM menu_category WHERE id=? AND restaurant_id=?",Long.class,r.categoryId(),admin.restaurantId())!=1)throw AppException.notFound("Category");
  if(id==null){id=UUID.randomUUID();db.update("INSERT INTO menu_item(id,restaurant_id,category_id,name,description,price_paise,tax_rate_bp,veg_type,spice_level,main_nutrient,allergens,prep_minutes,sort_order) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",id,admin.restaurantId(),r.categoryId(),r.name().trim(),r.description(),r.pricePaise(),r.taxRateBp(),r.vegType().name(),r.spiceLevel(),r.mainNutrient().name(),r.allergens(),r.prepMinutes(),r.sortOrder());}
  else require(db.update("UPDATE menu_item SET category_id=?,name=?,description=?,price_paise=?,tax_rate_bp=?,veg_type=?,spice_level=?,main_nutrient=?,allergens=?,prep_minutes=?,sort_order=?,updated_at=now() WHERE id=? AND restaurant_id=?",r.categoryId(),r.name().trim(),r.description(),r.pricePaise(),r.taxRateBp(),r.vegType().name(),r.spiceLevel(),r.mainNutrient().name(),r.allergens(),r.prepMinutes(),r.sortOrder(),id,admin.restaurantId()));
  changed(admin,"MENU_ITEM_CHANGED",id);return id;
 }
 @Transactional
 public void available(AuthUser admin,UUID id,boolean available){require(db.update("UPDATE menu_item SET is_available=?,updated_at=now() WHERE id=? AND restaurant_id=?",available,id,admin.restaurantId()));changed(admin,"MENU_AVAILABILITY",id);}
 @Transactional
 public void image(AuthUser admin,UUID id,org.springframework.web.multipart.MultipartFile file){
  if(db.queryForObject("SELECT count(*) FROM menu_item WHERE id=? AND restaurant_id=?",Long.class,id,admin.restaurantId())!=1)throw AppException.notFound("Dish");
  String key=storage.image(admin.restaurantId(),file);require(db.update("UPDATE menu_item SET image_key=?,updated_at=now() WHERE id=? AND restaurant_id=?",key,id,admin.restaurantId()));changed(admin,"MENU_IMAGE_CHANGED",id);
 }
 void changed(AuthUser admin,String action,UUID id){
  Long old=db.queryForObject("UPDATE restaurant SET menu_version=menu_version+1 WHERE id=? RETURNING menu_version-1",Long.class,admin.restaurantId());
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.MenuChanged(admin.restaurantId()));
  audit.log(admin,action,"menu",id.toString(),Map.of());
  TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization(){public void afterCommit(){try{redis.delete("menu:"+admin.restaurantId()+":"+old);}catch(org.springframework.dao.DataAccessException ignored){}}});
 }
 private void require(int count){if(count!=1)throw AppException.notFound("Menu record");}
}
