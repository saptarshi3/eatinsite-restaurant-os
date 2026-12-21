package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.sessions.service.SessionService;
import com.infinitycorp.resto.tables.service.TableService;
import com.infinitycorp.resto.realtime.DomainEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.beans.factory.annotation.Value;
import java.util.*;

@Service
public class ReservationLifecycle {
 private final JdbcTemplate db;private final AuditService audit;private final ReservationLifecyclePolicy policies;private final ReservationRefunds refunds;private final SessionService sessions;private final TableService tables;private final ApplicationEventPublisher events;private final int batch;
 public ReservationLifecycle(JdbcTemplate db,AuditService audit,ReservationLifecyclePolicy policies,ReservationRefunds refunds,SessionService sessions,TableService tables,ApplicationEventPublisher events,@Value("${app.partner.booking.no-show-batch-size:100}") int batch,@Value("${app.partner.booking.no-show-interval-ms:60000}") long interval){this.db=db;this.audit=audit;this.policies=policies;this.refunds=refunds;this.sessions=sessions;this.tables=tables;this.events=events;if(batch<1||batch>1000||interval<1000)throw new IllegalArgumentException("Invalid no-show batch configuration");this.batch=batch;}
 @Transactional public Map<String,Object> cancelStaff(AuthUser u,UUID id,String reason){if(!u.isAdmin())throw AppException.forbidden("Cancellation requires manager");return cancel(u.restaurantId(),id,reason,u,null);}
 @Transactional public Map<String,Object> cancelPartner(PartnerPrincipal p,UUID id,String reason){p.require("HOLD_CREATE");if(db.queryForList("SELECT id FROM partner_key WHERE restaurant_id=? AND id=? AND status='ACTIVE' FOR SHARE",p.restaurantId(),p.partnerKeyId()).isEmpty())throw PartnerKeys.invalid();return cancel(p.restaurantId(),id,reason,null,p.partnerKeyId());}
 private Map<String,Object> cancel(UUID rid,UUID id,String reason,AuthUser actor,UUID partnerKey){
  if(reason==null||reason.isBlank()||reason.length()>300)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Cancellation reason required, at most 300 characters");
  var r=lock(rid,id);if(partnerKey!=null&&!partnerKey.equals(r.get("partner_key_id")))throw AppException.notFound("Reservation");if(!Set.of("HELD","CONFIRMED").contains(r.get("status")))throw AppException.conflict("RESERVATION_NOT_CANCELLABLE","Only held or confirmed reservations may be cancelled");
  var policy=policies.load(rid);if(policy.cancellationCutoffMinutes()==null)throw ReservationLifecyclePolicy.missing();
  boolean eligible=Boolean.TRUE.equals(db.queryForObject("SELECT lower(during)>=clock_timestamp()+make_interval(mins=>?) FROM reservation WHERE restaurant_id=? AND id=?",Boolean.class,policy.cancellationCutoffMinutes(),rid,id));
  db.update("UPDATE reservation SET status='CANCELLED',cancelled_at=clock_timestamp(),cancellation_reason=?,refund_eligible=?,deposit_resolution='NONE',updated_at=now() WHERE restaurant_id=? AND id=?",reason,eligible,rid,id);
  refundOrReview(rid,id,eligible);if(actor!=null)audit.log(actor,"RESERVATION_CANCELLED","reservation",id.toString(),Map.of("refundEligible",Boolean.toString(eligible)));else audit.system(rid,"RESERVATION_CANCELLED","reservation",id.toString(),Map.of("refundEligible",Boolean.toString(eligible),"partnerKeyId",partnerKey.toString()));events.publishEvent(new DomainEvent.ReservationChanged(rid,id,(UUID)r.get("table_id")));return view(rid,id);
 }
 private void refundOrReview(UUID rid,UUID id,boolean eligible){
  var paid=db.queryForList("SELECT id,amount_paise FROM reservation_deposit_payment WHERE restaurant_id=? AND reservation_id=? AND status='SUCCEEDED' AND gateway_payment_id IS NOT NULL FOR UPDATE",rid,id);
  if(!paid.isEmpty()){
   db.update("UPDATE reservation SET deposit_resolution=? WHERE restaurant_id=? AND id=?",eligible?"REFUND_REQUIRED":"REVIEW",rid,id);
   if(eligible)refunds.reserve(rid,(UUID)paid.getFirst().get("id"),((Number)paid.getFirst().get("amount_paise")).longValue(),"automatic:"+paid.getFirst().get("id"));
   else audit.system(rid,"RESERVATION_DEPOSIT_REVIEW_REQUIRED","reservation",id.toString(),Map.of());
  }
 }
 @Transactional public Map<String,Object> confirmZeroStaff(AuthUser u,UUID id){if(!u.isAdmin())throw AppException.forbidden("Confirmation requires manager");return confirmZero(u.restaurantId(),id);}
 @Transactional public Map<String,Object> confirmZeroPartner(PartnerPrincipal p,UUID id){p.require("HOLD_CREATE");if(db.queryForList("SELECT id FROM partner_key WHERE restaurant_id=? AND id=? AND status='ACTIVE' FOR SHARE",p.restaurantId(),p.partnerKeyId()).isEmpty())throw PartnerKeys.invalid();var reservation=lock(p.restaurantId(),id);if(!p.partnerKeyId().equals(reservation.get("partner_key_id")))throw AppException.notFound("Reservation");return confirmZero(p.restaurantId(),id);}
 private Map<String,Object> confirmZero(UUID rid,UUID id){var r=lock(rid,id);if(((Number)r.get("deposit_paise")).longValue()!=0)throw AppException.conflict("DEPOSIT_REQUIRED","A verified deposit is required");if("CONFIRMED".equals(r.get("status")))return view(rid,id);if(!"HELD".equals(r.get("status"))||!Boolean.TRUE.equals(db.queryForObject("SELECT hold_expires_at>clock_timestamp() FROM reservation WHERE restaurant_id=? AND id=?",Boolean.class,rid,id)))throw AppException.conflict("RESERVATION_NOT_CONFIRMABLE","Reservation is not an active hold");db.update("UPDATE reservation SET status='CONFIRMED',updated_at=now() WHERE restaurant_id=? AND id=?",rid,id);audit.system(rid,"RESERVATION_CONFIRMED","reservation",id.toString(),Map.of("depositRequired","false"));events.publishEvent(new DomainEvent.ReservationChanged(rid,id,(UUID)r.get("table_id")));return view(rid,id);}
 @Transactional public SessionService.State arrive(AuthUser user,UUID id){
  if(!user.isAdmin()&&user.role()!=Role.WAITER)throw AppException.forbidden("Arrival requires waiter or manager");
  var meta=db.queryForList("SELECT table_id FROM reservation WHERE restaurant_id=? AND id=?",user.restaurantId(),id);if(meta.isEmpty())throw AppException.notFound("Reservation");UUID table=(UUID)meta.getFirst().get("table_id");tables.access(user,table);tables.lock(user.restaurantId(),table);
  var r=lock(user.restaurantId(),id);
  if("ARRIVED".equals(r.get("status"))){UUID sid=db.queryForObject("SELECT id FROM table_session WHERE restaurant_id=? AND reservation_id=?",UUID.class,user.restaurantId(),id);return sessions.state(new GuestSession(sid,table,user.restaurantId()));}
  if(!"CONFIRMED".equals(r.get("status")))throw AppException.conflict("RESERVATION_NOT_CONFIRMED","Only confirmed reservations may arrive");
  var policy=policies.load(user.restaurantId());if(policy.arrivalEarlyMinutes()==null)throw ReservationLifecyclePolicy.missing();
  boolean window=Boolean.TRUE.equals(db.queryForObject("SELECT clock_timestamp()>=lower(during)-make_interval(mins=>?) AND clock_timestamp()<=lower(during)+make_interval(mins=>?) AND clock_timestamp()<upper(during) FROM reservation WHERE restaurant_id=? AND id=?",Boolean.class,policy.arrivalEarlyMinutes(),policy.noShowGraceMinutes(),user.restaurantId(),id));if(!window)throw AppException.conflict("ARRIVAL_WINDOW","Arrival is outside the configured window");
  if(db.queryForObject("SELECT count(*) FROM table_session WHERE restaurant_id=? AND table_id=? AND status<>'CLOSED'",Long.class,user.restaurantId(),table)>0)throw AppException.conflict("TABLE_BUSY","An open session already occupies the table");
  var state=sessions.seat(user,table,((Number)r.get("party_size")).intValue(),false);
  db.update("UPDATE table_session SET reservation_id=? WHERE restaurant_id=? AND id=?",id,user.restaurantId(),state.id());db.update("UPDATE reservation SET status='ARRIVED',updated_at=now() WHERE restaurant_id=? AND id=?",user.restaurantId(),id);
  events.publishEvent(new DomainEvent.ReservationChanged(user.restaurantId(),id,table));
  audit.log(user,"RESERVATION_ARRIVED","reservation",id.toString(),Map.of("sessionId",state.id().toString()));return state;
 }
 @Scheduled(fixedDelayString="${app.partner.booking.no-show-interval-ms:60000}",initialDelayString="${app.partner.booking.no-show-interval-ms:60000}")
 @Transactional public int noShows(){
  var due=db.queryForList("SELECT r.id,r.restaurant_id,r.table_id,s.reservation_no_show_refund FROM reservation r JOIN restaurant s ON s.id=r.restaurant_id WHERE r.status='CONFIRMED' AND lower(r.during)+make_interval(mins=>s.reservation_no_show_grace_minutes)<clock_timestamp() ORDER BY lower(r.during),r.id LIMIT ? FOR UPDATE OF r SKIP LOCKED",batch);
  for(var r:due){UUID rid=(UUID)r.get("restaurant_id"),id=(UUID)r.get("id");boolean full="FULL".equals(r.get("reservation_no_show_refund"));db.update("UPDATE reservation SET status='NO_SHOW',refund_eligible=?,deposit_resolution='NONE' WHERE restaurant_id=? AND id=? AND status='CONFIRMED'",full,rid,id);refundOrReview(rid,id,full);audit.system(rid,"RESERVATION_NO_SHOW","reservation",id.toString(),Map.of("refundPolicy",r.get("reservation_no_show_refund").toString()));events.publishEvent(new DomainEvent.TableChanged(rid,(UUID)r.get("table_id")));}return due.size();
 }
 public Map<String,Object> view(UUID rid,UUID id){var rows=db.queryForList("SELECT id,status,deposit_paise,hold_expires_at,cancelled_at,deposit_resolution FROM reservation WHERE restaurant_id=? AND id=?",rid,id);if(rows.isEmpty())throw AppException.notFound("Reservation");return rows.getFirst();}
 private Map<String,Object> lock(UUID rid,UUID id){var rows=db.queryForList("SELECT * FROM reservation WHERE restaurant_id=? AND id=? FOR UPDATE",rid,id);if(rows.isEmpty())throw AppException.notFound("Reservation");return rows.getFirst();}
}
