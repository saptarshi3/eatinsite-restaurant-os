package com.infinitycorp.resto.restaurants;

import com.infinitycorp.resto.auth.service.*;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.staff.service.OnboardingService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import org.springframework.transaction.support.TransactionTemplate;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;

/** Trusted operator/CLI capability, deliberately not exposed by an HTTP creation endpoint. */
@Service
public class TenantOnboarding {
 private final boolean requireOwnerMfa;private final JdbcTemplate db;private final AuditService audit;private final LinkDelivery delivery;private final TransactionTemplate transactions;private final String encryptionRoot;
 public TenantOnboarding(JdbcTemplate db,AuditService audit,LinkDelivery delivery,org.springframework.transaction.PlatformTransactionManager manager,@Value("${MFA_ENCRYPTION_KEY:}") String encryptionRoot,@Value("${app.auth.require-owner-mfa:true}") boolean requireOwnerMfa){this.requireOwnerMfa=requireOwnerMfa;this.db=db;this.audit=audit;this.delivery=delivery;this.transactions=new TransactionTemplate(manager);this.encryptionRoot=encryptionRoot;}
 @Transactional public UUID provision(String name,String owner,String email,String phone){
  if(name==null||name.isBlank()||name.length()>150||owner==null||owner.isBlank()||owner.length()>120||email==null||email.length()>255||!email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")||phone==null||phone.length()>64)throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Valid tenant and initial owner details required");
  name=name.trim();owner=owner.trim();email=email.trim().toLowerCase(Locale.ROOT);phone=OnboardingService.normalize(phone);
  String key=Tokens.hash("tenant-onboarding-v1:"+email),fingerprint=Tokens.hash(name.length()+":"+name+owner.length()+":"+owner+email.length()+":"+email+phone.length()+":"+phone);
  db.query("SELECT pg_advisory_xact_lock(hashtextextended(?,0))",r->{},"tenant-onboarding:"+key);
  var old=db.queryForList("SELECT restaurant_id,request_fingerprint FROM tenant_onboarding WHERE request_key=?",key);
  if(!old.isEmpty()){if(!fingerprint.equals(old.getFirst().get("request_fingerprint")))throw AppException.conflict("ONBOARDING_CONFLICT","Provisioning request conflicts with an existing invitation");return (UUID)old.getFirst().get("restaurant_id");}
  if(db.queryForObject("SELECT count(*) FROM app_user WHERE lower(email)=? OR phone=?",Long.class,email,phone)>0)throw AppException.conflict("ONBOARDING_CONFLICT","Owner identity is already provisioned");
  UUID rid=UUID.randomUUID(),uid=UUID.randomUUID(),tokenId=UUID.randomUUID();String raw=Tokens.random();
  String encrypted=encrypt(rid,uid,raw); // Fail closed before creating a tenant if encryption is unavailable.
  db.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,name);
  db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER',?,?,?,'INVITED')",uid,rid,owner,email,phone);
  db.update("INSERT INTO password_token(id,restaurant_id,user_id,token_hash,purpose,expires_at) VALUES (?,?,?,?,'INVITE',clock_timestamp()+interval '48 hours')",tokenId,rid,uid,Tokens.hash(raw));
  db.update("INSERT INTO tenant_onboarding(restaurant_id,owner_id,request_key,request_fingerprint,password_token_id,encrypted_invitation) VALUES (?,?,?,?,?,?)",rid,uid,key,fingerprint,tokenId,encrypted);
  audit.system(rid,"TENANT_PROVISIONED","restaurant",rid.toString(),Map.of("ownerId",uid.toString(),"setupState","OWNER_INVITED"));return rid;
 }

 @Transactional(propagation=Propagation.NOT_SUPPORTED)
 public boolean deliver(UUID rid){
  var row=transactions.execute(tx->{
   var rows=db.queryForList("""
    SELECT o.*,u.email FROM tenant_onboarding o JOIN app_user u ON u.restaurant_id=o.restaurant_id AND u.id=o.owner_id
    JOIN password_token p ON p.restaurant_id=o.restaurant_id AND p.id=o.password_token_id
    WHERE o.restaurant_id=? AND u.status='INVITED' AND p.used_at IS NULL AND p.expires_at>clock_timestamp()
    AND (o.delivery_status='PENDING' AND (o.attempted_at IS NULL OR o.attempted_at<clock_timestamp()-interval '1 minute')
     OR o.delivery_status='SENDING' AND o.attempted_at<clock_timestamp()-interval '5 minutes') FOR UPDATE OF o SKIP LOCKED
    """,rid);
   if(rows.isEmpty())return null;db.update("UPDATE tenant_onboarding SET delivery_status='SENDING',attempted_at=clock_timestamp() WHERE restaurant_id=?",rid);return rows.getFirst();
  });if(row==null)return false;
  try{delivery.send((String)row.get("email"),decrypt(rid,(UUID)row.get("owner_id"),(String)row.get("encrypted_invitation")));}
  catch(RuntimeException failure){transactions.executeWithoutResult(tx->db.update("UPDATE tenant_onboarding SET delivery_status='PENDING' WHERE restaurant_id=?",rid));throw new AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"DELIVERY_UNAVAILABLE","Tenant invitation is pending delivery; retry safely");}
  transactions.executeWithoutResult(tx->{db.update("UPDATE tenant_onboarding SET delivery_status='SENT',encrypted_invitation=NULL WHERE restaurant_id=?",rid);audit.system(rid,"TENANT_INVITATION_DELIVERED","restaurant",rid.toString(),Map.of());});return true;
 }
 @io.swagger.v3.oas.annotations.media.Schema(name="TenantSetup")
 public record Setup(String ownerState,String invitationDelivery,boolean menuConfigured,boolean tablesConfigured,boolean ownerMfaReady,boolean initialSetupComplete){}
 public Setup setup(AuthUser u){
  if(!u.isAdmin())throw AppException.forbidden("Owner or manager required");
  String state=db.queryForObject("SELECT status FROM app_user WHERE restaurant_id=? AND role='OWNER'",String.class,u.restaurantId());
  var delivery=db.queryForList("SELECT delivery_status FROM tenant_onboarding WHERE restaurant_id=?",u.restaurantId());
  boolean menu=db.queryForObject("SELECT count(*) FROM menu_item i JOIN menu_category c ON c.restaurant_id=i.restaurant_id AND c.id=i.category_id WHERE i.restaurant_id=? AND i.is_available AND c.is_active",Long.class,u.restaurantId())>0;
  boolean tables=db.queryForObject("SELECT count(*) FROM dining_table WHERE restaurant_id=? AND out_of_service=false",Long.class,u.restaurantId())>0;
  boolean mfa=!requireOwnerMfa||Boolean.TRUE.equals(db.queryForObject("SELECT mfa_secret IS NOT NULL FROM app_user WHERE restaurant_id=? AND role='OWNER'",Boolean.class,u.restaurantId()));
  return new Setup(state,delivery.isEmpty()?"LEGACY":delivery.getFirst().get("delivery_status").toString(),menu,tables,mfa,"ACTIVE".equals(state)&&menu&&tables&&mfa);
 }
 private String encrypt(UUID rid,UUID uid,String raw){return Base64.getEncoder().encodeToString(crypt(true,rid,uid,raw.getBytes(StandardCharsets.UTF_8)));}
 private String decrypt(UUID rid,UUID uid,String encrypted){return new String(crypt(false,rid,uid,Base64.getDecoder().decode(encrypted)),StandardCharsets.UTF_8);}
 private byte[] crypt(boolean encrypt,UUID rid,UUID uid,byte[] data){
  try{
   byte[] root=Base64.getDecoder().decode(encryptionRoot);if(root.length!=32)throw new IllegalArgumentException();
   Mac derive=Mac.getInstance("HmacSHA256");derive.init(new SecretKeySpec(root,"HmacSHA256"));byte[] key=derive.doFinal("tenant-invitation-encryption-v1".getBytes(StandardCharsets.UTF_8));
   byte[] nonce=new byte[12];if(encrypt)new SecureRandom().nextBytes(nonce);else{if(data.length<28)throw new IllegalArgumentException();System.arraycopy(data,0,nonce,0,12);}
   Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(encrypt?Cipher.ENCRYPT_MODE:Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,nonce));
   cipher.updateAAD(("tenant-invitation-v1:"+rid+":"+uid).getBytes(StandardCharsets.UTF_8));
   byte[] result=cipher.doFinal(encrypt?data:Arrays.copyOfRange(data,12,data.length));return encrypt?ByteBuffer.allocate(nonce.length+result.length).put(nonce).put(result).array():result;
  }catch(java.security.GeneralSecurityException|IllegalArgumentException failure){throw new AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"PROVISIONING_UNAVAILABLE","Tenant invitation protection is unavailable");}
 }
}
