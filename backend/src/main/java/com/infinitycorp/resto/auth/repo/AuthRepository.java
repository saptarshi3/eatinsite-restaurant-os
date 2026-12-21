package com.infinitycorp.resto.auth.repo;
import java.util.*;
import java.time.Instant;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
@Repository
public class AuthRepository {
 public record Staff(UUID id,UUID restaurantId,String role,String name,String hash,String status,int version,int failures,Instant locked) {}
 private final JdbcTemplate jdbc;
 private final StaffJpaRepository staff;
 public AuthRepository(JdbcTemplate jdbc,StaffJpaRepository staff) { this.jdbc=jdbc;this.staff=staff; }
 public Optional<Staff> identifier(String identifier) { return staff.findForLogin(identifier.toLowerCase(Locale.ROOT)).map(this::snapshot); }
 public Optional<Staff> id(UUID id) { return staff.findById(id).map(this::snapshot); }
 private Staff snapshot(com.infinitycorp.resto.staff.domain.AppUser u) {
  return new Staff(u.getId(),u.getRestaurantId(),u.getRole(),u.getFullName(),u.getPasswordHash(),u.getStatus(),u.getTokenVersion(),u.getFailedLogins(),u.getLockedUntil());
 }
 public record RestaurantIdentity(String name,String address,String gstin,String timezone) {}
 public RestaurantIdentity restaurantIdentity(UUID rid){return jdbc.queryForObject("SELECT name,address,gstin,timezone FROM restaurant WHERE id=?",(r,n)->new RestaurantIdentity(r.getString("name"),r.getString("address"),r.getString("gstin"),r.getString("timezone")),rid);}
 public record StaffContact(String email,String phone,String status) {}
 public Optional<StaffContact> contact(UUID id,UUID rid){return staff.findById(id).filter(u->u.getRestaurantId().equals(rid)).map(u->new StaffContact(u.getEmail(),u.getPhone(),u.getStatus()));}
 public JdbcTemplate jdbc() { return jdbc; }
}
