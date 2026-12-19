package com.infinitycorp.resto;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.sessions.service.*;
import com.infinitycorp.resto.realtime.SocketAuth;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.*;
import java.util.*;
import static org.assertj.core.api.Assertions.*;
@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev") @Testcontainers
class SessionSecurityIT {
 @Container @ServiceConnection static final PostgreSQLContainer<?> PG=new PostgreSQLContainer<>("postgres:16");
 @Container static final GenericContainer<?> REDIS=new GenericContainer<>("redis:7").withExposedPorts(6379);
 @DynamicPropertySource static void properties(DynamicPropertyRegistry r){
  r.add("spring.flyway.url",PG::getJdbcUrl);r.add("spring.flyway.user",PG::getUsername);r.add("spring.flyway.password",PG::getPassword);
  r.add("spring.data.redis.host",REDIS::getHost);r.add("spring.data.redis.port",()->REDIS.getMappedPort(6379));r.add("spring.data.redis.password",()->"");
  r.add("app.jwt.secret",()->"lifecycle-test-staff-secret-thirty-two-bytes");r.add("JWT_SESSION_SECRET",()->"lifecycle-test-session-secret-thirty-two-bytes");r.add("OTP_HMAC_SECRET",()->"lifecycle-test-otp-secret-thirty-two-bytes");r.add("MFA_ENCRYPTION_KEY",()->"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
  r.add("app.loyalty.reconciliation-interval-ms",()->3600000);r.add("app.loyalty.expiry-interval-ms",()->3600000);r.add("app.partner.booking.no-show-interval-ms",()->3600000);r.add("app.partner.booking.refund-interval-ms",()->3600000);r.add("app.partner.booking.expiry-interval-ms",()->3600000);
 }

 @Autowired org.springframework.boot.test.web.client.TestRestTemplate http;
 @Autowired JdbcTemplate db;
 @Autowired SessionService sessions;
 @Autowired GuestTokens tokens;
 @Autowired SocketAuth sockets;
 @Test void seatingClosesPreexistingCredentialBoundaryAndRotatesJoinCode(){
  UUID rid=UUID.randomUUID(),uid=UUID.randomUUID(),tid=UUID.randomUUID();String qr=UUID.randomUUID().toString();
  db.update("INSERT INTO restaurant(id,name) VALUES (?,'Security fixture')",rid);
  db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Synthetic owner',?,?,'ACTIVE')",uid,rid,uid+"@example.invalid","+1"+String.format(Locale.ROOT,"%014d",Math.floorMod(uid.getMostSignificantBits(),100000000000000L)));
  db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,1,4,?)",tid,rid,qr);
  var old=sessions.scanOnce(qr,null);var identity=tokens.parse(old.guestToken());String oldCode=sessions.code(identity);
  assertThat(sockets.authenticate(null,old.guestToken())).isNotNull();
  var seated=sessions.seat(new AuthUser(uid,rid,Role.OWNER),tid,2,false);
  var headers=new org.springframework.http.HttpHeaders();headers.set("X-Session-Token",old.guestToken());
  for(String path:List.of("/api/session","/api/session/orders","/api/session/bill","/api/session/cart"))assertThat(http.exchange(path,org.springframework.http.HttpMethod.GET,new org.springframework.http.HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(401);
  assertThat(seated.id()).isNotEqualTo(identity.sessionId());assertThat(sessions.open(identity)).isFalse();
  assertThatThrownBy(()->sockets.authenticate(null,old.guestToken())).isInstanceOf(org.springframework.messaging.MessagingException.class);
  assertThatThrownBy(()->sessions.join(qr,oldCode)).isInstanceOf(AppException.class);
  assertThat(sessions.scanOnce(qr,old.guestToken()).outcome()).isEqualTo("JOIN_CODE_REQUIRED");
  var current=new GuestSession(seated.id(),tid,rid);String newCode=sessions.code(current);
  var joined=sessions.join(qr,newCode);assertThat(sessions.open(tokens.parse(joined.guestToken()))).isTrue();
  assertThat(sockets.authenticate(null,joined.guestToken())).isNotNull();
  headers.set("X-Session-Token",joined.guestToken());assertThat(http.exchange("/api/session",org.springframework.http.HttpMethod.GET,new org.springframework.http.HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(200);
  assertThat(db.queryForObject("SELECT count(*) FROM table_session WHERE restaurant_id=?",Long.class,rid)).isEqualTo(2);
 }

 @Autowired com.infinitycorp.resto.billing.service.TableReleasePayments release;
 @Autowired org.springframework.transaction.PlatformTransactionManager manager;
 @Test void unresolvedPaymentsCannotBeReleasedEvenForPaidCleaning(){
  UUID rid=UUID.randomUUID(),tid=UUID.randomUUID(),sid=UUID.randomUUID(),bid=UUID.randomUUID(),pid=UUID.randomUUID();
  db.update("INSERT INTO restaurant(id,name) VALUES (?,'Release fixture')",rid);
  db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,1,4,?)",tid,rid,UUID.randomUUID().toString());
  db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source,join_code) VALUES (?,?,?,'OCCUPIED','QR','ABCDEF')",sid,rid,tid);
  db.update("INSERT INTO bill(id,restaurant_id,session_id) VALUES (?,?,?)",bid,rid,sid);
  db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status) VALUES (?,?,?,'ONLINE',100,'PENDING')",pid,rid,bid);
  var tx=new org.springframework.transaction.support.TransactionTemplate(manager);
  assertThatThrownBy(()->tx.executeWithoutResult(x->release.requireReconciled(rid,bid,true))).isInstanceOf(AppException.class);
  db.update("UPDATE payment SET status='FAILED',captured_unallocated=true WHERE id=?",pid);
  assertThatThrownBy(()->tx.executeWithoutResult(x->release.requireReconciled(rid,bid,true))).isInstanceOf(AppException.class);
  db.update("UPDATE payment SET captured_unallocated=false WHERE id=?",pid);
  tx.executeWithoutResult(x->release.requireReconciled(rid,bid,false));
  tx.executeWithoutResult(x->release.requireReconciled(UUID.randomUUID(),bid,false));
 }
}
