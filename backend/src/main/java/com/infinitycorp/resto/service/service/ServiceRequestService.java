package com.infinitycorp.resto.service.service;
import com.infinitycorp.resto.service.api.ServiceDtos.*;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.AuthRateLimit;
import com.infinitycorp.resto.realtime.DomainEvent;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.context.ApplicationEventPublisher;
import java.util.*;
/**
 * Manages guest assistance and bill-request tickets with automatic waiter assignment and
 * deduplication of open requests per session and type.
 *
 * <p>Prefers the table's active assigned waiter when eligible on shift; otherwise balances load
 * across active waiters by combined assigned-table and open-request counts. Publishes minimal
 * {@link DomainEvent.ServiceRequested} notifications after commit.
 */
@Service
public class ServiceRequestService {
 private final JdbcTemplate db;private final AuthRateLimit limits;private final AuditService audit;private final ApplicationEventPublisher events;
 public ServiceRequestService(JdbcTemplate db,AuthRateLimit limits,AuditService audit,ApplicationEventPublisher events){this.db=db;this.limits=limits;this.audit=audit;this.events=events;}
 @Transactional
 public View create(GuestSession g,Type type,String message) {return createInternal(g,type,message,true);}
 @Transactional
 public View billRequest(GuestSession g){return createInternal(g,Type.BILL,"Bill requested",false);}
 private View createInternal(GuestSession g,Type type,String message,boolean limited) {
  if(db.query("SELECT id FROM table_session WHERE id=? AND restaurant_id=? AND table_id=? AND status<>'CLOSED' FOR UPDATE",(r,n)->r.getObject(1,UUID.class),g.sessionId(),g.restaurantId(),g.tableId()).isEmpty())throw AppException.notFound("Open session");
  var duplicate=db.query("SELECT id FROM service_request WHERE session_id=? AND restaurant_id=? AND type=? AND status<>'RESOLVED'",(r,n)->r.getObject(1,UUID.class),g.sessionId(),g.restaurantId(),type.name());if(!duplicate.isEmpty())return view(g.restaurantId(),duplicate.getFirst());
  if(limited)limits.check("call-waiter:"+g.sessionId(),5,600);UUID assigned=pick(g.restaurantId(),g.tableId());UUID id=UUID.randomUUID();
  db.update("INSERT INTO service_request(id,restaurant_id,session_id,type,assigned_to,message,last_assigned_at) VALUES (?,?,?,?,?,?,now())",id,g.restaurantId(),g.sessionId(),type.name(),assigned,message);events.publishEvent(new DomainEvent.ServiceRequested(g.restaurantId(),g.sessionId(),id,assigned));return view(g.restaurantId(),id);
 }
 public UUID pick(UUID rid,UUID table) {
  var own=db.query("SELECT u.id FROM waiter_assignment a JOIN app_user u ON u.id=a.waiter_id AND u.restaurant_id=a.restaurant_id WHERE a.table_id=? AND a.restaurant_id=? AND a.valid_to IS NULL AND u.status='ACTIVE' AND u.role='WAITER' AND (u.shift_managed=false OR EXISTS(SELECT 1 FROM staff_shift x WHERE x.waiter_id=u.id AND x.ended_at IS NULL))",(r,n)->r.getObject(1,UUID.class),table,rid);if(!own.isEmpty())return own.getFirst();
  var least=db.query("SELECT u.id FROM app_user u LEFT JOIN waiter_assignment a ON a.waiter_id=u.id AND a.restaurant_id=u.restaurant_id AND a.valid_to IS NULL LEFT JOIN service_request r ON r.assigned_to=u.id AND r.restaurant_id=u.restaurant_id AND r.status IN ('OPEN','ACKNOWLEDGED','ESCALATED') WHERE u.restaurant_id=? AND u.role='WAITER' AND u.status='ACTIVE' AND (u.shift_managed=false OR EXISTS(SELECT 1 FROM staff_shift x WHERE x.waiter_id=u.id AND x.ended_at IS NULL)) GROUP BY u.id ORDER BY count(DISTINCT a.id)+count(DISTINCT r.id),u.id LIMIT 1",(r,n)->r.getObject(1,UUID.class),rid);return least.isEmpty()?null:least.getFirst();
 }
 public List<View> guest(GuestSession g){return list(g.restaurantId()," AND sr.session_id=?",g.sessionId());}
 public List<View> staff(AuthUser u){return u.isAdmin()?list(u.restaurantId(),""):list(u.restaurantId()," AND sr.assigned_to=?",u.userId());}
 private List<View> list(UUID rid,String extra,Object...rest){var args=new ArrayList<Object>();args.add(rid);args.addAll(Arrays.asList(rest));return db.query("SELECT sr.*,t.id table_id,t.number FROM service_request sr JOIN table_session s ON s.id=sr.session_id AND s.restaurant_id=sr.restaurant_id JOIN dining_table t ON t.id=s.table_id AND t.restaurant_id=s.restaurant_id WHERE sr.restaurant_id=?"+extra+" ORDER BY sr.created_at DESC",(r,n)->new View(r.getObject("id",UUID.class),r.getObject("session_id",UUID.class),r.getObject("table_id",UUID.class),r.getInt("number"),r.getString("type"),r.getString("message"),r.getString("status"),r.getObject("assigned_to",UUID.class),r.getTimestamp("created_at").toInstant(),r.getTimestamp("acknowledged_at")==null?null:r.getTimestamp("acknowledged_at").toInstant(),r.getTimestamp("resolved_at")==null?null:r.getTimestamp("resolved_at").toInstant()),args.toArray());}
 private View view(UUID rid,UUID id){return list(rid," AND sr.id=?",id).stream().findFirst().orElseThrow(()->AppException.notFound("Service request"));}
 @Transactional
 public void action(AuthUser user,UUID id,boolean resolve) {
  var rows=db.queryForList("SELECT * FROM service_request WHERE id=? AND restaurant_id=? FOR UPDATE",id,user.restaurantId());if(rows.isEmpty())throw AppException.notFound("Service request");var r=rows.getFirst();
  if(!user.isAdmin() && !user.userId().equals(r.get("assigned_to")))throw AppException.notFound("Assigned request");String current=r.get("status").toString();
  if(resolve && !Set.of("ACKNOWLEDGED","ESCALATED").contains(current) || !resolve && !Set.of("OPEN","ESCALATED").contains(current))throw AppException.conflict("BAD_TRANSITION","Request state does not allow this action");
  db.update("UPDATE service_request SET status=?,acknowledged_at=CASE WHEN ? THEN acknowledged_at ELSE now() END,resolved_at=CASE WHEN ? THEN now() ELSE resolved_at END WHERE id=? AND restaurant_id=?",resolve?"RESOLVED":"ACKNOWLEDGED",resolve,resolve,id,user.restaurantId());audit.log(user,resolve?"REQUEST_RESOLVED":"REQUEST_ACKNOWLEDGED","service_request",id.toString(),Map.of());events.publishEvent(new DomainEvent.ServiceRequested(user.restaurantId(),(UUID)r.get("session_id"),id,(UUID)r.get("assigned_to")));
 }
 @Transactional
 public void assign(AuthUser admin,UUID id,UUID waiter) {
  if(db.queryForObject("SELECT count(*) FROM app_user WHERE id=? AND restaurant_id=? AND role='WAITER' AND status='ACTIVE'",Long.class,waiter,admin.restaurantId())!=1)throw AppException.notFound("Active waiter");
  if(db.update("UPDATE service_request SET assigned_to=?,status='OPEN',acknowledged_at=NULL,last_assigned_at=now() WHERE id=? AND restaurant_id=? AND status<>'RESOLVED'",waiter,id,admin.restaurantId())!=1)throw AppException.notFound("Open service request");audit.log(admin,"REQUEST_REASSIGNED","service_request",id.toString(),Map.of("waiterId",waiter.toString()));
 }
 @Transactional
 public void escalate() {
  var ids=db.query("UPDATE service_request SET status='ESCALATED' WHERE status='OPEN' AND coalesce(last_assigned_at,created_at)<now()-interval '90 seconds' RETURNING id,restaurant_id,session_id,assigned_to",(r,n)->new DomainEvent.ServiceRequested(r.getObject("restaurant_id",UUID.class),r.getObject("session_id",UUID.class),r.getObject("id",UUID.class),r.getObject("assigned_to",UUID.class)));for(var e:ids)events.publishEvent(e);
 }
}
