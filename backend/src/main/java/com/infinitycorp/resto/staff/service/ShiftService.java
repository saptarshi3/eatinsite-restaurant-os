package com.infinitycorp.resto.staff.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.service.service.ServiceRequestService;
import com.infinitycorp.resto.realtime.DomainEvent;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.context.ApplicationEventPublisher;
import java.util.*;
@Service
public class ShiftService {
 private final JdbcTemplate db;private final AuditService audit;private final ServiceRequestService requests;private final ApplicationEventPublisher events;
 public ShiftService(JdbcTemplate db,AuditService audit,ServiceRequestService requests,ApplicationEventPublisher events){this.db=db;this.audit=audit;this.requests=requests;this.events=events;}
 public List<Map<String,Object>> list(AuthUser u){return db.queryForList("SELECT s.*,u.full_name FROM staff_shift s JOIN app_user u ON u.id=s.waiter_id AND u.restaurant_id=s.restaurant_id WHERE s.restaurant_id=?"+(u.isAdmin()?"":" AND s.waiter_id=?")+" ORDER BY s.started_at DESC LIMIT 200",u.isAdmin()?new Object[]{u.restaurantId()}:new Object[]{u.restaurantId(),u.userId()});}
 @Transactional public void start(AuthUser u,UUID waiter){authorize(u,waiter);lock(u,waiter);db.update("UPDATE app_user SET shift_managed=true WHERE id=? AND restaurant_id=?",waiter,u.restaurantId());if(db.queryForObject("SELECT count(*) FROM staff_shift WHERE waiter_id=? AND restaurant_id=? AND ended_at IS NULL",Long.class,waiter,u.restaurantId())>0)return;db.update("INSERT INTO staff_shift(restaurant_id,waiter_id,started_by) VALUES (?,?,?)",u.restaurantId(),waiter,u.userId());audit.log(u,"SHIFT_STARTED","app_user",waiter.toString(),Map.of());}
 @Transactional public void end(AuthUser u,UUID waiter){authorize(u,waiter);lock(u,waiter);if(db.update("UPDATE staff_shift SET ended_at=now(),ended_by=? WHERE waiter_id=? AND restaurant_id=? AND ended_at IS NULL",u.userId(),waiter,u.restaurantId())!=1)throw AppException.conflict("NO_ACTIVE_SHIFT","No active shift");
  var tables=db.query("UPDATE waiter_assignment SET valid_to=now() WHERE waiter_id=? AND restaurant_id=? AND valid_to IS NULL RETURNING table_id",(r,n)->r.getObject(1,UUID.class),waiter,u.restaurantId());
  var pending=db.queryForList("SELECT sr.id,s.table_id,sr.session_id FROM service_request sr JOIN table_session s ON s.id=sr.session_id WHERE sr.restaurant_id=? AND sr.assigned_to=? AND sr.status<>'RESOLVED' FOR UPDATE OF sr",u.restaurantId(),waiter);
  for(var row:pending){UUID next=requests.pick(u.restaurantId(),(UUID)row.get("table_id"));db.update("UPDATE service_request SET assigned_to=?,status=?,acknowledged_at=NULL,last_assigned_at=now() WHERE id=? AND restaurant_id=?",next,next==null?"ESCALATED":"OPEN",row.get("id"),u.restaurantId());events.publishEvent(new DomainEvent.ServiceRequested(u.restaurantId(),(UUID)row.get("session_id"),(UUID)row.get("id"),next));}
  tables.forEach(t->events.publishEvent(new DomainEvent.TableChanged(u.restaurantId(),t)));audit.log(u,"SHIFT_ENDED","app_user",waiter.toString(),Map.of());
 }
 private void authorize(AuthUser u,UUID waiter){if(!u.isAdmin() && !(u.role()==Role.WAITER && u.userId().equals(waiter)))throw AppException.forbidden("Own shift or administrator required");}
 private void lock(AuthUser u,UUID waiter){if(db.queryForList("SELECT id FROM app_user WHERE id=? AND restaurant_id=? AND role='WAITER' AND status='ACTIVE' FOR UPDATE",waiter,u.restaurantId()).isEmpty())throw AppException.notFound("Active waiter");}
}
