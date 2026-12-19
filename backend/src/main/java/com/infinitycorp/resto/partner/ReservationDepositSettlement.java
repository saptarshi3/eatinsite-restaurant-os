package com.infinitycorp.resto.partner;

import com.infinitycorp.resto.billing.gateway.PaymentGateway;
import com.infinitycorp.resto.billing.service.GatewayCaptures;
import com.infinitycorp.resto.auth.service.Tokens;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Service
public class ReservationDepositSettlement {
 private final JdbcTemplate db;private final PaymentGateway gateway;private final AuditService audit;private final GatewayCaptures captures;private final ReservationRefunds refunds;
 public ReservationDepositSettlement(JdbcTemplate db,PaymentGateway gateway,AuditService audit,GatewayCaptures captures,ReservationRefunds refunds){this.db=db;this.gateway=gateway;this.audit=audit;this.captures=captures;this.refunds=refunds;}
 @Transactional public void webhook(byte[] raw,String signature){
  if(raw.length>65536||!gateway.verify(raw,signature))throw new AppException(org.springframework.http.HttpStatus.UNAUTHORIZED,"BAD_SIGNATURE","Invalid webhook signature");
  var event=gateway.parse(raw);if(!applyIfKnown(event))throw AppException.notFound("Deposit gateway order");
 }
 @Transactional public boolean applyIfKnown(PaymentGateway.Event e){
  if(e.orderId()==null)return false;
  var meta=db.queryForList("SELECT restaurant_id,reservation_id,id FROM reservation_deposit_payment WHERE provider=? AND gateway_order_id=?",gateway.name(),e.orderId());if(meta.isEmpty())return false;var m=meta.getFirst();UUID rid=(UUID)m.get("restaurant_id"),reservation=(UUID)m.get("reservation_id"),id=(UUID)m.get("id");
  var r=db.queryForMap("SELECT * FROM reservation WHERE restaurant_id=? AND id=? FOR UPDATE",rid,reservation);
  var p=db.queryForMap("SELECT * FROM reservation_deposit_payment WHERE restaurant_id=? AND id=? FOR UPDATE",rid,id);
  if(e.state()==null||!Set.of("CAPTURED","FAILED").contains(e.state())||e.eventId()==null||e.paymentId()==null||!e.paymentId().matches("[A-Za-z0-9_-]{1,80}")||e.amountPaise()!=((Number)p.get("amount_paise")).longValue()||e.amountPaise()!=((Number)r.get("deposit_paise")).longValue()||!"INR".equals(e.currency()))throw AppException.conflict("INVALID_DEPOSIT_EVENT","Payment event does not match the deposit");
  if("SUCCEEDED".equals(p.get("status"))){if(e.state().equals("CAPTURED")&&!e.paymentId().equals(p.get("gateway_payment_id")))throw AppException.conflict("PAYMENT_REFERENCE_MISMATCH","Deposit is already settled with a different reference");return true;}
  if(db.update("INSERT INTO reservation_deposit_event(provider,event_id,restaurant_id,payment_id) VALUES (?,?,?,?) ON CONFLICT DO NOTHING",gateway.name(),Tokens.hash(e.eventId()),rid,id)==0)return true;
  if(e.state().equals("FAILED")){db.update("UPDATE reservation_deposit_payment SET review_reason='PROVIDER_ATTEMPT_FAILED' WHERE restaurant_id=? AND id=?",rid,id);audit.system(rid,"RESERVATION_DEPOSIT_ATTEMPT_FAILED","reservation",reservation.toString(),Map.of());return true;}
  captures.claim(gateway.name(),e.paymentId(),rid,"DEPOSIT",id);
  boolean eligible="HELD".equals(r.get("status"))&&Boolean.TRUE.equals(db.queryForObject("SELECT hold_expires_at>clock_timestamp() FROM reservation WHERE restaurant_id=? AND id=?",Boolean.class,rid,reservation));
  db.update("UPDATE reservation_deposit_payment SET status='SUCCEEDED',gateway_payment_id=?,paid_at=clock_timestamp(),review_reason=? WHERE restaurant_id=? AND id=?",e.paymentId(),eligible?null:"RESERVATION_NOT_CONFIRMABLE",rid,id);
  if(eligible){db.update("UPDATE reservation SET status='CONFIRMED' WHERE restaurant_id=? AND id=?",rid,reservation);audit.system(rid,"RESERVATION_CONFIRMED","reservation",reservation.toString(),Map.of());}
  else{
   if("HELD".equals(r.get("status"))){db.update("UPDATE reservation SET status='EXPIRED' WHERE restaurant_id=? AND id=?",rid,reservation);audit.system(rid,"RESERVATION_HOLD_EXPIRED","reservation",reservation.toString(),Map.of());}
   db.update("UPDATE reservation SET deposit_resolution='REFUND_REQUIRED' WHERE restaurant_id=? AND id=?",rid,reservation);
   audit.system(rid,"RESERVATION_DEPOSIT_LATE_CAPTURE_REVIEW","reservation",reservation.toString(),Map.of("paymentId",id.toString()));
   if(Boolean.TRUE.equals(r.get("refund_eligible"))&&Set.of("CANCELLED","NO_SHOW").contains(r.get("status")))refunds.reserve(rid,id,e.amountPaise(),"automatic:"+id);
  }
  audit.system(rid,"RESERVATION_DEPOSIT_CAPTURED","reservation",reservation.toString(),Map.of("paymentId",id.toString(),"paise",Long.toString(e.amountPaise())));return true;
 }
}
