package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.billing.gateway.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
@Service
public class RefundService {
 private final org.springframework.transaction.support.TransactionTemplate transactions;private final com.infinitycorp.resto.loyalty.LoyaltyReversals loyalty;private final JdbcTemplate db;private final PaymentGateway gateway;private final AuditService audit;
 public RefundService(JdbcTemplate db,PaymentGateway gateway,AuditService audit,org.springframework.transaction.PlatformTransactionManager manager,com.infinitycorp.resto.loyalty.LoyaltyReversals loyalty){this.transactions=new org.springframework.transaction.support.TransactionTemplate(manager);this.loyalty=loyalty;this.db=db;this.gateway=gateway;this.audit=audit;}
 @Transactional public UUID request(AuthUser u,UUID payment,long amount,String reason,String key){
  if(!u.isAdmin())throw AppException.forbidden("Administrator required");if(key==null || !key.matches("[A-Za-z0-9_-]{10,64}"))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"IDEMPOTENCY_KEY","Valid refund key required");
  var rows=db.queryForList("SELECT p.* FROM payment p JOIN bill b ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id WHERE p.id=? AND p.restaurant_id=? AND p.method='ONLINE' AND (p.status IN ('SUCCEEDED','REFUNDED') AND b.status='PAID' OR p.captured_unallocated=true AND p.provider_received_currency='INR') FOR UPDATE OF p",payment,u.restaurantId());if(rows.isEmpty())throw AppException.notFound("Refundable payment");
  var old=db.queryForList("SELECT * FROM payment_refund WHERE restaurant_id=? AND idempotency_key=?",u.restaurantId(),key);if(!old.isEmpty()){var o=old.getFirst();if(!payment.equals(o.get("payment_id")) || amount!=((Number)o.get("amount_paise")).longValue())throw AppException.conflict("IDEMPOTENCY_CONFLICT","Refund key reused");return (UUID)o.get("id");}
  long reserved=db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment_refund WHERE payment_id=? AND status<>'FAILED'",Long.class,payment);if(amount<=0 || amount>((Number)(Boolean.TRUE.equals(rows.getFirst().get("captured_unallocated"))?rows.getFirst().get("provider_received_paise"):rows.getFirst().get("amount_paise"))).longValue()-reserved)throw AppException.conflict("INVALID_REFUND","Refund exceeds remaining captured funds");
  UUID id=UUID.randomUUID();db.update("INSERT INTO payment_refund(id,restaurant_id,payment_id,amount_paise,reason,idempotency_key,requested_by) VALUES (?,?,?,?,?,?,?)",id,u.restaurantId(),payment,amount,reason,key,u.userId());audit.log(u,"REFUND_REQUESTED","payment_refund",id.toString(),Map.of("reason",reason,"paise",Long.toString(amount)));return id;
 }
 @Transactional(propagation=org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
 public void process(UUID id){
  var r=transactions.execute(tx->{
   var rows=db.queryForList("SELECT r.*,p.gateway_payment_id,p.bill_id,coalesce(p.provider_received_paise,p.amount_paise) captured FROM payment_refund r JOIN payment p ON p.id=r.payment_id AND p.restaurant_id=r.restaurant_id WHERE r.id=? AND (r.status='PENDING' OR r.status IN ('UNKNOWN','SENDING') AND r.attempted_at<clock_timestamp()-interval '5 minutes') FOR UPDATE OF r",id);
   if(rows.isEmpty())return null;db.update("UPDATE payment_refund SET status='SENDING',attempted_at=clock_timestamp() WHERE id=?",id);return rows.getFirst();
  });if(r==null)return;
  long amount=((Number)r.get("amount_paise")).longValue();PaymentGateway.Refund result;
  // A durable SENDING claim prevents another worker from issuing the same external operation.
  try{
   result=!"PENDING".equals(r.get("status"))?gateway.findRefund(r.get("gateway_payment_id").toString(),id).orElseThrow(()->AppException.conflict("REFUND_UNKNOWN","Refund recovery is not yet conclusive")):
    r.get("provider_ref")==null?gateway.refund(r.get("gateway_payment_id").toString(),amount,id):gateway.refundStatus(r.get("provider_ref").toString()).orElseThrow(()->AppException.conflict("REFUND_UNKNOWN","Refund status requires reconciliation"));
   if(result.id()==null||!result.id().matches("[A-Za-z0-9_-]{1,100}")||!Set.of("PENDING","SUCCEEDED","FAILED").contains(result.state())||(result.amountPaise()!=0&&result.amountPaise()!=amount))throw AppException.conflict("REFUND_MISMATCH","Provider refund requires reconciliation");
  }catch(RuntimeException failure){transactions.executeWithoutResult(tx->{db.update("UPDATE payment_refund SET status='UNKNOWN' WHERE id=? AND status='SENDING'",id);audit.system((UUID)r.get("restaurant_id"),"REFUND_UNKNOWN","payment_refund",id.toString(),Map.of());});throw new AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"REFUND_UNKNOWN","Refund outcome requires reconciliation before retry");}
  // Preserve the provider reference before financial finalization. If its audit fails, retry polls this reference.
  transactions.executeWithoutResult(tx->db.update("UPDATE payment_refund SET provider_ref=?,status='PENDING' WHERE id=? AND status='SENDING'",result.id(),id));
  transactions.executeWithoutResult(tx->{
   UUID rid=(UUID)r.get("restaurant_id"),bill=(UUID)r.get("bill_id");
   db.queryForList("SELECT s.id FROM table_session s JOIN bill b ON b.session_id=s.id AND b.restaurant_id=s.restaurant_id WHERE b.restaurant_id=? AND b.id=? FOR UPDATE OF s",rid,bill);
   db.queryForList("SELECT id FROM bill WHERE restaurant_id=? AND id=? FOR NO KEY UPDATE",rid,bill);
   db.queryForList("SELECT id FROM payment WHERE restaurant_id=? AND id=? FOR UPDATE",rid,r.get("payment_id"));
   var state=db.queryForMap("SELECT status FROM payment_refund WHERE restaurant_id=? AND id=? FOR UPDATE",rid,id);
   if("SUCCEEDED".equals(state.get("status")))return;
   db.update("UPDATE payment_refund SET status=? WHERE id=? AND restaurant_id=?",result.state(),id,rid);
   long returned=db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment_refund WHERE restaurant_id=? AND payment_id=? AND status='SUCCEEDED'",Long.class,rid,r.get("payment_id"));
   if(returned==((Number)r.get("captured")).longValue())db.update("UPDATE payment SET status='REFUNDED' WHERE id=? AND restaurant_id=?",r.get("payment_id"),rid);
   if("SUCCEEDED".equals(result.state()))loyalty.reconcile(rid,bill);
   audit.system(rid,"REFUND_"+result.state(),"payment_refund",id.toString(),Map.of("paise",Long.toString(amount)));
  });
 }
 public List<Map<String,Object>> list(AuthUser u){if(!u.isAdmin())throw AppException.forbidden("Administrator required");return db.queryForList("SELECT * FROM payment_refund WHERE restaurant_id=? ORDER BY created_at DESC LIMIT 200",u.restaurantId());}
}
