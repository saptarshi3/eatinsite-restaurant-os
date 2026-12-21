package com.infinitycorp.resto.crm;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.AuthRateLimit;
import com.infinitycorp.resto.loyalty.identity.LoyaltyDeviceTokens;
import com.infinitycorp.resto.staff.service.SmsSender;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.web.bind.annotation.*;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.*;

/**
 * Staff-assisted, purpose-separated customer OTP verification for CRM session attribution.
 *
 * <p>Verifies {@code OWNER}/{@code MANAGER} access (requiring {@code OWNER} for finalized or
 * closed visits before dispatching an OTP), binds challenges in Redis to restaurant, actor,
 * customer, session, and normalized phone, and never persists or returns raw OTP values.
 */
@RestController
@RequestMapping("/api/admin/crm/sessions/{sessionId}/verification")
public class CrmVerificationController {
    @io.swagger.v3.oas.annotations.media.Schema(name="CrmVerificationSend")
    public record Send(@NotNull UUID customerId, @AssertTrue @NotNull
            @com.fasterxml.jackson.databind.annotation.JsonDeserialize(using=com.infinitycorp.resto.loyalty.identity.LoyaltySessionController.ExactBoolean.class) Boolean optIn) {}
    @io.swagger.v3.oas.annotations.media.Schema(name="CrmVerificationSent")
    public record Sent(UUID challengeId, int expiresInSeconds) {}
    @io.swagger.v3.oas.annotations.media.Schema(name="CrmVerificationComplete")
    public record Verify(@NotNull UUID customerId, @NotNull UUID challengeId,
                         @NotNull @Pattern(regexp="[0-9]{6}") String code,
                         @Min(-1) long expectedVersion, @Size(max=500) String reason) {
        @Override public String toString() { return "CrmVerification[REDACTED]"; }
    }
    private final JdbcTemplate db;
    private final StringRedisTemplate redis;
    private final AuthRateLimit limits;
    private final LoyaltyDeviceTokens hashing;
    private final SmsSender sms;
    private final CrmAttributionService attribution;
    private final TransactionTemplate tx;
    private final SecureRandom random = new SecureRandom();
    public CrmVerificationController(JdbcTemplate db, StringRedisTemplate redis, AuthRateLimit limits,
                                     LoyaltyDeviceTokens hashing, SmsSender sms, CrmAttributionService attribution,
                                     PlatformTransactionManager transactions) {
        this.db=db; this.redis=redis; this.limits=limits; this.hashing=hashing; this.sms=sms;
        this.attribution=attribution; this.tx=new TransactionTemplate(transactions);
    }
    private String phone(AuthUser actor, UUID customer, UUID session) {
        CrmCustomerService.requireAdmin(actor);
        if (db.queryForList("SELECT id FROM table_session WHERE restaurant_id=? AND id=?",actor.restaurantId(),session).isEmpty())
            throw AppException.notFound("Session");
        boolean finalized=db.queryForObject("""
                SELECT (s.status='CLOSED' OR EXISTS(SELECT 1 FROM bill b WHERE b.restaurant_id=s.restaurant_id
                  AND b.session_id=s.id AND b.status IN ('PAID','VOID','WRITTEN_OFF')))
                FROM table_session s WHERE s.restaurant_id=? AND s.id=?
                """,Boolean.class,actor.restaurantId(),session);
        if(finalized && actor.role()!=Role.OWNER) throw AppException.forbidden("Finalized visit attribution requires owner authorization");
        return db.query("SELECT normalized_phone FROM customer_profile WHERE restaurant_id=? AND id=?",
                (r,n)->r.getString(1),actor.restaurantId(),customer).stream().findFirst().orElseThrow(()->AppException.notFound("Customer"));
    }
    private String context(AuthUser actor, UUID customer, UUID session, UUID challenge, String phone) {
        return "crm-attribution-v1|"+actor.restaurantId()+"|"+actor.userId()+"|"+customer+"|"+session+"|"+challenge+"|"+phone;
    }
    @PostMapping
    public Sent send(@AuthenticationPrincipal AuthUser actor, @PathVariable UUID sessionId,
                     @Valid @RequestBody Send request, HttpServletRequest http) {
        if(!Boolean.TRUE.equals(request.optIn())) throw new AppException(HttpStatus.BAD_REQUEST,"OPT_IN_REQUIRED","Explicit customer opt-in is required");
        String phone=phone(actor,request.customerId(),sessionId);
        hashing.requireConfigured();
        limits.check("crm-send-ip:"+hashing.tag(http.getRemoteAddr()),10,3600);
        limits.check("crm-send-session:"+sessionId,10,3600);
        limits.check("crm-send-phone:"+hashing.tag(phone),3,3600);
        limits.check("crm-send-global",500,3600);
        if (!Boolean.TRUE.equals(redis.opsForValue().setIfAbsent("crm-otp-cool:"+hashing.tag(phone),"1",Duration.ofSeconds(60))))
            throw new AppException(HttpStatus.TOO_MANY_REQUESTS,"OTP_COOLDOWN","Wait before requesting another code");
        UUID challenge=UUID.randomUUID();
        String code=String.format(Locale.ROOT,"%06d",random.nextInt(1000000));
        String key="crm-otp:"+challenge;
        Long saved=redis.execute(new DefaultRedisScript<Long>("redis.call('HSET',KEYS[1],'digest',ARGV[1],'tries',0);redis.call('EXPIRE',KEYS[1],300);return 1",Long.class),
                List.of(key),hashing.tag(context(actor,request.customerId(),sessionId,challenge,phone)+"|"+code));
        if(!Long.valueOf(1).equals(saved)) throw new AppException(HttpStatus.SERVICE_UNAVAILABLE,"OTP_UNAVAILABLE","Verification temporarily unavailable");
        try { sms.send(phone,code); } catch(RuntimeException failure) { redis.delete(key); throw new AppException(HttpStatus.SERVICE_UNAVAILABLE,"OTP_UNAVAILABLE","Verification delivery unavailable"); }
        return new Sent(challenge,300);
    }
    @PostMapping("/complete")
    public Map<String,Long> verify(@AuthenticationPrincipal AuthUser actor,@PathVariable UUID sessionId,
                                  @Valid @RequestBody Verify request,HttpServletRequest http) {
        String phone=phone(actor,request.customerId(),sessionId);
        limits.check("crm-verify-ip:"+hashing.tag(http.getRemoteAddr()),30,600);
        limits.check("crm-verify-session:"+sessionId,30,600);
        String digest=hashing.tag(context(actor,request.customerId(),sessionId,request.challengeId(),phone)+"|"+request.code());
        Long accepted=redis.execute(new DefaultRedisScript<Long>("if redis.call('EXISTS',KEYS[1])==0 then return 0 end;local n=redis.call('HINCRBY',KEYS[1],'tries',1);if n>5 then redis.call('DEL',KEYS[1]);return 0 end;if redis.call('HGET',KEYS[1],'digest')==ARGV[1] then redis.call('DEL',KEYS[1]);return 1 end;if n>=5 then redis.call('DEL',KEYS[1]) end;return 0",Long.class),List.of("crm-otp:"+request.challengeId()),digest);
        if (!Long.valueOf(1).equals(accepted)) throw new AppException(HttpStatus.BAD_REQUEST,"BAD_CRM_OTP","Wrong or expired verification code");
        Long version=tx.execute(status->{
            UUID proof=UUID.randomUUID();
            db.update("INSERT INTO crm_identity_proof(id,restaurant_id,customer_id,session_id,expires_at) VALUES (?,?,?,?,clock_timestamp()+interval '5 minutes')",
                    proof,actor.restaurantId(),request.customerId(),sessionId);
            long result=attribution.attribute(actor,sessionId,request.customerId(),proof,request.expectedVersion(),request.reason());
            db.update("UPDATE customer_profile SET phone_verified=true,phone_verified_at=clock_timestamp(),phone_verification_method='CRM_OTP',version=version+1,updated_at=clock_timestamp() WHERE restaurant_id=? AND id=? AND normalized_phone=?",
                    actor.restaurantId(),request.customerId(),phone);
            return result;
        });
        return Map.of("version",version);
    }
}
