package com.infinitycorp.resto;

import com.infinitycorp.resto.loyalty.*;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.AuthService;
import com.infinitycorp.resto.partner.PartnerKeys;
import com.infinitycorp.resto.sessions.service.GuestTokens;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.*;
import java.sql.*;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev") @Testcontainers
class LoyaltyIT {
 @Container @ServiceConnection static final PostgreSQLContainer<?> PG=new PostgreSQLContainer<>("postgres:16");
 @Container static final GenericContainer<?> REDIS=new GenericContainer<>("redis:7").withExposedPorts(6379);
 @DynamicPropertySource static void properties(DynamicPropertyRegistry r){
  r.add("spring.flyway.url",PG::getJdbcUrl);r.add("spring.flyway.user",PG::getUsername);r.add("spring.flyway.password",PG::getPassword);
  r.add("spring.data.redis.host",REDIS::getHost);r.add("spring.data.redis.port",()->REDIS.getMappedPort(6379));r.add("spring.data.redis.password",()->"");
  r.add("app.jwt.secret",()->"loyalty-test-staff-secret-thirty-two-bytes");r.add("JWT_SESSION_SECRET",()->"loyalty-test-session-secret-thirty-two-bytes");r.add("OTP_HMAC_SECRET",()->"loyalty-test-otp-secret-thirty-two-bytes");r.add("MFA_ENCRYPTION_KEY",()->"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
  r.add("app.partner.booking.no-show-interval-ms",()->3600000);r.add("app.partner.booking.refund-interval-ms",()->3600000);r.add("app.partner.booking.expiry-interval-ms",()->3600000);
 }
 @Autowired JdbcTemplate db;@Autowired LoyaltyAccounts accounts;@Autowired LoyaltyPolicy policies;
 @Autowired AuthService auth;@Autowired PartnerKeys partnerKeys;@Autowired GuestTokens guestTokens;
 @Autowired TestRestTemplate http;@Autowired org.springframework.security.crypto.password.PasswordEncoder passwords;
 @Autowired org.springframework.transaction.PlatformTransactionManager manager;
 private static final String PASSWORD="Loyalty-test-password-123!";
 AuthUser fixture(){UUID rid=UUID.randomUUID();db.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Loyalty test restaurant");return user(rid,Role.OWNER);}
 AuthUser user(UUID rid,Role role){UUID id=UUID.randomUUID();String phone="+1"+String.format(Locale.ROOT,"%014d",Math.floorMod(id.getMostSignificantBits(),100000000000000L));db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,password_hash,status) VALUES (?,?,?,?,?,?,?,'ACTIVE')",id,rid,role.name(),"Synthetic staff",id+"@example.invalid",phone,passwords.encode(PASSWORD));return new AuthUser(id,rid,role);}
 LoyaltyPolicy.Policy configured(boolean enabled){return new LoyaltyPolicy.Policy(enabled,200L,3L,5L,17L,LoyaltyPolicy.Expiry.NEVER,null);}
 void enable(AuthUser u){policies.update(u,configured(true));}
 LoyaltyAccounts.Account account(AuthUser u){return accounts.identify(u,"+1 (555) 000-0101");}
 LoyaltyAccounts.Entry adjust(AuthUser u,UUID account,long delta,String key){return accounts.adjust(u,account,delta,"Administrative correction",key,null,null);}
 HttpHeaders staff(AuthUser u){var h=new HttpHeaders();h.setBearerAuth(auth.login(u.userId()+"@example.invalid",PASSWORD).accessToken());h.setContentType(MediaType.APPLICATION_JSON);return h;}
 <T> T runtime(java.util.function.Supplier<T> work){return new TransactionTemplate(manager).execute(status->{db.execute("SET LOCAL ROLE resto_runtime");return work.get();});}
 long auditCount(AuthUser u,String action){return db.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=? AND action=?",Long.class,u.restaurantId(),action);}

 @Test void policyDefaultsValidationAndDisabledOperations(){
  var u=fixture();var p=policies.read(u);assertThat(p.enabled()).isFalse();assertThat(p.earnPoints()).isNull();assertThat(p.earnSpendPaise()).isNull();assertThat(p.redeemPoints()).isNull();assertThat(p.redeemValuePaise()).isNull();assertThat(p.expiryMode()).isEqualTo(LoyaltyPolicy.Expiry.UNCONFIGURED);assertThat(p.expiryDays()).isNull();
  var a=account(u);assertThat(a.pointsBalance()).isZero();assertThatThrownBy(()->adjust(u,a.id(),1,"disabled")).isInstanceOf(AppException.class);
  for(var invalid:List.of(new LoyaltyPolicy.Policy(true,null,null,null,null,LoyaltyPolicy.Expiry.UNCONFIGURED,null),new LoyaltyPolicy.Policy(true,0L,1L,1L,1L,LoyaltyPolicy.Expiry.NEVER,null),new LoyaltyPolicy.Policy(false,null,null,null,null,LoyaltyPolicy.Expiry.DAYS,null),new LoyaltyPolicy.Policy(false,null,null,null,null,LoyaltyPolicy.Expiry.NEVER,10))){assertThatThrownBy(()->policies.update(u,invalid)).isInstanceOf(AppException.class);}
  assertThat(policies.read(u)).isEqualTo(p);policies.update(u,new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.DAYS,9));assertThat(policies.read(u).expiryDays()).isEqualTo(9);
  assertThatThrownBy(()->db.update("UPDATE loyalty_policy SET earn_points=NULL WHERE restaurant_id=?",u.restaurantId())).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
 }

 @Test void canonicalAccountsAreUniquePerTenantEvenConcurrently()throws Exception{
  var a=fixture();var b=fixture();UUID id;
  try(var pool=Executors.newFixedThreadPool(3)){var jobs=List.of(pool.submit(()->account(a)),pool.submit(()->accounts.identify(a,"+15550000101")),pool.submit(()->account(a)));id=jobs.getFirst().get(10,TimeUnit.SECONDS).id();for(var job:jobs)assertThat(job.get(10,TimeUnit.SECONDS).id()).isEqualTo(id);}
  assertThat(account(b).id()).isNotEqualTo(id);assertThat(accounts.read(a,id).pointsBalance()).isZero();assertThatThrownBy(()->accounts.read(b,id)).isInstanceOf(AppException.class);assertThatThrownBy(()->accounts.transactions(b,id)).isInstanceOf(AppException.class);
  for(String invalid:List.of("5550000101","+00000000","+1555ext10","+١٥٥٥٠٠٠٠١٠١"))assertThatThrownBy(()->accounts.identify(a,invalid)).isInstanceOf(AppException.class);
  assertThat(db.queryForObject("SELECT count(*) FROM loyalty_account WHERE restaurant_id=?",Long.class,a.restaurantId())).isEqualTo(1);
 }

 @Test void ledgerDerivesBalancesAndIdempotentAdjustments(){
  var u=fixture();enable(u);var a=account(u);var first=adjust(u,a.id(),100,"first");assertThat(adjust(u,a.id(),100,"first")).isEqualTo(first);adjust(u,a.id(),-25,"debit");adjust(u,a.id(),5,"correction");assertThat(accounts.read(u,a.id()).pointsBalance()).isEqualTo(80);assertThat(accounts.transactions(u,a.id())).hasSize(3);assertThat(auditCount(u,"LOYALTY_POINTS_ADJUSTED")).isEqualTo(3);
  assertThatThrownBy(()->adjust(u,a.id(),101,"first")).isInstanceOf(AppException.class);assertThatThrownBy(()->adjust(u,a.id(),-81,"overdraw")).isInstanceOf(AppException.class);assertThatThrownBy(()->adjust(u,a.id(),0,"zero")).isInstanceOf(AppException.class);
  var other=accounts.identify(u,"+15550000102");assertThatThrownBy(()->adjust(u,other.id(),100,"first")).isInstanceOf(AppException.class);
  policies.update(u,configured(false));assertThat(adjust(u,a.id(),100,"first")).isEqualTo(first);assertThatThrownBy(()->adjust(u,a.id(),1,"paused")).isInstanceOf(AppException.class);
  var big=fixture();enable(big);var max=account(big);adjust(big,max.id(),Long.MAX_VALUE,"max");assertThatThrownBy(()->adjust(big,max.id(),1,"overflow")).isInstanceOf(AppException.class);assertThat(accounts.read(big,max.id()).pointsBalance()).isEqualTo(Long.MAX_VALUE);
 }

 void rawEntry(AuthUser u,UUID account,String type,long points,String key){db.update("INSERT INTO loyalty_transaction(restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason) VALUES (?,?,?,?,?,'Schema-only fixture')",u.restaurantId(),account,type,points,key);}
 @Test void ledgerAndBalanceAreNotDirectlyEditableUnderRuntimePrivileges(){
  var u=fixture();enable(u);var a=account(u);runtime(()->{rawEntry(u,a.id(),"EARN",10,"runtime-earn");rawEntry(u,a.id(),"REDEMPTION",-2,"schema-redemption");rawEntry(u,a.id(),"REVERSAL",1,"schema-reversal");return true;});assertThat(accounts.read(u,a.id()).pointsBalance()).isEqualTo(9);
  for(String sql:List.of("UPDATE loyalty_transaction SET points_delta=999","DELETE FROM loyalty_transaction","TRUNCATE loyalty_transaction")){
   assertThatThrownBy(()->runtime(()->db.update(sql))).isInstanceOf(org.springframework.dao.DataAccessException.class);assertThatThrownBy(()->db.update(sql)).isInstanceOf(org.springframework.dao.DataAccessException.class);
  }
  assertThatThrownBy(()->runtime(()->db.update("UPDATE loyalty_account SET ledger_revision=0"))).isInstanceOf(org.springframework.dao.DataAccessException.class);
  assertThatThrownBy(()->runtime(()->db.update("UPDATE loyalty_account_balance SET points_balance=999"))).isInstanceOf(org.springframework.dao.DataAccessException.class);
  assertThat(Boolean.TRUE.equals(db.queryForObject("SELECT has_function_privilege('resto_runtime','loyalty_guard_insert()','EXECUTE')",Boolean.class))).isFalse();
  assertThatThrownBy(()->runtime(()->{rawEntry(u,a.id(),"REDEMPTION",-10,"overdraw-sql");return true;})).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
  assertThatThrownBy(()->runtime(()->{rawEntry(u,a.id(),"EARN",1,"runtime-earn");return true;})).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);assertThat(accounts.read(u,a.id()).pointsBalance()).isEqualTo(9);
 }

 @Test void concurrentDebitsAndDuplicateRequestsCannotOverspendOrDoublePost()throws Exception{
  var u=fixture();enable(u);var a=account(u);adjust(u,a.id(),100,"initial");var start=new CountDownLatch(1);
  try(var pool=Executors.newFixedThreadPool(2)){
   var jobs=new ArrayList<Future<Boolean>>();for(int i=0;i<2;i++){String key="debit-"+i;jobs.add(pool.submit(()->{start.await();try{adjust(u,a.id(),-80,key);return true;}catch(AppException denied){return false;}}));}start.countDown();int successes=0;for(var job:jobs)if(job.get(10,TimeUnit.SECONDS))successes++;assertThat(successes).isEqualTo(1);
   var first=pool.submit(()->adjust(u,a.id(),5,"duplicate"));var second=pool.submit(()->adjust(u,a.id(),5,"duplicate"));assertThat(first.get(10,TimeUnit.SECONDS).id()).isEqualTo(second.get(10,TimeUnit.SECONDS).id());
  }
  assertThat(accounts.read(u,a.id()).pointsBalance()).isEqualTo(25);assertThat(accounts.transactions(u,a.id())).hasSize(3);
 }

 @Test void repeatableReadRejectsAStaleConcurrentLedgerWriter()throws Exception{
  var u=fixture();enable(u);var a=account(u);adjust(u,a.id(),100,"rr-start");
  try(var first=DriverManager.getConnection(PG.getJdbcUrl(),PG.getUsername(),PG.getPassword());var second=DriverManager.getConnection(PG.getJdbcUrl(),PG.getUsername(),PG.getPassword())){
   for(var connection:List.of(first,second)){connection.setTransactionIsolation(Connection.TRANSACTION_REPEATABLE_READ);connection.setAutoCommit(false);try(var s=connection.createStatement()){s.execute("SET LOCAL ROLE resto_runtime");s.executeQuery("SELECT count(*) FROM loyalty_transaction").close();}}
   insert(first,u,a.id(),"rr-first");first.commit();assertThatThrownBy(()->insert(second,u,a.id(),"rr-second")).isInstanceOfSatisfying(SQLException.class,e->assertThat(e.getSQLState()).isEqualTo("40001"));second.rollback();
  }
  assertThat(accounts.read(u,a.id()).pointsBalance()).isEqualTo(101);
 }
 void insert(Connection c,AuthUser u,UUID account,String key)throws SQLException{try(var s=c.prepareStatement("INSERT INTO loyalty_transaction(restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason) VALUES (?,?,'EARN',1,?,'Schema-only fixture')")){s.setObject(1,u.restaurantId());s.setObject(2,account);s.setString(3,key);s.executeUpdate();}}

 @Test void adjustmentPolicyAndAuditRollBackTogether(){
  var u=fixture();enable(u);var a=account(u);long policyAudits=auditCount(u,"LOYALTY_POLICY_CHANGED");
  db.execute("CREATE FUNCTION fail_loyalty_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action IN ('LOYALTY_POINTS_ADJUSTED','LOYALTY_POLICY_CHANGED') THEN RAISE EXCEPTION 'test audit failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_loyalty BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_loyalty_audit()");
  try{assertThatThrownBy(()->adjust(u,a.id(),10,"audit-fail")).isInstanceOf(org.springframework.dao.DataAccessException.class);assertThatThrownBy(()->policies.update(u,configured(false))).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_loyalty ON audit_log");db.execute("DROP FUNCTION fail_loyalty_audit()");}
  assertThat(accounts.read(u,a.id()).pointsBalance()).isZero();assertThat(accounts.transactions(u,a.id())).isEmpty();assertThat(policies.read(u).enabled()).isTrue();assertThat(auditCount(u,"LOYALTY_POINTS_ADJUSTED")).isZero();assertThat(auditCount(u,"LOYALTY_POLICY_CHANGED")).isEqualTo(policyAudits);
  assertThatThrownBy(()->new TransactionTemplate(manager).execute(s->{adjust(u,a.id(),10,"outer-rollback");throw new IllegalStateException("rollback");})).isInstanceOf(IllegalStateException.class);assertThat(accounts.read(u,a.id()).pointsBalance()).isZero();assertThat(auditCount(u,"LOYALTY_POINTS_ADJUSTED")).isZero();
 }

 record References(UUID table,UUID session,UUID order,UUID bill){}
 References references(AuthUser u){UUID table=UUID.randomUUID(),session=UUID.randomUUID(),order=UUID.randomUUID(),bill=UUID.randomUUID();db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,?,4,?)",table,u.restaurantId(),db.queryForObject("SELECT count(*)+1 FROM dining_table WHERE restaurant_id=?",Integer.class,u.restaurantId()),UUID.randomUUID().toString());db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source) VALUES (?,?,?,'OCCUPIED','WAITER')",session,u.restaurantId(),table);db.update("INSERT INTO customer_order(id,restaurant_id,session_id,batch_no,placed_by,idempotency_key) VALUES (?,?,?,1,'CUSTOMER',?)",order,u.restaurantId(),session,UUID.randomUUID().toString());db.update("INSERT INTO bill(id,restaurant_id,session_id) VALUES (?,?,?)",bill,u.restaurantId(),session);return new References(table,session,order,bill);}
 @Test void originatingOrderAndBillReferencesRemainTenantScoped(){
  var a=fixture();var b=fixture();enable(a);var account=account(a);var own=references(a);var foreign=references(b);var entry=accounts.adjust(a,account.id(),10,"Order context","own-reference",own.order(),own.bill());assertThat(entry.orderId()).isEqualTo(own.order());assertThat(entry.billId()).isEqualTo(own.bill());
  assertThatThrownBy(()->accounts.adjust(a,account.id(),1,"Foreign","foreign-reference",foreign.order(),foreign.bill())).isInstanceOf(AppException.class);
  var different=references(a);assertThatThrownBy(()->accounts.adjust(a,account.id(),1,"Wrong session","mixed-reference",own.order(),different.bill())).isInstanceOf(AppException.class);
  assertThatThrownBy(()->db.update("INSERT INTO loyalty_transaction(restaurant_id,account_id,transaction_type,points_delta,idempotency_key,reason,order_id) VALUES (?,?,'EARN',1,'foreign-sql','Schema fixture',?)",a.restaurantId(),account.id(),foreign.order())).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);assertThat(accounts.read(a,account.id()).pointsBalance()).isEqualTo(10);
 }

 @Test void actualHttpAuthorizationValidationAndTenantAuthority(){
  var a=fixture();var b=fixture();enable(a);var own=account(a);var foreign=account(b);String policy="/api/admin/loyalty/policy",adjust="/api/admin/loyalty/accounts/"+own.id()+"/adjustments";
  assertThat(http.getForEntity(policy,String.class).getStatusCode().value()).isEqualTo(401);
  for(Role role:List.of(Role.WAITER,Role.CASHIER)){var staff=user(a.restaurantId(),role);assertThat(http.exchange(policy,HttpMethod.PUT,new HttpEntity<>(configured(true),staff(staff)),String.class).getStatusCode().value()).isEqualTo(403);assertThatThrownBy(()->policies.update(staff,configured(true))).isInstanceOf(AppException.class);assertThat(http.exchange(adjust,HttpMethod.POST,new HttpEntity<>(Map.of("pointsDelta",1,"reason","Denied"),staff(staff)),String.class).getStatusCode().value()).isEqualTo(403);}
  var manager=user(a.restaurantId(),Role.MANAGER);var headers=staff(manager);assertThat(http.exchange(policy,HttpMethod.PUT,new HttpEntity<>(configured(true),headers),String.class).getStatusCode().value()).isEqualTo(200);
  assertThat(http.exchange("/api/admin/loyalty/accounts/"+foreign.id(),HttpMethod.GET,new HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(404);assertThat(http.exchange("/api/admin/loyalty/accounts/"+foreign.id()+"/transactions",HttpMethod.GET,new HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(404);
  headers.set("Idempotency-Key","http-adjust");var response=http.exchange(adjust,HttpMethod.POST,new HttpEntity<>(Map.of("pointsDelta",7,"reason","Correction","balance",9999,"restaurantId",b.restaurantId()),headers),String.class);assertThat(response.getStatusCode().value()).isEqualTo(200);assertThat(response.getHeaders().getCacheControl()).contains("no-store");assertThat(accounts.read(a,own.id()).pointsBalance()).isEqualTo(7);assertThat(accounts.read(b,foreign.id()).pointsBalance()).isZero();
  for(String json:List.of("{\"pointsDelta\":1.5,\"reason\":\"Bad\"}","{\"pointsDelta\":\"1\",\"reason\":\"Bad\"}","{\"pointsDelta\":9223372036854775808,\"reason\":\"Bad\"}","{\"pointsDelta\":0,\"reason\":\"Bad\"}","{}")){var rejected=http.exchange(adjust,HttpMethod.POST,new HttpEntity<>(json,headers),String.class);assertThat(rejected.getStatusCode().value()).isEqualTo(400);assertThat(rejected.getBody()).doesNotContain("SQLException","stackTrace");}
  var partner=partnerKeys.create(a,"Loyalty denied",PartnerKeys.SCOPES);HttpHeaders key=new HttpHeaders();key.set("X-Partner-Key",partner.secret());assertThat(http.exchange(policy,HttpMethod.PUT,new HttpEntity<>(configured(false),key),String.class).getStatusCode().value()).isEqualTo(401);
  var ref=references(a);HttpHeaders guest=new HttpHeaders();guest.set("X-Session-Token",guestTokens.issue(new GuestSession(ref.session(),ref.table(),a.restaurantId())));assertThat(http.exchange("/api/admin/loyalty/accounts/"+foreign.id(),HttpMethod.GET,new HttpEntity<>(guest),String.class).getStatusCode().value()).isEqualTo(401);assertThat(policies.read(b).enabled()).isFalse();
 }
}
