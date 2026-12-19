package com.infinitycorp.resto.restaurants;
import org.springframework.stereotype.Component;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import java.util.UUID;

@Component
public class TenantOnboardingJob {
 private final JdbcTemplate db;private final TenantOnboarding onboarding;
 public TenantOnboardingJob(JdbcTemplate db,TenantOnboarding onboarding){this.db=db;this.onboarding=onboarding;}
 @Scheduled(fixedDelayString="${app.tenants.invitation-interval-ms:60000}",initialDelayString="${app.tenants.invitation-interval-ms:60000}")
 public void deliverBatch(){for(UUID rid:db.query("SELECT o.restaurant_id FROM tenant_onboarding o JOIN app_user u ON u.restaurant_id=o.restaurant_id AND u.id=o.owner_id AND u.status='INVITED' JOIN password_token p ON p.restaurant_id=o.restaurant_id AND p.id=o.password_token_id AND p.used_at IS NULL AND p.expires_at>clock_timestamp() WHERE (o.delivery_status='PENDING' AND (o.attempted_at IS NULL OR o.attempted_at<clock_timestamp()-interval '1 minute') OR o.delivery_status='SENDING' AND o.attempted_at<clock_timestamp()-interval '5 minutes') ORDER BY o.created_at LIMIT 50",(r,n)->r.getObject(1,UUID.class)))try{onboarding.deliver(rid);}catch(RuntimeException failure){org.slf4j.LoggerFactory.getLogger(getClass()).warn("Tenant invitation remains pending; tenant={}",rid);}}
}
