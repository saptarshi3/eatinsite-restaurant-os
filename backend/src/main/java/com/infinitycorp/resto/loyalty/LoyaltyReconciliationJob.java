package com.infinitycorp.resto.loyalty;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import java.util.UUID;

@Service
public class LoyaltyReconciliationJob {
 private final JdbcTemplate db;private final LoyaltyReversals reversals;private final int batch;
 public LoyaltyReconciliationJob(JdbcTemplate db,LoyaltyReversals reversals,@Value("${app.loyalty.reconciliation-batch-size:100}") int batch,@Value("${app.loyalty.reconciliation-interval-ms:60000}") long interval){if(batch<1||batch>1000||interval<1000)throw new IllegalArgumentException("Invalid loyalty reconciliation settings");this.db=db;this.reversals=reversals;this.batch=batch;}
 @Scheduled(fixedDelayString="${app.loyalty.reconciliation-interval-ms:60000}",initialDelayString="${app.loyalty.reconciliation-interval-ms:60000}")
 @Transactional(propagation=Propagation.REQUIRES_NEW)
 public int reconcileBatch(){
  var bills=db.queryForList("""
   SELECT b.restaurant_id,b.id FROM bill b WHERE
   (EXISTS(SELECT 1 FROM loyalty_bill_earning e WHERE e.restaurant_id=b.restaurant_id AND e.bill_id=b.id)
    OR EXISTS(SELECT 1 FROM loyalty_bill_redemption d WHERE d.restaurant_id=b.restaurant_id AND d.bill_id=b.id))
   AND (
    EXISTS(SELECT 1 FROM payment_refund f JOIN payment p ON p.restaurant_id=f.restaurant_id AND p.id=f.payment_id
      WHERE p.restaurant_id=b.restaurant_id AND p.bill_id=b.id AND NOT p.captured_unallocated AND f.status='SUCCEEDED'
      AND NOT EXISTS(SELECT 1 FROM loyalty_refund_effect e WHERE e.restaurant_id=f.restaurant_id AND e.refund_id=f.id))
    OR (b.status IN ('VOID','WRITTEN_OFF') AND NOT EXISTS(SELECT 1 FROM loyalty_refund_effect e WHERE e.restaurant_id=b.restaurant_id AND e.source_key='void:'||b.id))
    OR EXISTS(SELECT 1 FROM loyalty_refund_effect e JOIN loyalty_policy p ON p.restaurant_id=e.restaurant_id AND p.enabled
      WHERE e.restaurant_id=b.restaurant_id AND e.bill_id=b.id AND e.redeemed_restored>0
      AND NOT EXISTS(SELECT 1 FROM loyalty_redemption_restoration r WHERE r.restaurant_id=e.restaurant_id AND r.effect_id=e.id))
    OR EXISTS(SELECT 1 FROM loyalty_outstanding_clawback c JOIN loyalty_refund_effect e ON e.restaurant_id=c.restaurant_id AND e.id=c.effect_id
      JOIN loyalty_policy p ON p.restaurant_id=c.restaurant_id AND p.enabled
      JOIN loyalty_account_balance a ON a.restaurant_id=c.restaurant_id AND a.id=c.account_id AND a.points_balance>0
      WHERE e.restaurant_id=b.restaurant_id AND e.bill_id=b.id AND c.outstanding_points>0)
   ) ORDER BY b.created_at,b.id LIMIT ? FOR NO KEY UPDATE OF b SKIP LOCKED
   """,batch);
  for(var bill:bills)reversals.reconcile((UUID)bill.get("restaurant_id"),(UUID)bill.get("id"));return bills.size();
 }
}
