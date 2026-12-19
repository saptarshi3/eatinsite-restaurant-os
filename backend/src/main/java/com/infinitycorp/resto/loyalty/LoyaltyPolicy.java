package com.infinitycorp.resto.loyalty;

import com.infinitycorp.resto.common.*;
import com.fasterxml.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Service
public class LoyaltyPolicy {
 public enum Expiry { UNCONFIGURED,NEVER,DAYS }
 @io.swagger.v3.oas.annotations.media.Schema(name="LoyaltyPolicy")
 public record Policy(@NotNull Boolean enabled,
    @Min(1) @JsonDeserialize(using=LoyaltyJson.ExactLong.class) Long earnSpendPaise,
    @Min(1) @JsonDeserialize(using=LoyaltyJson.ExactLong.class) Long earnPoints,
    @Min(1) @JsonDeserialize(using=LoyaltyJson.ExactLong.class) Long redeemPoints,
    @Min(1) @JsonDeserialize(using=LoyaltyJson.ExactLong.class) Long redeemValuePaise,
    @NotNull Expiry expiryMode,
    @Min(1) @JsonDeserialize(using=LoyaltyJson.ExactInteger.class) Integer expiryDays) {}
 private final JdbcTemplate db;private final AuditService audit;
 public LoyaltyPolicy(JdbcTemplate db,AuditService audit){this.db=db;this.audit=audit;}
 static void admin(AuthUser u){if(!u.isAdmin())throw AppException.forbidden("Loyalty administration requires owner or manager");}
 public Policy read(AuthUser u){admin(u);return db.queryForObject("SELECT COALESCE(p.enabled,false) enabled,p.earn_spend_paise,p.earn_points,p.redeem_points,p.redeem_value_paise,COALESCE(p.expiry_mode,'UNCONFIGURED') expiry_mode,p.expiry_days FROM restaurant r LEFT JOIN loyalty_policy p ON p.restaurant_id=r.id WHERE r.id=?",(r,n)->new Policy(r.getBoolean("enabled"),(Long)r.getObject("earn_spend_paise"),(Long)r.getObject("earn_points"),(Long)r.getObject("redeem_points"),(Long)r.getObject("redeem_value_paise"),Expiry.valueOf(r.getString("expiry_mode")),(Integer)r.getObject("expiry_days")),u.restaurantId());}
 @Transactional public Policy update(AuthUser u,Policy p){
  admin(u);validate(p);
  db.update("INSERT INTO loyalty_policy(restaurant_id,enabled,earn_spend_paise,earn_points,redeem_points,redeem_value_paise,expiry_mode,expiry_days) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(restaurant_id) DO UPDATE SET enabled=excluded.enabled,earn_spend_paise=excluded.earn_spend_paise,earn_points=excluded.earn_points,redeem_points=excluded.redeem_points,redeem_value_paise=excluded.redeem_value_paise,expiry_mode=excluded.expiry_mode,expiry_days=excluded.expiry_days",u.restaurantId(),p.enabled(),p.earnSpendPaise(),p.earnPoints(),p.redeemPoints(),p.redeemValuePaise(),p.expiryMode().name(),p.expiryDays());
  audit.log(u,"LOYALTY_POLICY_CHANGED","restaurant",u.restaurantId().toString(),Map.of("enabled",p.enabled().toString(),"expiryMode",p.expiryMode().name()));return p;
 }
 private void validate(Policy p){
  if(p==null||p.enabled()==null||p.expiryMode()==null)throw invalid();
  for(Long value:Arrays.asList(p.earnSpendPaise(),p.earnPoints(),p.redeemPoints(),p.redeemValuePaise()))if(value!=null&&value<1)throw invalid();
  if(p.expiryMode()==Expiry.DAYS?(p.expiryDays()==null||p.expiryDays()<1):p.expiryDays()!=null)throw invalid();
  if(p.enabled()&&(p.earnSpendPaise()==null||p.earnPoints()==null||p.redeemPoints()==null||p.redeemValuePaise()==null||p.expiryMode()==Expiry.UNCONFIGURED))throw invalid();
 }
 private AppException invalid(){return new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"INVALID_LOYALTY_POLICY","Supply explicit positive integer ratios and an expiry choice before enabling loyalty");}
}
