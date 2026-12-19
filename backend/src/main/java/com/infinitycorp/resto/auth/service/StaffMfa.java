package com.infinitycorp.resto.auth.service;
import com.infinitycorp.resto.auth.repo.AuthRepository;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import javax.crypto.*;
import javax.crypto.spec.*;
/** RFC 6238 TOTP for owner accounts; the stored seed is protected with AES-GCM. */
@Service
public class StaffMfa {
 private static final String ALPHABET="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
 private final AuthRepository repo;private final String key;private final boolean requireOwners;
 public StaffMfa(AuthRepository repo,@Value("${MFA_ENCRYPTION_KEY:}") String key,@Value("${app.auth.require-owner-mfa:true}") boolean requireOwners) {this.repo=repo;this.key=key;this.requireOwners=requireOwners;}
 public boolean verify(UUID id,String code) {
  String encrypted=repo.jdbc().queryForObject("SELECT mfa_secret FROM app_user WHERE id=?",String.class,id);
  if(encrypted==null)return !requireOwners || !"OWNER".equals(repo.jdbc().queryForObject("SELECT role FROM app_user WHERE id=?",String.class,id));
  if(code==null || !code.matches("[0-9]{6}"))return false;
  byte[] seed=crypt(false,Base64.getDecoder().decode(encrypted));
  long step=java.time.Instant.now().getEpochSecond()/30;
  for(long n=step-1;n<=step+1;n++) {
   if(java.security.MessageDigest.isEqual(totp(seed,n).getBytes(StandardCharsets.US_ASCII),code.getBytes(StandardCharsets.US_ASCII)))
    return repo.jdbc().update("UPDATE app_user SET mfa_last_step=? WHERE id=? AND mfa_last_step<?",n,id,n)==1;
  }
  return false;
 }
 public static String totp(byte[] seed,long step) {
  try {Mac mac=Mac.getInstance("HmacSHA1");mac.init(new SecretKeySpec(seed,"HmacSHA1"));byte[] h=mac.doFinal(ByteBuffer.allocate(8).putLong(step).array());int off=h[h.length-1]&15;int value=ByteBuffer.wrap(h,off,4).getInt()&0x7fffffff;return String.format(Locale.ROOT,"%06d",value%1000000);}
  catch(java.security.GeneralSecurityException e){throw new IllegalStateException("MFA unavailable");}
 }
 @Transactional(rollbackFor=java.io.IOException.class)
 public void enrollToOutbox(String email) throws java.io.IOException {
  java.nio.file.Path dir=java.nio.file.Path.of(".auth-outbox");java.nio.file.Files.createDirectories(dir);
  java.nio.file.Files.writeString(dir.resolve("mfa-"+UUID.randomUUID()+".txt"),enroll(email),java.nio.file.StandardOpenOption.CREATE_NEW);
 }
 @Transactional
 public String enroll(String email) {
  var u=repo.identifier(email).orElseThrow(()->new IllegalArgumentException("Owner not found"));
  if(!"OWNER".equals(u.role()))throw new IllegalArgumentException("Owner account required");
  if(repo.jdbc().queryForObject("SELECT mfa_secret FROM app_user WHERE id=?",String.class,u.id())!=null)throw new IllegalStateException("MFA already enrolled; refusing rotation");
  byte[] seed=new byte[20];new java.security.SecureRandom().nextBytes(seed);
  repo.jdbc().update("UPDATE app_user SET mfa_secret=?,token_version=token_version+1 WHERE id=?",Base64.getEncoder().encodeToString(crypt(true,seed)),u.id());
  repo.jdbc().update("UPDATE refresh_token SET revoked=true WHERE user_id=?",u.id());
  repo.jdbc().update("INSERT INTO audit_log(restaurant_id,actor_id,action) VALUES (?,?,'OWNER_MFA_ENROLLED')",u.restaurantId(),u.id());
  StringBuilder encoded=new StringBuilder();int buffer=0,bits=0;
  for(byte b:seed){buffer=(buffer<<8)|(b&255);bits+=8;while(bits>=5){bits-=5;encoded.append(ALPHABET.charAt((buffer>>bits)&31));}}
  return "otpauth://totp/Restaurant:"+u.id()+"?secret="+encoded+"&issuer=Restaurant&digits=6&period=30";
 }
 private byte[] crypt(boolean encrypt,byte[] input) {
  try {
   byte[] k=Base64.getDecoder().decode(key);if(k.length!=32)throw new IllegalStateException("MFA encryption requires a 32-byte key");
   byte[] iv=new byte[12];if(encrypt)new java.security.SecureRandom().nextBytes(iv);else System.arraycopy(input,0,iv,0,12);
   Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(encrypt?Cipher.ENCRYPT_MODE:Cipher.DECRYPT_MODE,new SecretKeySpec(k,"AES"),new GCMParameterSpec(128,iv));
   byte[] data=cipher.doFinal(encrypt?input:Arrays.copyOfRange(input,12,input.length));
   if(!encrypt)return data;return ByteBuffer.allocate(iv.length+data.length).put(iv).put(data).array();
  }catch(java.security.GeneralSecurityException|IllegalArgumentException e){throw new IllegalStateException("MFA encryption unavailable");}
 }
}
