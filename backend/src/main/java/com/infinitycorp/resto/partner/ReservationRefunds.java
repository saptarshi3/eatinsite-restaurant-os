package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.billing.gateway.PaymentGateway;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.*;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.annotation.*;
import org.springframework.scheduling.annotation.Scheduled;
import java.util.*;

/** Durable intent, followed by a network call with no database transaction held. */
@Service
public class ReservationRefunds {
 private record Work(UUID id,UUID rid,UUID payment,String paymentRef,long amount,String reference){}
 private final JdbcTemplate db;private final PaymentGateway gateway;private final AuditService audit;private final TransactionTemplate tx;
 public ReservationRefunds(JdbcTemplate db,PaymentGateway gateway,AuditService audit,PlatformTransactionManager manager){this.db=db;this.gateway=gateway;this.audit=audit;tx=new TransactionTemplate(manager);tx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);}

 @Transactional(propagation=Propagation.MANDATORY)
 public UUID reserve(UUID rid,UUID payment,long amount,String key){
  var old=db.queryForList("SELECT * FROM reservation_deposit_refund WHERE restaurant_id=? AND payment_id=?",rid,payment);
  if(!old.isEmpty()){if(amount!=((Number)old.getFirst().get("amount_paise")).longValue())throw AppException.conflict("INVALID_REFUND","Refund amount differs from existing intent");return (UUID)old.getFirst().get("id");}
  long captured=db.queryForObject("SELECT amount_paise FROM reservation_deposit_payment WHERE restaurant_id=? AND id=? AND status='SUCCEEDED' AND gateway_payment_id IS NOT NULL",Long.class,rid,payment);
  long used=db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM reservation_deposit_application WHERE restaurant_id=? AND payment_id=?",Long.class,rid,payment);
  if(amount<=0||amount!=captured-used)throw AppException.conflict("INVALID_REFUND","Refund must equal the remaining captured deposit");
  UUID id=UUID.randomUUID();db.update("INSERT INTO reservation_deposit_refund(id,restaurant_id,payment_id,amount_paise,idempotency_key) VALUES (?,?,?,?,?)",id,rid,payment,amount,key);
  audit.system(rid,"RESERVATION_REFUND_REQUESTED","reservation_deposit_refund",id.toString(),Map.of("paise",Long.toString(amount)));return id;
 }

 @Transactional(propagation=Propagation.NOT_SUPPORTED)
 public Map<String,Object> request(AuthUser user,UUID reservation,long amount,String key){
  if(!user.isAdmin())throw AppException.forbidden("Administrator required");
  if(key==null||!key.matches("[A-Za-z0-9._:-]{1,100}"))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"IDEMPOTENCY_KEY","Valid refund Idempotency-Key required");
  UUID id=tx.execute(status->{
   db.query("SELECT pg_advisory_xact_lock(hashtextextended(?,0))",row->{},"refund:"+user.restaurantId()+":"+key);
   var r=lockReservation(user.restaurantId(),reservation);
   if(!Set.of("CANCELLED","NO_SHOW","EXPIRED","COMPLETED").contains(r.get("status"))&&!"REFUND_REQUIRED".equals(r.get("deposit_resolution")))throw AppException.conflict("REFUND_NOT_ELIGIBLE","Reservation deposit is not available for refund");
   var p=db.queryForList("SELECT * FROM reservation_deposit_payment WHERE restaurant_id=? AND reservation_id=? AND status='SUCCEEDED' AND gateway_payment_id IS NOT NULL FOR UPDATE",user.restaurantId(),reservation);if(p.isEmpty())throw AppException.notFound("Captured deposit");
   var keyed=db.queryForList("SELECT f.payment_id,f.amount_paise FROM reservation_refund_request k JOIN reservation_deposit_refund f ON f.id=k.refund_id AND f.restaurant_id=k.restaurant_id WHERE k.restaurant_id=? AND k.idempotency_key=?",user.restaurantId(),key);
   if(!keyed.isEmpty()&&(!p.getFirst().get("id").equals(keyed.getFirst().get("payment_id"))||amount!=((Number)keyed.getFirst().get("amount_paise")).longValue()))throw AppException.conflict("IDEMPOTENCY_CONFLICT","Refund key reused");
   UUID reserved=reserve(user.restaurantId(),(UUID)p.getFirst().get("id"),amount,key);if(db.update("INSERT INTO reservation_refund_request(restaurant_id,idempotency_key,refund_id) VALUES (?,?,?) ON CONFLICT DO NOTHING",user.restaurantId(),key,reserved)==1)audit.log(user,"RESERVATION_REFUND_AUTHORIZED","reservation_deposit_refund",reserved.toString(),Map.of("paise",Long.toString(amount)));return reserved;
  });
  process(id);return db.queryForMap("SELECT id,amount_paise,status,provider_ref FROM reservation_deposit_refund WHERE id=? AND restaurant_id=?",id,user.restaurantId());
 }

 private Map<String,Object> lockReservation(UUID rid,UUID reservation){var rows=db.queryForList("SELECT * FROM reservation WHERE restaurant_id=? AND id=? FOR UPDATE",rid,reservation);if(rows.isEmpty())throw AppException.notFound("Reservation");return rows.getFirst();}

 @Transactional(propagation=Propagation.NOT_SUPPORTED)
 public void process(UUID id){
  Work w=tx.execute(status->{
   var meta=db.queryForList("SELECT p.restaurant_id,p.reservation_id,p.id FROM reservation_deposit_refund f JOIN reservation_deposit_payment p ON p.id=f.payment_id AND p.restaurant_id=f.restaurant_id WHERE f.id=?",id);if(meta.isEmpty())return null;var m=meta.getFirst();
   lockReservation((UUID)m.get("restaurant_id"),(UUID)m.get("reservation_id"));
   var p=db.queryForMap("SELECT * FROM reservation_deposit_payment WHERE restaurant_id=? AND id=? FOR UPDATE",m.get("restaurant_id"),m.get("id"));
   var f=db.queryForMap("SELECT * FROM reservation_deposit_refund WHERE id=? FOR UPDATE",id);
   if(!Set.of("READY","PENDING").contains(f.get("status")))return null;
   if(!gateway.name().equals(p.get("provider")))return null;
   db.update("UPDATE reservation_deposit_refund SET status='SENDING',attempted_at=clock_timestamp() WHERE id=?",id);
   return new Work(id,(UUID)m.get("restaurant_id"),(UUID)m.get("id"),(String)p.get("gateway_payment_id"),((Number)f.get("amount_paise")).longValue(),(String)f.get("provider_ref"));
  });
  if(w==null)return;
  PaymentGateway.Refund result;
  try{
   result=w.reference()==null?gateway.refund(w.paymentRef(),w.amount(),w.id()):gateway.refundStatus(w.reference()).orElse(new PaymentGateway.Refund(w.reference(),"PENDING",w.amount()));
   if(result==null||result.id()==null||!result.id().matches("[A-Za-z0-9_-]{1,100}")||!Set.of("SUCCEEDED","PENDING","FAILED").contains(result.state())||(result.amountPaise()!=w.amount()&&!(w.reference()!=null&&result.amountPaise()==0))||(w.reference()!=null&&!w.reference().equals(result.id())))throw new IllegalStateException("Unverified refund response");
  }catch(RuntimeException failure){
   tx.executeWithoutResult(status->{db.update("UPDATE reservation_deposit_refund SET status=? WHERE id=? AND status='SENDING'",w.reference()==null?"UNKNOWN":"PENDING",id);audit.system(w.rid(),"RESERVATION_REFUND_REVIEW","reservation_deposit_refund",id.toString(),Map.of());});return;
  }
  tx.executeWithoutResult(status->{
   lockPaymentReservation(w);
   if(db.update("UPDATE reservation_deposit_refund SET provider_ref=?,status=? WHERE id=? AND status='SENDING'",result.id(),result.state(),id)!=1)throw AppException.conflict("REFUND_STATE_CHANGED","Refund requires reconciliation");
   if("SUCCEEDED".equals(result.state()))resolved(w);
   audit.system(w.rid(),"RESERVATION_REFUND_"+result.state(),"reservation_deposit_refund",id.toString(),Map.of("paise",Long.toString(w.amount())));
  });
 }
 private void lockPaymentReservation(Work w){UUID reservation=db.queryForObject("SELECT reservation_id FROM reservation_deposit_payment WHERE restaurant_id=? AND id=?",UUID.class,w.rid(),w.payment());lockReservation(w.rid(),reservation);db.queryForObject("SELECT id FROM reservation_deposit_payment WHERE restaurant_id=? AND id=? FOR UPDATE",UUID.class,w.rid(),w.payment());}
 private void resolved(Work w){db.update("UPDATE reservation SET deposit_resolution='RESOLVED' WHERE restaurant_id=? AND id=(SELECT reservation_id FROM reservation_deposit_payment WHERE restaurant_id=? AND id=?)",w.rid(),w.rid(),w.payment());}

 @Transactional(propagation=Propagation.NOT_SUPPORTED)
 public Map<String,Object> recover(AuthUser user,UUID id){
  if(!user.isAdmin())throw AppException.forbidden("Administrator required");
  Work w=tx.execute(status->{
   var rows=db.queryForList("SELECT f.*,p.gateway_payment_id,p.provider FROM reservation_deposit_refund f JOIN reservation_deposit_payment p ON p.id=f.payment_id AND p.restaurant_id=f.restaurant_id WHERE f.restaurant_id=? AND f.id=? FOR UPDATE OF f",user.restaurantId(),id);if(rows.isEmpty())throw AppException.notFound("Refund");var f=rows.getFirst();
   if(!gateway.name().equals(f.get("provider")))throw AppException.conflict("PROVIDER_CHANGED","Original payment provider configuration is required");
   if(!"UNKNOWN".equals(f.get("status"))&&!("SENDING".equals(f.get("status"))&&Boolean.TRUE.equals(db.queryForObject("SELECT attempted_at<clock_timestamp()-interval '5 minutes' FROM reservation_deposit_refund WHERE id=?",Boolean.class,id))))throw AppException.conflict("REFUND_NOT_RECOVERABLE","Only uncertain or stale refund attempts may be reconciled");
   db.update("UPDATE reservation_deposit_refund SET status='SENDING',attempted_at=clock_timestamp() WHERE id=?",id);return new Work(id,user.restaurantId(),(UUID)f.get("payment_id"),(String)f.get("gateway_payment_id"),((Number)f.get("amount_paise")).longValue(),(String)f.get("provider_ref"));
  });
  Optional<PaymentGateway.Refund> found;
  try{found=gateway.findRefund(w.paymentRef(),w.id());}catch(RuntimeException failure){found=Optional.empty();}
  var result=found.orElse(null);
  boolean valid=result!=null&&result.id()!=null&&result.id().matches("[A-Za-z0-9_-]{1,100}")&&result.amountPaise()==w.amount()&&result.state()!=null&&Set.of("SUCCEEDED","PENDING","FAILED").contains(result.state());
  tx.executeWithoutResult(status->{lockPaymentReservation(w);if(db.update("UPDATE reservation_deposit_refund SET status=?,provider_ref=coalesce(?,provider_ref) WHERE restaurant_id=? AND id=? AND status='SENDING'",valid?result.state():"UNKNOWN",valid?result.id():null,user.restaurantId(),id)!=1)throw AppException.conflict("REFUND_STATE_CHANGED","Refund requires reconciliation");if(valid&&"SUCCEEDED".equals(result.state()))resolved(w);audit.log(user,"RESERVATION_REFUND_RECONCILED","reservation_deposit_refund",id.toString(),Map.of("verified",Boolean.toString(valid)));});
  return db.queryForMap("SELECT id,amount_paise,status,provider_ref FROM reservation_deposit_refund WHERE restaurant_id=? AND id=?",user.restaurantId(),id);
 }

 @Scheduled(fixedDelayString="${app.partner.booking.refund-interval-ms:60000}",initialDelayString="${app.partner.booking.refund-interval-ms:60000}")
 @Transactional(propagation=Propagation.NOT_SUPPORTED)
 public void processBatch(){for(UUID id:db.query("SELECT id FROM reservation_deposit_refund WHERE status IN ('READY','PENDING') ORDER BY created_at LIMIT 100",(r,n)->r.getObject(1,UUID.class)))try{process(id);}catch(RuntimeException ignored){/* Durable SENDING/UNKNOWN rows require review; never blindly repeat a side effect. */}}
}
