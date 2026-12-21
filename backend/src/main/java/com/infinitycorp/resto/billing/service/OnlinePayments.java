package com.infinitycorp.resto.billing.service;
import com.infinitycorp.resto.billing.gateway.*;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
/**
 * Orchestrates guest online checkouts, idempotent checkout replay/aliasing, and verified gateway
 * webhook settlement.
 *
 * <p>All monetary values are integer paise. Session-level {@code FOR UPDATE} locks serialize
 * concurrent checkout starts and webhook events to prevent double-capture or overpayment.
 * Mismatched or late captures are recorded with {@code captured_unallocated=true} for manual review
 * rather than silently lost or falsely settling a bill.
 */
@Service
public class OnlinePayments {
 public record Checkout(UUID paymentId,String gatewayOrderId,String provider,String publicKey,long amountPaise,String currency){}
 private final JdbcTemplate db;private final PaymentGateway gateway;private final BillingService bills;private final AuditService audit;private final GatewayCaptures captures;private final com.infinitycorp.resto.partner.ReservationDepositSettlement deposits;
 public OnlinePayments(JdbcTemplate db,PaymentGateway gateway,BillingService bills,AuditService audit,GatewayCaptures captures,com.infinitycorp.resto.partner.ReservationDepositSettlement deposits){this.captures=captures;this.deposits=deposits;this.db=db;this.gateway=gateway;this.bills=bills;this.audit=audit;}
 @Transactional public Checkout start(GuestSession g,Long amount){return startShare(g,amount,null);}
 @Transactional public Checkout startIdempotent(GuestSession g,Long amount,UUID share,String key){
  if(key==null || key.length()<8 || key.length()>64)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"IDEMPOTENCY_KEY","Use an 8-64 character Idempotency-Key");
  lock(g);
  var saved=db.queryForList("SELECT r.requested_amount_paise,r.requested_share_id,p.* FROM guest_checkout_request r JOIN payment p ON p.id=r.payment_id AND p.restaurant_id=r.restaurant_id WHERE r.restaurant_id=? AND r.session_id=? AND r.idempotency_key=?",g.restaurantId(),g.sessionId(),key);
  if(!saved.isEmpty()){
   var row=saved.getFirst();Long original=row.get("requested_amount_paise")==null?null:((Number)row.get("requested_amount_paise")).longValue();
   if(!Objects.equals(original,amount) || !Objects.equals(row.get("requested_share_id"),share))throw AppException.conflict("IDEMPOTENCY_CONFLICT","Idempotency key belongs to a different checkout payload");
   return checkout(row);
  }
  var result=startShare(g,amount,share);
  db.update("INSERT INTO guest_checkout_request(restaurant_id,session_id,idempotency_key,payment_id,requested_amount_paise,requested_share_id) VALUES (?,?,?,?,?,?)",g.restaurantId(),g.sessionId(),key,result.paymentId(),amount,share);
  return result;
 }
 @Transactional public Checkout startShare(GuestSession g,Long amount,UUID share){
  lock(g);var b=db.queryForMap("SELECT * FROM bill WHERE session_id=? AND restaurant_id=? FOR UPDATE",g.sessionId(),g.restaurantId());if(!"PAYMENT_REQUESTED".equals(b.get("status")))throw AppException.conflict("BILL_NOT_READY","Request bill before checkout");
  UUID id=(UUID)b.get("id");long paid=received(id);long due=((Number)b.get("total_paise")).longValue()-paid;
  var pending=db.queryForList("SELECT * FROM payment WHERE bill_id=? AND status='PENDING' ORDER BY created_at",id);if(!pending.isEmpty()){var p=pending.getFirst();if(!Objects.equals(p.get("share_id"),share))throw AppException.conflict("PAYMENT_PENDING","Another payer checkout is pending");if(amount!=null && amount.longValue()!=((Number)p.get("amount_paise")).longValue())throw AppException.conflict("PAYMENT_PENDING","Complete or reconcile existing checkout");return checkout(p);}
  long value=amount==null?due:amount;if(value<=0 || value>due)throw AppException.conflict("INVALID_PAYMENT","Amount exceeds balance");
  if(db.queryForObject("SELECT count(*) FROM bill_share WHERE bill_id=?",Long.class,id)>0 && share==null)throw AppException.conflict("PAYER_REQUIRED","Select payer share");
  if(share!=null){var allocations=db.queryForList("SELECT amount_paise FROM bill_share WHERE id=? AND restaurant_id=? AND bill_id=? FOR UPDATE",share,g.restaurantId(),id);if(allocations.isEmpty())throw AppException.notFound("Payer share");long used=db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment WHERE share_id=? AND status IN ('PENDING','SUCCEEDED','REFUNDED')",Long.class,share);long left=((Number)allocations.getFirst().get("amount_paise")).longValue()-used;if(amount==null)value=left;if(value<=0 || value>left)throw AppException.conflict("SHARE_OVERPAYMENT","Amount exceeds payer balance");}
  UUID pid=UUID.randomUUID();var order=gateway.create(pid,value);db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status,gateway_order_id,provider,currency) VALUES (?,?,?,'ONLINE',?,'PENDING',?,?,?)",pid,g.restaurantId(),id,value,order.id(),order.provider(),order.currency());if(share!=null)db.update("UPDATE payment SET share_id=? WHERE id=?",share,pid);return new Checkout(pid,order.id(),order.provider(),order.publicKey(),value,order.currency());
 }
 private Checkout checkout(Map<String,Object> p){return new Checkout((UUID)p.get("id"),p.get("gateway_order_id").toString(),p.get("provider").toString(),gateway.publicKey(),((Number)p.get("amount_paise")).longValue(),"INR");}
 @Transactional public void webhook(byte[] raw,String signature){if(raw.length>65536 || !gateway.verify(raw,signature))throw new AppException(org.springframework.http.HttpStatus.UNAUTHORIZED,"BAD_SIGNATURE","Invalid webhook signature");var event=gateway.parse(raw);if(!deposits.applyIfKnown(event))apply(event);}
 @Transactional public void apply(PaymentGateway.Event e){
  if(e.orderId()==null)return;
  var meta=db.queryForList("SELECT p.id,p.bill_id,p.restaurant_id,b.session_id,s.table_id FROM payment p JOIN bill b ON b.id=p.bill_id AND b.restaurant_id=p.restaurant_id JOIN table_session s ON s.id=b.session_id WHERE p.gateway_order_id=? AND p.provider=?",e.orderId(),gateway.name());
  if(meta.isEmpty()){db.update("INSERT INTO gateway_event(id,provider,payload_hash,result) VALUES (?,?,?,'UNKNOWN_ORDER') ON CONFLICT DO NOTHING",com.infinitycorp.resto.auth.service.Tokens.hash(e.eventId()),gateway.name(),com.infinitycorp.resto.auth.service.Tokens.hash(e.toString()));return;}var m=meta.getFirst();var g=new GuestSession((UUID)m.get("session_id"),(UUID)m.get("table_id"),(UUID)m.get("restaurant_id"));lock(g);
  var b=db.queryForMap("SELECT * FROM bill WHERE id=? FOR UPDATE",m.get("bill_id"));var p=db.queryForMap("SELECT * FROM payment WHERE id=? FOR UPDATE",m.get("id"));
  if(db.update("INSERT INTO gateway_event(id,provider,payment_id,payload_hash) VALUES (?,?,?,?) ON CONFLICT DO NOTHING",com.infinitycorp.resto.auth.service.Tokens.hash(e.eventId()),gateway.name(),m.get("id"),com.infinitycorp.resto.auth.service.Tokens.hash(e.toString()))==0)return;
  if(Set.of("SUCCEEDED","REFUNDED").contains(p.get("status")))return;
  if(!e.currency().equals(p.get("currency").toString()) || e.amountPaise()!=((Number)p.get("amount_paise")).longValue()){review(g,p,"AMOUNT_CURRENCY_MISMATCH");captureForReview(p,e);return;}
  if(e.state().equals("FAILED")){if(gateway.name().equals("razorpay")){db.update("UPDATE payment SET review_reason='ATTEMPT_FAILED_RETRY_CHECKOUT' WHERE id=?",p.get("id"));return;}db.update("UPDATE payment SET status='FAILED' WHERE id=? AND status='PENDING'",p.get("id"));return;}
  if(!e.state().equals("CAPTURED"))return;
  long due=((Number)b.get("total_paise")).longValue()-received((UUID)b.get("id"));
  if(!"PAYMENT_REQUESTED".equals(b.get("status")) || e.amountPaise()>due){review(g,p,"LATE_CAPTURE_NEEDS_REVIEW");captureForReview(p,e);return;}
  if(e.paymentId()==null || !e.paymentId().matches("[A-Za-z0-9_-]{1,80}"))throw AppException.conflict("INVALID_PROVIDER_REFERENCE","Invalid provider reference");
  captures.claim(gateway.name(),e.paymentId(),g.restaurantId(),"BILL",(UUID)p.get("id"));
  db.update("UPDATE payment SET status='SUCCEEDED',gateway_payment_id=?,paid_at=now(),review_reason=NULL,captured_unallocated=false,provider_received_paise=?,provider_received_currency=? WHERE id=?",e.paymentId(),e.amountPaise(),e.currency(),p.get("id"));audit.system(g.restaurantId(),"ONLINE_PAYMENT_CAPTURED","payment",p.get("id").toString(),Map.of("paise",Long.toString(e.amountPaise())));bills.settle(g,(UUID)b.get("id"));
 }
 private void captureForReview(Map<String,Object> p,PaymentGateway.Event e){
  if(!e.state().equals("CAPTURED"))return;
  if(e.paymentId()==null || !e.paymentId().matches("[A-Za-z0-9_-]{1,80}") || e.amountPaise()<1 || !e.currency().matches("[A-Z]{3}"))throw AppException.conflict("INVALID_PROVIDER_REFERENCE","Provider event requires manual review");
  captures.claim(gateway.name(),e.paymentId(),(UUID)p.get("restaurant_id"),"BILL",(UUID)p.get("id"));
  db.update("UPDATE payment SET status='FAILED',captured_unallocated=true,provider_received_paise=?,provider_received_currency=?,gateway_payment_id=? WHERE id=?",e.amountPaise(),e.currency(),e.paymentId(),p.get("id"));
 }
 private void review(GuestSession g,Map<String,Object> p,String reason){db.update("UPDATE payment SET review_reason=? WHERE id=?",reason,p.get("id"));db.update("UPDATE gateway_event SET result=? WHERE payment_id=? AND result='RECEIVED'",reason,p.get("id"));}
 public List<Map<String,Object>> guest(GuestSession g){return db.queryForList("SELECT p.id,p.status,p.method,p.amount_paise,p.currency,p.review_reason FROM payment p JOIN bill b ON b.id=p.bill_id WHERE b.session_id=? AND p.restaurant_id=? ORDER BY p.created_at",g.sessionId(),g.restaurantId());}
 @Transactional public void simulate(GuestSession g,UUID pid,boolean success){var rows=db.queryForList("SELECT p.gateway_order_id FROM payment p JOIN bill b ON b.id=p.bill_id WHERE p.id=? AND p.restaurant_id=? AND b.session_id=? AND p.provider='dev'",pid,g.restaurantId(),g.sessionId());if(rows.isEmpty())throw AppException.notFound("Development checkout");var dev=(ConfiguredGateway)gateway;byte[] raw=dev.simulate(rows.getFirst().get("gateway_order_id").toString(),success);webhook(raw,dev.sign(raw));}
 public long received(UUID id){return db.queryForObject("SELECT coalesce(sum(amount_paise),0) FROM payment WHERE bill_id=? AND status IN ('SUCCEEDED','REFUNDED')",Long.class,id);}
 private void lock(GuestSession g){if(db.queryForList("SELECT id FROM table_session WHERE id=? AND restaurant_id=? AND table_id=? FOR UPDATE",g.sessionId(),g.restaurantId(),g.tableId()).isEmpty())throw AppException.notFound("Session");}
}
