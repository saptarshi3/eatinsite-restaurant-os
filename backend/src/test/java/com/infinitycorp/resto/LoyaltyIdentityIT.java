package com.infinitycorp.resto;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.loyalty.identity.*;
import com.infinitycorp.resto.sessions.service.GuestTokens;
import com.infinitycorp.resto.staff.service.*;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.boot.test.system.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.test.context.*;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev") @Testcontainers @ExtendWith(OutputCaptureExtension.class)
class LoyaltyIdentityIT {
 @Container @ServiceConnection static final PostgreSQLContainer<?> PG=new PostgreSQLContainer<>("postgres:16");
 @Container static final GenericContainer<?> REDIS=new GenericContainer<>("redis:7").withExposedPorts(6379);
 static final String OTP_SECRET="identity-test-otp-secret-thirty-two-bytes",SESSION_SECRET="identity-test-session-secret-thirty-two-bytes";
 @DynamicPropertySource static void properties(DynamicPropertyRegistry r){
  r.add("spring.flyway.url",PG::getJdbcUrl);r.add("spring.flyway.user",PG::getUsername);r.add("spring.flyway.password",PG::getPassword);r.add("spring.data.redis.host",REDIS::getHost);r.add("spring.data.redis.port",()->REDIS.getMappedPort(6379));r.add("spring.data.redis.password",()->"");
  r.add("app.jwt.secret",()->"identity-test-staff-secret-thirty-two-bytes");r.add("JWT_SESSION_SECRET",()->SESSION_SECRET);r.add("OTP_HMAC_SECRET",()->OTP_SECRET);r.add("MFA_ENCRYPTION_KEY",()->"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
  r.add("app.loyalty.identity.send-ip-limit",()->6);r.add("app.loyalty.identity.send-session-limit",()->20);r.add("app.loyalty.identity.verify-ip-limit",()->40);r.add("app.loyalty.identity.verify-session-limit",()->40);
  r.add("app.partner.booking.expiry-interval-ms",()->3600000);r.add("app.partner.booking.no-show-interval-ms",()->3600000);r.add("app.partner.booking.refund-interval-ms",()->3600000);
 }
 @MockitoBean SmsSender sms;
 @Autowired JdbcTemplate db;@Autowired StringRedisTemplate redis;@Autowired GuestTokens guestTokens;@Autowired LoyaltyDeviceTokens deviceTokens;@Autowired LoyaltyOtpChallenges challenges;@Autowired TestRestTemplate http;
 final Map<String,String> delivered=new ConcurrentHashMap<>();final AtomicInteger deliveries=new AtomicInteger();
 @BeforeEach void reset(){clearLimits();doAnswer(call->{assertThat(org.springframework.transaction.support.TransactionSynchronizationManager.isActualTransactionActive()).isFalse();delivered.put(call.getArgument(0),call.getArgument(1));deliveries.incrementAndGet();return null;}).when(sms).send(anyString(),anyString());}
 void clearLimits(){for(String pattern:List.of("loyalty-otp:*","loyalty-otp-cool:*","auth-limit:*")){var keys=redis.keys(pattern);if(keys!=null&&!keys.isEmpty())redis.delete(keys);}delivered.clear();deliveries.set(0);}
 record Fixture(GuestSession guest,String token){}
 record Sent(UUID challenge,String cookie,String phone,String code){}
 Fixture fixture(){UUID rid=UUID.randomUUID(),tid=UUID.randomUUID(),sid=UUID.randomUUID();db.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Identity fixture");db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,1,4,?)",tid,rid,UUID.randomUUID().toString());db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source) VALUES (?,?,?,'OCCUPIED','QR')",sid,rid,tid);var g=new GuestSession(sid,tid,rid);return new Fixture(g,guestTokens.issue(g));}
 HttpHeaders headers(Fixture f,String cookie){var h=new HttpHeaders();h.set("X-Session-Token",f.token());h.setContentType(MediaType.APPLICATION_JSON);if(cookie!=null)h.set("Cookie",cookie);return h;}
 ResponseEntity<Map> call(Fixture f,String cookie,HttpMethod method,String suffix,Object body){return http.exchange("/api/session/loyalty"+suffix,method,new HttpEntity<>(body,headers(f,cookie)),Map.class);}
 String cookie(ResponseEntity<?> response){String value=response.getHeaders().getFirst(HttpHeaders.SET_COOKIE);assertThat(value).isNotNull().contains("HttpOnly","SameSite=Strict","Path=/");return value.split(";",2)[0];}
 Sent send(Fixture f,String cookie,String phone,boolean replace){var response=call(f,cookie,HttpMethod.POST,"/otp/send",Map.of("phone",phone,"optIn",true,"replaceIdentity",replace));assertThat(response.getStatusCode().value()).isEqualTo(200);assertThat(response.getBody().keySet()).containsExactlyInAnyOrder("challengeId","expiresInSeconds");assertThat(((Number)response.getBody().get("expiresInSeconds")).intValue()).isEqualTo(300);String code=delivered.get(OnboardingService.normalize(phone));assertThat(code).matches("[0-9]{6}");return new Sent(UUID.fromString(response.getBody().get("challengeId").toString()),cookie(response),phone,code);}
 ResponseEntity<Map> verify(Fixture f,Sent s,boolean nominate){return call(f,s.cookie(),HttpMethod.POST,"/otp/verify",Map.of("challengeId",s.challenge(),"phone",s.phone(),"code",s.code(),"nominateForBill",nominate));}
 String link(Fixture f,Sent s,boolean nominate){var response=verify(f,s,nominate);assertThat(response.getStatusCode().value()).isEqualTo(200);assertThat(response.getBody().get("linked")).isEqualTo(true);return cookie(response);}
 String key(Fixture f,String cookie){return challenges.key(deviceTokens.parse(f.guest(),cookie.split("=",2)[1]));}
 void allowResend(String phone){redis.delete("loyalty-otp-cool:"+deviceTokens.tag("phone|"+OnboardingService.normalize(phone)));}
 long count(String table,Fixture f){return db.queryForObject("SELECT count(*) FROM "+table+" WHERE restaurant_id=?",Long.class,f.guest().restaurantId());}
 long audits(Fixture f,String action){return db.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=? AND action=?",Long.class,f.guest().restaurantId(),action);}

 @Test void optInValidVerificationHashesOnlyAndRotatesCredential(){
  var f=fixture();assertThat(call(f,null,HttpMethod.POST,"/otp/send",Map.of("phone","+15550000101","optIn",false)).getStatusCode().value()).isEqualTo(400);assertThat(call(f,null,HttpMethod.POST,"/otp/send",Map.of("phone","+15550000101")).getStatusCode().value()).isEqualTo(400);assertThat(deliveries.get()).isZero();assertThat(count("loyalty_device_identity",f)).isZero();
  var sent=send(f,null,"+1 (555) 000-0101",false);assertThat(count("loyalty_account",f)).isZero();var stored=redis.opsForHash().entries(key(f,sent.cookie()));assertThat(stored.get("digest").toString()).matches("[0-9a-f]{64}").isNotEqualTo(sent.code());assertThat(stored.toString()).doesNotContain(sent.phone(),"+15550000101");assertThat(redis.getExpire(key(f,sent.cookie()))).isBetween(1L,300L);
  String linked=link(f,sent,false);assertThat(linked).isNotEqualTo(sent.cookie());var status=call(f,linked,HttpMethod.GET,"",null);assertThat(status.getBody().get("linked")).isEqualTo(true);assertThat(status.getBody().get("nominatedForBill")).isEqualTo(false);assertThat(((Number)status.getBody().get("pointsBalance")).longValue()).isZero();assertThat(status.getBody().toString()).doesNotContain("+15550000101",sent.code());assertThat(status.getHeaders().getCacheControl()).contains("no-store");assertThat(count("loyalty_account",f)).isEqualTo(1);assertThat(count("loyalty_transaction",f)).isZero();assertThat(audits(f,"LOYALTY_IDENTITY_LINKED")).isEqualTo(1);assertThat(redis.hasKey(key(f,sent.cookie()))).isFalse();assertThat(call(f,sent.cookie(),HttpMethod.GET,"",null).getStatusCode().value()).isEqualTo(401);
 }

 @Test void incorrectExpiredAndExhaustedCodesCannotLink(){
  var f=fixture();var sent=send(f,null,"+15550000101",false);String wrong=String.format(Locale.ROOT,"%06d",(Integer.parseInt(sent.code())+1)%1000000);var invalid=new Sent(sent.challenge(),sent.cookie(),sent.phone(),wrong);
  for(int i=0;i<5;i++)assertThat(verify(f,invalid,false).getStatusCode().value()).isEqualTo(400);assertThat(verify(f,sent,false).getStatusCode().value()).isEqualTo(400);assertThat(count("loyalty_account",f)).isZero();
  var expired=send(f,sent.cookie(),"+15550000102",false);redis.expire(key(f,expired.cookie()),Duration.ZERO);assertThat(verify(f,expired,false).getStatusCode().value()).isEqualTo(400);assertThat(count("loyalty_account",f)).isZero();
 }

 @Test void cooldownPhoneAndIpLimitsUseSharedRedisCounters(){
  var f=fixture();var a=send(f,null,"+15550000101",false);assertThat(call(f,a.cookie(),HttpMethod.POST,"/otp/send",Map.of("phone",a.phone(),"optIn",true)).getStatusCode().value()).isEqualTo(429);assertThat(deliveries.get()).isEqualTo(1);
  for(int i=0;i<2;i++){allowResend(a.phone());a=send(f,a.cookie(),a.phone(),false);}allowResend(a.phone());var denied=call(f,a.cookie(),HttpMethod.POST,"/otp/send",Map.of("phone",a.phone(),"optIn",true));assertThat(denied.getStatusCode().value()).isEqualTo(429);assertThat(denied.getBody().get("code")).isEqualTo("RATE_LIMITED");assertThat(deliveries.get()).isEqualTo(3);
  clearLimits();long before=count("loyalty_device_identity",f);for(int i=0;i<6;i++)send(f,null,"+1555000020"+i,false);assertThat(call(f,null,HttpMethod.POST,"/otp/send",Map.of("phone","+15550000299","optIn",true)).getStatusCode().value()).isEqualTo(429);assertThat(deliveries.get()).isEqualTo(6);assertThat(count("loyalty_device_identity",f)).isEqualTo(before+6);
 }

 @Test void devicesSharingTheExactGuestTokenRemainIndependentAndReplacementIsExplicit(){
  var f=fixture();var a=send(f,null,"+15550000101",false);String ca=link(f,a,false);var b=send(f,null,"+15550000102",false);String cb=link(f,b,false);var beforeB=call(f,cb,HttpMethod.GET,"",null).getBody();var beforeA=call(f,ca,HttpMethod.GET,"",null).getBody();assertThat(beforeA.get("accountId")).isNotEqualTo(beforeB.get("accountId"));assertThat(call(f,null,HttpMethod.GET,"",null).getBody().get("linked")).isEqualTo(false);
  assertThat(call(f,ca,HttpMethod.POST,"/otp/send",Map.of("phone","+15550000103","optIn",true)).getStatusCode().value()).isEqualTo(409);var changed=send(f,ca,"+15550000103",true);String replacement=link(f,changed,false);assertThat(call(f,replacement,HttpMethod.GET,"",null).getBody().get("accountId")).isNotEqualTo(beforeA.get("accountId"));assertThat(call(f,cb,HttpMethod.GET,"",null).getBody()).isEqualTo(beforeB);assertThat(call(f,ca,HttpMethod.GET,"",null).getStatusCode().value()).isEqualTo(401);
 }

 @Test void explicitBillNominationCannotBeStolenAndUnlinkTouchesOnlyItsOwner(){
  var f=fixture();var a=send(f,null,"+15550000101",false);String ca=link(f,a,true);assertThat(call(f,null,HttpMethod.DELETE,"",null).getStatusCode().value()).isEqualTo(204);assertThat(count("session_loyalty_nomination",f)).isEqualTo(1);var b=send(f,null,"+15550000102",false);assertThat(verify(f,b,true).getStatusCode().value()).isEqualTo(409);assertThat(call(f,ca,HttpMethod.GET,"",null).getBody().get("nominatedForBill")).isEqualTo(true);assertThat(count("loyalty_account",f)).isEqualTo(1);
  allowResend(b.phone());b=send(f,b.cookie(),b.phone(),false);String cb=link(f,b,false);assertThat(call(f,cb,HttpMethod.DELETE,"",null).getStatusCode().value()).isEqualTo(204);assertThat(call(f,ca,HttpMethod.GET,"",null).getBody().get("nominatedForBill")).isEqualTo(true);
  // The same verified phone can explicitly recover its nomination after a lost credential.
  allowResend(a.phone());var recovery=send(f,null,a.phone(),false);String recovered=link(f,recovery,true);assertThat(call(f,ca,HttpMethod.GET,"",null).getBody().get("nominatedForBill")).isEqualTo(false);assertThat(call(f,ca,HttpMethod.DELETE,"",null).getStatusCode().value()).isEqualTo(204);assertThat(call(f,recovered,HttpMethod.GET,"",null).getBody().get("nominatedForBill")).isEqualTo(true);assertThat(call(f,recovered,HttpMethod.DELETE,"",null).getStatusCode().value()).isEqualTo(204);assertThat(count("session_loyalty_nomination",f)).isZero();assertThat(call(f,recovered,HttpMethod.GET,"",null).getStatusCode().value()).isEqualTo(401);assertThat(call(f,null,HttpMethod.GET,"",null).getBody().get("linked")).isEqualTo(false);
 }

 @Test void tenantAndGuestCredentialBoundariesAreEnforced(){
  var a=fixture();var b=fixture();var sent=send(a,null,"+15550000101",false);String renamed=deviceTokens.cookieName(b.guest())+"="+sent.cookie().split("=",2)[1];assertThat(call(b,renamed,HttpMethod.POST,"/otp/verify",Map.of("challengeId",sent.challenge(),"phone",sent.phone(),"code",sent.code())).getStatusCode().value()).isEqualTo(401);String linkedA=link(a,sent,false);
  allowResend(sent.phone());var other=send(b,null,sent.phone(),false);String linkedB=link(b,other,false);assertThat(call(a,linkedA,HttpMethod.GET,"",null).getBody().get("accountId")).isNotEqualTo(call(b,linkedB,HttpMethod.GET,"",null).getBody().get("accountId"));
  for(var method:List.of(HttpMethod.GET,HttpMethod.DELETE)){assertThat(http.exchange("/api/session/loyalty",method,new HttpEntity<>(headers(new Fixture(a.guest(),"invalid-token"),linkedA)),String.class).getStatusCode().value()).isEqualTo(401);}
  for(String path:List.of("/otp/send","/otp/verify"))assertThat(http.postForEntity("/api/session/loyalty"+path,Map.of(),String.class).getStatusCode().value()).isEqualTo(401);
  String wrongCookie=deviceTokens.cookieName(a.guest())+"="+a.token();assertThat(call(a,wrongCookie,HttpMethod.GET,"",null).getStatusCode().value()).isEqualTo(401);var forgedGuest=headers(a,linkedA);forgedGuest.set("X-Session-Token",linkedA.split("=",2)[1]);assertThat(http.exchange("/api/session/loyalty",HttpMethod.GET,new HttpEntity<>(forgedGuest),String.class).getStatusCode().value()).isEqualTo(401);
  db.update("UPDATE table_session SET status='CLOSED' WHERE id=?",a.guest().sessionId());assertThat(call(a,linkedA,HttpMethod.GET,"",null).getStatusCode().value()).isEqualTo(401);
 }

 @Test void concurrentVerificationAndReplayCreateOneLink()throws Exception{
  var f=fixture();redis.opsForValue().set("otp:staff-fixture","staff-digest");var sent=send(f,null,"+15550000101",false);
  try(var pool=Executors.newFixedThreadPool(2)){var first=pool.submit(()->verify(f,sent,false));var second=pool.submit(()->verify(f,sent,false));var responses=List.of(first.get(15,TimeUnit.SECONDS),second.get(15,TimeUnit.SECONDS));assertThat(responses.stream().filter(r->r.getStatusCode().value()==200).count()).isEqualTo(1);var success=responses.stream().filter(r->r.getStatusCode().value()==200).findFirst().orElseThrow();String current=cookie(success);var replay=new Sent(sent.challenge(),current,sent.phone(),sent.code());assertThat(verify(f,replay,false).getStatusCode().value()).isEqualTo(400);}
  assertThat(count("loyalty_account",f)).isEqualTo(1);assertThat(audits(f,"LOYALTY_IDENTITY_LINKED")).isEqualTo(1);assertThat(redis.opsForValue().get("otp:staff-fixture")).isEqualTo("staff-digest");
 }

 @Test void smsFailureAndDatabaseAuditFailureFailClosed(){
  var f=fixture();doThrow(new IllegalStateException("Private provider context")).when(sms).send(anyString(),anyString());var unavailable=call(f,null,HttpMethod.POST,"/otp/send",Map.of("phone","+15550000101","optIn",true));assertThat(unavailable.getStatusCode().value()).isEqualTo(503);assertThat(unavailable.getBody().toString()).doesNotContain("+15550000101","Private provider context");assertThat(redis.keys("loyalty-otp:*")).isEmpty();assertThat(count("loyalty_account",f)).isZero();
  org.mockito.Mockito.reset(sms);reset();var sent=send(f,null,"+15550000102",false);db.execute("CREATE FUNCTION fail_identity_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action IN ('LOYALTY_IDENTITY_LINKED','LOYALTY_BILL_NOMINATED') THEN RAISE EXCEPTION 'test audit failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_identity BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_identity_audit()");
  try{assertThat(verify(f,sent,true).getStatusCode().is5xxServerError()).isTrue();}finally{db.execute("DROP TRIGGER test_fail_identity ON audit_log");db.execute("DROP FUNCTION fail_identity_audit()");}
  assertThat(count("loyalty_account",f)).isZero();assertThat(count("session_loyalty_nomination",f)).isZero();assertThat(call(f,sent.cookie(),HttpMethod.GET,"",null).getBody().get("linked")).isEqualTo(false);assertThat(verify(f,sent,false).getStatusCode().value()).isEqualTo(400);assertThat(audits(f,"LOYALTY_IDENTITY_LINKED")).isZero();
 }

 @Test void phoneEnumerationAndSensitiveLoggingArePrevented(CapturedOutput logs){
  int offset=logs.getAll().length();var f=fixture();String existing="+15550000101",fresh="+15550000102";UUID account=UUID.randomUUID();db.update("INSERT INTO loyalty_account(id,restaurant_id,normalized_phone) VALUES (?,?,?)",account,f.guest().restaurantId(),existing);
  var old=send(f,null,existing,false);var next=send(f,null,fresh,false);assertThat(count("loyalty_account",f)).isEqualTo(1);String known=link(f,old,false);String added=link(f,next,false);var a=call(f,known,HttpMethod.GET,"",null);var b=call(f,added,HttpMethod.GET,"",null);assertThat(a.getBody().keySet()).isEqualTo(b.getBody().keySet());assertThat(a.getBody().get("accountId")).isEqualTo(account.toString());assertThat(a.getBody().toString()).doesNotContain(existing,fresh,old.code(),next.code());assertThat(b.getBody().toString()).doesNotContain(existing,fresh,old.code(),next.code());assertThat(logs.getAll().substring(offset)).doesNotContain(existing,fresh,old.code(),next.code());
 }

 @Test void signedDeviceCookiesAreHardenedAndUntrustedOriginsCannotAct(){
  var f=fixture();var production=new LoyaltyDeviceTokens(OTP_SECRET,SESSION_SECRET,new org.springframework.mock.env.MockEnvironment());var claims=new LoyaltyDeviceTokens.Claims(UUID.randomUUID(),f.guest().restaurantId(),f.guest().sessionId(),0);String token=production.issue(claims,Instant.now().plusSeconds(300));String hardened=production.cookie(f.guest(),token,Instant.now().plusSeconds(300)).toString();assertThat(hardened).startsWith("__Host-").contains("Secure","HttpOnly","SameSite=Strict","Path=/").doesNotContain("Domain=");assertThat(production.parse(f.guest(),token)).isEqualTo(claims);assertThatThrownBy(()->production.parse(f.guest(),"tampered"+token)).isInstanceOf(AppException.class);
  var h=headers(f,null);h.setOrigin("https://untrusted.example");assertThat(http.exchange("/api/session/loyalty/otp/send",HttpMethod.POST,new HttpEntity<>(Map.of("phone","+15550000101","optIn",true),h),String.class).getStatusCode().value()).isEqualTo(403);assertThat(deliveries.get()).isZero();
 }
}
