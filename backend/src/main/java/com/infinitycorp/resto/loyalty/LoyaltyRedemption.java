package com.infinitycorp.resto.loyalty;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.loyalty.identity.*;
import com.infinitycorp.resto.billing.service.BillLedger;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Service
public class LoyaltyRedemption {
 @io.swagger.v3.oas.annotations.media.Schema(name="LoyaltyRedemptionPreview")
 public record Quote(UUID billId,long billVersion,long availablePoints,long minimumPoints,long maximumPoints,long maximumValuePaise,long unitPoints,long unitValuePaise,long previewPoints,long previewValuePaise,long currentPayablePaise,long payableAfterPaise,long payableReductionPaise){}
 @io.swagger.v3.oas.annotations.media.Schema(name="LoyaltyRedemptionResult")
 public record Result(UUID billId,UUID transactionId,long points,long valuePaise){}
 private final LoyaltyExpiryJob expiry;private final JdbcTemplate db;private final LoyaltyIdentityBindings identities;private final BillLedger bills;private final AuditService audit;
 public LoyaltyRedemption(LoyaltyExpiryJob expiry,JdbcTemplate db,LoyaltyIdentityBindings identities,BillLedger bills,AuditService audit){this.expiry=expiry;this.db=db;this.identities=identities;this.bills=bills;this.audit=audit;}

 @Transactional public Quote preview(GuestSession g,LoyaltyDeviceTokens.Claims c){
  return preview(g,c,null);
 }
 @Transactional public Quote preview(GuestSession g,LoyaltyDeviceTokens.Claims c,Long points){
  UUID account=identity(g,c);Map<String,Object> b=bill(g);editable(g,b);bills.refreshOpen(g.restaurantId(),g.sessionId());b=bill(g);var p=policy(g.restaurantId());lockAccount(g.restaurantId(),account);return quote(g,account,b,p,points);
 }

 @Transactional public Result redeem(GuestSession g,LoyaltyDeviceTokens.Claims c,String key,long points,long version,long expectedValue){
  if(key==null||!key.matches("[A-Za-z0-9._:-]{1,100}"))throw invalid("IDEMPOTENCY_KEY","Valid Idempotency-Key required");
  UUID account=identity(g,c);var b=bill(g);UUID bid=(UUID)b.get("id");
  // Session -> bill -> policy -> account is shared with settlement and customer identity mutations.
  var old=db.queryForList("SELECT * FROM loyalty_bill_redemption WHERE restaurant_id=? AND idempotency_key=?",g.restaurantId(),key);
  if(!old.isEmpty()){var r=old.getFirst();if(!bid.equals(r.get("bill_id"))||!account.equals(r.get("account_id"))||points!=n(r,"points")||expectedValue!=n(r,"value_paise")||version!=n(r,"quoted_version"))throw invalid("IDEMPOTENCY_CONFLICT","Redemption key was used for another request");return result(r);}
  if(db.queryForObject("SELECT count(*) FROM loyalty_bill_redemption WHERE restaurant_id=? AND bill_id=?",Long.class,g.restaurantId(),bid)>0)throw invalid("LOYALTY_ALREADY_REDEEMED","Only one redemption per bill is permitted");
  editable(g,b);var p=policy(g.restaurantId());lockAccount(g.restaurantId(),account);
  // Do not refresh here: refresh increments the version. The quoted persisted totals are the precondition.
  var q=quote(g,account,b,p,points);
  if(version!=q.billVersion())throw invalid("STALE_LOYALTY_QUOTE","Bill changed; request a new preview");
  if(points<q.minimumPoints()||points>q.maximumPoints()||points%q.unitPoints()!=0)throw invalid("INVALID_LOYALTY_REDEMPTION","Points must be available whole policy units within the preview limit");
  long value=Math.multiplyExact(points/q.unitPoints(),q.unitValuePaise());
  if(value<=0||value!=expectedValue)throw invalid("STALE_LOYALTY_QUOTE","Policy or quoted value changed; request a new preview");
  if(q.payableReductionPaise()<=0)throw invalid("NO_PAYABLE_REDUCTION","Choose enough policy units to reduce the rounded invoice payable");
  UUID transaction=UUID.randomUUID();
  db.update("INSERT INTO loyalty_transaction(id,restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason,bill_id) VALUES (?,?,?,'REDEMPTION',?,?,?,?)",transaction,g.restaurantId(),account,-points,"redeem:"+bid,"Customer nominated bill redemption",bid);
  db.update("INSERT INTO loyalty_bill_redemption(restaurant_id,bill_id,account_id,transaction_id,idempotency_key,points,value_paise,quoted_version,redeem_points,redeem_value_paise) VALUES (?,?,?,?,?,?,?,?,?,?)",g.restaurantId(),bid,account,transaction,key,points,value,version,q.unitPoints(),q.unitValuePaise());
  db.update("UPDATE bill SET discount_paise=discount_paise+? WHERE restaurant_id=? AND id=?",value,g.restaurantId(),bid);
  bills.refreshOpen(g.restaurantId(),g.sessionId());
  audit.system(g.restaurantId(),"LOYALTY_POINTS_REDEEMED","bill",bid.toString(),Map.of("transactionId",transaction.toString(),"points",Long.toString(points),"paise",Long.toString(value)));
  return new Result(bid,transaction,points,value);
 }

