package com.infinitycorp.resto;

import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.loyalty.*;
import com.infinitycorp.resto.billing.service.BillingService;
import com.infinitycorp.resto.billing.api.BillingDtos.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.*;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev") @Testcontainers
class LoyaltyLifecycleIT {
 @Container @ServiceConnection static final PostgreSQLContainer<?> PG=new PostgreSQLContainer<>("postgres:16");
 @Container static final GenericContainer<?> REDIS=new GenericContainer<>("redis:7").withExposedPorts(6379);
 @DynamicPropertySource static void properties(DynamicPropertyRegistry r){
  r.add("spring.flyway.url",PG::getJdbcUrl);r.add("spring.flyway.user",PG::getUsername);r.add("spring.flyway.password",PG::getPassword);
  r.add("spring.data.redis.host",REDIS::getHost);r.add("spring.data.redis.port",()->REDIS.getMappedPort(6379));r.add("spring.data.redis.password",()->"");
  r.add("app.jwt.secret",()->"lifecycle-test-staff-secret-thirty-two-bytes");r.add("JWT_SESSION_SECRET",()->"lifecycle-test-session-secret-thirty-two-bytes");r.add("OTP_HMAC_SECRET",()->"lifecycle-test-otp-secret-thirty-two-bytes");r.add("MFA_ENCRYPTION_KEY",()->"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
  r.add("app.loyalty.reconciliation-interval-ms",()->3600000);r.add("app.loyalty.expiry-interval-ms",()->3600000);r.add("app.partner.booking.no-show-interval-ms",()->3600000);r.add("app.partner.booking.refund-interval-ms",()->3600000);r.add("app.partner.booking.expiry-interval-ms",()->3600000);
 }
 @Autowired JdbcTemplate db; @Autowired BillingService bills; @Autowired LoyaltyEarning earning;
 @Autowired LoyaltyPolicy policies; @Autowired LoyaltyAccounts accounts;
 @Autowired org.springframework.transaction.PlatformTransactionManager manager;
 record Fixture(AuthUser owner,GuestSession guest,UUID bill,UUID account,UUID device){}
 Fixture fixture(){
  UUID rid=UUID.randomUUID(),uid=UUID.randomUUID(),tid=UUID.randomUUID(),sid=UUID.randomUUID(),bid=UUID.randomUUID(),did=UUID.randomUUID();
  db.update("INSERT INTO restaurant(id,name) VALUES (?,'Lifecycle fixture')",rid);
  db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Synthetic owner',?,?,'ACTIVE')",uid,rid,uid+"@example.invalid","+1"+String.format(Locale.ROOT,"%014d",Math.floorMod(uid.getMostSignificantBits(),100000000000000L)));
  AuthUser owner=new AuthUser(uid,rid,Role.OWNER);
  policies.update(owner,new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.NEVER,null));
  UUID account=accounts.identify(owner,"+15550000101").id();
  db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,1,4,?)",tid,rid,UUID.randomUUID().toString());
  db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source,join_code) VALUES (?,?,?,'PAYMENT_PENDING','QR','ABCDEF')",sid,rid,tid);
  db.update("INSERT INTO bill(id,restaurant_id,session_id,status,subtotal_paise,tax_paise,service_charge_paise,discount_paise,advance_adjustment_paise,total_paise) VALUES (?,?,?,'PAYMENT_REQUESTED',10000,500,100,300,200,10100)",bid,rid,sid);
  db.update("INSERT INTO loyalty_device_identity(id,restaurant_id,session_id,account_id,linked_at) VALUES (?,?,?,?,now())",did,rid,sid,account);
  db.update("INSERT INTO session_loyalty_nomination(restaurant_id,session_id,device_id,account_id) VALUES (?,?,?,?)",rid,sid,did,account);
  return new Fixture(owner,new GuestSession(sid,tid,rid),bid,account,did);
 }
 void paid(Fixture f,long amount,String key){bills.record(f.owner(),f.bill(),key,new Manual(Method.CASH,amount,null));}
 long balance(Fixture f){return accounts.read(f.owner(),f.account()).pointsBalance();}
 long earns(Fixture f){return db.queryForObject("SELECT count(*) FROM loyalty_transaction WHERE restaurant_id=? AND bill_id=? AND transaction_type='EARN'",Long.class,f.owner().restaurantId(),f.bill());}
 <T> T tx(java.util.function.Supplier<T> work){return new TransactionTemplate(manager).execute(s->{db.execute("SET LOCAL ROLE resto_runtime");return work.get();});}

 @Test void partialThenCashSettlementUsesNetSnapshotsAndReplaysDoNotEarnTwice(){
  var f=fixture();paid(f,5000,"part-one-123");assertThat(balance(f)).isZero();paid(f,5100,"part-two-123");assertThat(balance(f)).isEqualTo(142);
  paid(f,5100,"part-two-123");tx(()->{bills.settle(f.guest(),f.bill());earning.settled(f.owner().restaurantId(),f.bill());return true;});
  assertThat(earns(f)).isEqualTo(1);assertThat(db.queryForObject("SELECT eligible_spend_paise FROM loyalty_bill_earning WHERE bill_id=?",Long.class,f.bill())).isEqualTo(9500);
  assertThat(db.queryForObject("SELECT expires_at FROM loyalty_bill_earning WHERE bill_id=?",java.sql.Timestamp.class,f.bill())).isNull();
 }
 @Test void concurrentFinalizationHasOneDurableAward()throws Exception{
  var f=fixture();try(var pool=Executors.newFixedThreadPool(2)){
   var a=pool.submit(()->paid(f,10100,"same-key-123"));var b=pool.submit(()->paid(f,10100,"same-key-123"));a.get(15,TimeUnit.SECONDS);b.get(15,TimeUnit.SECONDS);
  }assertThat(balance(f)).isEqualTo(142);assertThat(earns(f)).isEqualTo(1);
 }
 @Test void absentNominationDisabledPolicyAndNonPaidStatusesNeverEarn(){
  var missing=fixture();db.update("DELETE FROM session_loyalty_nomination WHERE session_id=?",missing.guest().sessionId());paid(missing,10100,"missing-123");assertThat(balance(missing)).isZero();
  var disabled=fixture();policies.update(disabled.owner(),new LoyaltyPolicy.Policy(false,200L,3L,5L,17L,LoyaltyPolicy.Expiry.NEVER,null));paid(disabled,10100,"disabled-123");assertThat(balance(disabled)).isZero();
  for(String status:List.of("OPEN","VOID","WRITTEN_OFF","PAYMENT_REQUESTED")){var f=fixture();db.update("UPDATE bill SET status=? WHERE id=?",status,f.bill());tx(()->{earning.settled(f.owner().restaurantId(),f.bill());return true;});assertThat(earns(f)).isZero();}
 }
 @Test void wrongTenantAndCrossTenantNominationCannotAward(){
  var a=fixture();var b=fixture();tx(()->{earning.settled(b.owner().restaurantId(),a.bill());return true;});assertThat(earns(a)).isZero();
  assertThatThrownBy(()->db.update("UPDATE session_loyalty_nomination SET account_id=? WHERE session_id=?",b.account(),a.guest().sessionId())).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
 }
 @Test void auditFailureRollsBackPaymentInvoiceAndEarning(){
  var f=fixture();db.execute("CREATE FUNCTION fail_earn_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='LOYALTY_POINTS_EARNED' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_earn BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_earn_audit()");
  try{assertThatThrownBy(()->paid(f,10100,"rollback-123")).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_earn ON audit_log");db.execute("DROP FUNCTION fail_earn_audit()");}
  assertThat(balance(f)).isZero();assertThat(earns(f)).isZero();assertThat(db.queryForObject("SELECT count(*) FROM payment WHERE bill_id=?",Long.class,f.bill())).isZero();assertThat(db.queryForObject("SELECT status FROM bill WHERE id=?",String.class,f.bill())).isEqualTo("PAYMENT_REQUESTED");
  paid(f,10100,"rollback-123");assertThat(balance(f)).isEqualTo(142);
 }
 @Test void integerRoundingOverflowAndUtcExpirySnapshot(){
  assertThat(LoyaltyEarning.ratio(Long.MAX_VALUE,Long.MAX_VALUE,Long.MAX_VALUE)).isEqualTo(Long.MAX_VALUE);
  assertThat(LoyaltyEarning.ratio(199,3,200)).isEqualTo(2);assertThatThrownBy(()->LoyaltyEarning.ratio(Long.MAX_VALUE,2,1)).isInstanceOf(ArithmeticException.class);
  var f=fixture();policies.update(f.owner(),new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.DAYS,2));paid(f,10100,"expiry-123");
  assertThat(db.queryForObject("SELECT extract(epoch FROM (e.expires_at-b.paid_at))::bigint FROM loyalty_bill_earning e JOIN bill b ON b.id=e.bill_id WHERE e.bill_id=?",Long.class,f.bill())).isEqualTo(172800);
  policies.update(f.owner(),new LoyaltyPolicy.Policy(true,1L,99L,5L,17L,LoyaltyPolicy.Expiry.NEVER,null));assertThat(balance(f)).isEqualTo(142);
 }

 @Autowired LoyaltyRedemption redemption;
 @Autowired com.infinitycorp.resto.loyalty.identity.LoyaltyDeviceTokens deviceTokens;
 @Autowired com.infinitycorp.resto.sessions.service.GuestTokens guestTokens;
 @Autowired org.springframework.boot.test.web.client.TestRestTemplate http;
 @Autowired com.infinitycorp.resto.billing.service.OnlinePayments online;
 @org.springframework.test.context.bean.override.mockito.MockitoBean com.infinitycorp.resto.billing.gateway.PaymentGateway gateway;
 @org.junit.jupiter.api.BeforeEach void fakeGateway(){
  org.mockito.Mockito.when(gateway.name()).thenReturn("fake");
  org.mockito.Mockito.when(gateway.refund(org.mockito.ArgumentMatchers.anyString(),org.mockito.ArgumentMatchers.anyLong(),org.mockito.ArgumentMatchers.any())).thenAnswer(call->{
   assertThat(org.springframework.transaction.support.TransactionSynchronizationManager.isActualTransactionActive()).isFalse();
   return new com.infinitycorp.resto.billing.gateway.PaymentGateway.Refund("refund_"+call.getArgument(2),"SUCCEEDED",call.getArgument(1));
  });
 }
 com.infinitycorp.resto.loyalty.identity.LoyaltyDeviceTokens.Claims claims(Fixture f){return new com.infinitycorp.resto.loyalty.identity.LoyaltyDeviceTokens.Claims(f.device(),f.owner().restaurantId(),f.guest().sessionId(),0);}
 Fixture openBill(){var f=fixture();UUID cid=UUID.randomUUID(),item=UUID.randomUUID(),order=UUID.randomUUID();UUID rid=f.owner().restaurantId();
  db.update("INSERT INTO menu_category(id,restaurant_id,name) VALUES (?,?,'Synthetic category')",cid,rid);
  db.update("INSERT INTO menu_item(id,restaurant_id,category_id,name,price_paise) VALUES (?,?,?,'Synthetic dish',10000)",item,rid,cid);
  db.update("INSERT INTO customer_order(id,restaurant_id,session_id,batch_no,placed_by,idempotency_key) VALUES (?,?,?,1,'CUSTOMER','test-fixture')",order,rid,f.guest().sessionId());
  db.update("INSERT INTO order_item(restaurant_id,order_id,menu_item_id,name_snapshot,unit_price_paise,tax_rate_bp,qty) VALUES (?,?,?,'Synthetic dish',10000,500,1)",rid,order,item);
  db.update("UPDATE bill SET status='OPEN',discount_paise=0,advance_adjustment_paise=0 WHERE id=?",f.bill());
  db.update("UPDATE table_session SET status='OCCUPIED' WHERE id=?",f.guest().sessionId());
  accounts.adjust(f.owner(),f.account(),1000,"Synthetic fixture balance","initial",null,null);return f;
 }
 @Test void redemptionIsAtomicIdempotentAndKeepsExistingGstOrder(){
  var f=openBill();var q=redemption.preview(f.guest(),claims(f));assertThat(q.maximumPoints()).isEqualTo(1000);assertThat(q.maximumValuePaise()).isEqualTo(3400);
  var r=tx(()->redemption.redeem(f.guest(),claims(f),"redemption-1",100,q.billVersion(),340));
  assertThat(balance(f)).isEqualTo(900);assertThat(tx(()->redemption.redeem(f.guest(),claims(f),"redemption-1",100,q.billVersion(),340))).isEqualTo(r);
  assertThat(db.queryForObject("SELECT tax_paise FROM bill WHERE id=?",Long.class,f.bill())).isEqualTo(500);
  assertThat(db.queryForObject("SELECT discount_paise FROM bill WHERE id=?",Long.class,f.bill())).isEqualTo(340);
  assertThat(db.queryForObject("SELECT total_paise FROM bill WHERE id=?",Long.class,f.bill())).isEqualTo(10200);
  assertThatThrownBy(()->bills.requestStaff(f.owner(),f.bill(),0L)).isInstanceOf(AppException.class);
 }
 @Test void redemptionRejectsOverspendStaleQuotesDisabledProgramAndPaymentStates(){
  var f=openBill();var q=redemption.preview(f.guest(),claims(f));
  for(long points:List.of(0L,1L,1005L,Long.MAX_VALUE))assertThatThrownBy(()->redemption.redeem(f.guest(),claims(f),"invalid",points,q.billVersion(),340)).isInstanceOf(AppException.class);
  db.update("UPDATE bill SET version=version+1 WHERE id=?",f.bill());assertThatThrownBy(()->redemption.redeem(f.guest(),claims(f),"stale",100,q.billVersion(),340)).isInstanceOf(AppException.class);
  db.update("UPDATE bill SET status='PAYMENT_REQUESTED' WHERE id=?",f.bill());assertThatThrownBy(()->redemption.preview(f.guest(),claims(f))).isInstanceOf(AppException.class);
  paid(f,100,"partial-123");assertThatThrownBy(()->redemption.redeem(f.guest(),claims(f),"partial",100,q.billVersion(),340)).isInstanceOf(AppException.class);
  assertThat(balance(f)).isEqualTo(1000);
  var d=openBill();policies.update(d.owner(),new LoyaltyPolicy.Policy(false,200L,3L,5L,17L,LoyaltyPolicy.Expiry.NEVER,null));assertThatThrownBy(()->redemption.preview(d.guest(),claims(d))).isInstanceOf(AppException.class);
 }
 @Test void redemptionNeedsBothGuestAndNominatedDeviceAndBlocksCrossTenant(){
  var f=openBill();var other=openBill();var headers=new org.springframework.http.HttpHeaders();headers.set("X-Session-Token",guestTokens.issue(f.guest()));
  assertThat(http.exchange("/api/session/loyalty/redemption/preview",org.springframework.http.HttpMethod.GET,new org.springframework.http.HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(401);
  headers.set("Cookie",deviceTokens.cookieName(f.guest())+"="+deviceTokens.issue(claims(f),java.time.Instant.now().plusSeconds(300)));
  assertThat(http.exchange("/api/session/loyalty/redemption/preview",org.springframework.http.HttpMethod.GET,new org.springframework.http.HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(200);
  headers.remove("X-Session-Token");assertThat(http.exchange("/api/session/loyalty/redemption/preview",org.springframework.http.HttpMethod.GET,new org.springframework.http.HttpEntity<>(headers),String.class).getStatusCode().value()).isEqualTo(401);
  assertThatThrownBy(()->redemption.preview(other.guest(),claims(f))).isInstanceOf(AppException.class);
  db.update("DELETE FROM session_loyalty_nomination WHERE session_id=?",f.guest().sessionId());assertThatThrownBy(()->redemption.preview(f.guest(),claims(f))).isInstanceOf(AppException.class);
 }
 @Test void concurrentRedemptionsAndAuditFailureCannotDoubleSpend()throws Exception{
  var f=openBill();var q=redemption.preview(f.guest(),claims(f));
  try(var pool=Executors.newFixedThreadPool(2)){var a=pool.submit(()->redemption.redeem(f.guest(),claims(f),"same-redemption",1000,q.billVersion(),3400));var b=pool.submit(()->redemption.redeem(f.guest(),claims(f),"same-redemption",1000,q.billVersion(),3400));assertThat(a.get(15,TimeUnit.SECONDS)).isEqualTo(b.get(15,TimeUnit.SECONDS));}assertThat(balance(f)).isZero();
  var failed=openBill();var preview=redemption.preview(failed.guest(),claims(failed));
  db.execute("CREATE FUNCTION fail_redeem_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='LOYALTY_POINTS_REDEEMED' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_redeem BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_redeem_audit()");
  try{assertThatThrownBy(()->redemption.redeem(failed.guest(),claims(failed),"rollback",100,preview.billVersion(),340)).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_redeem ON audit_log");db.execute("DROP FUNCTION fail_redeem_audit()");}
  assertThat(balance(failed)).isEqualTo(1000);assertThat(db.queryForObject("SELECT discount_paise FROM bill WHERE id=?",Long.class,failed.bill())).isZero();
 }
 @Test void verifiedGatewayPartialReplayAndLateCaptureUseSettlementBoundary(){
  var f=fixture();String order="order_"+UUID.randomUUID().toString().replace("-","");UUID pid=UUID.randomUUID();
  db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status,gateway_order_id,provider,currency) VALUES (?,?,?,'ONLINE',5100,'PENDING',?,?,'INR')",pid,f.owner().restaurantId(),f.bill(),order,gateway.name());
  paid(f,5000,"cash-part-123");assertThat(balance(f)).isZero();
  var event=new com.infinitycorp.resto.billing.gateway.PaymentGateway.Event("evt_"+pid,order,"pay_"+pid,5100,"INR","CAPTURED");online.apply(event);online.apply(event);assertThat(balance(f)).isEqualTo(142);assertThat(earns(f)).isEqualTo(1);
  var late=fixture();String later="order_"+UUID.randomUUID().toString().replace("-","");db.update("INSERT INTO payment(restaurant_id,bill_id,method,amount_paise,status,gateway_order_id,provider,currency) VALUES (?,?,'ONLINE',10100,'PENDING',?,?,'INR')",late.owner().restaurantId(),late.bill(),later,gateway.name());db.update("UPDATE bill SET status='VOID' WHERE id=?",late.bill());online.apply(new com.infinitycorp.resto.billing.gateway.PaymentGateway.Event("late_"+pid,later,"latepay_"+pid,10100,"INR","CAPTURED"));assertThat(balance(late)).isZero();
 }

 @Autowired LoyaltyReversals reversals;
 @Autowired LoyaltyReconciliationJob reconciliation;
 @Autowired com.infinitycorp.resto.billing.service.RefundService refunds;
 UUID confirmedRefund(Fixture f,long amount,String state){UUID payment=db.queryForObject("SELECT id FROM payment WHERE restaurant_id=? AND bill_id=? LIMIT 1",UUID.class,f.owner().restaurantId(),f.bill());UUID id=UUID.randomUUID();db.update("INSERT INTO payment_refund(id,restaurant_id,payment_id,amount_paise,reason,idempotency_key,requested_by,status) VALUES (?,?,?,?,'Synthetic refund',?,?,?)",id,f.owner().restaurantId(),payment,amount,"refund_"+id,f.owner().userId(),state);return id;}
 long debt(Fixture f){return db.queryForObject("SELECT coalesce(sum(outstanding_points),0)::bigint FROM loyalty_outstanding_clawback WHERE restaurant_id=? AND account_id=?",Long.class,f.owner().restaurantId(),f.account());}
 @Test void partialAndFullRefundsUseCumulativeRoundingAndRestoreRedemption(){
  var f=openBill();var q=redemption.preview(f.guest(),claims(f));redemption.redeem(f.guest(),claims(f),"redeem-refund",100,q.billVersion(),340);var bill=bills.request(f.guest());paid(f,bill.duePaise(),"settle-refund");assertThat(balance(f)).isEqualTo(1044);
  confirmedRefund(f,5100,"SUCCEEDED");tx(()->{reversals.reconcile(f.owner().restaurantId(),f.bill());return true;});assertThat(balance(f)).isEqualTo(1022);assertThat(debt(f)).isZero();
  confirmedRefund(f,5100,"SUCCEEDED");reversals.reconcile(f.owner().restaurantId(),f.bill());reversals.reconcile(f.owner().restaurantId(),f.bill());assertThat(balance(f)).isEqualTo(1000);assertThat(debt(f)).isZero();
  assertThat(db.queryForObject("SELECT sum(redeemed_restored)::bigint FROM loyalty_refund_effect WHERE bill_id=?",Long.class,f.bill())).isEqualTo(100);
  assertThat(db.queryForObject("SELECT sum(earned_reversed)::bigint FROM loyalty_refund_effect WHERE bill_id=?",Long.class,f.bill())).isEqualTo(144);
 }
 @Test void spentEarningsBecomeDebtAndEveryLaterCreditRepaysIt(){
  var f=fixture();paid(f,10100,"settle-debt");accounts.adjust(f.owner(),f.account(),-142,"Synthetic spend","spent",null,null);confirmedRefund(f,10100,"SUCCEEDED");reversals.reconcile(f.owner().restaurantId(),f.bill());assertThat(balance(f)).isZero();assertThat(debt(f)).isEqualTo(142);
  tx(()->accounts.adjust(f.owner(),f.account(),100,"Later credit","credit-one",null,null));assertThat(balance(f)).isZero();assertThat(debt(f)).isEqualTo(42);
  accounts.adjust(f.owner(),f.account(),50,"Later credit","credit-two",null,null);assertThat(balance(f)).isEqualTo(8);assertThat(debt(f)).isZero();
 }
 @Test void unknownAndFailedRefundsDoNothingAndConcurrentReconciliationIsIdempotent()throws Exception{
  var f=fixture();paid(f,10100,"settle-events");confirmedRefund(f,100,"FAILED");confirmedRefund(f,100,"UNKNOWN");confirmedRefund(f,100,"PENDING");reversals.reconcile(f.owner().restaurantId(),f.bill());assertThat(balance(f)).isEqualTo(142);
  confirmedRefund(f,10100,"SUCCEEDED");try(var pool=Executors.newFixedThreadPool(2)){var a=pool.submit(()->reversals.reconcile(f.owner().restaurantId(),f.bill()));var b=pool.submit(()->reversals.reconcile(f.owner().restaurantId(),f.bill()));a.get(15,TimeUnit.SECONDS);b.get(15,TimeUnit.SECONDS);}assertThat(balance(f)).isZero();assertThat(db.queryForObject("SELECT count(*) FROM loyalty_refund_effect WHERE bill_id=?",Long.class,f.bill())).isEqualTo(1);
 }
 @Test void authoritativeWriteOffRestoresPointsAndPausedRestorationsWaitSafely(){
  var f=openBill();var q=redemption.preview(f.guest(),claims(f));redemption.redeem(f.guest(),claims(f),"redeem-void",100,q.billVersion(),340);assertThat(balance(f)).isEqualTo(900);
  policies.update(f.owner(),new LoyaltyPolicy.Policy(false,200L,3L,5L,17L,LoyaltyPolicy.Expiry.NEVER,null));bills.writeOff(f.owner(),f.bill(),"Synthetic write-off");assertThat(balance(f)).isEqualTo(900);
  policies.update(f.owner(),new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.NEVER,null));assertThat(reconciliation.reconcileBatch()).isGreaterThanOrEqualTo(1);assertThat(balance(f)).isEqualTo(1000);assertThat(db.queryForObject("SELECT status FROM bill WHERE id=?",String.class,f.bill())).isEqualTo("WRITTEN_OFF");
 }
 @Test void reversalAuditFailureRollsBackDebtAndLedger(){
  var f=fixture();paid(f,10100,"settle-rollback");confirmedRefund(f,10100,"SUCCEEDED");
  db.execute("CREATE FUNCTION fail_reverse_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='LOYALTY_REFUND_RECONCILED' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_reverse BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_reverse_audit()");
  try{assertThatThrownBy(()->reversals.reconcile(f.owner().restaurantId(),f.bill())).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_reverse ON audit_log");db.execute("DROP FUNCTION fail_reverse_audit()");}
  assertThat(balance(f)).isEqualTo(142);assertThat(debt(f)).isZero();assertThat(db.queryForObject("SELECT count(*) FROM loyalty_refund_effect WHERE bill_id=?",Long.class,f.bill())).isZero();reversals.reconcile(f.owner().restaurantId(),f.bill());assertThat(balance(f)).isZero();
 }
 @Test void confirmedProviderRefundFinalizationHasNoNetworkInsideTransaction(){
  var f=fixture();String order="order_"+UUID.randomUUID().toString().replace("-","");UUID pid=UUID.randomUUID();
  db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status,gateway_order_id,provider,currency) VALUES (?,?,?,'ONLINE',10100,'PENDING',?,?,'INR')",pid,f.owner().restaurantId(),f.bill(),order,gateway.name());online.apply(new com.infinitycorp.resto.billing.gateway.PaymentGateway.Event("evt_"+pid,order,"pay_"+pid,10100,"INR","CAPTURED"));assertThat(balance(f)).isEqualTo(142);
  UUID id=refunds.request(f.owner(),pid,10100,"Synthetic refund","refund-safe-key");refunds.process(id);refunds.process(id);assertThat(balance(f)).isZero();assertThat(debt(f)).isZero();org.mockito.Mockito.verify(gateway,org.mockito.Mockito.times(1)).refund(org.mockito.ArgumentMatchers.anyString(),org.mockito.ArgumentMatchers.eq(10100L),org.mockito.ArgumentMatchers.eq(id));
 }

 @Autowired LoyaltyExpiryJob expiry;
 void dueLot(Fixture f){
  policies.update(f.owner(),new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.DAYS,2));
  db.update("UPDATE bill SET status='PAID',paid_at=clock_timestamp()-interval '3 days' WHERE id=?",f.bill());
  tx(()->{earning.settled(f.owner().restaurantId(),f.bill());return true;});
 }
 @Test void expiryConsumesOnlyRemainingEarnedLotAndNeverManualCredits(){
  var f=fixture();dueLot(f);accounts.adjust(f.owner(),f.account(),-42,"Synthetic redemption","debit-lot",null,null);accounts.adjust(f.owner(),f.account(),50,"Manual credit","manual-credit",null,null);assertThat(balance(f)).isEqualTo(150);
  tx(()->expiry.expireBatch());assertThat(balance(f)).isEqualTo(50);expiry.expireBatch();assertThat(balance(f)).isEqualTo(50);
  assertThat(db.queryForObject("SELECT count(*) FROM loyalty_transaction WHERE bill_id=? AND source_operation='EXPIRY'",Long.class,f.bill())).isEqualTo(1);
  assertThat(db.queryForObject("SELECT sum(c.points)::bigint FROM loyalty_point_consumption c JOIN loyalty_transaction t ON t.restaurant_id=c.restaurant_id AND t.id=c.credit_id WHERE t.bill_id=? AND t.transaction_type='EARN'",Long.class,f.bill())).isEqualTo(142);
 }
 @Test void neverUnconfiguredFutureAndChangedPolicyDoNotExpire(){
  var f=fixture();dueLot(f);policies.update(f.owner(),new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.NEVER,null));expiry.expireBatch();assertThat(balance(f)).isEqualTo(142);
  policies.update(f.owner(),new LoyaltyPolicy.Policy(false,null,null,null,null,LoyaltyPolicy.Expiry.UNCONFIGURED,null));expiry.expireBatch();assertThat(balance(f)).isEqualTo(142);
  policies.update(f.owner(),new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.DAYS,30));expiry.expireBatch();assertThat(balance(f)).isZero(); // existing snapshot is not silently extended
  var future=fixture();policies.update(future.owner(),new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.DAYS,1));paid(future,10100,"future-lot-123");expiry.expireBatch();assertThat(balance(future)).isEqualTo(142);
 }
 @Test void concurrentExpiryWorkersAndRefundReversalNeverConsumeSamePointsTwice()throws Exception{
  var f=fixture();dueLot(f);
  // Refund only after an authoritative synthetic payment row exists.
  db.update("INSERT INTO payment(restaurant_id,bill_id,method,amount_paise,status,paid_at) VALUES (?,?,'CASH',10100,'SUCCEEDED',now())",f.owner().restaurantId(),f.bill());confirmedRefund(f,10100,"SUCCEEDED");
  try(var pool=Executors.newFixedThreadPool(3)){var a=pool.submit(()->expiry.expireBatch());var b=pool.submit(()->expiry.expireBatch());var c=pool.submit(()->reversals.reconcile(f.owner().restaurantId(),f.bill()));a.get(15,TimeUnit.SECONDS);b.get(15,TimeUnit.SECONDS);c.get(15,TimeUnit.SECONDS);}
  expiry.expireBatch();reversals.reconcile(f.owner().restaurantId(),f.bill());assertThat(balance(f)).isZero();assertThat(debt(f)).isZero();
  assertThat(db.queryForObject("SELECT coalesce(-sum(points_delta),0)::bigint FROM loyalty_transaction WHERE bill_id=? AND points_delta<0",Long.class,f.bill())).isEqualTo(142);
 }
 @Test void expiryAuditFailureRollsBackConsumptionAndIsRetrySafe(){
  var f=fixture();dueLot(f);db.execute("CREATE FUNCTION fail_expiry_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='LOYALTY_POINTS_EXPIRED' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_expiry BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_expiry_audit()");
  try{assertThatThrownBy(()->expiry.expireBatch()).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_expiry ON audit_log");db.execute("DROP FUNCTION fail_expiry_audit()");}
  assertThat(balance(f)).isEqualTo(142);assertThat(db.queryForObject("SELECT count(*) FROM loyalty_transaction WHERE bill_id=? AND source_operation='EXPIRY'",Long.class,f.bill())).isZero();expiry.expireBatch();assertThat(balance(f)).isZero();
 }

 @Autowired com.infinitycorp.resto.menu.service.MenuRecommendations recommendations;
 @Autowired com.infinitycorp.resto.menu.service.MenuService menus;
 UUID extraDish(Fixture f,String name){UUID category=db.queryForObject("SELECT id FROM menu_category WHERE restaurant_id=? LIMIT 1",UUID.class,f.owner().restaurantId());return menus.item(f.owner(),null,new com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest(category,name,"Synthetic description",1000L,500,com.infinitycorp.resto.menu.api.MenuDtos.VegType.VEG,0,com.infinitycorp.resto.menu.api.MenuDtos.Nutrient.NONE,"",10,0));}
 @Test void recommendationsHaveExplicitFallbackTenantScopeAndAvailabilityInvalidation(){
  var a=openBill();var b=openBill();UUID dish=extraDish(a,"Aardvark fallback");var fallback=recommendations.suggestions(a.owner().restaurantId(),null);assertThat(fallback).allMatch(r->r.reason().equals("MENU_ORDER")&&r.paidQuantity()==0);assertThat(fallback.getFirst().item().id()).isEqualTo(dish);
  assertThat(recommendations.suggestions(b.owner().restaurantId(),null)).noneMatch(r->r.item().id().equals(dish));assertThatThrownBy(()->recommendations.suggestions(b.owner().restaurantId(),dish)).isInstanceOf(AppException.class);
  menus.available(a.owner(),dish,false);assertThat(recommendations.suggestions(a.owner().restaurantId(),null)).noneMatch(r->r.item().id().equals(dish));
  UUID category=db.queryForObject("SELECT category_id FROM menu_item WHERE id=?",UUID.class,dish);menus.deactivate(a.owner(),category);assertThat(recommendations.suggestions(a.owner().restaurantId(),null)).isEmpty();
 }
 @Test void paidHistoryAndCoOrdersDriveRankingButCancelledAndOldHistoryDoNot(){
  var f=openBill();UUID anchor=db.queryForObject("SELECT id FROM menu_item WHERE restaurant_id=? LIMIT 1",UUID.class,f.owner().restaurantId());UUID pair=extraDish(f,"Co ordered dish");UUID order=db.queryForObject("SELECT id FROM customer_order WHERE restaurant_id=? LIMIT 1",UUID.class,f.owner().restaurantId());
  db.update("INSERT INTO order_item(restaurant_id,order_id,menu_item_id,name_snapshot,unit_price_paise,tax_rate_bp,qty) VALUES (?,?,?,'Co ordered dish',1000,500,2)",f.owner().restaurantId(),order,pair);var bill=bills.request(f.guest());paid(f,bill.duePaise(),"recommend-paid");
  var result=recommendations.suggestions(f.owner().restaurantId(),anchor);assertThat(result.getFirst().item().id()).isEqualTo(pair);assertThat(result.getFirst().reason()).isEqualTo("FREQUENTLY_ORDERED_TOGETHER");assertThat(result.getFirst().paidQuantity()).isEqualTo(2);assertThat(result.getFirst().coOrderedBatches()).isEqualTo(1);
  db.update("UPDATE customer_order SET placed_at=clock_timestamp()-interval '91 days' WHERE id=?",order);extraDish(f,"Version invalidator");assertThat(recommendations.suggestions(f.owner().restaurantId(),anchor)).allMatch(r->r.paidQuantity()==0&&r.coOrderedBatches()==0);
 }

 @Autowired AuditService audits;
 Fixture anotherBill(Fixture original){
  UUID rid=original.owner().restaurantId(),tid=UUID.randomUUID(),sid=UUID.randomUUID(),bid=UUID.randomUUID(),did=UUID.randomUUID();int number=db.queryForObject("SELECT max(number)+1 FROM dining_table WHERE restaurant_id=?",Integer.class,rid);
  db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,?,4,?)",tid,rid,number,UUID.randomUUID().toString());db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source,join_code) VALUES (?,?,?,'OCCUPIED','QR','ABCDEF')",sid,rid,tid);db.update("INSERT INTO bill(id,restaurant_id,session_id) VALUES (?,?,?)",bid,rid,sid);
  db.update("INSERT INTO loyalty_device_identity(id,restaurant_id,session_id,account_id,linked_at) VALUES (?,?,?,?,now())",did,rid,sid,original.account());db.update("INSERT INTO session_loyalty_nomination(restaurant_id,session_id,device_id,account_id) VALUES (?,?,?,?)",rid,sid,did,original.account());
  UUID cid=UUID.randomUUID(),item=UUID.randomUUID(),order=UUID.randomUUID();db.update("INSERT INTO menu_category(id,restaurant_id,name) VALUES (?,?,'Later category')",cid,rid);db.update("INSERT INTO menu_item(id,restaurant_id,category_id,name,price_paise) VALUES (?,?,?,'Later dish',10000)",item,rid,cid);db.update("INSERT INTO customer_order(id,restaurant_id,session_id,batch_no,placed_by,idempotency_key) VALUES (?,?,?,1,'CUSTOMER','later-fixture')",order,rid,sid);db.update("INSERT INTO order_item(restaurant_id,order_id,menu_item_id,name_snapshot,unit_price_paise,tax_rate_bp,qty) VALUES (?,?,?,'Later dish',10000,500,1)",rid,order,item);
  return new Fixture(original.owner(),new GuestSession(sid,tid,rid),bid,original.account(),did);
 }
 @Test void redemptionPreviewExpiresDuePointsBeforeTheyCanBeSpent(){
  var original=fixture();dueLot(original);var current=anotherBill(original);var q=redemption.preview(current.guest(),claims(current));assertThat(q.availablePoints()).isZero();assertThat(q.maximumPoints()).isZero();assertThat(balance(original)).isZero();assertThatThrownBy(()->redemption.redeem(current.guest(),claims(current),"expired-points",5,q.billVersion(),17)).isInstanceOf(AppException.class);
 }
 @Test void roundingPreviewShowsInvoiceSavingAndZeroBenefitCannotSpendPoints(){
  var f=openBill();var small=redemption.preview(f.guest(),claims(f),5L);assertThat(small.previewValuePaise()).isEqualTo(17);assertThat(small.payableReductionPaise()).isZero();assertThatThrownBy(()->redemption.redeem(f.guest(),claims(f),"no-benefit",5,small.billVersion(),17)).isInstanceOf(AppException.class);assertThat(balance(f)).isEqualTo(1000);
  var q=redemption.preview(f.guest(),claims(f),100L);assertThat(q.previewValuePaise()).isEqualTo(340);assertThat(q.currentPayablePaise()).isEqualTo(10500);assertThat(q.payableAfterPaise()).isEqualTo(10200);assertThat(q.payableReductionPaise()).isEqualTo(300);redemption.redeem(f.guest(),claims(f),"real-benefit",100,q.billVersion(),340);assertThat(balance(f)).isEqualTo(900);
 }
 @Test void multipleLotsAreConsumedDeterministicallyAndBatchRestartDrainsOnce(){
  var a=fixture();dueLot(a);var next=anotherBill(a);db.update("UPDATE bill SET status='PAID',subtotal_paise=10000,paid_at=clock_timestamp()-interval '4 days' WHERE id=?",next.bill());tx(()->{earning.settled(a.owner().restaurantId(),next.bill());return true;});accounts.adjust(a.owner(),a.account(),-160,"Synthetic spend","two-lot-spend",null,null);accounts.adjust(a.owner(),a.account(),25,"Manual credit","manual-kept",null,null);assertThat(balance(a)).isEqualTo(157);
  var b=fixture();dueLot(b);var one=new LoyaltyExpiryJob(db,audits,1,1000);for(int i=0;i<8;i++)assertThat(tx(()->one.expireBatch())).isLessThanOrEqualTo(1);assertThat(balance(a)).isEqualTo(25);assertThat(balance(b)).isZero();assertThat(tx(()->one.expireBatch())).isZero();
 }
 @Test void overflowCannotCommitPaymentOrAnInvalidLedgerBalance(){
  var f=fixture();policies.update(f.owner(),new LoyaltyPolicy.Policy(true,1L,Long.MAX_VALUE,5L,17L,LoyaltyPolicy.Expiry.NEVER,null));assertThatThrownBy(()->paid(f,10100,"overflow-123")).isInstanceOf(ArithmeticException.class);assertThat(balance(f)).isZero();assertThat(db.queryForObject("SELECT count(*) FROM payment WHERE bill_id=?",Long.class,f.bill())).isZero();assertThat(db.queryForObject("SELECT status FROM bill WHERE id=?",String.class,f.bill())).isEqualTo("PAYMENT_REQUESTED");
 }
 @Test void uncertainProviderRefundIsRecoveredWithoutSubmittingAgain(){
  var f=fixture();String order="order_"+UUID.randomUUID().toString().replace("-","");UUID pid=UUID.randomUUID();db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status,gateway_order_id,provider,currency) VALUES (?,?,?,'ONLINE',10100,'PENDING',?,?,'INR')",pid,f.owner().restaurantId(),f.bill(),order,gateway.name());online.apply(new com.infinitycorp.resto.billing.gateway.PaymentGateway.Event("evt_"+pid,order,"pay_"+pid,10100,"INR","CAPTURED"));UUID id=refunds.request(f.owner(),pid,10100,"Synthetic refund","refund-unknown-key");
  org.mockito.Mockito.when(gateway.refund(org.mockito.ArgumentMatchers.anyString(),org.mockito.ArgumentMatchers.eq(10100L),org.mockito.ArgumentMatchers.eq(id))).thenThrow(new IllegalStateException("Synthetic network uncertainty"));assertThatThrownBy(()->refunds.process(id)).isInstanceOf(AppException.class);assertThat(balance(f)).isEqualTo(142);assertThat(db.queryForObject("SELECT status FROM payment_refund WHERE id=?",String.class,id)).isEqualTo("UNKNOWN");refunds.process(id);
  db.update("UPDATE payment_refund SET attempted_at=clock_timestamp()-interval '6 minutes' WHERE id=?",id);org.mockito.Mockito.when(gateway.findRefund(org.mockito.ArgumentMatchers.anyString(),org.mockito.ArgumentMatchers.eq(id))).thenReturn(Optional.of(new com.infinitycorp.resto.billing.gateway.PaymentGateway.Refund("refund_"+id,"SUCCEEDED",10100)));refunds.process(id);assertThat(balance(f)).isZero();org.mockito.Mockito.verify(gateway,org.mockito.Mockito.times(1)).refund(org.mockito.ArgumentMatchers.anyString(),org.mockito.ArgumentMatchers.eq(10100L),org.mockito.ArgumentMatchers.eq(id));
 }

 @Test void actualRedemptionPartiallyConsumesEarnedLotThenExpiryHonorsDeadlineAcrossTimezones(){
  var original=fixture();policies.update(original.owner(),new LoyaltyPolicy.Policy(true,200L,3L,5L,17L,LoyaltyPolicy.Expiry.DAYS,2));
  db.update("UPDATE bill SET status='PAID',paid_at=clock_timestamp()-interval '2 days'+interval '20 seconds' WHERE id=?",original.bill());tx(()->{earning.settled(original.owner().restaurantId(),original.bill());return true;});
  var current=anotherBill(original);var q=redemption.preview(current.guest(),claims(current),100L);redemption.redeem(current.guest(),claims(current),"partial-earned-redemption",100,q.billVersion(),340);assertThat(balance(original)).isEqualTo(42);
  expiry.expireBatch();assertThat(balance(original)).isEqualTo(42); // strictly before the immutable deadline
  org.awaitility.Awaitility.await().atMost(java.time.Duration.ofSeconds(30)).pollInterval(java.time.Duration.ofMillis(100)).until(()->Boolean.TRUE.equals(db.queryForObject("SELECT expires_at<=clock_timestamp() FROM loyalty_bill_earning WHERE bill_id=?",Boolean.class,original.bill())));
  tx(()->{db.execute("SET LOCAL TIME ZONE 'Pacific/Auckland'");return new LoyaltyExpiryJob(db,audits,100,1000).expireBatch();});assertThat(balance(original)).isZero();expiry.expireBatch();assertThat(balance(original)).isZero();
  assertThat(db.queryForObject("SELECT -points_delta FROM loyalty_transaction WHERE bill_id=? AND source_operation='EXPIRY'",Long.class,original.bill())).isEqualTo(42);
 }
}

