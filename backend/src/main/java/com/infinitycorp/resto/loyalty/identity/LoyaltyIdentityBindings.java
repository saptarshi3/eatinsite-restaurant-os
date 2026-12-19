package com.infinitycorp.resto.loyalty.identity;

import com.infinitycorp.resto.common.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.*;

@Service
public class LoyaltyIdentityBindings {
 public record Device(LoyaltyDeviceTokens.Claims claims,Instant expiresAt,UUID accountId) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="LoyaltySessionIdentity")
 public record Status(boolean linked,UUID accountId,Long pointsBalance,boolean nominatedForBill) {}
 public record Linked(Device device,Status status) {}
 private final JdbcTemplate db;private final AuditService audit;
 public LoyaltyIdentityBindings(JdbcTemplate db,AuditService audit){this.db=db;this.audit=audit;}
 @Transactional public Device prepare(GuestSession g,LoyaltyDeviceTokens.Claims claims,boolean replacement){
  session(g,true);Device d;
  if(claims==null){UUID id=UUID.randomUUID();db.update("INSERT INTO loyalty_device_identity(id,restaurant_id,session_id) VALUES (?,?,?)",id,g.restaurantId(),g.sessionId());d=device(g,new LoyaltyDeviceTokens.Claims(id,g.restaurantId(),g.sessionId(),0),true);}
  else{d=device(g,claims,true);if(d.accountId()!=null&&!replacement)throw AppException.conflict("LOYALTY_ALREADY_LINKED","Explicitly request identity replacement before verifying another phone");db.update("UPDATE loyalty_device_identity SET consented_at=clock_timestamp() WHERE restaurant_id=? AND id=?",g.restaurantId(),claims.deviceId());}
  return d;
 }
 public Device current(GuestSession g,LoyaltyDeviceTokens.Claims claims){session(g,false);return device(g,claims,false);}
 @Transactional public Linked complete(GuestSession g,LoyaltyOtpChallenges.Proof proof,boolean nominate){
  session(g,true);var old=device(g,proof.device(),true);var claims=old.claims();
  if(old.accountId()!=null&&!proof.replacement())throw AppException.conflict("LOYALTY_ALREADY_LINKED","Explicit identity replacement is required");
  // Customer path is reachable only after a consumed, context-bound phone proof. Never impersonate staff.
  db.update("INSERT INTO loyalty_account(restaurant_id,normalized_phone) VALUES (?,?) ON CONFLICT(restaurant_id,normalized_phone) DO NOTHING",g.restaurantId(),proof.phone());
  UUID account=db.queryForObject("SELECT id FROM loyalty_account WHERE restaurant_id=? AND normalized_phone=?",UUID.class,g.restaurantId(),proof.phone());
  var nominations=db.queryForList("SELECT device_id,account_id FROM session_loyalty_nomination WHERE restaurant_id=? AND session_id=?",g.restaurantId(),g.sessionId());
  if(!nominations.isEmpty()){
   var n=nominations.getFirst();boolean own=claims.deviceId().equals(n.get("device_id"));
   if(nominate&&!own&&!account.equals(n.get("account_id")))throw AppException.conflict("LOYALTY_NOMINATION_EXISTS","Another customer is nominated for this bill");
   // Fresh proof of the SAME phone/account permits explicit nomination recovery on another device.
   if((own&&!account.equals(old.accountId()))||(nominate&&!own))db.update("DELETE FROM session_loyalty_nomination WHERE restaurant_id=? AND session_id=?",g.restaurantId(),g.sessionId());
  }
  db.update("UPDATE loyalty_device_identity SET account_id=?,generation=generation+1,linked_at=clock_timestamp(),expires_at=clock_timestamp()+interval '12 hours' WHERE restaurant_id=? AND id=?",account,g.restaurantId(),claims.deviceId());
  if(nominate){int added=db.update("INSERT INTO session_loyalty_nomination(restaurant_id,session_id,device_id,account_id) VALUES (?,?,?,?) ON CONFLICT(restaurant_id,session_id) DO NOTHING",g.restaurantId(),g.sessionId(),claims.deviceId(),account);if(added==1)audit.system(g.restaurantId(),"LOYALTY_BILL_NOMINATED","table_session",g.sessionId().toString(),Map.of("deviceId",claims.deviceId().toString(),"accountId",account.toString()));}
  audit.system(g.restaurantId(),"LOYALTY_IDENTITY_LINKED","table_session",g.sessionId().toString(),Map.of("deviceId",claims.deviceId().toString(),"accountId",account.toString()));
  var next=device(g,new LoyaltyDeviceTokens.Claims(claims.deviceId(),g.restaurantId(),g.sessionId(),claims.generation()+1),false);return new Linked(next,status(g,next));
 }
 public Status status(GuestSession g,LoyaltyDeviceTokens.Claims claims){session(g,false);return claims==null?new Status(false,null,null,false):status(g,device(g,claims,false));}
 private Status status(GuestSession g,Device d){if(d.accountId()==null)return new Status(false,null,null,false);long balance=db.queryForObject("SELECT points_balance FROM loyalty_account_balance WHERE restaurant_id=? AND id=?",Long.class,g.restaurantId(),d.accountId());boolean nominated=db.queryForObject("SELECT count(*) FROM session_loyalty_nomination WHERE restaurant_id=? AND session_id=? AND device_id=? AND account_id=?",Long.class,g.restaurantId(),g.sessionId(),d.claims().deviceId(),d.accountId())==1;return new Status(true,d.accountId(),balance,nominated);}
 @Transactional public void unlink(GuestSession g,LoyaltyDeviceTokens.Claims claims){session(g,true);if(claims==null)return;var d=device(g,claims,true);db.update("DELETE FROM session_loyalty_nomination WHERE restaurant_id=? AND session_id=? AND device_id=?",g.restaurantId(),g.sessionId(),claims.deviceId());db.update("UPDATE loyalty_device_identity SET account_id=NULL,generation=generation+1,revoked_at=clock_timestamp() WHERE restaurant_id=? AND id=?",g.restaurantId(),claims.deviceId());audit.system(g.restaurantId(),"LOYALTY_IDENTITY_UNLINKED","table_session",g.sessionId().toString(),Map.of("deviceId",d.claims().deviceId().toString()));}
 private void session(GuestSession g,boolean lock){if(db.queryForList("SELECT id FROM table_session WHERE restaurant_id=? AND id=? AND table_id=? AND status<>'CLOSED'"+(lock?" FOR UPDATE":""),g.restaurantId(),g.sessionId(),g.tableId()).isEmpty())throw new AppException(org.springframework.http.HttpStatus.UNAUTHORIZED,"BAD_GUEST_TOKEN","Guest session is not open");}
 private Device device(GuestSession g,LoyaltyDeviceTokens.Claims c,boolean lock){
  if(c==null||!c.restaurantId().equals(g.restaurantId())||!c.sessionId().equals(g.sessionId()))throw LoyaltyDeviceTokens.invalid();
  return db.query("SELECT id,generation,account_id,expires_at FROM loyalty_device_identity WHERE restaurant_id=? AND session_id=? AND id=? AND generation=? AND revoked_at IS NULL AND expires_at>clock_timestamp()"+(lock?" FOR UPDATE":""),(r,n)->new Device(c,r.getTimestamp("expires_at").toInstant(),r.getObject("account_id",UUID.class)),g.restaurantId(),g.sessionId(),c.deviceId(),c.generation()).stream().findFirst().orElseThrow(LoyaltyDeviceTokens::invalid);
 }
}