 private UUID identity(GuestSession g,LoyaltyDeviceTokens.Claims c){
  if(db.queryForList("SELECT id FROM table_session WHERE restaurant_id=? AND id=? AND table_id=? AND status<>'CLOSED' FOR UPDATE",g.restaurantId(),g.sessionId(),g.tableId()).isEmpty())throw LoyaltyDeviceTokens.invalid();
  var d=identities.current(g,c);
  if(d.accountId()==null||db.queryForObject("SELECT count(*) FROM session_loyalty_nomination WHERE restaurant_id=? AND session_id=? AND device_id=? AND account_id=?",Long.class,g.restaurantId(),g.sessionId(),c.deviceId(),d.accountId())!=1)throw AppException.forbidden("Only the verified nominated customer may redeem points");return d.accountId();
 }
 private Map<String,Object> bill(GuestSession g){return db.queryForList("SELECT * FROM bill WHERE restaurant_id=? AND session_id=? FOR UPDATE",g.restaurantId(),g.sessionId()).stream().findFirst().orElseThrow(()->AppException.notFound("Bill"));}
 private Map<String,Object> policy(UUID rid){var rows=db.queryForList("SELECT * FROM loyalty_policy WHERE restaurant_id=? AND enabled=true FOR SHARE",rid);if(rows.isEmpty())throw invalid("LOYALTY_DISABLED","Loyalty is not enabled");return rows.getFirst();}
 private void lockAccount(UUID rid,UUID account){db.queryForObject("SELECT loyalty_lock_account(?,?)",UUID.class,rid,account);db.queryForObject("SELECT loyalty_collect_clawback(?,?)",Object.class,rid,account);expiry.expireAccount(rid,account);}
 private void editable(GuestSession g,Map<String,Object> b){
  UUID bid=(UUID)b.get("id");
  if(!"OPEN".equals(b.get("status"))||db.queryForObject("SELECT count(*) FROM payment WHERE restaurant_id=? AND bill_id=? AND status IN ('PENDING','SUCCEEDED','REFUNDED')",Long.class,g.restaurantId(),bid)>0||db.queryForObject("SELECT count(*) FROM bill_share WHERE restaurant_id=? AND bill_id=?",Long.class,g.restaurantId(),bid)>0)throw invalid("BILL_LOCKED","Redeem before requesting payment or allocating payer shares");
 }
 private Quote quote(GuestSession g,UUID account,Map<String,Object> b,Map<String,Object> p,Long requested){
  UUID bid=(UUID)b.get("id");
  long balance=db.queryForObject("SELECT points_balance FROM loyalty_account_balance WHERE restaurant_id=? AND id=?",Long.class,g.restaurantId(),account);
  long eligible=Math.max(0,Math.subtractExact(Math.subtractExact(n(b,"subtotal_paise"),n(b,"discount_paise")),n(b,"advance_adjustment_paise")));
  long unitPoints=n(p,"redeem_points"),unitValue=n(p,"redeem_value_paise");
  long units=Math.min(balance/unitPoints,Math.min(eligible,Math.max(0,n(b,"total_paise")))/unitValue);
  if(db.queryForObject("SELECT count(*) FROM loyalty_bill_redemption WHERE restaurant_id=? AND bill_id=?",Long.class,g.restaurantId(),bid)>0)units=0;
  long maximum=Math.multiplyExact(units,unitPoints),previewPoints=requested==null?maximum:requested;
  if(requested!=null&&(previewPoints<=0||previewPoints>maximum||previewPoints%unitPoints!=0))throw invalid("INVALID_LOYALTY_REDEMPTION","Points must be available whole policy units within the preview limit");
  long value=Math.multiplyExact(previewPoints/unitPoints,unitValue),before=n(b,"total_paise");
  long raw=Math.max(0,Math.subtractExact(Math.subtractExact(before,n(b,"round_off_paise")),value));
  long after=Math.addExact(raw,Money.roundOffToRupee(raw));
  return new Quote(bid,n(b,"version"),balance,unitPoints,maximum,Math.multiplyExact(units,unitValue),unitPoints,unitValue,previewPoints,value,before,after,Math.subtractExact(before,after));
 }
 private Result result(Map<String,Object> r){return new Result((UUID)r.get("bill_id"),(UUID)r.get("transaction_id"),n(r,"points"),n(r,"value_paise"));}
 private long n(Map<String,Object> row,String key){return ((Number)row.get(key)).longValue();}
 private AppException invalid(String code,String message){return AppException.conflict(code,message);}
}
