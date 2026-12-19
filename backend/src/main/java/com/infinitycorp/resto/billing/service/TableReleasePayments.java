package com.infinitycorp.resto.billing.service;

import com.infinitycorp.resto.common.AppException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

/** Caller holds the session and bill locks used by payment creation and capture. */
@Service
public class TableReleasePayments {
 private final JdbcTemplate db;
 public TableReleasePayments(JdbcTemplate db){this.db=db;}

 @Transactional(propagation=Propagation.MANDATORY)
 public void requireReconciled(UUID restaurant,UUID bill,boolean paidCleaning){
  long blocked=db.queryForObject("""
   SELECT count(*) FROM payment p WHERE p.restaurant_id=? AND p.bill_id=? AND (
    p.status IN ('CREATED','PENDING') OR p.captured_unallocated
    OR (?=false AND p.status IN ('SUCCEEDED','REFUNDED'))
    OR EXISTS(SELECT 1 FROM payment_refund r WHERE r.restaurant_id=p.restaurant_id
      AND r.payment_id=p.id AND r.status IN ('PENDING','SENDING','UNKNOWN')))
   """,Long.class,restaurant,bill,paidCleaning);
  if(blocked>0)throw AppException.conflict("PAYMENTS_EXIST","Payment reconciliation is required before table release");
 }
}
