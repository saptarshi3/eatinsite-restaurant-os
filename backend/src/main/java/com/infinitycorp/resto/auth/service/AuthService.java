package com.infinitycorp.resto.auth.service;
import com.infinitycorp.resto.auth.repo.AuthRepository;
import com.infinitycorp.resto.auth.repo.AuthRepository.Staff;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.HttpStatus;
import java.util.*;
import java.time.*;
@Service
public class AuthService {
 public record Login(String accessToken,String refreshRaw,String role,String name,UUID restaurantId) {}
 private final AuthRepository repo;
 private final PasswordEncoder passwords;
 private final StaffJwt jwt;
 private final AuditService audit;
 private final String dummy;
 private final PasswordPolicy policy;
 private final StaffMfa mfa;
 public AuthService(AuthRepository repo,PasswordEncoder passwords,StaffJwt jwt,AuditService audit,StaffMfa mfa,PasswordPolicy policy) { this.policy=policy;this.mfa=mfa;this.repo=repo;this.passwords=passwords;this.jwt=jwt;this.audit=audit;dummy=passwords.encode(Tokens.random()); }
 private AppException denied() { return new AppException(HttpStatus.UNAUTHORIZED,"BAD_CREDENTIALS","Invalid credentials"); }
 @Transactional(noRollbackFor=AppException.class)
 public Login login(String identifier,String password) { return login(identifier,password,null); }
 @Transactional(noRollbackFor=AppException.class)
 public Login login(String identifier,String password,String otp) {
  Staff u=repo.identifier(identifier.trim()).orElse(null);
  boolean matches=passwords.matches(password,u==null || u.hash()==null?dummy:u.hash());
  matches=matches && (u==null || mfa.verify(u.id(),otp));
  if(u==null || !matches || !"ACTIVE".equals(u.status()) || (u.locked()!=null && u.locked().isAfter(Instant.now()))) {
   if(u!=null && !matches) {
    repo.jdbc().update("UPDATE app_user SET failed_logins=CASE WHEN failed_logins>=4 THEN 0 ELSE failed_logins+1 END, locked_until=CASE WHEN failed_logins>=4 THEN now()+interval '15 minutes' ELSE locked_until END WHERE id=?",u.id());
    audit.log(principal(u),"LOGIN_FAILED","app_user",u.id().toString(),Map.of());
   }
   throw denied();
  }
  repo.jdbc().update("UPDATE app_user SET failed_logins=0,locked_until=NULL WHERE id=?",u.id());
  audit.log(principal(u),"STAFF_LOGIN","app_user",u.id().toString(),Map.of());
  return issue(u,UUID.randomUUID());
 }
 private Login issue(Staff u,UUID family) {
  String raw=Tokens.random();
  repo.jdbc().update("INSERT INTO refresh_token(user_id,restaurant_id,family_id,token_hash,expires_at) VALUES (?,?,?,?,?)",u.id(),u.restaurantId(),family,Tokens.hash(raw),java.sql.Timestamp.from(Instant.now().plus(Duration.ofDays(14))));
  return new Login(jwt.issue(u),raw,u.role(),u.name(),u.restaurantId());
 }
 @Transactional(noRollbackFor=AppException.class)
 public Login refresh(String raw) {
  var rows=repo.jdbc().queryForList("SELECT * FROM refresh_token WHERE token_hash=? FOR UPDATE",Tokens.hash(raw));
  if(rows.isEmpty()) throw denied();
  var r=rows.getFirst(); UUID family=(UUID)r.get("family_id");
  if(r.get("used_at")!=null) { repo.jdbc().update("UPDATE refresh_token SET revoked=true WHERE family_id=?",family); throw denied(); }
  if(Boolean.TRUE.equals(r.get("revoked")) || ((java.sql.Timestamp)r.get("expires_at")).toInstant().isBefore(Instant.now())) throw denied();
  Staff u=repo.id((UUID)r.get("user_id")).orElseThrow(this::denied);
  if(!"ACTIVE".equals(u.status())) throw denied();
  repo.jdbc().update("UPDATE refresh_token SET used_at=now() WHERE id=?",r.get("id"));
  return issue(u,family);
 }
 @Transactional
 public void logout(AuthUser u,String raw,boolean all) {
  repo.jdbc().update("DELETE FROM push_subscription WHERE user_id=? AND restaurant_id=?",u.userId(),u.restaurantId());
  audit.log(u,"STAFF_LOGOUT","app_user",u.userId().toString(),Map.of("all",Boolean.toString(all)));
  if(all) { repo.jdbc().update("UPDATE app_user SET token_version=token_version+1 WHERE id=? AND restaurant_id=?",u.userId(),u.restaurantId());repo.jdbc().update("UPDATE refresh_token SET revoked=true WHERE user_id=?",u.userId()); }
  else repo.jdbc().update("UPDATE refresh_token SET revoked=true WHERE user_id=? AND family_id IN (SELECT family_id FROM refresh_token WHERE token_hash=?)",u.userId(),Tokens.hash(raw));
 }
 @Transactional
 public void logoutCookie(String raw){
  if(raw==null||raw.isBlank()||raw.length()>256)return;
  var tokens=repo.jdbc().queryForList("SELECT user_id,restaurant_id,family_id FROM refresh_token WHERE token_hash=? FOR UPDATE",Tokens.hash(raw));
  if(tokens.isEmpty())return;
  var token=tokens.getFirst();
  repo.jdbc().update("DELETE FROM push_subscription WHERE restaurant_id=? AND user_id=?",token.get("restaurant_id"),token.get("user_id"));
  repo.jdbc().update("UPDATE refresh_token SET revoked=true WHERE restaurant_id=? AND user_id=? AND family_id=?",token.get("restaurant_id"),token.get("user_id"),token.get("family_id"));
  audit.system((UUID)token.get("restaurant_id"),"STAFF_LOGOUT","app_user",token.get("user_id").toString(),Map.of("all","false"));
 }
 @Transactional
 public void setPassword(String token,String password) {
  policy.validate(password);
  var rows=repo.jdbc().queryForList("SELECT * FROM password_token WHERE token_hash=? AND used_at IS NULL AND expires_at>now() FOR UPDATE",Tokens.hash(token));
  if(rows.isEmpty()) throw new AppException(HttpStatus.BAD_REQUEST,"BAD_TOKEN","Link expired or already used");
  var r=rows.getFirst();
  repo.jdbc().update("UPDATE app_user SET password_hash=?,status=CASE WHEN status='INVITED' THEN 'ACTIVE' ELSE status END,token_version=token_version+1 WHERE id=?",passwords.encode(password),r.get("user_id"));
  repo.jdbc().update("UPDATE password_token SET used_at=now() WHERE user_id=?",r.get("user_id"));
  repo.jdbc().update("UPDATE refresh_token SET revoked=true WHERE user_id=?",r.get("user_id"));
  var staff=repo.id((UUID)r.get("user_id")).orElseThrow(this::denied);
  audit.log(principal(staff),"PASSWORD_SET","app_user",staff.id().toString(),Map.of());
 }
 public static AuthUser principal(Staff u) { return new AuthUser(u.id(),u.restaurantId(),Role.valueOf(u.role())); }
}
