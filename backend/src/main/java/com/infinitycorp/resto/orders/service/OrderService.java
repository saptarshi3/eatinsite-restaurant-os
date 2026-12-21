package com.infinitycorp.resto.orders.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.orders.api.OrderDtos.*;
import com.infinitycorp.resto.tables.service.TableService;
import com.infinitycorp.resto.sessions.service.SessionService;
import com.infinitycorp.resto.billing.service.BillLedger;
import com.infinitycorp.resto.realtime.DomainEvent;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.context.ApplicationEventPublisher;
import java.util.*;
import java.time.Instant;
/**
 * Core order placement, idempotency verification, and lifecycle transition service shared by
 * guest QR ordering and waiter-assisted ordering.
 *
 * <p>Uses {@code FOR UPDATE} locking on {@code table_session} to serialize batch numbering,
 * idempotency checks, bill refreshes, and status transitions. New orders store a canonical sorted
 * JSON snapshot in {@code request_payload} so same-key retries with altered quantities, notes, or
 * price expectations fail fast with {@code IDEMPOTENCY_CONFLICT}; historical rows without a snapshot
 * fall back to comparing persisted {@code order_item} rows.
 */
@Service
public class OrderService {
 private final JdbcTemplate db;private final PricingService pricing;private final TableService tables;private final SessionService sessions;private final BillLedger bills;private final AuditService audit;private final ApplicationEventPublisher events;
 public OrderService(JdbcTemplate db,PricingService pricing,TableService tables,SessionService sessions,BillLedger bills,AuditService audit,ApplicationEventPublisher events){this.db=db;this.pricing=pricing;this.tables=tables;this.sessions=sessions;this.bills=bills;this.audit=audit;this.events=events;}
 @Transactional
 public Order place(GuestSession g,String key,List<Line> lines,UUID staff) {
  if(key==null || key.length()<8 || key.length()>64)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"IDEMPOTENCY_KEY","Use an 8-64 character Idempotency-Key");
  var session=lock(g);String payload=canonicalPayload(lines);
  var existing=db.queryForList("SELECT id,request_payload::text AS payload FROM customer_order WHERE session_id=? AND restaurant_id=? AND idempotency_key=?",g.sessionId(),g.restaurantId(),key);
  if(!existing.isEmpty()){
   var saved=existing.getFirst();UUID existingId=(UUID)saved.get("id");
   boolean matches=saved.get("payload")==null?matchesLegacy(g.restaurantId(),existingId,lines):db.queryForObject("SELECT request_payload=?::jsonb FROM customer_order WHERE id=? AND restaurant_id=?",Boolean.class,payload,existingId,g.restaurantId());
   if(!matches)throw AppException.conflict("IDEMPOTENCY_CONFLICT","Idempotency key belongs to a different order payload");
   return order(g.restaurantId(),existingId);
  }
  if(!Set.of("BROWSING","OCCUPIED","RESERVED").contains(session.get("status")) || db.queryForObject("SELECT out_of_service FROM dining_table WHERE id=? AND restaurant_id=?",Boolean.class,g.tableId(),g.restaurantId()))throw AppException.conflict("ORDERING_LOCKED","Ordering is currently locked");
  Quote quote=pricing.quote(g.restaurantId(),lines);UUID id=UUID.randomUUID();int batch=db.queryForObject("SELECT coalesce(max(batch_no),0)+1 FROM customer_order WHERE session_id=? AND restaurant_id=?",Integer.class,g.sessionId(),g.restaurantId());
  db.update("INSERT INTO customer_order(id,restaurant_id,session_id,batch_no,placed_by,placed_by_user,idempotency_key,est_ready_at) VALUES (?,?,?,?,?,?,?,?)",id,g.restaurantId(),g.sessionId(),batch,staff==null?"CUSTOMER":"WAITER",staff,key,java.sql.Timestamp.from(Instant.now().plusSeconds(quote.estimateMinutes()*60L)));
  db.update("UPDATE customer_order SET request_payload=?::jsonb WHERE id=? AND restaurant_id=?",payload,id,g.restaurantId());
  for(var line:quote.lines())db.update("INSERT INTO order_item(restaurant_id,order_id,menu_item_id,name_snapshot,unit_price_paise,tax_rate_bp,qty,notes,prices_include_tax) VALUES (?,?,?,?,?,?,?,?,?)",g.restaurantId(),id,line.menuItemId(),line.name(),line.unitPricePaise(),line.taxRateBp(),line.qty(),line.notes(),line.pricesIncludeTax());
  db.update("UPDATE table_session SET status='OCCUPIED',occupied_at=coalesce(occupied_at,now()),last_activity_at=now(),cart_version=cart_version+1,version=version+1 WHERE id=? AND restaurant_id=?",g.sessionId(),g.restaurantId());
  db.update("INSERT INTO bill(restaurant_id,session_id) VALUES (?,?) ON CONFLICT(session_id) DO NOTHING",g.restaurantId(),g.sessionId());bills.refreshOpen(g.restaurantId(),g.sessionId());events.publishEvent(new DomainEvent.OrderPlaced(g.restaurantId(),g.tableId(),id));events.publishEvent(new DomainEvent.TableChanged(g.restaurantId(),g.tableId()));return order(g.restaurantId(),id);
 }
 private String canonicalPayload(List<Line> lines){
  if(lines==null || lines.isEmpty() || lines.size()>30)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Order must contain 1-30 lines");
  var json=new com.fasterxml.jackson.databind.ObjectMapper();
  // Sort whole lines, retaining duplicate dishes and every optional expectation.
  var entries=lines.stream().map(line->json.valueToTree(line).toString()).sorted().toList();
  return "["+String.join(",",entries)+"]";
 }
 private boolean matchesLegacy(UUID restaurant,UUID order,List<Line> requested){
  var remaining=new ArrayList<>(db.queryForList("SELECT menu_item_id,qty,notes,unit_price_paise,tax_rate_bp,prices_include_tax FROM order_item WHERE restaurant_id=? AND order_id=?",restaurant,order));
  for(var line:requested){
   var match=remaining.stream().filter(row->Objects.equals(row.get("menu_item_id"),line.menuItemId()) && ((Number)row.get("qty")).intValue()==line.qty() && Objects.equals(row.get("notes"),line.notes()) && (line.expectedUnitPricePaise()==null || ((Number)row.get("unit_price_paise")).longValue()==line.expectedUnitPricePaise()) && (line.expectedTaxRateBp()==null || ((Number)row.get("tax_rate_bp")).intValue()==line.expectedTaxRateBp()) && (line.expectedPricesIncludeTax()==null || Objects.equals(row.get("prices_include_tax"),line.expectedPricesIncludeTax()))).findFirst();
   if(match.isEmpty())return false;remaining.remove(match.get());
  }
  return remaining.isEmpty();
 }
 @Transactional
 public Order assisted(AuthUser user,UUID table,String key,List<Line> lines) {
  if(user.role()==Role.CASHIER)throw AppException.forbidden("Ordering requires waiter or manager");tables.access(user,table);
  var ids=db.query("SELECT id FROM table_session WHERE table_id=? AND restaurant_id=? AND status<>'CLOSED'",(r,n)->r.getObject(1,UUID.class),table,user.restaurantId());UUID sid=ids.isEmpty()?sessions.seat(user,table,1,false).id():ids.getFirst();return place(new GuestSession(sid,table,user.restaurantId()),key,lines,user.userId());
 }
 public List<Order> history(GuestSession g){return list(g.restaurantId(),g.sessionId(),null);}
 public List<Order> staff(AuthUser u,UUID table,String status){if(table!=null)tables.access(u,table);String extra=table==null?"":" AND s.table_id=? AND s.status<>'CLOSED'";List<Object> args=new ArrayList<>();args.add(u.restaurantId());if(table!=null)args.add(table);
  if(u.role()==Role.WAITER){extra+=" AND s.status<>'CLOSED' AND EXISTS(SELECT 1 FROM waiter_assignment a WHERE a.table_id=s.table_id AND a.restaurant_id=s.restaurant_id AND a.waiter_id=? AND a.valid_to IS NULL)";args.add(u.userId());}
  if(status!=null){try{Status.valueOf(status);}catch(IllegalArgumentException e){throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Invalid order status");}extra+=" AND o.status=?";args.add(status);}
  return db.query("SELECT o.id FROM customer_order o JOIN table_session s ON s.id=o.session_id AND s.restaurant_id=o.restaurant_id WHERE o.restaurant_id=?"+extra+" ORDER BY o.placed_at DESC",(r,n)->r.getObject(1,UUID.class),args.toArray()).stream().map(id->order(u.restaurantId(),id)).toList();
 }
 private List<Order> list(UUID rid,UUID sid,String unused){return db.query("SELECT id FROM customer_order WHERE restaurant_id=? AND session_id=? ORDER BY batch_no DESC",(r,n)->r.getObject(1,UUID.class),rid,sid).stream().map(id->order(rid,id)).toList();}
 private Order order(UUID rid,UUID id) {
  var rows=db.queryForList("SELECT o.*,s.table_id,t.number FROM customer_order o JOIN table_session s ON s.id=o.session_id AND s.restaurant_id=o.restaurant_id JOIN dining_table t ON t.id=s.table_id WHERE o.id=? AND o.restaurant_id=?",id,rid);if(rows.isEmpty())throw AppException.notFound("Order");var o=rows.getFirst();
  var items=db.query("SELECT * FROM order_item WHERE order_id=? AND restaurant_id=? ORDER BY id",(r,n)->new Item(r.getObject("id",UUID.class),r.getObject("menu_item_id",UUID.class),r.getString("name_snapshot"),r.getLong("unit_price_paise"),r.getInt("tax_rate_bp"),r.getInt("qty"),r.getString("status"),r.getString("notes")),id,rid);
  return new Order(id,(UUID)o.get("session_id"),(UUID)o.get("table_id"),((Number)o.get("number")).intValue(),((Number)o.get("batch_no")).intValue(),o.get("status").toString(),o.get("placed_by").toString(),((java.sql.Timestamp)o.get("placed_at")).toInstant(),o.get("est_ready_at")==null?null:((java.sql.Timestamp)o.get("est_ready_at")).toInstant(),items);
 }
 @Transactional
 public void transition(AuthUser user,UUID id,Status next,String reason) {
  var meta=orderMeta(user,id);lock(new GuestSession((UUID)meta.get("session_id"),(UUID)meta.get("table_id"),user.restaurantId()));
  var current=Status.valueOf(db.queryForObject("SELECT status FROM customer_order WHERE id=? AND restaurant_id=? FOR UPDATE",String.class,id,user.restaurantId()));
  var allowed=switch(current){case PLACED->Set.of(Status.ACCEPTED,Status.CANCELLED);case ACCEPTED->Set.of(Status.PREPARING,Status.CANCELLED);case PREPARING->Set.of(Status.READY);case READY->Set.of(Status.SERVED);default->Set.<Status>of();};
  if(user.role()==Role.WAITER && Set.of(Status.ACCEPTED,Status.PREPARING,Status.READY).contains(next))throw AppException.forbidden("Kitchen preparation status changes require kitchen or manager access");
  if(next==Status.CANCELLED){cancellation(user,meta,reason,current);}else if(!allowed.contains(next))throw AppException.conflict("BAD_TRANSITION","Invalid order transition");
  db.update("UPDATE customer_order SET status=?,cancellation_reason=? WHERE id=? AND restaurant_id=?",next.name(),next==Status.CANCELLED?reason:null,id,user.restaurantId());
  String tsCol=switch(next){case ACCEPTED->", accepted_at=coalesce(accepted_at,now())";case PREPARING->", preparing_at=coalesce(preparing_at,now())";case READY->", ready_at=coalesce(ready_at,now())";case SERVED->", served_at=coalesce(served_at,now())";default->"";};
  db.update("UPDATE order_item SET status=?,cancellation_reason=?"+tsCol+" WHERE order_id=? AND restaurant_id=? AND status<>'CANCELLED'",next.name(),next==Status.CANCELLED?reason:null,id,user.restaurantId());
  bills.refreshOpen(user.restaurantId(),(UUID)meta.get("session_id"));audit.log(user,"ORDER_"+next,"customer_order",id.toString(),Map.of());events.publishEvent(new DomainEvent.OrderChanged(user.restaurantId(),(UUID)meta.get("session_id"),id));
 }
 @Transactional
 public void cancelItem(AuthUser user,UUID item,String reason) {
  var ids=db.query("SELECT order_id FROM order_item WHERE id=? AND restaurant_id=?",(r,n)->r.getObject(1,UUID.class),item,user.restaurantId());if(ids.isEmpty())throw AppException.notFound("Order item");var meta=orderMeta(user,ids.getFirst());lock(new GuestSession((UUID)meta.get("session_id"),(UUID)meta.get("table_id"),user.restaurantId()));
  var status=Status.valueOf(db.queryForObject("SELECT status FROM order_item WHERE id=? AND restaurant_id=? FOR UPDATE",String.class,item,user.restaurantId()));if(status==Status.CANCELLED)return;cancellation(user,meta,reason,status);
  db.update("UPDATE order_item SET status='CANCELLED',cancellation_reason=? WHERE id=? AND restaurant_id=?",reason,item,user.restaurantId());
  refreshStatus(user.restaurantId(),ids.getFirst());
  db.update("UPDATE customer_order SET cancellation_reason=? WHERE id=? AND restaurant_id=? AND status='CANCELLED'",reason,ids.getFirst(),user.restaurantId());
  bills.refreshOpen(user.restaurantId(),(UUID)meta.get("session_id"));audit.log(user,"ORDER_ITEM_CANCELLED","order_item",item.toString(),Map.of("reason",reason));events.publishEvent(new DomainEvent.OrderChanged(user.restaurantId(),(UUID)meta.get("session_id"),ids.getFirst()));
 }
 // Call after locking the session so item changes and their aggregate remain serialized.
 void refreshStatus(UUID restaurant,UUID order){
  var active=db.query("SELECT status FROM order_item WHERE order_id=? AND restaurant_id=? AND status<>'CANCELLED'",(r,n)->r.getString(1),order,restaurant);
  var progress=List.of("PLACED","ACCEPTED","PREPARING","READY","SERVED");
  String status=active.stream().min(Comparator.comparingInt(progress::indexOf)).orElse("CANCELLED");
  db.update("UPDATE customer_order SET status=? WHERE id=? AND restaurant_id=?",status,order,restaurant);
 }
 private void cancellation(AuthUser user,Map<String,Object> meta,String reason,Status current){
  if(reason==null || reason.isBlank())throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"REASON_REQUIRED","Cancellation reason required");
  if(current==Status.CANCELLED || (!Set.of(Status.PLACED,Status.ACCEPTED).contains(current) && !user.isAdmin()))throw AppException.forbidden("Cooking has started; administrator approval required");
  if(!"OPEN".equals(db.queryForObject("SELECT status FROM bill WHERE session_id=? AND restaurant_id=?",String.class,meta.get("session_id"),user.restaurantId())))throw AppException.conflict("BILL_LOCKED","Reopen unpaid bill before cancellation");
 }
 private Map<String,Object> orderMeta(AuthUser user,UUID order){var rows=db.queryForList("SELECT o.session_id,s.table_id FROM customer_order o JOIN table_session s ON s.id=o.session_id AND s.restaurant_id=o.restaurant_id WHERE o.id=? AND o.restaurant_id=?",order,user.restaurantId());if(rows.isEmpty())throw AppException.notFound("Order");if(user.role()==Role.CASHIER)throw AppException.forbidden("Status changes require waiter or manager");tables.access(user,(UUID)rows.getFirst().get("table_id"));return rows.getFirst();}
 private Map<String,Object> lock(GuestSession g){var rows=db.queryForList("SELECT * FROM table_session WHERE id=? AND restaurant_id=? AND table_id=? FOR UPDATE",g.sessionId(),g.restaurantId(),g.tableId());if(rows.isEmpty())throw AppException.notFound("Session");return rows.getFirst();}
}
