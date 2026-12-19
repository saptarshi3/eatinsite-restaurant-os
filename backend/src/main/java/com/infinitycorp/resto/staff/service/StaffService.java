package com.infinitycorp.resto.staff.service;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.Tokens;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.multipart.MultipartFile;
import java.util.*;
@Service
public class StaffService {
 private final org.springframework.context.ApplicationEventPublisher events;
 @io.swagger.v3.oas.annotations.media.Schema(name="StaffView")
 public record StaffView(UUID id,String fullName,String email,String phone,String role,String status,java.time.Instant createdAt,String registrationStatus,String rejectReason) {}
 private final JdbcTemplate db;private final OnboardingService onboarding;private final PasswordPolicy policy;private final PasswordEncoder encoder;private final StorageService storage;private final AuditService audit;
 public StaffService(JdbcTemplate db,OnboardingService onboarding,PasswordPolicy policy,PasswordEncoder encoder,StorageService storage,AuditService audit,org.springframework.context.ApplicationEventPublisher events){this.events=events;this.db=db;this.onboarding=onboarding;this.policy=policy;this.encoder=encoder;this.storage=storage;this.audit=audit;}
 @Transactional
 public UUID register(String token,String invite,String name,String email,String phone,String password,String confirmation,MultipartFile document) {
  var claims=onboarding.proof(token);UUID proofId=UUID.fromString(claims.getSubject());UUID rid=onboarding.invitation(invite);String canonical=OnboardingService.normalize(phone);
  var proofs=db.queryForList("SELECT * FROM registration_proof WHERE id=? AND token_hash=? AND restaurant_id=? AND invitation_hash=? AND used_at IS NULL AND expires_at>now() FOR UPDATE",proofId,Tokens.hash(token),rid,Tokens.hash(invite));
  if(proofs.isEmpty() || !canonical.equals(proofs.getFirst().get("phone")) || !rid.toString().equals(claims.get("rid",String.class)))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"BAD_REGISTRATION_TOKEN","Invalid registration proof");
  if(!password.equals(confirmation))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"MISMATCH","Passwords do not match");policy.validate(password);
  UUID id=UUID.randomUUID();
  db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,password_hash,status,shift_managed) VALUES (?,?,'WAITER',?,?,?,?,'PENDING',true)",id,rid,name,email.trim().toLowerCase(Locale.ROOT),canonical,encoder.encode(password));
  var object=storage.document(rid,id,document);
  db.update("INSERT INTO staff_registration(user_id,restaurant_id,document_key,document_type) VALUES (?,?,?,?)",id,rid,object.key(),object.contentType());
  db.update("UPDATE registration_proof SET used_at=now() WHERE id=?",proofId);
  audit.log(new AuthUser(id,rid,Role.WAITER),"WAITER_REGISTERED","app_user",id.toString(),Map.of());events.publishEvent(new com.infinitycorp.resto.realtime.DomainEvent.StaffPending(rid,id));return id;
 }
 public List<StaffView> list(AuthUser admin,boolean pending) {
  return db.query("SELECT u.*,r.status registration_status,r.reject_reason FROM app_user u LEFT JOIN staff_registration r ON r.user_id=u.id AND r.restaurant_id=u.restaurant_id WHERE u.restaurant_id=?"+(pending?" AND u.status='PENDING'":"")+" ORDER BY u.created_at",(r,n)->new StaffView(r.getObject("id",UUID.class),r.getString("full_name"),r.getString("email"),r.getString("phone"),r.getString("role"),r.getString("status"),r.getTimestamp("created_at").toInstant(),r.getString("registration_status"),r.getString("reject_reason")),admin.restaurantId());
 }
 public Map<String,Long> summary(AuthUser admin) {Map<String,Long> result=new LinkedHashMap<>();db.query("SELECT status,count(*) total FROM app_user WHERE restaurant_id=? AND role='WAITER' GROUP BY status",r->{result.put(r.getString("status"),r.getLong("total"));},admin.restaurantId());return result;}
 @Transactional
 public String document(AuthUser admin,UUID staff) {
  var keys=db.query("SELECT document_key FROM staff_registration WHERE user_id=? AND restaurant_id=?",(r,n)->r.getString(1),staff,admin.restaurantId());if(keys.isEmpty())throw AppException.notFound("Staff document");
  audit.log(admin,"STAFF_DOCUMENT_VIEWED","app_user",staff.toString(),Map.of());return storage.privateLink(keys.getFirst());
 }
 @Transactional
 public void review(AuthUser admin,UUID staff,String decision,String reason) {
  var states=db.query("SELECT status FROM app_user WHERE id=? AND restaurant_id=? AND role='WAITER' FOR UPDATE",(r,n)->r.getString(1),staff,admin.restaurantId());if(states.isEmpty())throw AppException.notFound("Staff");
  if(!states.getFirst().equals("PENDING"))throw AppException.conflict("BAD_STATE","Application is not pending");
  if(decision.equals("REJECTED") && (reason==null || reason.isBlank()))throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"REASON_REQUIRED","Rejection reason required");
  db.update("UPDATE app_user SET status=? WHERE id=? AND restaurant_id=?",decision.equals("APPROVED")?"ACTIVE":"REJECTED",staff,admin.restaurantId());
  db.update("UPDATE staff_registration SET status=?,reviewed_by=?,reviewed_at=now(),reject_reason=? WHERE user_id=? AND restaurant_id=?",decision,admin.userId(),reason,staff,admin.restaurantId());
  audit.log(admin,"WAITER_"+decision,"app_user",staff.toString(),Map.of());
 }
 @Transactional
 public void suspend(AuthUser admin,UUID staff) {
  var roles=db.query("SELECT role FROM app_user WHERE id=? AND restaurant_id=? AND role<>'OWNER' FOR UPDATE",(r,n)->r.getString(1),staff,admin.restaurantId());if(roles.isEmpty())throw AppException.notFound("Staff");
  if(!"WAITER".equals(roles.getFirst()) && admin.role()!=Role.OWNER)throw AppException.forbidden("Only owner may suspend a privileged staff account");
  int changed=db.update("UPDATE app_user SET status='SUSPENDED',token_version=token_version+1 WHERE id=? AND restaurant_id=? AND role<>'OWNER'",staff,admin.restaurantId());if(changed!=1)throw AppException.notFound("Staff");
  db.update("UPDATE refresh_token SET revoked=true WHERE user_id=? AND restaurant_id=?",staff,admin.restaurantId());db.update("UPDATE waiter_assignment SET valid_to=now() WHERE waiter_id=? AND restaurant_id=? AND valid_to IS NULL",staff,admin.restaurantId());db.update("UPDATE service_request SET assigned_to=NULL,status='ESCALATED' WHERE assigned_to=? AND restaurant_id=? AND status<>'RESOLVED'",staff,admin.restaurantId());audit.log(admin,"WAITER_SUSPENDED","app_user",staff.toString(),Map.of());
 }
}
