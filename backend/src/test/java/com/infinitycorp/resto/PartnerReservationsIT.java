package com.infinitycorp.resto;
import com.infinitycorp.resto.partner.*;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.AuthService;
import org.junit.jupiter.api.*;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.springframework.http.*;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;
@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev") @Testcontainers @ExtendWith(OutputCaptureExtension.class)
class PartnerReservationsIT {
 @org.springframework.test.context.bean.override.mockito.MockitoBean com.infinitycorp.resto.billing.gateway.PaymentGateway depositGateway;
 @Autowired ReservationDepositCheckout depositCheckout;
 @Autowired ReservationLifecycle lifecycle;
 @Autowired ReservationLifecyclePolicy lifecyclePolicy;
 @Autowired ReservationDepositSettlement settlement;
 @Autowired ReservationRefunds reservationRefunds;
 @Autowired com.infinitycorp.resto.sessions.service.SessionService diningSessions;
 @Autowired com.infinitycorp.resto.tables.service.TableService diningTables;
 @Autowired com.infinitycorp.resto.billing.service.BillingService reservationBilling;
 @Autowired com.infinitycorp.resto.orders.service.OrderService reservationOrders;
 @Autowired com.infinitycorp.resto.menu.service.MenuService reservationMenu;
 @Autowired com.infinitycorp.resto.billing.service.GatewayCaptures captures;
 @Container @ServiceConnection static final PostgreSQLContainer<?> PG=new PostgreSQLContainer<>("postgres:16");
 @Container static final GenericContainer<?> REDIS=new GenericContainer<>("redis:7").withExposedPorts(6379);
 @DynamicPropertySource static void props(DynamicPropertyRegistry r){r.add("spring.flyway.url",PG::getJdbcUrl);r.add("spring.flyway.user",PG::getUsername);r.add("spring.flyway.password",PG::getPassword);r.add("spring.data.redis.host",REDIS::getHost);r.add("spring.data.redis.port",()->REDIS.getMappedPort(6379));r.add("spring.data.redis.password",()->"");r.add("app.jwt.secret",()->"partner-test-staff-secret-thirty-two-bytes");r.add("JWT_SESSION_SECRET",()->"partner-test-session-secret-thirty-two-bytes");r.add("OTP_HMAC_SECRET",()->"partner-test-otp-secret-thirty-two-bytes");r.add("MFA_ENCRYPTION_KEY",()->"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");r.add("app.partner.booking.expiry-batch-size",()->2);r.add("app.partner.booking.expiry-interval-ms",()->3600000);r.add("app.partner.booking.no-show-interval-ms",()->3600000);r.add("app.partner.booking.no-show-batch-size",()->2);r.add("app.partner.booking.refund-interval-ms",()->3600000);r.add("app.partner.rate.key-limit",()->8);r.add("app.partner.rate.invalid-ip-limit",()->3);r.add("app.partner.rate.window-seconds",()->3);}
 @Autowired ReservationDepositPolicy depositPolicy;
 @Autowired ReservationHoldExpiry expiry;
 @Autowired JdbcTemplate db;@Autowired PartnerKeys keys;@Autowired Reservations bookings;@Autowired TestRestTemplate http;@Autowired AuthService auth;
 @Autowired org.springframework.security.crypto.password.PasswordEncoder passwords;
 @Autowired org.springframework.data.redis.core.StringRedisTemplate redis;
 @Autowired org.springframework.transaction.PlatformTransactionManager manager;
 @BeforeEach void clearLimits(){var found=redis.keys("auth-limit:*");if(found!=null&&!found.isEmpty())redis.delete(found);}
 record Fixture(AuthUser owner,UUID small,UUID large,PartnerKeys.Issued key,PartnerPrincipal partner){}
 Fixture fixture(){UUID rid=UUID.randomUUID(),uid=UUID.randomUUID(),small=UUID.randomUUID(),large=UUID.randomUUID();db.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Partner restaurant");db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,password_hash,status) VALUES (?,?,'OWNER','Test owner',?,?,?,'ACTIVE')",uid,rid,uid+"@example.invalid","+"+Long.toString(Math.abs(uid.getMostSignificantBits())).substring(0,14),passwords.encode("Partner-test-Password-123!"));for(var t:List.of(small,large))db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,?,?,?)",t,rid,t.equals(small)?1:2,t.equals(small)?2:4,UUID.randomUUID().toString());var owner=new AuthUser(uid,rid,Role.OWNER);var key=keys.create(owner,"External booking",PartnerKeys.SCOPES);return new Fixture(owner,small,large,key,keys.authenticate(key.secret()));}
 Reservations.Window window(){return bookings.range(OffsetDateTime.now(ZoneOffset.UTC).plusDays(2).withNano(0),null,60);}
 Reservations.Hold hold(Fixture f,Reservations.Window w,UUID table){return bookings.hold(f.partner(),w,2,"Synthetic guest","+919123456789",table);}
 ResponseEntity<String> request(HttpMethod method,String path,String key,Object body){HttpHeaders headers=new HttpHeaders();headers.setContentType(MediaType.APPLICATION_JSON);if(key!=null)headers.set("X-Partner-Key",key);return http.exchange(path,method,new HttpEntity<>(body,headers),String.class);}
 String available(Reservations.Window w){return "/api/partner/availability?startAt="+w.startAt()+"&endAt="+w.endAt()+"&partySize=2";}
 Map<String,Object> body(Reservations.Window w){return Map.of("guestName","Synthetic guest","guestPhone","+919123456789","partySize",2,"startAt",w.startAt().toString(),"durationMinutes",60);}
 @Test void keyLifecycleHashesAuditAndAdminBoundary(CapturedOutput logs){var f=fixture();assertThat(keys.authenticate(f.key().secret()).restaurantId()).isEqualTo(f.owner().restaurantId());String storedRow=db.queryForObject("SELECT row_to_json(k)::text FROM partner_key k WHERE id=?",String.class,f.key().id());assertThat(storedRow).doesNotContain(f.key().secret().substring(36));String persisted=db.queryForObject("SELECT secret_hash FROM partner_key WHERE id=?",String.class,f.key().id());assertThat(persisted).hasSize(64).doesNotContain(f.key().secret());assertThat(keys.list(f.owner()).toString()).doesNotContain(persisted,f.key().secret());assertThat(f.key().toString()).doesNotContain(f.key().secret());
  assertThatThrownBy(()->keys.authenticate(f.key().prefix()+"."+"a".repeat(43))).isInstanceOf(AppException.class);var rotated=keys.rotate(f.owner(),f.key().id());assertThatThrownBy(()->keys.authenticate(f.key().secret())).isInstanceOf(AppException.class);keys.authenticate(rotated.secret());keys.revoke(f.owner(),rotated.id());assertThatThrownBy(()->keys.authenticate(rotated.secret())).isInstanceOf(AppException.class);assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=? AND action LIKE 'PARTNER_KEY_%'",Long.class,f.owner().restaurantId())).isEqualTo(3);
  var invalidScopes=new HashSet<String>();invalidScopes.add(null);assertThatThrownBy(()->keys.create(f.owner(),"Invalid scopes",invalidScopes)).isInstanceOf(AppException.class);
  assertThatThrownBy(()->keys.create(new AuthUser(f.owner().userId(),f.owner().restaurantId(),Role.WAITER),"Forbidden",PartnerKeys.SCOPES)).isInstanceOf(AppException.class);
  assertThat(http.postForEntity("/api/admin/partner-keys",Map.of("label","No auth","scopes",PartnerKeys.SCOPES),String.class).getStatusCode().value()).isEqualTo(401);
  var tx=new org.springframework.transaction.support.TransactionTemplate(manager);long before=db.queryForObject("SELECT count(*) FROM partner_key",Long.class);assertThatThrownBy(()->tx.execute(status->{keys.create(f.owner(),"Rollback",PartnerKeys.SCOPES);throw new IllegalStateException();})).isInstanceOf(IllegalStateException.class);assertThat(db.queryForObject("SELECT count(*) FROM partner_key",Long.class)).isEqualTo(before);assertThat(logs.getAll()).doesNotContain(f.key().secret(),rotated.secret(),f.key().secret().substring(36),rotated.secret().substring(36));
 }
 @Test void tenantHttpCredentialsScopesAndForgedIds(){var a=fixture();var b=fixture();var w=window();var response=request(HttpMethod.GET,available(w)+"&restaurantId="+b.owner().restaurantId(),a.key().secret(),null);assertThat(response.getStatusCode().value()).isEqualTo(200);assertThat(response.getBody()).contains(a.small().toString()).doesNotContain(b.small().toString());
  var forged=new HashMap<>(body(w));forged.put("restaurantId",b.owner().restaurantId());response=request(HttpMethod.POST,"/api/partner/reservations",a.key().secret(),forged);assertThat(response.getStatusCode().value()).isEqualTo(201);assertThat(db.queryForObject("SELECT restaurant_id FROM reservation WHERE partner_key_id=?",UUID.class,a.key().id())).isEqualTo(a.owner().restaurantId());
  forged.put("tableId",b.small());assertThat(request(HttpMethod.POST,"/api/partner/reservations",a.key().secret(),forged).getStatusCode().value()).isEqualTo(404);
  assertThat(request(HttpMethod.GET,available(w),null,null).getStatusCode().value()).isEqualTo(401);String jwt=auth.login(a.owner().userId()+"@example.invalid","Partner-test-Password-123!").accessToken();HttpHeaders headers=new HttpHeaders();headers.setBearerAuth(jwt);assertThat(http.exchange(available(w),HttpMethod.GET,new HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(401);
  var read=keys.create(a.owner(),"Read only",Set.of("AVAILABILITY_READ"));assertThat(request(HttpMethod.POST,"/api/partner/reservations",read.secret(),body(w)).getStatusCode().value()).isEqualTo(403);
  assertThatThrownBy(()->keys.rotate(a.owner(),b.key().id())).isInstanceOf(AppException.class);
 }
 @Test void ownerHttpKeyManagementAndValidation(){var f=fixture();String jwt=auth.login(f.owner().userId()+"@example.invalid","Partner-test-Password-123!").accessToken();HttpHeaders headers=new HttpHeaders();headers.setBearerAuth(jwt);headers.setContentType(MediaType.APPLICATION_JSON);
  var issued=http.exchange("/api/admin/partner-keys",HttpMethod.POST,new HttpEntity<>(Map.of("label","HTTP integration","scopes",PartnerKeys.SCOPES),headers),Map.class);assertThat(issued.getStatusCode().value()).isEqualTo(201);assertThat(issued.getHeaders().getCacheControl()).contains("no-store");String secret=issued.getBody().get("secret").toString();String id=issued.getBody().get("id").toString();
  var listing=http.exchange("/api/admin/partner-keys",HttpMethod.GET,new HttpEntity<>(headers),String.class);assertThat(listing.getStatusCode().value()).isEqualTo(200);assertThat(listing.getBody()).doesNotContain(secret,"secret_hash").contains("AVAILABILITY_READ");
  var rotated=http.exchange("/api/admin/partner-keys/"+id+"/rotate",HttpMethod.POST,new HttpEntity<>(headers),Map.class);assertThat(rotated.getStatusCode().value()).isEqualTo(200);assertThat(request(HttpMethod.GET,available(window()),secret,null).getStatusCode().value()).isEqualTo(401);String replacement=rotated.getBody().get("secret").toString();assertThat(request(HttpMethod.GET,available(window()),replacement,null).getStatusCode().value()).isEqualTo(200);
  assertThat(http.exchange("/api/admin/partner-keys/"+id,HttpMethod.DELETE,new HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(204);assertThat(request(HttpMethod.GET,available(window()),replacement,null).getStatusCode().value()).isEqualTo(401);
  var invalid=new HashMap<>(body(window()));invalid.put("partySize",0);assertThat(request(HttpMethod.POST,"/api/partner/reservations",f.key().secret(),invalid).getBody()).contains("INVALID_PARTY_SIZE");invalid.put("partySize",2.5);assertThat(request(HttpMethod.POST,"/api/partner/reservations",f.key().secret(),invalid).getStatusCode().value()).isEqualTo(400);invalid.put("partySize",2);invalid.put("startAt",Instant.now().minusSeconds(60).toString());assertThat(request(HttpMethod.POST,"/api/partner/reservations",f.key().secret(),invalid).getBody()).contains("INVALID_BOOKING_RANGE");invalid.put("startAt","2027-01-01T12:00:00");assertThat(request(HttpMethod.POST,"/api/partner/reservations",f.key().secret(),invalid).getStatusCode().value()).isEqualTo(400);
 }
 @Test void rangesAdjacentExpiryAndTenantDatabaseConstraints(){var f=fixture();var w=window();var first=hold(f,w,null);assertThat(first.tableId()).isEqualTo(f.small());assertThatThrownBy(()->db.update("INSERT INTO reservation(restaurant_id,partner_key_id,table_id,guest_name,guest_phone,party_size,during,hold_expires_at) SELECT restaurant_id,partner_key_id,table_id,guest_name,guest_phone,party_size,during,hold_expires_at FROM reservation WHERE id=?",first.id())).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);assertThatThrownBy(()->hold(f,w,f.small())).isInstanceOf(AppException.class).hasMessageContaining("No suitable table");var adjacent=new Reservations.Window(w.endAt(),w.endAt().plusSeconds(3600));assertThat(hold(f,adjacent,f.small()).id()).isNotEqualTo(first.id());
  assertThatThrownBy(()->bookings.hold(f.partner(),w,3,"Guest","+919123456789",f.small())).isInstanceOf(AppException.class);assertThatThrownBy(()->bookings.availability(f.partner(),w,0)).isInstanceOf(AppException.class);assertThatThrownBy(()->bookings.range(OffsetDateTime.now().plusDays(1),OffsetDateTime.now(),null)).isInstanceOf(AppException.class);
  db.update("UPDATE reservation SET hold_expires_at=now()-interval '1 second' WHERE id=?",first.id());assertThat(bookings.availability(f.partner(),w,2)).extracting(Reservations.Available::tableId).contains(f.small());assertThat(db.queryForObject("SELECT status FROM reservation WHERE id=?",String.class,first.id())).isEqualTo("EXPIRED");assertThat(hold(f,w,f.small()).status()).isEqualTo("HELD");
  var other=fixture();assertThatThrownBy(()->db.update("UPDATE reservation SET table_id=? WHERE id=?",other.small(),first.id())).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);assertThatThrownBy(()->db.update("UPDATE reservation SET during='empty'::tstzrange WHERE id=?",first.id())).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
  assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=? AND action='RESERVATION_HOLD_EXPIRED'",Long.class,f.owner().restaurantId())).isEqualTo(1);
 }
 @Test void concurrentHoldsCommitOnlyNonOverlappingTables()throws Exception{var f=fixture();var w=window();var ready=new CountDownLatch(4);var start=new CountDownLatch(1);var pool=Executors.newFixedThreadPool(4);try{var jobs=new ArrayList<Future<String>>();for(int i=0;i<4;i++)jobs.add(pool.submit(()->{ready.countDown();start.await();try{return hold(f,w,null).tableId().toString();}catch(AppException e){return e.code();}}));assertThat(ready.await(5,TimeUnit.SECONDS)).isTrue();start.countDown();var results=new ArrayList<String>();for(var j:jobs)results.add(j.get(20,TimeUnit.SECONDS));assertThat(results.stream().filter(x->x.equals("NO_TABLE")).count()).isEqualTo(2);assertThat(results.stream().filter(x->!x.equals("NO_TABLE")).distinct().count()).isEqualTo(2);
  assertThat(db.queryForObject("SELECT count(*) FROM reservation a JOIN reservation b ON a.id<b.id AND a.restaurant_id=b.restaurant_id AND a.table_id=b.table_id AND a.during && b.during WHERE a.restaurant_id=? AND a.status='HELD' AND b.status='HELD'",Long.class,f.owner().restaurantId())).isZero();
 }finally{pool.shutdownNow();}}
 @Test void redisKeyAndInvalidIpLimitsRecover(){var f=fixture();var path=available(window());for(int i=0;i<8;i++)assertThat(request(HttpMethod.GET,path,f.key().secret(),null).getStatusCode().value()).isEqualTo(200);assertThat(request(HttpMethod.GET,path,f.key().secret(),null).getStatusCode().value()).isEqualTo(429);
  org.awaitility.Awaitility.await().atMost(Duration.ofSeconds(6)).untilAsserted(()->assertThat(request(HttpMethod.GET,path,f.key().secret(),null).getStatusCode().value()).isEqualTo(200));for(int i=0;i<3;i++)assertThat(request(HttpMethod.GET,path,"malformed",null).getStatusCode().value()).isEqualTo(401);var denied=request(HttpMethod.GET,path,"malformed",null);assertThat(denied.getStatusCode().value()).isEqualTo(429);assertThat(denied.getBody()).contains("RATE_LIMITED").doesNotContain("SQLException","secret_hash");org.awaitility.Awaitility.await().atMost(Duration.ofSeconds(6)).untilAsserted(()->assertThat(request(HttpMethod.GET,path,"malformed",null).getStatusCode().value()).isEqualTo(401));
 }
 @Test void runtimeRoleCanHoldAndAuditAndFailureRollsBack(){var f=fixture();var w=window();var tx=new org.springframework.transaction.support.TransactionTemplate(manager);tx.execute(status->{db.execute("SET LOCAL ROLE resto_runtime");var id=keys.create(f.owner(),"Runtime write",PartnerKeys.SCOPES).id();assertThat(id).isNotNull();return null;});
  // A database audit failure must roll back the reservation insert, never return a successful hold.
  db.execute("CREATE FUNCTION fail_hold_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='RESERVATION_HELD' THEN RAISE EXCEPTION 'test audit failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_hold BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_hold_audit()");try{assertThatThrownBy(()->hold(f,w,null)).isInstanceOf(org.springframework.dao.DataAccessException.class);assertThat(db.queryForObject("SELECT count(*) FROM reservation WHERE restaurant_id=?",Long.class,f.owner().restaurantId())).isZero();}finally{db.execute("DROP TRIGGER test_fail_hold ON audit_log");db.execute("DROP FUNCTION fail_hold_audit()");}
 }
 UUID expiryHold(Fixture f,String state,boolean due,int slot){
  UUID id=UUID.randomUUID();Instant start=Instant.now().plus(Duration.ofDays(10)).plusSeconds(slot*7200L);
  db.update("INSERT INTO reservation(id,restaurant_id,partner_key_id,table_id,guest_name,guest_phone,party_size,during,status,hold_expires_at) VALUES (?,?,?,?,?,?,2,tstzrange(?,?,'[)'),?,?)",id,f.owner().restaurantId(),f.key().id(),f.small(),"Expiry synthetic guest","+919123456789",java.sql.Timestamp.from(start),java.sql.Timestamp.from(start.plusSeconds(3600)),state,java.sql.Timestamp.from(Instant.now().plusSeconds(due?-60:3600)));
  return id;
 }
 String reservationStatus(UUID id){return db.queryForObject("SELECT status FROM reservation WHERE id=?",String.class,id);}
 long expiryAudits(Fixture f){return db.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=? AND action='RESERVATION_HOLD_EXPIRED'",Long.class,f.owner().restaurantId());}
 @Test void expiryBatchesOnlyDueHeldRowsAndIsIdempotent(){
  var f=fixture();var due=List.of(expiryHold(f,"HELD",true,0),expiryHold(f,"HELD",true,1),expiryHold(f,"HELD",true,2));
  UUID future=expiryHold(f,"HELD",false,3),confirmed=expiryHold(f,"CONFIRMED",true,4),arrived=expiryHold(f,"ARRIVED",true,5),cancelled=expiryHold(f,"CANCELLED",true,6);
  assertThat(expiry.expireBatch()).isEqualTo(2);assertThat(expiryAudits(f)).isEqualTo(2);
  assertThat(expiry.expireBatch()).isEqualTo(1);assertThat(expiry.expireBatch()).isZero();assertThat(expiryAudits(f)).isEqualTo(3);
  for(UUID id:due)assertThat(reservationStatus(id)).isEqualTo("EXPIRED");
  assertThat(reservationStatus(future)).isEqualTo("HELD");assertThat(reservationStatus(confirmed)).isEqualTo("CONFIRMED");assertThat(reservationStatus(arrived)).isEqualTo("ARRIVED");assertThat(reservationStatus(cancelled)).isEqualTo("CANCELLED");
  assertThat(db.queryForObject("SELECT string_agg(coalesce(details::text,''),'') FROM audit_log WHERE restaurant_id=? AND action='RESERVATION_HOLD_EXPIRED'",String.class,f.owner().restaurantId())).doesNotContain("919123456789","Expiry synthetic guest");
 }
 @Test void concurrentExpiryWorkersDoNotDuplicateTransitionsOrAudit()throws Exception{
  var f=fixture();for(int i=0;i<4;i++)expiryHold(f,"HELD",true,i);
  var ready=new CountDownLatch(2);var start=new CountDownLatch(1);var pool=Executors.newFixedThreadPool(2);
  try{var jobs=new ArrayList<Future<Integer>>();for(int i=0;i<2;i++)jobs.add(pool.submit(()->{ready.countDown();start.await();return expiry.expireBatch();}));assertThat(ready.await(5,TimeUnit.SECONDS)).isTrue();start.countDown();int total=0;for(var job:jobs)total+=job.get(10,TimeUnit.SECONDS);assertThat(total).isEqualTo(4);assertThat(expiryAudits(f)).isEqualTo(4);
   assertThat(db.queryForObject("SELECT count(*) FROM (SELECT entity_id FROM audit_log WHERE restaurant_id=? AND action='RESERVATION_HOLD_EXPIRED' GROUP BY entity_id HAVING count(*)>1) duplicates",Long.class,f.owner().restaurantId())).isZero();
  }finally{pool.shutdownNow();}
 }
 @Test void expirySkipsRowsLockedByAnotherTransaction()throws Exception{
  var f=fixture();UUID locked=expiryHold(f,"HELD",true,0),other=expiryHold(f,"HELD",true,1);
  try(var connection=java.sql.DriverManager.getConnection(PG.getJdbcUrl(),PG.getUsername(),PG.getPassword())){connection.setAutoCommit(false);try(var statement=connection.prepareStatement("SELECT id FROM reservation WHERE id=? FOR UPDATE")){statement.setObject(1,locked);statement.executeQuery().close();}
   var pool=Executors.newSingleThreadExecutor();try{assertThat(pool.submit(()->expiry.expireBatch()).get(5,TimeUnit.SECONDS)).isEqualTo(1);}finally{pool.shutdownNow();}
   assertThat(reservationStatus(locked)).isEqualTo("HELD");assertThat(reservationStatus(other)).isEqualTo("EXPIRED");connection.rollback();
  }
  assertThat(expiry.expireBatch()).isEqualTo(1);assertThat(expiryAudits(f)).isEqualTo(2);
 }
 @Test void synchronousAndScheduledExpiryRaceSafely()throws Exception{
  var f=fixture();for(int i=0;i<4;i++)expiryHold(f,"HELD",true,i);var start=new CountDownLatch(1);var pool=Executors.newFixedThreadPool(2);
  try{var job=pool.submit(()->{start.await();return expiry.expireBatch();});var synchronous=pool.submit(()->{start.await();return bookings.availability(f.partner(),window(),2);});start.countDown();job.get(10,TimeUnit.SECONDS);synchronous.get(10,TimeUnit.SECONDS);
   assertThat(db.queryForObject("SELECT count(*) FROM reservation WHERE restaurant_id=? AND status='EXPIRED'",Long.class,f.owner().restaurantId())).isEqualTo(4);assertThat(expiryAudits(f)).isEqualTo(4);assertThat(expiry.expireBatch()).isZero();
  }finally{pool.shutdownNow();}
 }
 @Test void expiryAuditDatabaseFailureRollsBackWholeBatch(){
  var f=fixture();UUID first=expiryHold(f,"HELD",true,0),second=expiryHold(f,"HELD",true,1);
  db.execute("CREATE FUNCTION fail_expiry_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='RESERVATION_HOLD_EXPIRED' THEN RAISE EXCEPTION 'test expiry audit failure'; END IF; RETURN NEW; END $$");
  db.execute("CREATE TRIGGER test_fail_expiry BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_expiry_audit()");
  try{assertThatThrownBy(()->expiry.expireBatch()).isInstanceOf(org.springframework.dao.DataAccessException.class);assertThat(reservationStatus(first)).isEqualTo("HELD");assertThat(reservationStatus(second)).isEqualTo("HELD");assertThat(expiryAudits(f)).isZero();}
  finally{db.execute("DROP TRIGGER test_fail_expiry ON audit_log");db.execute("DROP FUNCTION fail_expiry_audit()");}
  assertThat(expiry.expireBatch()).isEqualTo(2);assertThat(expiryAudits(f)).isEqualTo(2);
 }

 @Test void depositCheckoutStoredAmountIdempotencyAndBillIsolation(){
  var f=fixture();depositPolicy.update(f.owner(),12345);var held=hold(f,window(),f.small());
  long payments=db.queryForObject("SELECT count(*) FROM payment",Long.class),sessions=db.queryForObject("SELECT count(*) FROM table_session",Long.class);
  org.mockito.Mockito.when(depositGateway.create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.anyLong())).thenAnswer(call->new com.infinitycorp.resto.billing.gateway.PaymentGateway.Order("order_"+call.getArgument(0),"fake","public_test",call.getArgument(1),"INR"));
  var first=depositCheckout.start(f.partner(),held.id(),"checkout-1");var retry=depositCheckout.start(f.partner(),held.id(),"checkout-1");assertThat(retry).isEqualTo(first);assertThat(first.amountPaise()).isEqualTo(12345);
  org.mockito.Mockito.verify(depositGateway,org.mockito.Mockito.times(1)).create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(12345L));
  assertThat(reservationStatus(held.id())).isEqualTo("HELD");assertThat(db.queryForObject("SELECT hold_expires_at FROM reservation WHERE id=?",java.sql.Timestamp.class,held.id()).toInstant()).isEqualTo(held.holdExpiresAt());
  assertThat(db.queryForObject("SELECT status FROM reservation_deposit_payment WHERE id=?",String.class,first.paymentId())).isEqualTo("PENDING");
  assertThat(db.queryForObject("SELECT count(*) FROM payment",Long.class)).isEqualTo(payments);assertThat(db.queryForObject("SELECT count(*) FROM table_session",Long.class)).isEqualTo(sessions);
  assertThatThrownBy(()->depositCheckout.start(f.partner(),held.id(),"different-key")).isInstanceOf(AppException.class);
  var second=hold(f,window(),f.large());assertThatThrownBy(()->depositCheckout.start(f.partner(),second.id(),"checkout-1")).isInstanceOf(AppException.class);
 }
 @Test void depositCheckoutHttpSecurityAndForgedBody(){
  var f=fixture();var other=fixture();depositPolicy.update(f.owner(),700);var held=hold(f,window(),f.small());String path="/api/partner/reservations/"+held.id()+"/deposit-checkout";
  assertThat(request(HttpMethod.POST,path,null,null).getStatusCode().value()).isEqualTo(401);
  HttpHeaders headers=new HttpHeaders();headers.set("X-Partner-Key",other.key().secret());headers.set("Idempotency-Key","http-checkout");assertThat(http.exchange(path,HttpMethod.POST,new HttpEntity<>(null,headers),String.class).getStatusCode().value()).isEqualTo(404);
  headers.set("X-Partner-Key",f.key().secret());headers.setContentType(MediaType.APPLICATION_JSON);
  for(var forged:List.of(Map.of("amountPaise",1),Map.of("merchantId","forged")))assertThat(http.exchange(path,HttpMethod.POST,new HttpEntity<>(forged,headers),String.class).getStatusCode().value()).isEqualTo(400);
  headers.remove("Idempotency-Key");assertThat(http.exchange(path,HttpMethod.POST,new HttpEntity<>(null,headers),String.class).getStatusCode().value()).isEqualTo(400);
  headers.set("Idempotency-Key","http-checkout");org.mockito.Mockito.when(depositGateway.create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(700L))).thenAnswer(call->new com.infinitycorp.resto.billing.gateway.PaymentGateway.Order("order_http","fake","public_test",700,"INR"));
  var success=http.exchange(path,HttpMethod.POST,new HttpEntity<>(null,headers),String.class);assertThat(success.getStatusCode().value()).isEqualTo(200);assertThat(success.getHeaders().getCacheControl()).contains("no-store");assertThat(success.getBody()).contains("\"amountPaise\":700","order_http");
  var readOnly=keys.create(f.owner(),"No checkout",Set.of("AVAILABILITY_READ"));headers.set("X-Partner-Key",readOnly.secret());assertThat(http.exchange(path,HttpMethod.POST,new HttpEntity<>(null,headers),String.class).getStatusCode().value()).isEqualTo(403);
 }
 @Test void depositCheckoutRejectsUnpayableHoldsAndPaidAttempts(){
  var f=fixture();var held=hold(f,window(),f.small());assertThatThrownBy(()->depositCheckout.start(f.partner(),held.id(),"zero")).isInstanceOf(AppException.class);
  depositPolicy.update(f.owner(),500);var payable=hold(f,window(),f.large());db.update("UPDATE reservation SET hold_expires_at=now()-interval '1 second' WHERE id=?",payable.id());assertThatThrownBy(()->depositCheckout.start(f.partner(),payable.id(),"expired")).isInstanceOf(AppException.class);
  db.update("UPDATE reservation SET hold_expires_at=now()+interval '10 minutes',status='CONFIRMED' WHERE id=?",payable.id());assertThatThrownBy(()->depositCheckout.start(f.partner(),payable.id(),"confirmed")).isInstanceOf(AppException.class);
  db.update("UPDATE reservation SET status='HELD' WHERE id=?",payable.id());db.update("INSERT INTO reservation_deposit_payment(id,restaurant_id,reservation_id,partner_key_id,idempotency_key,amount_paise,status,provider,gateway_order_id,public_key) VALUES (?,?,?,?,?,500,'SUCCEEDED','fake','paid_order','public_test')",UUID.randomUUID(),f.owner().restaurantId(),payable.id(),f.key().id(),"paid");
  assertThatThrownBy(()->depositCheckout.start(f.partner(),payable.id(),"paid")).isInstanceOf(AppException.class);org.mockito.Mockito.verifyNoInteractions(depositGateway);
 }
 @Test void depositCheckoutConcurrentRequestsAndProviderFailureAreSafe()throws Exception{
  var f=fixture();depositPolicy.update(f.owner(),600);var held=hold(f,window(),f.small());var entered=new CountDownLatch(1);var release=new CountDownLatch(1);
  org.mockito.Mockito.when(depositGateway.create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(600L))).thenAnswer(call->{entered.countDown();if(!release.await(10,TimeUnit.SECONDS))throw new IllegalStateException("timeout");return new com.infinitycorp.resto.billing.gateway.PaymentGateway.Order("order_concurrent","fake","public_test",600,"INR");});
  try(var pool=Executors.newFixedThreadPool(2)){var first=pool.submit(()->depositCheckout.start(f.partner(),held.id(),"concurrent"));try{assertThat(entered.await(10,TimeUnit.SECONDS)).isTrue();var second=pool.submit(()->depositCheckout.start(f.partner(),held.id(),"concurrent"));assertThatThrownBy(()->second.get(10,TimeUnit.SECONDS)).hasCauseInstanceOf(AppException.class);}finally{release.countDown();}assertThat(first.get(10,TimeUnit.SECONDS).amountPaise()).isEqualTo(600);}
  assertThat(depositCheckout.start(f.partner(),held.id(),"concurrent").gatewayOrderId()).isEqualTo("order_concurrent");org.mockito.Mockito.verify(depositGateway,org.mockito.Mockito.times(1)).create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(600L));
  var failed=hold(f,window(),f.large());org.mockito.Mockito.when(depositGateway.create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.anyLong())).thenThrow(new IllegalStateException("private provider credentials must not escape"));
  assertThatThrownBy(()->depositCheckout.start(f.partner(),failed.id(),"failure")).isInstanceOf(AppException.class).hasMessage("Deposit checkout could not be safely initiated");assertThatThrownBy(()->depositCheckout.start(f.partner(),failed.id(),"failure")).isInstanceOf(AppException.class);
  assertThat(db.queryForObject("SELECT status FROM reservation_deposit_payment WHERE reservation_id=?",String.class,failed.id())).isEqualTo("UNKNOWN");assertThat(reservationStatus(failed.id())).isEqualTo("HELD");assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE entity_id=? AND action='RESERVATION_DEPOSIT_CHECKOUT_CREATED'",Long.class,failed.id().toString())).isZero();
  org.mockito.Mockito.verify(depositGateway,org.mockito.Mockito.times(2)).create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.anyLong());
 }
 @Test void depositCheckoutAuditFailureAndExpiryDuringProviderCallDoNotConfirm(){
  var f=fixture();depositPolicy.update(f.owner(),800);var held=hold(f,window(),f.small());
  org.mockito.Mockito.when(depositGateway.create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.anyLong())).thenAnswer(call->new com.infinitycorp.resto.billing.gateway.PaymentGateway.Order("order_"+call.getArgument(0),"fake","public_test",800,"INR"));
  db.execute("CREATE FUNCTION fail_checkout_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='RESERVATION_DEPOSIT_CHECKOUT_CREATED' THEN RAISE EXCEPTION 'test audit failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_checkout BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_checkout_audit()");
  try{assertThatThrownBy(()->depositCheckout.start(f.partner(),held.id(),"audit-failure")).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_checkout ON audit_log");db.execute("DROP FUNCTION fail_checkout_audit()");}
  assertThat(db.queryForObject("SELECT status FROM reservation_deposit_payment WHERE reservation_id=?",String.class,held.id())).isEqualTo("INITIATING");assertThatThrownBy(()->depositCheckout.start(f.partner(),held.id(),"audit-failure")).isInstanceOf(AppException.class);assertThat(reservationStatus(held.id())).isEqualTo("HELD");
  var late=hold(f,window(),f.large());org.mockito.Mockito.when(depositGateway.create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.anyLong())).thenAnswer(call->{db.update("UPDATE reservation SET hold_expires_at=now()-interval '1 second' WHERE id=?",late.id());return new com.infinitycorp.resto.billing.gateway.PaymentGateway.Order("order_late","fake","public_test",800,"INR");});
  assertThatThrownBy(()->depositCheckout.start(f.partner(),late.id(),"late")).isInstanceOf(AppException.class);assertThat(db.queryForObject("SELECT status FROM reservation_deposit_payment WHERE reservation_id=?",String.class,late.id())).isEqualTo("PENDING");assertThat(reservationStatus(late.id())).isEqualTo("HELD");
  assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE entity_id=? AND action='RESERVATION_DEPOSIT_CHECKOUT_CREATED'",Long.class,held.id().toString())).isZero();
  // Drain this deliberately due fixture so the global expiry batch tests remain independent.
  bookings.availability(f.partner(),window(),2);
 }
 com.infinitycorp.resto.billing.gateway.ConfiguredGateway signedGateway(){
  var env=new org.springframework.mock.env.MockEnvironment().withProperty("app.payments.provider","dev").withProperty("PAYMENT_WEBHOOK_SECRET","reservation-signature-secret-test-thirty-two-bytes");env.setActiveProfiles("dev");var verifier=new com.infinitycorp.resto.billing.gateway.ConfiguredGateway(env,new com.fasterxml.jackson.databind.ObjectMapper(),db);
  org.mockito.Mockito.when(depositGateway.name()).thenReturn("fake");org.mockito.Mockito.when(depositGateway.verify(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.any())).thenAnswer(c->verifier.verify(c.getArgument(0),c.getArgument(1)));org.mockito.Mockito.when(depositGateway.parse(org.mockito.ArgumentMatchers.any())).thenAnswer(c->verifier.parse(c.getArgument(0)));
  org.mockito.Mockito.when(depositGateway.create(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.anyLong())).thenAnswer(c->new com.infinitycorp.resto.billing.gateway.PaymentGateway.Order("order_"+c.getArgument(0),"fake","public_test",c.getArgument(1),"INR"));return verifier;
 }
 byte[] captured(String order,String reference,long amount,String currency){try{return new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsBytes(Map.of("event","payment.captured","payload",Map.of("payment",Map.of("entity",Map.of("id",reference,"order_id",order,"amount",amount,"currency",currency,"status","captured")))));}catch(Exception e){throw new IllegalStateException(e);}}
 ReservationDepositCheckout.DepositCheckout payable(Fixture f,long amount){depositPolicy.update(f.owner(),amount);var held=hold(f,window(),f.small());return depositCheckout.start(f.partner(),held.id(),UUID.randomUUID().toString());}
 UUID reservationOf(UUID payment){return db.queryForObject("SELECT reservation_id FROM reservation_deposit_payment WHERE id=?",UUID.class,payment);}
 void configure(Fixture f,int cutoff,ReservationLifecyclePolicy.NoShow noShow,ReservationLifecyclePolicy.Excess excess){lifecyclePolicy.update(f.owner(),new ReservationLifecyclePolicy.Policy(cutoff,30,15,noShow,excess));}
 void inArrivalWindow(UUID reservation){db.update("UPDATE reservation SET during=tstzrange(clock_timestamp()-interval '2 minutes',clock_timestamp()+interval '58 minutes','[)') WHERE id=?",reservation);}
 void settle(com.infinitycorp.resto.billing.gateway.ConfiguredGateway verifier,ReservationDepositCheckout.DepositCheckout checkout){var raw=captured(checkout.gatewayOrderId(),"pay_"+checkout.paymentId(),checkout.amountPaise(),"INR");settlement.webhook(raw,verifier.sign(raw));}

 @Test void depositSignedWebhookIdempotencyValidationAndCrossReference(){
  var verifier=signedGateway();var f=fixture();var c=payable(f,2000);var reservation=reservationOf(c.paymentId());var raw=captured(c.gatewayOrderId(),"pay_"+c.paymentId(),2000,"INR");
  assertThatThrownBy(()->settlement.webhook(raw,"0".repeat(64))).isInstanceOf(AppException.class);assertThat(reservationStatus(reservation)).isEqualTo("HELD");
  for(var wrong:List.of(captured(c.gatewayOrderId(),"pay_wrong",1999,"INR"),captured(c.gatewayOrderId(),"pay_wrong",2000,"USD"),captured("unknown_order","pay_wrong",2000,"INR"))){assertThatThrownBy(()->settlement.webhook(wrong,verifier.sign(wrong))).isInstanceOf(AppException.class);}
  settlement.webhook(raw,verifier.sign(raw));settlement.webhook(raw,verifier.sign(raw));assertThat(reservationStatus(reservation)).isEqualTo("CONFIRMED");assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE entity_id=? AND action='RESERVATION_CONFIRMED'",Long.class,reservation.toString())).isEqualTo(1);
  var other=fixture();var second=payable(other,2000);var reused=captured(second.gatewayOrderId(),"pay_"+c.paymentId(),2000,"INR");assertThatThrownBy(()->settlement.webhook(reused,verifier.sign(reused))).isInstanceOf(AppException.class);assertThat(reservationStatus(reservationOf(second.paymentId()))).isEqualTo("HELD");
  var tx=new org.springframework.transaction.support.TransactionTemplate(manager);assertThatThrownBy(()->tx.execute(s->{captures.claim("fake","pay_"+c.paymentId(),other.owner().restaurantId(),"BILL",UUID.randomUUID());return null;})).isInstanceOf(AppException.class);
 }
 @Test void depositLateCaptureExpiryRaceAndSettlementRollback()throws Exception{
  var verifier=signedGateway();var f=fixture();var c=payable(f,3000);var reservation=reservationOf(c.paymentId());db.update("UPDATE reservation SET hold_expires_at=clock_timestamp()-interval '1 second' WHERE id=?",reservation);
  try(var pool=Executors.newFixedThreadPool(2)){var jobs=List.of(pool.submit(()->{expiry.expireBatch();return true;}),pool.submit(()->{settle(verifier,c);return true;}));for(var j:jobs)j.get(10,TimeUnit.SECONDS);}
  assertThat(reservationStatus(reservation)).isEqualTo("EXPIRED");assertThat(db.queryForObject("SELECT status FROM reservation_deposit_payment WHERE id=?",String.class,c.paymentId())).isEqualTo("SUCCEEDED");assertThat(db.queryForObject("SELECT count(*) FROM table_session WHERE reservation_id=?",Long.class,reservation)).isZero();assertThat(db.queryForObject("SELECT deposit_resolution FROM reservation WHERE id=?",String.class,reservation)).isEqualTo("REFUND_REQUIRED");
  var b=fixture();var d=payable(b,1000);db.execute("CREATE FUNCTION fail_settlement_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='RESERVATION_DEPOSIT_CAPTURED' THEN RAISE EXCEPTION 'test audit failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_settlement BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_settlement_audit()");
  try{assertThatThrownBy(()->settle(verifier,d)).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_settlement ON audit_log");db.execute("DROP FUNCTION fail_settlement_audit()");}
  assertThat(reservationStatus(reservationOf(d.paymentId()))).isEqualTo("HELD");assertThat(db.queryForObject("SELECT status FROM reservation_deposit_payment WHERE id=?",String.class,d.paymentId())).isEqualTo("PENDING");settle(verifier,d);assertThat(reservationStatus(reservationOf(d.paymentId()))).isEqualTo("CONFIRMED");
 }
 @Test void cancellationCutoffRefundSuccessFailureAndIdempotency(){
  var verifier=signedGateway();var f=fixture();var c=payable(f,2500);settle(verifier,c);UUID reservation=reservationOf(c.paymentId());assertThatThrownBy(()->lifecycle.cancelStaff(f.owner(),reservation,"Changed plans")).isInstanceOf(AppException.class);assertThat(lifecyclePolicy.read(f.owner()).noShowGraceMinutes()).isEqualTo(15);
  configure(f,60,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REVIEW);assertThatThrownBy(()->lifecycle.cancelStaff(fixture().owner(),reservation,"Cross tenant")).isInstanceOf(AppException.class);
  lifecycle.cancelPartner(f.partner(),reservation,"Changed plans");assertThat(reservationStatus(reservation)).isEqualTo("CANCELLED");assertThatThrownBy(()->lifecycle.cancelPartner(f.partner(),reservation,"Again")).isInstanceOf(AppException.class);
  org.mockito.Mockito.when(depositGateway.refund(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.anyLong(),org.mockito.ArgumentMatchers.any())).thenAnswer(call->{assertThat(org.springframework.transaction.support.TransactionSynchronizationManager.isActualTransactionActive()).isFalse();return new com.infinitycorp.resto.billing.gateway.PaymentGateway.Refund("refund_"+call.getArgument(2),"SUCCEEDED",call.getArgument(1));});
  assertThatThrownBy(()->reservationRefunds.request(f.owner(),reservation,2499,"wrong-amount")).isInstanceOf(AppException.class);var result=reservationRefunds.request(f.owner(),reservation,2500,"refund-once");assertThat(result.get("status")).isEqualTo("SUCCEEDED");reservationRefunds.request(f.owner(),reservation,2500,"refund-once");org.mockito.Mockito.verify(depositGateway,org.mockito.Mockito.times(1)).refund(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(2500L),org.mockito.ArgumentMatchers.any());
  var b=fixture();configure(b,100000,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REVIEW);var d=payable(b,1200);settle(verifier,d);var bid=reservationOf(d.paymentId());lifecycle.cancelStaff(b.owner(),bid,"Late cancellation");assertThat(db.queryForObject("SELECT count(*) FROM reservation_deposit_refund WHERE payment_id=?",Long.class,d.paymentId())).isZero();
  org.mockito.Mockito.when(depositGateway.refund(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(1200L),org.mockito.ArgumentMatchers.any())).thenThrow(new IllegalStateException("private provider failure"));var failed=reservationRefunds.request(b.owner(),bid,1200,"manual-decision");assertThat(failed.get("status")).isEqualTo("UNKNOWN");reservationRefunds.request(b.owner(),bid,1200,"manual-decision");org.mockito.Mockito.verify(depositGateway,org.mockito.Mockito.times(1)).refund(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(1200L),org.mockito.ArgumentMatchers.any());
 }
 @Test void arrivalUsesSessionStateMachineAssignmentsAndOneSession()throws Exception{
  var verifier=signedGateway();var f=fixture();configure(f,60,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REVIEW);var c=payable(f,500);var reservation=reservationOf(c.paymentId());assertThatThrownBy(()->lifecycle.arrive(f.owner(),reservation)).isInstanceOf(AppException.class);settle(verifier,c);assertThatThrownBy(()->lifecycle.arrive(f.owner(),reservation)).isInstanceOf(AppException.class);inArrivalWindow(reservation);
  staffHeaders(f,Role.WAITER);UUID waiter=db.queryForObject("SELECT id FROM app_user WHERE restaurant_id=? AND role='WAITER'",UUID.class,f.owner().restaurantId());var w=new AuthUser(waiter,f.owner().restaurantId(),Role.WAITER);assertThatThrownBy(()->lifecycle.arrive(w,reservation)).isInstanceOf(AppException.class);assertThatThrownBy(()->lifecycle.arrive(fixture().owner(),reservation)).isInstanceOf(AppException.class);diningTables.assign(f.owner(),f.small(),waiter);
  try(var pool=Executors.newFixedThreadPool(2)){var jobs=List.of(pool.submit(()->lifecycle.arrive(w,reservation)),pool.submit(()->lifecycle.arrive(f.owner(),reservation)));assertThat(jobs.get(0).get(10,TimeUnit.SECONDS).id()).isEqualTo(jobs.get(1).get(10,TimeUnit.SECONDS).id());}
  assertThat(reservationStatus(reservation)).isEqualTo("ARRIVED");assertThat(db.queryForObject("SELECT count(*) FROM table_session WHERE reservation_id=?",Long.class,reservation)).isEqualTo(1);assertThat(db.queryForObject("SELECT source FROM table_session WHERE reservation_id=?",String.class,reservation)).isEqualTo("WAITER");assertThat(db.queryForObject("SELECT status FROM table_session WHERE reservation_id=?",String.class,reservation)).isEqualTo("OCCUPIED");
  var b=fixture();configure(b,60,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REVIEW);var d=payable(b,500);settle(verifier,d);UUID other=reservationOf(d.paymentId());inArrivalWindow(other);diningSessions.seat(b.owner(),b.small(),2,false);assertThatThrownBy(()->lifecycle.arrive(b.owner(),other)).isInstanceOf(AppException.class);assertThat(reservationStatus(other)).isEqualTo("CONFIRMED");db.update("UPDATE reservation SET status='CANCELLED' WHERE id=?",other);
 }
 @Test void noShowGraceConcurrentWorkersAndCancellationRace()throws Exception{
  var f=fixture();configure(f,0,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REVIEW);UUID recent=expiryHold(f,"CONFIRMED",false,0),arrived=expiryHold(f,"ARRIVED",false,1);db.update("UPDATE reservation SET during=tstzrange(clock_timestamp()-interval '5 minutes',clock_timestamp()+interval '55 minutes','[)') WHERE id=?",recent);assertThat(lifecycle.noShows()).isZero();
  db.update("UPDATE reservation SET during=tstzrange(clock_timestamp()-interval '120 minutes',clock_timestamp()-interval '90 minutes','[)') WHERE id=?",arrived);
  UUID due=expiryHold(f,"CONFIRMED",false,2);db.update("UPDATE reservation SET during=tstzrange(clock_timestamp()-interval '30 minutes',clock_timestamp()-interval '20 minutes','[)') WHERE id=?",due);
  try(var pool=Executors.newFixedThreadPool(2)){var a=pool.submit(()->lifecycle.noShows());var b=pool.submit(()->lifecycle.noShows());assertThat(a.get(10,TimeUnit.SECONDS)+b.get(10,TimeUnit.SECONDS)).isEqualTo(1);}
  assertThat(reservationStatus(due)).isEqualTo("NO_SHOW");assertThat(reservationStatus(arrived)).isEqualTo("ARRIVED");assertThat(lifecycle.noShows()).isZero();assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE action='RESERVATION_NO_SHOW' AND entity_id=?",Long.class,due.toString())).isEqualTo(1);
  db.update("UPDATE reservation SET during=tstzrange(clock_timestamp()-interval '60 minutes',clock_timestamp()-interval '40 minutes','[)') WHERE id=?",recent);
  try(var pool=Executors.newFixedThreadPool(2)){var a=pool.submit(()->lifecycle.noShows());var b=pool.submit(()->{try{lifecycle.cancelStaff(f.owner(),recent,"Race cancellation");}catch(AppException expected){}return true;});a.get(10,TimeUnit.SECONDS);b.get(10,TimeUnit.SECONDS);}
  assertThat(reservationStatus(recent)).isIn("CANCELLED","NO_SHOW");assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE action IN ('RESERVATION_CANCELLED','RESERVATION_NO_SHOW') AND entity_id=?",Long.class,recent.toString())).isEqualTo(1);
 }
 GuestSession reservationOrder(Fixture f,UUID reservation){inArrivalWindow(reservation);var state=lifecycle.arrive(f.owner(),reservation);var g=new GuestSession(state.id(),f.small(),f.owner().restaurantId());UUID cat=reservationMenu.category(f.owner(),null,new com.infinitycorp.resto.menu.api.MenuDtos.CategoryRequest("Food",0,true));UUID dish=reservationMenu.item(f.owner(),null,new com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest(cat,"Dish","Fresh",10000L,500,com.infinitycorp.resto.menu.api.MenuDtos.VegType.VEG,1,com.infinitycorp.resto.menu.api.MenuDtos.Nutrient.PROTEIN,"milk",10,0));reservationOrders.place(g,UUID.randomUUID().toString(),List.of(new com.infinitycorp.resto.orders.api.OrderDtos.Line(dish,1,null,10000L)),null);return g;}
 @Test void depositBillingAppliesOnceAfterGstAndPreservesExcess()throws Exception{
  var verifier=signedGateway();var f=fixture();configure(f,60,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REVIEW);var c=payable(f,15000);settle(verifier,c);var reservation=reservationOf(c.paymentId());var g=reservationOrder(f,reservation);
  try(var pool=Executors.newFixedThreadPool(2)){var a=pool.submit(()->reservationBilling.request(g));var b=pool.submit(()->reservationBilling.request(g));assertThat(a.get(10,TimeUnit.SECONDS).id()).isEqualTo(b.get(10,TimeUnit.SECONDS).id());}
  var bill=reservationBilling.guest(g);assertThat(bill.totals().taxPaise()).isEqualTo(500);assertThat(bill.totals().subtotalPaise()).isEqualTo(10000);assertThat(bill.totals().advanceAdjustmentPaise()).isEqualTo(10500);assertThat(bill.duePaise()).isZero();assertThat(bill.status()).isEqualTo("PAID");assertThat(db.queryForObject("SELECT excess_paise FROM reservation_deposit_application WHERE payment_id=?",Long.class,c.paymentId())).isEqualTo(4500);assertThat(db.queryForObject("SELECT count(*) FROM reservation_deposit_application WHERE payment_id=?",Long.class,c.paymentId())).isEqualTo(1);assertThat(db.queryForObject("SELECT count(*) FROM reservation_deposit_refund WHERE payment_id=?",Long.class,c.paymentId())).isZero();
  var tx=new org.springframework.transaction.support.TransactionTemplate(manager);UUID otherSession=diningSessions.seat(f.owner(),f.large(),2,false).id(),otherBill=UUID.randomUUID();db.update("INSERT INTO bill(id,restaurant_id,session_id,status) VALUES (?,?,?,'OPEN')",otherBill,f.owner().restaurantId(),otherSession);assertThatThrownBy(()->tx.execute(s->{db.update("INSERT INTO reservation_deposit_application(restaurant_id,payment_id,bill_id,amount_paise,excess_paise) VALUES (?,?,?,1,0)",f.owner().restaurantId(),c.paymentId(),otherBill);return null;})).isInstanceOf(org.springframework.dao.DataAccessException.class);
  diningSessions.free(f.owner(),f.small(),null);assertThat(reservationStatus(reservation)).isEqualTo("COMPLETED");
 }
 @Test void pendingAndLateDepositsDoNotReduceBills(){
  var verifier=signedGateway();for(int mode:List.of(0,1,2)){var f=fixture();configure(f,60,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REVIEW);var c=payable(f,1000);UUID reservation=reservationOf(c.paymentId());if(mode==2){db.update("UPDATE reservation SET hold_expires_at=clock_timestamp()-interval '1 second' WHERE id=?",reservation);settle(verifier,c);}else if(mode==1){byte[] failed=new String(captured(c.gatewayOrderId(),"pay_failed",1000,"INR"),java.nio.charset.StandardCharsets.UTF_8).replace("payment.captured","payment.failed").replace("\"status\":\"captured\"","\"status\":\"failed\"").getBytes(java.nio.charset.StandardCharsets.UTF_8);settlement.webhook(failed,verifier.sign(failed));}
   // Exercise billing's defensive eligibility guard against legacy/inconsistent links, without settling a pending deposit.
   db.update("UPDATE reservation SET status='CONFIRMED' WHERE id=?",reservation);var g=reservationOrder(f,reservation);var bill=reservationBilling.request(g);assertThat(bill.totals().advanceAdjustmentPaise()).isZero();assertThat(bill.duePaise()).isEqualTo(10500);
  }
 }
 @Test void lifecycleHttpAuthorizationPolicyAndSignedContract(){
  var verifier=signedGateway();var f=fixture();var c=payable(f,1000);UUID reservation=reservationOf(c.paymentId());String path="/api/reservations/"+reservation+"/arrive";
  assertThat(http.postForEntity(path,null,String.class).getStatusCode().value()).isEqualTo(401);assertThat(http.exchange(path,HttpMethod.POST,new HttpEntity<>(staffHeaders(f,Role.CASHIER)),String.class).getStatusCode().value()).isEqualTo(403);
  assertThat(http.exchange("/api/reservations/"+reservation+"/cancel",HttpMethod.POST,new HttpEntity<>(Map.of("reason","Not authorised"),staffHeaders(f,Role.WAITER)),String.class).getStatusCode().value()).isEqualTo(403);
  HttpHeaders h=staffHeaders(f,Role.OWNER);assertThat(http.exchange("/api/admin/reservation-lifecycle-policy",HttpMethod.PUT,new HttpEntity<>(Map.of("cancellationCutoffMinutes",60,"arrivalEarlyMinutes",30,"noShowGraceMinutes",15,"noShowRefund","REVIEW","excessPolicy","REVIEW"),h),String.class).getStatusCode().value()).isEqualTo(200);
  byte[] raw=captured(c.gatewayOrderId(),"pay_"+c.paymentId(),1000,"INR");HttpHeaders signed=new HttpHeaders();signed.setContentType(MediaType.APPLICATION_JSON);signed.set("X-Razorpay-Signature",verifier.sign(raw));assertThat(http.exchange("/api/webhooks/reservation-deposit",HttpMethod.POST,new HttpEntity<>(raw,signed),String.class).getStatusCode().value()).isEqualTo(200);inArrivalWindow(reservation);assertThat(http.exchange(path,HttpMethod.POST,new HttpEntity<>(h),String.class).getStatusCode().value()).isEqualTo(200);
 }
 @Test void configuredNoShowAndExcessRefundsUseDurableIntentsAndProviderPolling(){
  var verifier=signedGateway();var f=fixture();configure(f,60,ReservationLifecyclePolicy.NoShow.FULL,ReservationLifecyclePolicy.Excess.REFUND);var c=payable(f,4000);settle(verifier,c);UUID reservation=reservationOf(c.paymentId());db.update("UPDATE reservation SET during=tstzrange(clock_timestamp()-interval '40 minutes',clock_timestamp()-interval '20 minutes','[)') WHERE id=?",reservation);assertThat(lifecycle.noShows()).isEqualTo(1);UUID refund=db.queryForObject("SELECT id FROM reservation_deposit_refund WHERE payment_id=?",UUID.class,c.paymentId());
  org.mockito.Mockito.when(depositGateway.refund(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(4000L),org.mockito.ArgumentMatchers.any())).thenAnswer(call->{assertThat(org.springframework.transaction.support.TransactionSynchronizationManager.isActualTransactionActive()).isFalse();return new com.infinitycorp.resto.billing.gateway.PaymentGateway.Refund("refund_pending","PENDING",4000);});reservationRefunds.process(refund);assertThat(db.queryForObject("SELECT status FROM reservation_deposit_refund WHERE id=?",String.class,refund)).isEqualTo("PENDING");org.mockito.Mockito.when(depositGateway.refundStatus("refund_pending")).thenReturn(Optional.of(new com.infinitycorp.resto.billing.gateway.PaymentGateway.Refund("refund_pending","SUCCEEDED",4000)));reservationRefunds.process(refund);reservationRefunds.process(refund);assertThat(db.queryForObject("SELECT status FROM reservation_deposit_refund WHERE id=?",String.class,refund)).isEqualTo("SUCCEEDED");org.mockito.Mockito.verify(depositGateway,org.mockito.Mockito.times(1)).refund(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(4000L),org.mockito.ArgumentMatchers.any());
  var b=fixture();configure(b,60,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REFUND);var d=payable(b,15000);settle(verifier,d);var g=reservationOrder(b,reservationOf(d.paymentId()));reservationBilling.request(g);assertThat(db.queryForObject("SELECT amount_paise FROM reservation_deposit_refund WHERE payment_id=?",Long.class,d.paymentId())).isEqualTo(4500);
  UUID excessRefund=db.queryForObject("SELECT id FROM reservation_deposit_refund WHERE payment_id=?",UUID.class,d.paymentId());org.mockito.Mockito.when(depositGateway.refund(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(4500L),org.mockito.ArgumentMatchers.any())).thenReturn(new com.infinitycorp.resto.billing.gateway.PaymentGateway.Refund("refund_wrong","SUCCEEDED",4499));reservationRefunds.process(excessRefund);assertThat(db.queryForObject("SELECT status FROM reservation_deposit_refund WHERE id=?",String.class,excessRefund)).isEqualTo("UNKNOWN");
  org.mockito.Mockito.when(depositGateway.findRefund("pay_"+d.paymentId(),excessRefund)).thenReturn(Optional.of(new com.infinitycorp.resto.billing.gateway.PaymentGateway.Refund("refund_verified","SUCCEEDED",4500)));assertThat(reservationRefunds.recover(b.owner(),excessRefund).get("status")).isEqualTo("SUCCEEDED");org.mockito.Mockito.verify(depositGateway,org.mockito.Mockito.times(1)).refund(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.eq(4500L),org.mockito.ArgumentMatchers.any());
 }
 @Test void zeroDepositConfirmationAndPartialAdvancePreserveBillPaymentFlow(){
  var verifier=signedGateway();var free=fixture();var zero=hold(free,window(),free.small());lifecycle.confirmZeroPartner(free.partner(),zero.id());lifecycle.confirmZeroPartner(free.partner(),zero.id());assertThat(reservationStatus(zero.id())).isEqualTo("CONFIRMED");assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE entity_id=? AND action='RESERVATION_CONFIRMED'",Long.class,zero.id().toString())).isEqualTo(1);
  var f=fixture();configure(f,60,ReservationLifecyclePolicy.NoShow.REVIEW,ReservationLifecyclePolicy.Excess.REVIEW);var c=payable(f,1000);UUID reservation=reservationOf(c.paymentId());assertThatThrownBy(()->lifecycle.confirmZeroStaff(f.owner(),reservation)).isInstanceOf(AppException.class);settle(verifier,c);var g=reservationOrder(f,reservation);var bill=reservationBilling.request(g);assertThat(bill.duePaise()).isEqualTo(9500);assertThat(bill.totals().taxPaise()).isEqualTo(500);assertThat(bill.totals().advanceAdjustmentPaise()).isEqualTo(1000);assertThatThrownBy(()->reservationBilling.reopen(f.owner(),bill.id(),"Reprice")).isInstanceOf(AppException.class);
  reservationBilling.record(f.owner(),bill.id(),UUID.randomUUID().toString(),new com.infinitycorp.resto.billing.api.BillingDtos.Manual(com.infinitycorp.resto.billing.api.BillingDtos.Method.CASH,9500L,null));assertThat(reservationBilling.guest(g).status()).isEqualTo("PAID");
 }
 @Test void depositDefaultTenantPoliciesAndImmutableSnapshots(){
  var a=fixture();var b=fixture();var w=window();assertThat(depositPolicy.read(a.owner()).depositPaise()).isZero();assertThat(depositPolicy.read(b.owner()).depositPaise()).isZero();
  var original=hold(a,w,a.small());assertThat(original.depositPaise()).isZero();
  depositPolicy.update(a.owner(),12345);assertThat(depositPolicy.read(b.owner()).depositPaise()).isZero();var configured=hold(a,w,a.large());assertThat(configured.depositPaise()).isEqualTo(12345);
  depositPolicy.update(b.owner(),999);depositPolicy.update(a.owner(),54321);
  assertThat(depositPolicy.read(b.owner()).depositPaise()).isEqualTo(999);
  assertThat(db.queryForObject("SELECT deposit_paise FROM reservation WHERE id=?",Long.class,original.id())).isZero();assertThat(db.queryForObject("SELECT deposit_paise FROM reservation WHERE id=?",Long.class,configured.id())).isEqualTo(12345);
  depositPolicy.update(a.owner(),0);var later=new Reservations.Window(w.endAt().plusSeconds(3600),w.endAt().plusSeconds(7200));assertThat(hold(a,later,a.small()).depositPaise()).isZero();
 }
 HttpHeaders staffHeaders(Fixture f,Role role){
  UUID id=f.owner().userId();if(role!=Role.OWNER){id=UUID.randomUUID();db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,password_hash,status) VALUES (?,?,?,?,?,?,?,'ACTIVE')",id,f.owner().restaurantId(),role.name(),"Policy staff",id+"@example.invalid","+"+Long.toString(Math.abs(id.getMostSignificantBits())).substring(0,14),passwords.encode("Partner-test-Password-123!"));}
  var headers=new HttpHeaders();headers.setBearerAuth(auth.login(id+"@example.invalid","Partner-test-Password-123!").accessToken());headers.setContentType(MediaType.APPLICATION_JSON);return headers;
 }
 @Test void depositHttpAuthorityAndPartnerPayloadCannotOverrideSnapshot(){
  var a=fixture();var b=fixture();String path="/api/admin/reservation-deposit-policy";
  assertThat(http.exchange(path,HttpMethod.PUT,new HttpEntity<>(Map.of("depositPaise",100)),String.class).getStatusCode().value()).isEqualTo(401);
  for(var role:List.of(Role.WAITER,Role.CASHIER))assertThat(http.exchange(path,HttpMethod.PUT,new HttpEntity<>(Map.of("depositPaise",100),staffHeaders(a,role)),String.class).getStatusCode().value()).isEqualTo(403);
  assertThat(request(HttpMethod.PUT,path,a.key().secret(),Map.of("depositPaise",1)).getStatusCode().value()).isEqualTo(401);
  var manager=staffHeaders(a,Role.MANAGER);var changed=http.exchange(path,HttpMethod.PUT,new HttpEntity<>(Map.of("depositPaise",12345,"restaurantId",b.owner().restaurantId()),manager),String.class);assertThat(changed.getStatusCode().value()).isEqualTo(200);assertThat(depositPolicy.read(b.owner()).depositPaise()).isZero();
  var response=http.exchange(path,HttpMethod.GET,new HttpEntity<>(staffHeaders(a,Role.OWNER)),String.class);assertThat(response.getStatusCode().value()).isEqualTo(200);assertThat(response.getBody()).contains("12345");
  var contract=http.exchange("/v3/api-docs",HttpMethod.GET,new HttpEntity<>(staffHeaders(a,Role.OWNER)),Map.class);assertThat(contract.getStatusCode().value()).isEqualTo(200);var schemas=(Map<?,?>)((Map<?,?>)contract.getBody().get("components")).get("schemas");assertThat(schemas.containsKey("ReservationDepositPolicyUpdate")).isTrue();var existing=(Map<?,?>)((Map<?,?>)schemas.get("Request")).get("properties");assertThat(existing.containsKey("amountPaise")).isTrue();assertThat(existing.containsKey("depositPaise")).isFalse();
  var forged=new HashMap<>(body(window()));forged.put("depositPaise",1);forged.put("deposit_paise",999999);var result=request(HttpMethod.POST,"/api/partner/reservations",a.key().secret(),forged);assertThat(result.getStatusCode().value()).isEqualTo(201);assertThat(result.getBody()).contains("\"depositPaise\":12345");assertThat(db.queryForObject("SELECT deposit_paise FROM reservation WHERE partner_key_id=?",Long.class,a.key().id())).isEqualTo(12345);
 }
 @Test void depositRejectsInvalidInputsAndPreservesIntegerPaise(){
  var f=fixture();var headers=staffHeaders(f,Role.OWNER);String path="/api/admin/reservation-deposit-policy";
  for(String json:List.of("{}","{\"depositPaise\":null}","{\"depositPaise\":-1}","{\"depositPaise\":12.5}","{\"depositPaise\":\"100\"}","{\"depositPaise\":9223372036854775808}")){
   var response=http.exchange(path,HttpMethod.PUT,new HttpEntity<>(json,headers),String.class);assertThat(response.getStatusCode().value()).isEqualTo(400);assertThat(response.getBody()).doesNotContain("SQLException","stackTrace");
  }
  assertThat(depositPolicy.read(f.owner()).depositPaise()).isZero();assertThatThrownBy(()->depositPolicy.update(f.owner(),-1)).isInstanceOf(AppException.class);
  assertThatThrownBy(()->db.update("UPDATE restaurant SET reservation_deposit_paise=-1 WHERE id=?",f.owner().restaurantId())).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
  depositPolicy.update(f.owner(),Long.MAX_VALUE);assertThat(hold(f,window(),f.small()).depositPaise()).isEqualTo(Long.MAX_VALUE);
 }
 @Test void depositAuditFailureAndOuterRollbackAreAtomic(){
  var f=fixture();db.execute("CREATE FUNCTION fail_deposit_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='RESERVATION_DEPOSIT_POLICY_CHANGED' THEN RAISE EXCEPTION 'test policy audit failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_policy BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_deposit_audit()");
  try{assertThatThrownBy(()->depositPolicy.update(f.owner(),10000)).isInstanceOf(org.springframework.dao.DataAccessException.class);assertThat(depositPolicy.read(f.owner()).depositPaise()).isZero();assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=? AND action='RESERVATION_DEPOSIT_POLICY_CHANGED'",Long.class,f.owner().restaurantId())).isZero();}
  finally{db.execute("DROP TRIGGER test_fail_policy ON audit_log");db.execute("DROP FUNCTION fail_deposit_audit()");}
  var tx=new org.springframework.transaction.support.TransactionTemplate(manager);assertThatThrownBy(()->tx.execute(status->{depositPolicy.update(f.owner(),20000);throw new IllegalStateException("rollback");})).isInstanceOf(IllegalStateException.class);assertThat(depositPolicy.read(f.owner()).depositPaise()).isZero();
  depositPolicy.update(f.owner(),10000);depositPolicy.update(f.owner(),10000);assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=? AND action='RESERVATION_DEPOSIT_POLICY_CHANGED'",Long.class,f.owner().restaurantId())).isEqualTo(1);
 }


 @Test void sameRestaurantPartnerCannotMutateAnotherPartnersReservation(){
  var f=fixture();var issued=keys.create(f.owner(),"Other booking partner",PartnerKeys.SCOPES);var other=keys.authenticate(issued.secret());
  var held=hold(f,window(),f.small());
  assertThatThrownBy(()->lifecycle.cancelPartner(other,held.id(),"Unowned reservation")).isInstanceOf(AppException.class);
  assertThatThrownBy(()->lifecycle.confirmZeroPartner(other,held.id())).isInstanceOf(AppException.class);
  assertThatThrownBy(()->depositCheckout.start(other,held.id(),"unowned-checkout")).isInstanceOf(AppException.class);
  assertThat(db.queryForObject("SELECT status FROM reservation WHERE id=?",String.class,held.id())).isEqualTo("HELD");
  assertThat(db.queryForObject("SELECT count(*) FROM reservation_deposit_payment WHERE reservation_id=?",Long.class,held.id())).isZero();
  lifecycle.confirmZeroPartner(f.partner(),held.id());
  assertThat(db.queryForObject("SELECT status FROM reservation WHERE id=?",String.class,held.id())).isEqualTo("CONFIRMED");
 }
}
