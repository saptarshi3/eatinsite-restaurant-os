package com.infinitycorp.resto.loyalty;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.staff.service.OnboardingService;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.*;

@Service
public class LoyaltyAccounts {
 public record Account(UUID id,long pointsBalance,Instant createdAt) {}
 public record Entry(UUID id,UUID accountId,String transactionType,long pointsDelta,String reason,UUID orderId,UUID billId,Instant createdAt) {}
 private final JdbcTemplate db;private final AuditService audit;
 public LoyaltyAccounts(JdbcTemplate db,AuditService audit){this.db=db;this.audit=audit;}
 @Transactional public Account identify(AuthUser u,String phone){
  LoyaltyPolicy.admin(u);
  if(phone==null||phone.length()>64)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"INVALID_PHONE","Use an international E.164 phone number");
  String canonical=OnboardingService.normalize(phone);
  db.update("INSERT INTO loyalty_account(restaurant_id,normalized_phone) VALUES (?,?) ON CONFLICT(restaurant_id,normalized_phone) DO NOTHING",u.restaurantId(),canonical);
  UUID id=db.queryForObject("SELECT id FROM loyalty_account WHERE restaurant_id=? AND normalized_phone=?",UUID.class,u.restaurantId(),canonical);return read(u,id);
 }
 public Account read(AuthUser u,UUID id){LoyaltyPolicy.admin(u);return db.query("SELECT id,points_balance,created_at FROM loyalty_account_balance WHERE restaurant_id=? AND id=?",(r,n)->new Account(r.getObject("id",UUID.class),r.getLong("points_balance"),r.getTimestamp("created_at").toInstant()),u.restaurantId(),id).stream().findFirst().orElseThrow(()->AppException.notFound("Loyalty account"));}
 public List<Entry> transactions(AuthUser u,UUID id){read(u,id);return db.query("SELECT * FROM loyalty_transaction WHERE restaurant_id=? AND account_id=? ORDER BY created_at DESC,id DESC LIMIT 100",this::entry,u.restaurantId(),id);}
 @Transactional public Entry adjust(AuthUser u,UUID account,long delta,String reason,String key,UUID order,UUID bill){
  LoyaltyPolicy.admin(u);
  if(delta==0||reason==null||reason.isBlank()||reason.length()>300)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Nonzero integer points and a reason of 1-300 characters required");
  if(key==null||!key.matches("[A-Za-z0-9._:-]{1,100}"))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"IDEMPOTENCY_KEY","Valid Idempotency-Key required");
  db.query("SELECT pg_advisory_xact_lock(hashtextextended(?,0))",r->{},"loyalty:"+u.restaurantId()+":"+key);
  var previous=db.query("SELECT * FROM loyalty_transaction WHERE restaurant_id=? AND idempotency_key=?",this::entry,u.restaurantId(),key);
  if(!previous.isEmpty()){
   var old=previous.getFirst();if(!account.equals(old.accountId())||delta!=old.pointsDelta()||!reason.equals(old.reason())||!Objects.equals(order,old.orderId())||!Objects.equals(bill,old.billId()))throw AppException.conflict("IDEMPOTENCY_CONFLICT","Loyalty key was used for a different adjustment");return old;
  }
  // Lock order matches the trigger: policy, then account. Pausing a program waits for in-flight adjustments.
  var active=db.queryForList("SELECT enabled FROM loyalty_policy WHERE restaurant_id=? FOR SHARE",u.restaurantId());
  if(active.isEmpty()||!Boolean.TRUE.equals(active.getFirst().get("enabled")))throw AppException.conflict("LOYALTY_DISABLED","Configure and enable loyalty before changing points");
  if(db.queryForObject("SELECT loyalty_lock_account(?,?)",UUID.class,u.restaurantId(),account)==null)throw AppException.notFound("Loyalty account");
  long balance=read(u,account).pointsBalance();
  try{if(Math.addExact(balance,delta)<0)throw balanceError();}catch(ArithmeticException overflow){throw balanceError();}
  references(u.restaurantId(),order,bill);
  UUID id=UUID.randomUUID();db.update("INSERT INTO loyalty_transaction(id,restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason,actor_id,order_id,bill_id) VALUES (?,?,?,'ADJUSTMENT',?,?,?,?,?,?)",id,u.restaurantId(),account,delta,key,reason,u.userId(),order,bill);
  audit.log(u,"LOYALTY_POINTS_ADJUSTED","loyalty_account",account.toString(),Map.of("transactionId",id.toString(),"pointsDelta",Long.toString(delta)));
  return db.queryForObject("SELECT * FROM loyalty_transaction WHERE restaurant_id=? AND id=?",this::entry,u.restaurantId(),id);
 }
 private void references(UUID rid,UUID order,UUID bill){
  if(order!=null&&db.queryForObject("SELECT count(*) FROM customer_order WHERE restaurant_id=? AND id=?",Long.class,rid,order)!=1)throw AppException.notFound("Order");
  if(bill!=null&&db.queryForObject("SELECT count(*) FROM bill WHERE restaurant_id=? AND id=?",Long.class,rid,bill)!=1)throw AppException.notFound("Bill");
  if(order!=null&&bill!=null&&db.queryForObject("SELECT count(*) FROM customer_order o JOIN bill b ON b.restaurant_id=o.restaurant_id AND b.session_id=o.session_id WHERE o.restaurant_id=? AND o.id=? AND b.id=?",Long.class,rid,order,bill)!=1)throw AppException.conflict("INVALID_LOYALTY_REFERENCE","Order and bill belong to different sessions");
 }
 private Entry entry(java.sql.ResultSet r,int n)throws java.sql.SQLException{return new Entry(r.getObject("id",UUID.class),r.getObject("account_id",UUID.class),r.getString("transaction_type"),r.getLong("points_delta"),r.getString("reason"),r.getObject("order_id",UUID.class),r.getObject("bill_id",UUID.class),r.getTimestamp("created_at").toInstant());}
 private AppException balanceError(){return AppException.conflict("INVALID_LOYALTY_BALANCE","Adjustment would make the points balance negative or exceed integer limits");}
}
