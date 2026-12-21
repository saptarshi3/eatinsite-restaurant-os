package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.billing.gateway.*;
import com.infinitycorp.resto.realtime.DomainEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
/**
 * Auditable refund workflow for both manual counter tenders and online gateway payments.
 *
 * <p>Refund initiation is restricted to administrators ({@code OWNER}/{@code MANAGER}) and bounded
 * by remaining captured funds per payment. Manual refunds (CASH, CARD, UPI_QR) settle immediately
 * with a server-assigned {@code settled_at} timestamp. Online refunds intentionally run outside a
 * database transaction during external gateway calls ({@code Propagation.NOT_SUPPORTED}), using a
 * durable {@code SENDING} claim to prevent duplicate provider refunds.
 */
@Service
public class RefundService {
 private final org.springframework.transaction.support.TransactionTemplate transactions;private final com.infinitycorp.resto.loyalty.LoyaltyReversals loyalty;private final JdbcTemplate db;private final PaymentGateway gateway;private final AuditService audit;private final ApplicationEventPublisher events;
 public RefundService(JdbcTemplate db,PaymentGateway gateway,AuditService audit,org.springframework.transaction.PlatformTransactionManager manager,com.infinitycorp.resto.loyalty.LoyaltyReversals loyalty,ApplicationEventPublisher events){this.transactions=new org.springframework.transaction.support.TransactionTemplate(manager);this.loyalty=loyalty;this.db=db;this.gateway=gateway;this.audit=audit;this.events=events;}
 @Transactional public UUID request(AuthUser u,UUID payment,long amount,String reason,String key){
  if(!u.isAdmin())throw AppException.forbidden("Administrator required");if(key==null || !key.matches("[A-Za-z0-9_-]{10,64}"))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"IDEMPOTENCY_KEY","Valid refund key required");
  if(reason==null || reason.isBlank() || reason.length()>300)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"REASON_REQUIRED","Refund reason required");
  String trimmedReason=reason.trim();
  var rows=db.queryForList("SELECT p.*,s.table_id FROM payment p JOIN bill b ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id JOIN table_session s ON s.id=b.session_id AND s.restaurant_id=b.restaurant_id WHERE p.id=? AND p.restaurant_id=? AND ((p.status IN ('SUCCEEDED','REFUNDED') AND b.status='PAID') OR (p.method='ONLINE' AND p.captured_unallocated=true AND p.provider_received_currency='INR')) FOR UPDATE OF p",payment,u.restaurantId());
  if(rows.isEmpty())throw AppException.notFound("Refundable payment");
  var old=db.queryForList("SELECT * FROM payment_refund WHERE restaurant_id=? AND idempotency_key=?",u.restaurantId(),key);
  if(!old.isEmpty()){var o=old.getFirst();if(!payment.equals(o.get("payment_id")) || amount!=((Number)o.get("amount_paise")).longValue())throw AppException.conflict("IDEMPOTENCY_CONFLICT","Refund key reused");return (UUID)o.get("id");}
  var pRow=rows.getFirst();
  String method=pRow.get("method").toString();
  long captured=((Number)(Boolean.TRUE.equals(pRow.get("captured_unallocated"))?pRow.get("provider_received_paise"):pRow.get("amount_paise"))).longValue();
  long reserved=db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment_refund WHERE restaurant_id=? AND payment_id=? AND status<>'FAILED'",Long.class,u.restaurantId(),payment);
  if(amount<=0 || amount>captured-reserved)throw AppException.conflict("INVALID_REFUND","Refund exceeds remaining captured funds");
  UUID id=UUID.randomUUID();
  if("ONLINE".equals(method)){
   db.update("INSERT INTO payment_refund(id,restaurant_id,payment_id,amount_paise,reason,idempotency_key,requested_by) VALUES (?,?,?,?,?,?,?)",id,u.restaurantId(),payment,amount,trimmedReason,key,u.userId());
   audit.log(u,"REFUND_REQUESTED","payment_refund",id.toString(),Map.of("method",method,"reason",trimmedReason,"paise",Long.toString(amount)));
  }else{
   // Manual counter refund for CASH, CARD, or UPI_QR settles immediately with an authoritative timestamp.
   UUID bill=(UUID)pRow.get("bill_id");
   UUID tableId=(UUID)pRow.get("table_id");
   db.update("INSERT INTO payment_refund(id,restaurant_id,payment_id,amount_paise,reason,idempotency_key,status,requested_by,settled_at) VALUES (?,?,?,?,?,?,'SUCCEEDED',?,clock_timestamp())",id,u.restaurantId(),payment,amount,trimmedReason,key,u.userId());
   long returned=db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment_refund WHERE restaurant_id=? AND payment_id=? AND status='SUCCEEDED'",Long.class,u.restaurantId(),payment);
   if(returned==captured)db.update("UPDATE payment SET status='REFUNDED' WHERE id=? AND restaurant_id=?",payment,u.restaurantId());
   loyalty.reconcile(u.restaurantId(),bill);
   audit.log(u,"REFUND_SUCCEEDED","payment_refund",id.toString(),Map.of("method",method,"reason",trimmedReason,"paise",Long.toString(amount)));
   events.publishEvent(new DomainEvent.TableChanged(u.restaurantId(),tableId));
  }
  return id;
 }
 @Transactional(propagation=org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
 public void process(UUID id){
  var r=transactions.execute(tx->{
   var rows=db.queryForList("SELECT r.*,p.method,p.gateway_payment_id,p.bill_id,s.table_id,coalesce(p.provider_received_paise,p.amount_paise) captured FROM payment_refund r JOIN payment p ON p.id=r.payment_id AND p.restaurant_id=r.restaurant_id JOIN bill b ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id JOIN table_session s ON s.id=b.session_id AND s.restaurant_id=b.restaurant_id WHERE r.id=? AND p.method='ONLINE' AND (r.status='PENDING' OR r.status IN ('UNKNOWN','SENDING') AND r.attempted_at<clock_timestamp()-interval '5 minutes') FOR UPDATE OF r",id);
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
   UUID rid=(UUID)r.get("restaurant_id"),bill=(UUID)r.get("bill_id"),tableId=(UUID)r.get("table_id");
   db.queryForList("SELECT s.id FROM table_session s JOIN bill b ON b.session_id=s.id AND b.restaurant_id=s.restaurant_id WHERE b.restaurant_id=? AND b.id=? FOR UPDATE OF s",rid,bill);
   db.queryForList("SELECT id FROM bill WHERE restaurant_id=? AND id=? FOR NO KEY UPDATE",rid,bill);
   db.queryForList("SELECT id FROM payment WHERE restaurant_id=? AND id=? FOR UPDATE",rid,r.get("payment_id"));
   var state=db.queryForMap("SELECT status FROM payment_refund WHERE restaurant_id=? AND id=? FOR UPDATE",rid,id);
   if("SUCCEEDED".equals(state.get("status")))return;
   if("SUCCEEDED".equals(result.state())){
    db.update("UPDATE payment_refund SET status='SUCCEEDED',settled_at=coalesce(settled_at,clock_timestamp()) WHERE id=? AND restaurant_id=?",id,rid);
   }else{
    db.update("UPDATE payment_refund SET status=? WHERE id=? AND restaurant_id=?",result.state(),id,rid);
   }
   long returned=db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment_refund WHERE restaurant_id=? AND payment_id=? AND status='SUCCEEDED'",Long.class,rid,r.get("payment_id"));
   if(returned==((Number)r.get("captured")).longValue())db.update("UPDATE payment SET status='REFUNDED' WHERE id=? AND restaurant_id=?",r.get("payment_id"),rid);
   if("SUCCEEDED".equals(result.state())){
    loyalty.reconcile(rid,bill);
    events.publishEvent(new DomainEvent.TableChanged(rid,tableId));
   }
   audit.system(rid,"REFUND_"+result.state(),"payment_refund",id.toString(),Map.of("paise",Long.toString(amount)));
  });
 }
 public List<Map<String,Object>> list(AuthUser u){
  if(!u.isAdmin())throw AppException.forbidden("Administrator required");
  return db.queryForList("""
    SELECT r.*, p.bill_id, p.method, u.full_name AS requested_by_name
    FROM payment_refund r
    JOIN payment p ON p.id=r.payment_id AND p.restaurant_id=r.restaurant_id
    LEFT JOIN app_user u ON u.id=r.requested_by AND u.restaurant_id=r.restaurant_id
    WHERE r.restaurant_id=?
    ORDER BY r.created_at DESC
    LIMIT 200
    """,u.restaurantId());
 }
}
