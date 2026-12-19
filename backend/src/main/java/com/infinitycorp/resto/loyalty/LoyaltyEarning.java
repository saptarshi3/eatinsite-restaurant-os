package com.infinitycorp.resto.loyalty;

import com.infinitycorp.resto.common.AuditService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigInteger;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.*;

/** Called inside authoritative settlement, never from a payment request or a client callback. */
@Service
public class LoyaltyEarning {
 private final JdbcTemplate db;
 private final AuditService audit;
 public LoyaltyEarning(JdbcTemplate db,AuditService audit){this.db=db;this.audit=audit;}

 @Transactional(propagation=Propagation.MANDATORY)
 public void settled(UUID rid,UUID bill){
  var bills=db.queryForList("SELECT * FROM bill WHERE restaurant_id=? AND id=? AND status='PAID' FOR UPDATE",rid,bill);
  if(bills.isEmpty())return;
  var b=bills.getFirst();
  if(db.queryForObject("SELECT count(*) FROM loyalty_transaction WHERE restaurant_id=? AND bill_id=? AND transaction_type='EARN'",Long.class,rid,bill)>0)return;
  // A deliberate nomination is durable consent; expired browser credentials do not invalidate a later settlement.
  var nominees=db.queryForList("SELECT account_id FROM session_loyalty_nomination WHERE restaurant_id=? AND session_id=?",rid,b.get("session_id"));
  if(nominees.isEmpty())return;
  var policies=db.queryForList("SELECT * FROM loyalty_policy WHERE restaurant_id=? FOR SHARE",rid);
  if(policies.isEmpty()||!Boolean.TRUE.equals(policies.getFirst().get("enabled")))return;
  var p=policies.getFirst();
  if(p.get("earn_spend_paise")==null||p.get("earn_points")==null||"UNCONFIGURED".equals(p.get("expiry_mode")))return;
  // Existing invoices apply discounts after GST. Only net food after discounts and advances earns;
  // GST, service charge, round-off and reservation advances never generate points.
  BigInteger basis=BigInteger.valueOf(number(b,"subtotal_paise")).subtract(BigInteger.valueOf(number(b,"discount_paise"))).subtract(BigInteger.valueOf(number(b,"advance_adjustment_paise"))).max(BigInteger.ZERO);
  long points=ratio(basis.longValueExact(),number(p,"earn_points"),number(p,"earn_spend_paise"));
  if(points==0)return;
  UUID account=(UUID)nominees.getFirst().get("account_id");
  db.queryForObject("SELECT loyalty_lock_account(?,?)",UUID.class,rid,account);
  UUID transaction=UUID.randomUUID();
  db.update("INSERT INTO loyalty_transaction(id,restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason,bill_id) VALUES (?,?,?,'EARN',?,?,?,?)",transaction,rid,account,points,"earn:"+bill,"Settled bill net eligible spend",bill);
  Instant paid=((Timestamp)b.get("paid_at")).toInstant();
  Instant expiry="DAYS".equals(p.get("expiry_mode"))?paid.plusSeconds(Math.multiplyExact(number(p,"expiry_days"),86400L)):null;
  db.update("INSERT INTO loyalty_bill_earning(restaurant_id,bill_id,account_id,transaction_id,eligible_spend_paise,earn_spend_paise,earn_points,expires_at) VALUES (?,?,?,?,?,?,?,?)",rid,bill,account,transaction,basis.longValueExact(),number(p,"earn_spend_paise"),number(p,"earn_points"),expiry==null?null:Timestamp.from(expiry));
  audit.system(rid,"LOYALTY_POINTS_EARNED","bill",bill.toString(),Map.of("transactionId",transaction.toString(),"points",Long.toString(points)));
 }

 /** Multiply before divide, floor once, and reject results beyond the ledger's signed BIGINT range. */
 public static long ratio(long value,long numerator,long denominator){
  if(value<0||numerator<=0||denominator<=0)throw new IllegalArgumentException("Invalid loyalty ratio");
  return BigInteger.valueOf(value).multiply(BigInteger.valueOf(numerator)).divide(BigInteger.valueOf(denominator)).longValueExact();
 }
 private long number(Map<String,Object> row,String key){return ((Number)row.get(key)).longValue();}
}
