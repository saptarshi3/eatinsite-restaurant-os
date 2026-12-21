package com.infinitycorp.resto.auth.service;
import com.infinitycorp.resto.auth.repo.AuthRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;
import java.time.*;
@Service
public class PasswordLinks {
 private final com.infinitycorp.resto.restaurants.TenantOnboarding tenants;private final AuthRepository repo; private final LinkDelivery delivery;
 public PasswordLinks(AuthRepository repo,LinkDelivery delivery,com.infinitycorp.resto.restaurants.TenantOnboarding tenants) { this.tenants=tenants;this.repo=repo;this.delivery=delivery; }
 public void provision(String name,String owner,String email,String phone) {
  UUID rid=tenants.provision(name,owner,email,phone);tenants.deliver(rid);
 }
 @Transactional
 public void forgot(String identifier) {
  if(delivery instanceof SmtpLinkDelivery smtp && !smtp.configured()) throw new com.infinitycorp.resto.common.AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"DELIVERY_UNAVAILABLE","Password delivery is not configured");
  repo.identifier(identifier.trim()).filter(u->"ACTIVE".equals(u.status())).ifPresent(u->{
   String email=repo.jdbc().queryForObject("SELECT email FROM app_user WHERE id=?",String.class,u.id());
   try { send(u.id(),u.restaurantId(),email,"RESET",1); }
   catch(com.infinitycorp.resto.common.AppException e) {
    org.slf4j.LoggerFactory.getLogger(getClass()).warn("Password link delivery unavailable");
   }
  });
 }
 @Transactional public UUID inviteStaff(com.infinitycorp.resto.common.AuthUser actor,String name,String email,String phone,com.infinitycorp.resto.common.Role role){
  boolean ownerAllowed = actor.role()==com.infinitycorp.resto.common.Role.OWNER && java.util.Set.of(com.infinitycorp.resto.common.Role.MANAGER,com.infinitycorp.resto.common.Role.CASHIER,com.infinitycorp.resto.common.Role.KITCHEN).contains(role);
  boolean managerAllowed = actor.role()==com.infinitycorp.resto.common.Role.MANAGER && role==com.infinitycorp.resto.common.Role.KITCHEN;
  if(!ownerAllowed && !managerAllowed)throw com.infinitycorp.resto.common.AppException.forbidden("Not permitted to invite this role");
  UUID id=UUID.randomUUID();repo.jdbc().update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,?,?,?,?,'INVITED')",id,actor.restaurantId(),role.name(),name,email.trim().toLowerCase(Locale.ROOT),com.infinitycorp.resto.staff.service.OnboardingService.normalize(phone));send(id,actor.restaurantId(),email,"INVITE",48);return id;
 }
 private void send(UUID uid,UUID rid,String email,String purpose,int hours) {
  String raw=Tokens.random();
  repo.jdbc().update("INSERT INTO password_token(user_id,restaurant_id,token_hash,purpose,expires_at) VALUES (?,?,?,?,?)",uid,rid,Tokens.hash(raw),purpose,java.sql.Timestamp.from(Instant.now().plus(Duration.ofHours(hours))));
  delivery.send(email,raw);
 }
}
