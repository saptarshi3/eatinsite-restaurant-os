package com.infinitycorp.resto.partner;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import jakarta.validation.constraints.*;
import java.util.*;
@Service
public class ReservationLifecyclePolicy {
 public enum NoShow { REVIEW,FULL }
 public enum Excess { REVIEW,REFUND }
 @io.swagger.v3.oas.annotations.media.Schema(name="ReservationLifecyclePolicy")
 public record Policy(@NotNull @Min(0) @Max(525600) @com.fasterxml.jackson.databind.annotation.JsonDeserialize(using=PartnerController.StrictInteger.class) Integer cancellationCutoffMinutes,
    @NotNull @Min(0) @Max(1440) @com.fasterxml.jackson.databind.annotation.JsonDeserialize(using=PartnerController.StrictInteger.class) Integer arrivalEarlyMinutes,
    @Min(1) @Max(1440) @com.fasterxml.jackson.databind.annotation.JsonDeserialize(using=PartnerController.StrictInteger.class) int noShowGraceMinutes,@NotNull NoShow noShowRefund,@NotNull Excess excessPolicy){}
 private final JdbcTemplate db;private final AuditService audit;
 public ReservationLifecyclePolicy(JdbcTemplate db,AuditService audit){this.db=db;this.audit=audit;}
 public Policy read(AuthUser user){admin(user);return load(user.restaurantId());}
 public Policy load(UUID rid){return db.queryForObject("SELECT * FROM restaurant WHERE id=?",(r,n)->new Policy((Integer)r.getObject("reservation_cancel_cutoff_minutes"),(Integer)r.getObject("reservation_arrival_early_minutes"),r.getInt("reservation_no_show_grace_minutes"),NoShow.valueOf(r.getString("reservation_no_show_refund")),Excess.valueOf(r.getString("reservation_excess_policy"))),rid);}
 @Transactional public Policy update(AuthUser u,Policy p){admin(u);
  if(p.cancellationCutoffMinutes()==null||p.cancellationCutoffMinutes()<0||p.cancellationCutoffMinutes()>525600||p.arrivalEarlyMinutes()==null||p.arrivalEarlyMinutes()<0||p.arrivalEarlyMinutes()>1440||p.noShowGraceMinutes()<1||p.noShowGraceMinutes()>1440||p.noShowRefund()==null||p.excessPolicy()==null)throw invalid();
  db.queryForObject("SELECT id FROM restaurant WHERE id=? FOR UPDATE",UUID.class,u.restaurantId());
  db.update("UPDATE restaurant SET reservation_cancel_cutoff_minutes=?,reservation_arrival_early_minutes=?,reservation_no_show_grace_minutes=?,reservation_no_show_refund=?,reservation_excess_policy=? WHERE id=?",p.cancellationCutoffMinutes(),p.arrivalEarlyMinutes(),p.noShowGraceMinutes(),p.noShowRefund().name(),p.excessPolicy().name(),u.restaurantId());
  audit.log(u,"RESERVATION_LIFECYCLE_POLICY_CHANGED","restaurant",u.restaurantId().toString(),Map.of("cutoffMinutes",p.cancellationCutoffMinutes().toString(),"arrivalEarlyMinutes",p.arrivalEarlyMinutes().toString(),"graceMinutes",Integer.toString(p.noShowGraceMinutes()),"noShowRefund",p.noShowRefund().name(),"excessPolicy",p.excessPolicy().name()));return p;
 }
 public static AppException missing(){return AppException.conflict("RESERVATION_POLICY_REQUIRED","Configure the restaurant reservation policy first");}
 private AppException invalid(){return new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"VALIDATION","Invalid reservation policy");}
 private void admin(AuthUser u){if(!u.isAdmin())throw AppException.forbidden("Administrator required");}
}
