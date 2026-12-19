package com.infinitycorp.resto.partner;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import java.util.*;
/** Called only when freezing an OPEN bill, in the existing session/bill transaction. */
@Service
public class ReservationDepositAdjustment {
 private final JdbcTemplate db;private final AuditService audit;private final ReservationRefunds refunds;
 public ReservationDepositAdjustment(JdbcTemplate db,AuditService audit,ReservationRefunds refunds){this.db=db;this.audit=audit;this.refunds=refunds;}
 @org.springframework.transaction.annotation.Transactional(propagation=org.springframework.transaction.annotation.Propagation.MANDATORY)
 public void apply(UUID rid,UUID sid,UUID bill,long payableBeforeRounding){
  UUID reservation=db.queryForObject("SELECT reservation_id FROM table_session WHERE restaurant_id=? AND id=?",UUID.class,rid,sid);if(reservation==null)return;
  var r=db.queryForMap("SELECT status FROM reservation WHERE restaurant_id=? AND id=? FOR UPDATE",rid,reservation);if(!Set.of("ARRIVED","COMPLETED").contains(r.get("status")))return;
  var payments=db.queryForList("SELECT * FROM reservation_deposit_payment WHERE restaurant_id=? AND reservation_id=? AND status='SUCCEEDED' AND gateway_payment_id IS NOT NULL AND review_reason IS NULL FOR UPDATE",rid,reservation);if(payments.isEmpty())return;var p=payments.getFirst();UUID payment=(UUID)p.get("id");
  var old=db.queryForList("SELECT bill_id FROM reservation_deposit_application WHERE restaurant_id=? AND payment_id=?",rid,payment);if(!old.isEmpty()){if(!bill.equals(old.getFirst().get("bill_id")))throw AppException.conflict("DEPOSIT_ALREADY_APPLIED","Deposit belongs to another bill");return;}
  if(db.queryForObject("SELECT count(*) FROM reservation_deposit_refund WHERE restaurant_id=? AND payment_id=?",Long.class,rid,payment)>0)return;
  long captured=((Number)p.get("amount_paise")).longValue(),applied=Math.min(captured,Math.max(0,payableBeforeRounding)),excess=captured-applied;
  db.update("INSERT INTO reservation_deposit_application(restaurant_id,payment_id,bill_id,amount_paise,excess_paise) VALUES (?,?,?,?,?)",rid,payment,bill,applied,excess);db.update("UPDATE bill SET advance_adjustment_paise=? WHERE restaurant_id=? AND id=?",applied,rid,bill);
  audit.system(rid,"RESERVATION_DEPOSIT_APPLIED","bill",bill.toString(),Map.of("paymentId",payment.toString(),"appliedPaise",Long.toString(applied),"excessPaise",Long.toString(excess)));
  if(excess>0){db.update("UPDATE reservation SET deposit_resolution='REFUND_REQUIRED' WHERE restaurant_id=? AND id=?",rid,reservation);audit.system(rid,"RESERVATION_DEPOSIT_EXCESS_REVIEW","reservation",reservation.toString(),Map.of("excessPaise",Long.toString(excess)));if("REFUND".equals(db.queryForObject("SELECT reservation_excess_policy FROM restaurant WHERE id=?",String.class,rid)))refunds.reserve(rid,payment,excess,"excess:"+payment);}
 }
}
