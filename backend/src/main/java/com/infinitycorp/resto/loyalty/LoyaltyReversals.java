package com.infinitycorp.resto.loyalty;

import com.infinitycorp.resto.common.AuditService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import java.util.*;

/** Observes committed financial facts; never calls a payment provider or initiates a refund. */
@Service
public class LoyaltyReversals {
 private final JdbcTemplate db;private final AuditService audit;
 public LoyaltyReversals(JdbcTemplate db,AuditService audit){this.db=db;this.audit=audit;}
 @Transactional public void reconcile(UUID rid,UUID bill){
  var rows=db.queryForList("SELECT * FROM bill WHERE restaurant_id=? AND id=? FOR NO KEY UPDATE",rid,bill);if(rows.isEmpty())return;var b=rows.getFirst();
  var earns=db.queryForList("SELECT e.*,t.points_delta FROM loyalty_bill_earning e JOIN loyalty_transaction t ON t.restaurant_id=e.restaurant_id AND t.id=e.transaction_id WHERE e.restaurant_id=? AND e.bill_id=?",rid,bill);
  var redeems=db.queryForList("SELECT * FROM loyalty_bill_redemption WHERE restaurant_id=? AND bill_id=?",rid,bill);
  if(earns.isEmpty()&&redeems.isEmpty())return;
  Map<String,Object> earn=earns.isEmpty()?Map.of():earns.getFirst(),redeem=redeems.isEmpty()?Map.of():redeems.getFirst();
  var p=db.queryForList("SELECT enabled FROM loyalty_policy WHERE restaurant_id=? FOR SHARE",rid);
  boolean active=!p.isEmpty()&&Boolean.TRUE.equals(p.getFirst().get("enabled"));
  var accounts=new TreeSet<UUID>();if(!earn.isEmpty())accounts.add((UUID)earn.get("account_id"));if(!redeem.isEmpty())accounts.add((UUID)redeem.get("account_id"));
  for(UUID account:accounts)db.queryForObject("SELECT loyalty_lock_account(?,?)",UUID.class,rid,account);
  long total=n(b,"total_paise");
  var refunds=db.queryForList("SELECT f.id,f.amount_paise FROM payment_refund f JOIN payment p ON p.restaurant_id=f.restaurant_id AND p.id=f.payment_id WHERE f.restaurant_id=? AND p.bill_id=? AND p.captured_unallocated=false AND f.status='SUCCEEDED' AND NOT EXISTS(SELECT 1 FROM loyalty_refund_effect e WHERE e.restaurant_id=f.restaurant_id AND e.refund_id=f.id) ORDER BY f.created_at,f.id",rid,bill);
  for(var refund:refunds)effect(rid,bill,(UUID)refund.get("id"),"refund:"+refund.get("id"),n(refund,"amount_paise"),total,false,earn,redeem);
  if(Set.of("VOID","WRITTEN_OFF").contains(b.get("status")))effect(rid,bill,null,"void:"+bill,0,total,true,earn,redeem);
  // Paused programmes retain immutable restoration intents/debt. V22 forbids new postings while disabled.
  if(active){
   if(!redeem.isEmpty())for(var effect:db.queryForList("SELECT e.* FROM loyalty_refund_effect e WHERE e.restaurant_id=? AND e.bill_id=? AND e.redeemed_restored>0 AND NOT EXISTS(SELECT 1 FROM loyalty_redemption_restoration r WHERE r.restaurant_id=e.restaurant_id AND r.effect_id=e.id) ORDER BY e.created_at,e.id",rid,bill)){
    UUID id=UUID.randomUUID();db.update("INSERT INTO loyalty_transaction(id,restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason,bill_id) VALUES (?,?,?,'REVERSAL',?,?,?,?)",id,rid,redeem.get("account_id"),n(effect,"redeemed_restored"),"restore:"+effect.get("id"),"Confirmed refund or void redemption restoration",bill);
    db.update("INSERT INTO loyalty_redemption_restoration VALUES (?,?,?)",rid,effect.get("id"),id);
    audit.system(rid,"LOYALTY_REDEMPTION_RESTORED","bill",bill.toString(),Map.of("transactionId",id.toString(),"effectId",effect.get("id").toString()));
   }
   for(UUID account:accounts)db.queryForObject("SELECT loyalty_collect_clawback(?,?)",Object.class,rid,account);
  }
 }
 private void effect(UUID rid,UUID bill,UUID refund,String key,long amount,long total,boolean full,Map<String,Object> earn,Map<String,Object> redeem){
  if(db.queryForObject("SELECT count(*) FROM loyalty_refund_effect WHERE restaurant_id=? AND source_key=?",Long.class,rid,key)>0)return;
  var previous=db.queryForMap("SELECT coalesce(sum(refunded_paise),0)::bigint cash,coalesce(sum(earned_reversed),0)::bigint earned,coalesce(sum(redeemed_restored),0)::bigint restored FROM loyalty_refund_effect WHERE restaurant_id=? AND bill_id=?",rid,bill);
  long refunded=Math.min(total,Math.addExact(n(previous,"cash"),amount));
  long earned=earn.isEmpty()?0:full?n(earn,"points_delta"):total>0?LoyaltyEarning.ratio(n(earn,"points_delta"),refunded,total):0;
  long restored=redeem.isEmpty()?0:full?n(redeem,"points"):total>0?LoyaltyEarning.ratio(n(redeem,"points"),refunded,total):0;
  long expired=earn.isEmpty()?0:db.queryForObject("SELECT coalesce(-sum(points_delta),0)::bigint FROM loyalty_transaction WHERE restaurant_id=? AND source_transaction_id=? AND source_operation='EXPIRY'",Long.class,rid,earn.get("transaction_id"));
  long debit=Math.max(0,earned-expired-n(previous,"earned")),credit=Math.max(0,restored-n(previous,"restored"));UUID effect=UUID.randomUUID();
  db.update("INSERT INTO loyalty_refund_effect(id,restaurant_id,bill_id,refund_id,source_key,refunded_paise,earned_reversed,redeemed_restored,earn_transaction_id,redeem_transaction_id) VALUES (?,?,?,?,?,?,?,?,?,?)",effect,rid,bill,refund,key,amount,debit,credit,earn.get("transaction_id"),redeem.get("transaction_id"));
  if(debit>0)db.update("INSERT INTO loyalty_clawback(restaurant_id,account_id,effect_id,points) VALUES (?,?,?,?)",rid,earn.get("account_id"),effect,debit);
  audit.system(rid,"LOYALTY_REFUND_RECONCILED","bill",bill.toString(),Map.of("effectId",effect.toString(),"reversedPoints",Long.toString(debit),"restoredPoints",Long.toString(credit)));
 }
 private long n(Map<String,Object> row,String key){return ((Number)row.get(key)).longValue();}
}
