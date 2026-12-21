package com.infinitycorp.resto.sessions.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.tables.service.TableService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.*;
import java.time.Instant;
/**
 * Manages table-session lifecycles for both public QR scans/joins and staff seating operations.
 *
 * <p>Occupied tables require a constant-time verified 6-character join code before issuing a
 * guest token. Staff seating intentionally retires any prior browsing/reserved session and rotates
 * the join code to establish a fresh credential boundary for the newly seated party.
 */
@Service
public class SessionService {
 private final org.springframework.context.ApplicationEventPublisher events;
 @io.swagger.v3.oas.annotations.media.Schema(name="SessionState")
 public record State(UUID id,UUID tableId,UUID restaurantId,String restaurantName,int tableNumber,String status,Integer partySize,Instant startedAt,Instant occupiedAt,boolean canOrder,boolean paymentEnabled) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="SessionScan")
 public record Scan(String outcome,String guestToken,State session) {}
 private final com.infinitycorp.resto.billing.service.TableReleasePayments releasePayments;private final com.infinitycorp.resto.loyalty.LoyaltyReversals loyalty;private final JdbcTemplate db;private final GuestTokens tokens;private final TableService tables;private final AuditService audit;
 public SessionService(com.infinitycorp.resto.billing.service.TableReleasePayments releasePayments,com.infinitycorp.resto.loyalty.LoyaltyReversals loyalty,JdbcTemplate db,GuestTokens tokens,TableService tables,AuditService audit,org.springframework.context.ApplicationEventPublisher events){this.releasePayments=releasePayments;this.loyalty=loyalty;this.events=events;this.db=db;this.tokens=tokens;this.tables=tables;this.audit=audit;}
 public boolean open(GuestSession g){return db.queryForObject("SELECT count(*) FROM table_session WHERE id=? AND restaurant_id=? AND table_id=? AND status<>'CLOSED'",Long.class,g.sessionId(),g.restaurantId(),g.tableId())==1;}
 public State state(GuestSession g){var rows=db.query("SELECT s.*,t.number,r.name restaurant_name,(SELECT count(*) FROM customer_order o WHERE o.session_id=s.id AND o.status<>'CANCELLED') orders FROM table_session s JOIN dining_table t ON t.id=s.table_id AND t.restaurant_id=s.restaurant_id JOIN restaurant r ON r.id=s.restaurant_id WHERE s.id=? AND s.restaurant_id=? AND s.table_id=? AND s.status<>'CLOSED'",(r,n)->new State(r.getObject("id",UUID.class),g.tableId(),g.restaurantId(),r.getString("restaurant_name"),r.getInt("number"),r.getString("status"),(Integer)r.getObject("party_size"),r.getTimestamp("started_at").toInstant(),r.getTimestamp("occupied_at")==null?null:r.getTimestamp("occupied_at").toInstant(),Set.of("BROWSING","OCCUPIED").contains(r.getString("status")),r.getLong("orders")>0),g.sessionId(),g.restaurantId(),g.tableId());if(rows.isEmpty())throw AppException.notFound("Open session");return rows.getFirst();}
 public void touch(GuestSession g){db.update("UPDATE table_session SET last_activity_at=now() WHERE id=? AND restaurant_id=? AND status<>'CLOSED'",g.sessionId(),g.restaurantId());}
 public String code(GuestSession g){state(g);return db.queryForObject("SELECT join_code FROM table_session WHERE id=? AND restaurant_id=?",String.class,g.sessionId(),g.restaurantId());}
 @Transactional
 public Scan scanOnce(String qr,String existing) {
  var rows=db.queryForList("SELECT * FROM dining_table WHERE qr_token=? FOR UPDATE",qr);if(rows.isEmpty())throw AppException.notFound("Table");var table=rows.getFirst();UUID tid=(UUID)table.get("id"),rid=(UUID)table.get("restaurant_id");
  if(Boolean.TRUE.equals(table.get("out_of_service")))return new Scan("TABLE_BUSY",null,null);
  var sessions=db.queryForList("SELECT * FROM table_session WHERE table_id=? AND restaurant_id=? AND status<>'CLOSED'",tid,rid);
  if(sessions.isEmpty()) {UUID sid=UUID.randomUUID();db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source,join_code) VALUES (?,?,?,'BROWSING','QR',?)",sid,rid,tid,joinCode());return result("CREATED",new GuestSession(sid,tid,rid));}
  var s=sessions.getFirst();GuestSession g=new GuestSession((UUID)s.get("id"),tid,rid);
  if(existing!=null)try{if(tokens.parse(existing).equals(g))return result("RESUMED",g);}catch(io.jsonwebtoken.JwtException|IllegalArgumentException ignored){}
  return switch(s.get("status").toString()) {case "BROWSING"->result("JOINED",g);case "OCCUPIED"->new Scan("JOIN_CODE_REQUIRED",null,null);default->new Scan("TABLE_BUSY",null,null);};
 }
 @Transactional
 public Scan join(String qr,String code) {
  var rows=db.queryForList("SELECT s.* FROM dining_table t JOIN table_session s ON s.table_id=t.id AND s.restaurant_id=t.restaurant_id WHERE t.qr_token=? AND t.out_of_service=false AND s.status IN ('BROWSING','OCCUPIED') FOR UPDATE OF s",qr);
  if(rows.isEmpty())throw AppException.notFound("Joinable table");var s=rows.getFirst();
  if(!java.security.MessageDigest.isEqual(code.getBytes(java.nio.charset.StandardCharsets.UTF_8),s.get("join_code").toString().getBytes(java.nio.charset.StandardCharsets.UTF_8)))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"BAD_JOIN_CODE","Incorrect join code");
  return result("JOINED",new GuestSession((UUID)s.get("id"),(UUID)s.get("table_id"),(UUID)s.get("restaurant_id")));
 }
 private Scan result(String outcome,GuestSession g){touch(g);events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(g.restaurantId(),g.tableId()));return new Scan(outcome,tokens.issue(g),state(g));}
 @Transactional
 public State seat(AuthUser user,UUID table,int party,boolean hold) {
  if(user.role()==Role.CASHIER)throw AppException.forbidden("Seating requires waiter or manager");tables.access(user,table);tables.lock(user.restaurantId(),table);
  var t=db.queryForMap("SELECT capacity,out_of_service FROM dining_table WHERE id=? AND restaurant_id=?",table,user.restaurantId());
  if(Boolean.TRUE.equals(t.get("out_of_service")) || party>(Integer)t.get("capacity"))throw AppException.conflict("TABLE_UNAVAILABLE","Table unavailable or party exceeds capacity");
  var existing=db.queryForList("SELECT * FROM table_session WHERE table_id=? AND restaurant_id=? AND status<>'CLOSED' FOR UPDATE",table,user.restaurantId());UUID sid;
  // Seating creates a new credential boundary. Retain the browsing/held visit as history.
  String retiredJoinCode=null;
  if(!existing.isEmpty()) {
   var previous=existing.getFirst();
   if(!Set.of("BROWSING","RESERVED").contains(previous.get("status")))throw AppException.conflict("TABLE_BUSY","Table already in use");
   UUID previousId=(UUID)previous.get("id");
   retiredJoinCode=(String)previous.get("join_code");
   if(db.queryForObject("SELECT count(*) FROM customer_order WHERE restaurant_id=? AND session_id=?",Long.class,user.restaurantId(),previousId)>0)throw AppException.conflict("TABLE_BUSY","Existing orders require the current dining workflow");
   db.update("UPDATE table_session SET status='CLOSED',closed_at=now(),closed_reason='SEATING_REPLACED',version=version+1 WHERE restaurant_id=? AND id=?",user.restaurantId(),previousId);
   audit.log(user,"BROWSING_SESSION_REPLACED","table_session",previousId.toString(),Map.of());
   existing=List.of();
  }
  String seatingJoinCode=joinCode();
  while(seatingJoinCode.equals(retiredJoinCode))seatingJoinCode=joinCode();
  sid=UUID.randomUUID();db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source,party_size,join_code,occupied_at) VALUES (?,?,?,?, 'WAITER',?,?,?)",sid,user.restaurantId(),table,hold?"RESERVED":"OCCUPIED",party,seatingJoinCode,hold?null:java.sql.Timestamp.from(Instant.now()));
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(user.restaurantId(),table));audit.log(user,"TABLE_SEATED","dining_table",table.toString(),Map.of("partySize",Integer.toString(party)));return state(new GuestSession(sid,table,user.restaurantId()));
 }
 @Transactional
 public State updatePartySize(AuthUser user,UUID table,int party) {
  if(user.role()==Role.CASHIER)throw AppException.forbidden("Updating party size requires waiter or manager");
  if(party<1 || party>50)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"INVALID_PARTY_SIZE","Party size must be between 1 and 50");
  tables.access(user,table);tables.lock(user.restaurantId(),table);
  var t=db.queryForMap("SELECT capacity FROM dining_table WHERE id=? AND restaurant_id=?",table,user.restaurantId());
  int capacity=((Number)t.get("capacity")).intValue();
  if(party>capacity)throw AppException.conflict("PARTY_EXCEEDS_CAPACITY","Party size ("+party+") exceeds table capacity ("+capacity+")");
  var existing=db.queryForList("SELECT id,party_size FROM table_session WHERE table_id=? AND restaurant_id=? AND status<>'CLOSED' FOR UPDATE",table,user.restaurantId());
  if(existing.isEmpty())throw AppException.conflict("NO_ACTIVE_SESSION","No active session to update");
  UUID sid=(UUID)existing.getFirst().get("id");
  Object oldParty=existing.getFirst().get("party_size");
  db.update("UPDATE table_session SET party_size=?,version=version+1 WHERE id=? AND restaurant_id=?",party,sid,user.restaurantId());
  events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(user.restaurantId(),table));
  audit.log(user,"PARTY_SIZE_UPDATED","table_session",sid.toString(),Map.of("oldPartySize",oldParty==null?"":oldParty.toString(),"newPartySize",Integer.toString(party)));
  return state(new GuestSession(sid,table,user.restaurantId()));
 }
 @Transactional
 public void free(AuthUser user,UUID table,String reason) {
  if(user.role()==Role.CASHIER)throw AppException.forbidden("Free table requires waiter or manager");tables.access(user,table);tables.lock(user.restaurantId(),table);
  var sessions=db.queryForList("SELECT * FROM table_session WHERE table_id=? AND restaurant_id=? AND status<>'CLOSED' FOR UPDATE",table,user.restaurantId());if(sessions.isEmpty())throw AppException.conflict("ALREADY_FREE","No open session");UUID sid=(UUID)sessions.getFirst().get("id");
  boolean charges=db.queryForObject("SELECT count(*) FROM order_item i JOIN customer_order o ON o.id=i.order_id WHERE o.session_id=? AND o.restaurant_id=? AND i.status<>'CANCELLED'",Long.class,sid,user.restaurantId())>0;
  var bills=db.queryForList("SELECT * FROM bill WHERE session_id=? AND restaurant_id=? FOR UPDATE",sid,user.restaurantId());boolean cleaned="NEEDS_CLEANING".equals(sessions.getFirst().get("status")) && !bills.isEmpty() && "PAID".equals(bills.getFirst().get("status"));
  if(!bills.isEmpty())releasePayments.requireReconciled(user.restaurantId(),(UUID)bills.getFirst().get("id"),cleaned);
  if(!cleaned && !bills.isEmpty() && db.queryForObject("SELECT count(*) FROM reservation_deposit_application WHERE restaurant_id=? AND bill_id=?",Long.class,user.restaurantId(),bills.getFirst().get("id"))>0)throw AppException.conflict("DEPOSIT_APPLIED","Allocated deposit requires financial reconciliation");
  if(charges && !cleaned) {
   if(!user.isAdmin() || reason==null || reason.isBlank())throw AppException.forbidden("Bill is not paid; administrator write-off required");
   if(bills.isEmpty())throw AppException.conflict("BILL_MISSING","Bill requires administrator review");db.update("UPDATE bill SET status='WRITTEN_OFF' WHERE id=? AND restaurant_id=?",bills.getFirst().get("id"),user.restaurantId());audit.log(user,"BILL_WRITTEN_OFF","bill",bills.getFirst().get("id").toString(),Map.of("reason",reason));
  }
  if(!charges && !bills.isEmpty())db.update("UPDATE bill SET status='VOID' WHERE id=? AND restaurant_id=? AND status IN ('OPEN','PAYMENT_REQUESTED')",bills.getFirst().get("id"),user.restaurantId());
  if(!bills.isEmpty()&&!cleaned)loyalty.reconcile(user.restaurantId(),(UUID)bills.getFirst().get("id"));
  db.update("UPDATE table_session SET status='CLOSED',closed_at=now(),closed_reason=?,version=version+1 WHERE id=? AND restaurant_id=?",charges&&!cleaned?"WRITE_OFF":"FREED",sid,user.restaurantId());db.update("UPDATE service_request SET status='RESOLVED',resolved_at=now() WHERE session_id=? AND restaurant_id=? AND status<>'RESOLVED'",sid,user.restaurantId());db.update("UPDATE reservation SET status='COMPLETED' WHERE restaurant_id=? AND id=(SELECT reservation_id FROM table_session WHERE id=? AND restaurant_id=?) AND status='ARRIVED'",user.restaurantId(),sid,user.restaurantId());events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged(user.restaurantId(),table));audit.log(user,"TABLE_FREED","dining_table",table.toString(),Map.of());
 }
 @Transactional
 public void expire() {
  var ids=db.query("SELECT s.id FROM table_session s JOIN restaurant r ON r.id=s.restaurant_id WHERE s.status='BROWSING' AND s.last_activity_at<now()-make_interval(mins=>r.browsing_idle_minutes) AND NOT EXISTS(SELECT 1 FROM customer_order o WHERE o.session_id=s.id) FOR UPDATE OF s SKIP LOCKED",(r,n)->r.getObject(1,UUID.class));
  for(UUID id:ids){var meta=db.queryForMap("SELECT restaurant_id,table_id FROM table_session WHERE id=?",id);events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.TableChanged((UUID)meta.get("restaurant_id"),(UUID)meta.get("table_id")));db.update("UPDATE table_session SET status='CLOSED',closed_at=now(),closed_reason='IDLE_TIMEOUT',version=version+1 WHERE id=? AND status='BROWSING'",id);db.update("UPDATE service_request SET status='RESOLVED',resolved_at=now() WHERE session_id=? AND status<>'RESOLVED'",id);}
 }
 public static String joinCode(){String alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";var random=new java.security.SecureRandom();StringBuilder result=new StringBuilder();for(int n=0;n<6;n++)result.append(alphabet.charAt(random.nextInt(alphabet.length())));return result.toString();}
}
