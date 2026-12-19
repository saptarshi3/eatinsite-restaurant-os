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
 public String restaurantName(UUID rid){return jdbc.queryForObject("SELECT name FROM restaurant WHERE id=?",String.class,rid);}
 public JdbcTemplate jdbc() { return jdbc; }
}
