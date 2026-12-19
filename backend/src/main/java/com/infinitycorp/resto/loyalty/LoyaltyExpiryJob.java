package com.infinitycorp.resto.loyalty;

import com.infinitycorp.resto.common.AuditService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import java.util.*;

@Service
public class LoyaltyExpiryJob {
 private final JdbcTemplate db;private final AuditService audit;private final int batch;
 public LoyaltyExpiryJob(JdbcTemplate db,AuditService audit,@Value("${app.loyalty.expiry-batch-size:100}") int batch,@Value("${app.loyalty.expiry-interval-ms:60000}") long interval){if(batch<1||batch>1000||interval<1000)throw new IllegalArgumentException("Invalid loyalty expiry settings");this.db=db;this.audit=audit;this.batch=batch;}
 @Scheduled(fixedDelayString="${app.loyalty.expiry-interval-ms:60000}",initialDelayString="${app.loyalty.expiry-interval-ms:60000}")
 @Transactional(propagation=Propagation.REQUIRES_NEW)
 public int expireBatch(){
  var candidates=db.queryForList("""
   SELECT e.restaurant_id,e.account_id,e.transaction_id,e.bill_id FROM loyalty_bill_earning e
   JOIN loyalty_unspent_credit u ON u.restaurant_id=e.restaurant_id AND u.id=e.transaction_id
   JOIN loyalty_policy p ON p.restaurant_id=e.restaurant_id AND p.enabled AND p.expiry_mode='DAYS'
   WHERE e.expires_at<=CURRENT_TIMESTAMP AND u.remaining_points>0
   AND NOT EXISTS(SELECT 1 FROM loyalty_transaction t WHERE t.restaurant_id=e.restaurant_id AND t.source_transaction_id=e.transaction_id AND t.source_operation='EXPIRY')
   ORDER BY e.expires_at,e.transaction_id LIMIT ?
   """,batch);
  int expired=0;
  for(var candidate:candidates){
   UUID rid=(UUID)candidate.get("restaurant_id"),account=(UUID)candidate.get("account_id"),source=(UUID)candidate.get("transaction_id");
   if(db.queryForList("SELECT id FROM bill WHERE restaurant_id=? AND id=? FOR NO KEY UPDATE SKIP LOCKED",rid,candidate.get("bill_id")).isEmpty())continue;
   if(db.queryForList("SELECT restaurant_id FROM loyalty_policy WHERE restaurant_id=? AND enabled AND expiry_mode='DAYS' FOR SHARE",rid).isEmpty())continue;
   if(db.queryForObject("SELECT loyalty_try_lock_account(?,?)",UUID.class,rid,account)==null)continue;
   if(expireLot(rid,account,source))expired++;
  }
  return expired;
 }

 /** Customer-side expiry is bounded too. Large backlogs must be drained by the scheduled worker. */
 @Transactional(propagation=Propagation.MANDATORY)
 public void expireAccount(UUID rid,UUID account){
  if(db.queryForObject("SELECT count(*) FROM loyalty_policy WHERE restaurant_id=? AND enabled AND expiry_mode='DAYS'",Long.class,rid)==0)return;
  var due=db.query("SELECT e.transaction_id FROM loyalty_bill_earning e JOIN loyalty_unspent_credit u ON u.restaurant_id=e.restaurant_id AND u.id=e.transaction_id WHERE e.restaurant_id=? AND e.account_id=? AND e.expires_at<=CURRENT_TIMESTAMP AND u.remaining_points>0 ORDER BY e.expires_at,e.transaction_id LIMIT ?",(r,n)->r.getObject(1,UUID.class),rid,account,batch+1);
  if(due.size()>batch)throw com.infinitycorp.resto.common.AppException.conflict("LOYALTY_EXPIRY_PENDING","Points expiry backlog is processing; retry shortly");
  for(UUID source:due)expireLot(rid,account,source);
 }
 private boolean expireLot(UUID rid,UUID account,UUID source){
   var due=db.queryForList("SELECT u.remaining_points,e.bill_id FROM loyalty_unspent_credit u JOIN loyalty_bill_earning e ON e.restaurant_id=u.restaurant_id AND e.transaction_id=u.id WHERE u.restaurant_id=? AND u.id=? AND e.expires_at<=CURRENT_TIMESTAMP AND u.remaining_points>0 AND NOT EXISTS(SELECT 1 FROM loyalty_transaction t WHERE t.restaurant_id=u.restaurant_id AND t.source_transaction_id=u.id AND t.source_operation='EXPIRY')",rid,source);
   if(due.isEmpty())return false;
   long points=((Number)due.getFirst().get("remaining_points")).longValue();UUID id=UUID.randomUUID();
   db.update("INSERT INTO loyalty_transaction(id,restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason,bill_id,source_transaction_id,source_operation) VALUES (?,?,?,'REVERSAL',?,?,?, ?,?,'EXPIRY')",id,rid,account,-points,"expiry:"+source,"Expiry of unspent earned points",due.getFirst().get("bill_id"),source);
   audit.system(rid,"LOYALTY_POINTS_EXPIRED","loyalty_account",account.toString(),Map.of("transactionId",id.toString(),"sourceTransactionId",source.toString(),"points",Long.toString(points)));return true;
 }
}
