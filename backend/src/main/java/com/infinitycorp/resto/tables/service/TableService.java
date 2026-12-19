package com.infinitycorp.resto.tables.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.Tokens;
import com.infinitycorp.resto.tables.api.TableDtos.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.beans.factory.annotation.Value;
import java.util.*;
import java.time.Instant;
@Service
public class TableService {
 private final org.springframework.context.ApplicationEventPublisher events;
 private final JdbcTemplate db;private final AuditService audit;private final String base;
 public TableService(JdbcTemplate db,AuditService audit,@Value("${PUBLIC_BASE_URL:http://localhost:5173}") String base,org.springframework.context.ApplicationEventPublisher events){this.events=events;this.db=db;this.audit=audit;this.base=base;}
 @Transactional
 public UUID save(AuthUser admin,UUID id,Request r) {
  if(id==null){id=UUID.randomUUID();db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,section,qr_token) VALUES (?,?,?,?,?,?)",id,admin.restaurantId(),r.number(),r.capacity(),r.section(),Tokens.random());}
  else require(db.update("UPDATE dining_table SET number=?,capacity=?,section=? WHERE id=? AND restaurant_id=?",r.number(),r.capacity(),r.section(),id,admin.restaurantId()));
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));audit.log(admin,"TABLE_CHANGED","dining_table",id.toString(),Map.of());return id;
 }
 @Transactional
 public void state(AuthUser admin,UUID id,boolean unavailable){require(db.update("UPDATE dining_table SET out_of_service=? WHERE id=? AND restaurant_id=?",unavailable,id,admin.restaurantId()));events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));audit.log(admin,"TABLE_SERVICE_CHANGED","dining_table",id.toString(),Map.of());}
 @Transactional
 public void rotate(AuthUser admin,UUID id){require(db.update("UPDATE dining_table SET qr_token=? WHERE id=? AND restaurant_id=?",Tokens.random(),id,admin.restaurantId()));events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));audit.log(admin,"QR_ROTATED","dining_table",id.toString(),Map.of());}
 public byte[] qr(AuthUser admin,UUID id) {
  var tokens=db.query("SELECT qr_token FROM dining_table WHERE id=? AND restaurant_id=?",(r,n)->r.getString(1),id,admin.restaurantId());if(tokens.isEmpty())throw AppException.notFound("Table");
  try {var matrix=new com.google.zxing.qrcode.QRCodeWriter().encode(base+"/t/"+tokens.getFirst(),com.google.zxing.BarcodeFormat.QR_CODE,600,600);var output=new java.io.ByteArrayOutputStream();com.google.zxing.client.j2se.MatrixToImageWriter.writeToStream(matrix,"PNG",output);return output.toByteArray();}
  catch(java.io.IOException|com.google.zxing.WriterException e){throw new IllegalStateException("QR generation unavailable");}
 }
 @Transactional
 public void assign(AuthUser admin,UUID id,UUID waiter) {
  if(db.queryForList("SELECT id FROM app_user WHERE id=? AND restaurant_id=? FOR UPDATE",waiter,admin.restaurantId()).isEmpty())throw AppException.notFound("Waiter");
  if(Boolean.TRUE.equals(db.queryForObject("SELECT shift_managed FROM app_user WHERE id=? AND restaurant_id=?",Boolean.class,waiter,admin.restaurantId())) && db.queryForObject("SELECT count(*) FROM staff_shift WHERE waiter_id=? AND restaurant_id=? AND ended_at IS NULL",Long.class,waiter,admin.restaurantId())==0)throw AppException.conflict("OFF_DUTY","Start waiter shift before assignment");
  lock(admin.restaurantId(),id);
  if(db.queryForObject("SELECT count(*) FROM app_user WHERE id=? AND restaurant_id=? AND role='WAITER' AND status='ACTIVE'",Long.class,waiter,admin.restaurantId())!=1)throw AppException.notFound("Active waiter");
  db.update("UPDATE waiter_assignment SET valid_to=now() WHERE table_id=? AND restaurant_id=? AND valid_to IS NULL",id,admin.restaurantId());
  db.update("INSERT INTO waiter_assignment(restaurant_id,table_id,waiter_id) VALUES (?,?,?)",admin.restaurantId(),id,waiter);events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(admin.restaurantId(),id));audit.log(admin,"WAITER_ASSIGNED","dining_table",id.toString(),Map.of("waiterId",waiter.toString()));
 }
 @Transactional
 public void reassign(AuthUser admin,UUID old,UUID next){var ids=db.query("SELECT table_id FROM waiter_assignment WHERE waiter_id=? AND restaurant_id=? AND valid_to IS NULL ORDER BY table_id",(r,n)->r.getObject(1,UUID.class),old,admin.restaurantId());for(UUID id:ids)assign(admin,id,next);}
 public void lock(UUID rid,UUID id){if(db.query("SELECT id FROM dining_table WHERE id=? AND restaurant_id=? FOR UPDATE",(r,n)->r.getObject(1,UUID.class),id,rid).isEmpty())throw AppException.notFound("Table");}
 public void access(AuthUser user,UUID table) {
  if(db.queryForObject("SELECT count(*) FROM dining_table WHERE id=? AND restaurant_id=?",Long.class,table,user.restaurantId())!=1)throw AppException.notFound("Table");
  if(!user.isAdmin() && user.role()!=Role.CASHIER && db.queryForObject("SELECT count(*) FROM waiter_assignment WHERE table_id=? AND restaurant_id=? AND waiter_id=? AND valid_to IS NULL",Long.class,table,user.restaurantId(),user.userId())!=1)throw AppException.notFound("Assigned table");
 }
 public List<View> map(AuthUser user) {
  String sql="""
    SELECT t.*,s.id session_id,s.status session_status,s.started_at,s.occupied_at,a.waiter_id,u.full_name waiter_name,b.status bill_status,
      (SELECT coalesce(sum(oi.qty),0) FROM order_item oi JOIN customer_order o ON o.id=oi.order_id WHERE o.session_id=s.id AND o.restaurant_id=t.restaurant_id AND oi.status<>'CANCELLED') item_count,
      EXISTS(SELECT 1 FROM service_request sr WHERE sr.session_id=s.id AND sr.restaurant_id=t.restaurant_id AND sr.status<>'RESOLVED') open_request
    FROM dining_table t LEFT JOIN table_session s ON s.table_id=t.id AND s.restaurant_id=t.restaurant_id AND s.status<>'CLOSED'
    LEFT JOIN waiter_assignment a ON a.table_id=t.id AND a.restaurant_id=t.restaurant_id AND a.valid_to IS NULL
    LEFT JOIN app_user u ON u.id=a.waiter_id AND u.restaurant_id=t.restaurant_id
    LEFT JOIN bill b ON b.session_id=s.id AND b.restaurant_id=t.restaurant_id
    WHERE t.restaurant_id=? ORDER BY t.number
    """;
  return db.query(sql,(r,n)->{String status=r.getBoolean("out_of_service")?"OUT_OF_SERVICE":r.getString("session_status");return new View(r.getObject("id",UUID.class),r.getInt("number"),r.getInt("capacity"),r.getString("section"),r.getBoolean("out_of_service"),status==null?"FREE":status,r.getObject("session_id",UUID.class),r.getString("session_status"),r.getTimestamp("started_at")==null?null:r.getTimestamp("started_at").toInstant(),r.getTimestamp("occupied_at")==null?null:r.getTimestamp("occupied_at").toInstant(),r.getObject("waiter_id",UUID.class),r.getString("waiter_name"),r.getLong("item_count"),r.getBoolean("open_request"),r.getString("bill_status"),Instant.now());},user.restaurantId());
 }
 private void require(int n){if(n!=1)throw AppException.notFound("Table");}
}
