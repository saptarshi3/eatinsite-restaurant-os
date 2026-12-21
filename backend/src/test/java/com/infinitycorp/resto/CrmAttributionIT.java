package com.infinitycorp.resto;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.crm.CrmAttributionService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import java.util.UUID;
import static org.assertj.core.api.Assertions.*;

@Testcontainers
class CrmAttributionIT {
    @Container static final PostgreSQLContainer<?> PG = new PostgreSQLContainer<>("postgres:16");
    @Container static final org.testcontainers.containers.GenericContainer<?> REDIS =
            new org.testcontainers.containers.GenericContainer<>("redis:7").withExposedPorts(6379);
    static JdbcTemplate db;
    static TransactionTemplate tx;
    static CrmAttributionService service;

    @BeforeAll static void initialize() {
        var source = new DriverManagerDataSource(PG.getJdbcUrl(), PG.getUsername(), PG.getPassword());
        Flyway.configure().dataSource(source).locations("classpath:db/migration").load().migrate();
        db = new JdbcTemplate(source);
        tx = new TransactionTemplate(new DataSourceTransactionManager(source));
        service = new CrmAttributionService(db, new AuditService(db, new ObjectMapper()));
    }

    record Fixture(AuthUser owner, UUID session, UUID customer, UUID proof) {}
    Fixture fixture() {
        UUID restaurant=UUID.randomUUID(), actor=UUID.randomUUID(), table=UUID.randomUUID();
        UUID session=UUID.randomUUID(), customer=UUID.randomUUID(), proof=UUID.randomUUID();
        db.update("INSERT INTO restaurant(id,name) VALUES (?,'Synthetic CRM2')", restaurant);
        db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Synthetic owner',?,?,'ACTIVE')",
                actor,restaurant,actor+"@example.invalid","+1"+String.format("%014d",Math.floorMod(actor.getMostSignificantBits(),100000000000000L)));
        db.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,1,4,?)",table,restaurant,table.toString());
        db.update("INSERT INTO table_session(id,restaurant_id,table_id,status,source) VALUES (?,?,?,'OCCUPIED','WAITER')",session,restaurant,table);
        db.update("INSERT INTO customer_profile(id,restaurant_id,normalized_phone) VALUES (?,?,'+919999999999')",customer,restaurant);
        db.update("INSERT INTO crm_identity_proof(id,restaurant_id,customer_id,session_id,expires_at) VALUES (?,?,?,?,clock_timestamp()+interval '5 minutes')",proof,restaurant,customer,session);
        return new Fixture(new AuthUser(actor,restaurant,Role.OWNER),session,customer,proof);
    }

    @Test void attributionIsTenantScopedAndIdempotent() {
        var f=fixture();
        assertThat((Long) tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),f.proof(),-1,null))).isEqualTo(0L);
        assertThat((Long) tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),f.proof(),0,null))).isEqualTo(0L);
        assertThat(db.queryForObject("SELECT count(*) FROM crm_attribution_event WHERE session_id=?",Long.class,f.session())).isEqualTo(1);
        assertThatThrownBy(()->tx.execute(s->service.attribute(new AuthUser(f.owner().userId(),UUID.randomUUID(),Role.OWNER),f.session(),f.customer(),f.proof(),0,null))).isInstanceOf(AppException.class);
        assertThatThrownBy(()->tx.execute(s->service.attribute(new AuthUser(f.owner().userId(),f.owner().restaurantId(),Role.WAITER),f.session(),f.customer(),f.proof(),0,null))).isInstanceOf(AppException.class);
        assertThatThrownBy(()->db.update("UPDATE crm_attribution_event SET reason='changed' WHERE session_id=?",f.session())).isInstanceOf(org.springframework.dao.DataAccessException.class);
        assertThatThrownBy(()->db.update("DELETE FROM crm_attribution_event WHERE session_id=?",f.session())).isInstanceOf(org.springframework.dao.DataAccessException.class);
        assertThatThrownBy(()->db.execute("TRUNCATE crm_attribution_event")).isInstanceOf(org.springframework.dao.DataAccessException.class);
    }

    @Test void invalidProofAndStaleVersionLeaveNoAttribution() {
        var f=fixture();
        assertThatThrownBy(()->tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),UUID.randomUUID(),-1,null))).isInstanceOf(AppException.class);
        assertThatThrownBy(()->tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),f.proof(),2,null))).isInstanceOf(AppException.class);
        assertThat(db.queryForObject("SELECT count(*) FROM crm_session_attribution WHERE session_id=?",Long.class,f.session())).isZero();
    }

    @Test void outerFailureRollsBackProofAttributionAndAudit() {
        var f=fixture();
        assertThatThrownBy(()->tx.execute(s->{service.attribute(f.owner(),f.session(),f.customer(),f.proof(),-1,null);throw new IllegalStateException("synthetic failure");})).isInstanceOf(IllegalStateException.class);
        assertThat(db.queryForObject("SELECT consumed_at IS NULL FROM crm_identity_proof WHERE id=?",Boolean.class,f.proof())).isTrue();
        assertThat(db.queryForObject("SELECT count(*) FROM crm_session_attribution WHERE session_id=?",Long.class,f.session())).isZero();
        assertThat(db.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=?",Long.class,f.owner().restaurantId())).isZero();
    }

    @Test void settledVisitRequiresOwnerAndReason() {
        var f=fixture();
        db.update("UPDATE table_session SET status='CLOSED' WHERE id=?",f.session());
        var manager=new AuthUser(f.owner().userId(),f.owner().restaurantId(),Role.MANAGER);
        assertThatThrownBy(()->tx.execute(s->service.attribute(manager,f.session(),f.customer(),f.proof(),-1,"Verified historical correction"))).isInstanceOf(AppException.class);
        assertThatThrownBy(()->tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),f.proof(),-1,null))).isInstanceOf(AppException.class);
        assertThat((Long)tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),f.proof(),-1,"Verified historical correction"))).isEqualTo(0L);
    }

    @Test void historyUsesDistinctBillAndPaymentGrains() {
        var f=fixture();
        tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),f.proof(),-1,null));
        UUID bill=UUID.randomUUID(),payment=UUID.randomUUID();
        db.update("INSERT INTO bill(id,restaurant_id,session_id,status,total_paise) VALUES (?,?,?,'PAYMENT_REQUESTED',50000)",bill,f.owner().restaurantId(),f.session());
        db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status) VALUES (?,?,?,'CASH',20000,'SUCCEEDED')",payment,f.owner().restaurantId(),bill);
        var controller=new com.infinitycorp.resto.crm.CrmTransactionController(db);
        var items=controller.transactions(f.owner(),f.customer(),25,0).getBody().items();
        assertThat(items).hasSize(1);
        assertThat(items.getFirst().billValuePaise()).isEqualTo(50000);
        assertThat(items.getFirst().grossCapturedPaise()).isEqualTo(20000);
        assertThat(items.getFirst().outstandingPaise()).isEqualTo(30000);
        for(int batch=1;batch<=2;batch++) db.update("INSERT INTO customer_order(restaurant_id,session_id,batch_no,placed_by,idempotency_key) VALUES (?,?,?,'WAITER',?)",
                f.owner().restaurantId(),f.session(),batch,"crm2-order-"+batch);
        db.update("INSERT INTO payment_refund(restaurant_id,payment_id,amount_paise,reason,idempotency_key,status,requested_by) VALUES (?,?,5000,'Synthetic refund','crm2-refund','SUCCEEDED',?)",
                f.owner().restaurantId(),payment,f.owner().userId());
        var totals=controller.summary(f.owner(),f.customer());
        assertThat(totals.visits()).isEqualTo(1);
        assertThat(totals.orders()).isEqualTo(2);
        assertThat(totals.bills()).isEqualTo(1);
        assertThat(totals.grossCapturedPaise()).isEqualTo(20000);
        assertThat(totals.refundedPaise()).isEqualTo(5000);
        assertThat(totals.retainedPaise()).isEqualTo(15000);
        assertThat(controller.history(f.owner(),f.customer(),25,0)).hasSize(1);
        assertThat(controller.orders(f.owner(),f.customer(),25,0)).hasSize(2);
    }

    @Test void concurrentAttributionHasOneWinner() throws Exception {
        var f=fixture();
        try(var workers=java.util.concurrent.Executors.newFixedThreadPool(2)) {
            var start=new java.util.concurrent.CountDownLatch(1);
            java.util.concurrent.Callable<Boolean> work=()->{start.await();try {
                tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),f.proof(),-1,null));return true;
            } catch(AppException rejected){return false;}};
            var first=workers.submit(work);var second=workers.submit(work);start.countDown();
            assertThat(java.util.List.of(first.get(20,java.util.concurrent.TimeUnit.SECONDS),second.get(20,java.util.concurrent.TimeUnit.SECONDS))).containsExactlyInAnyOrder(true,false);
        }
        assertThat(db.queryForObject("SELECT count(*) FROM crm_attribution_event WHERE session_id=?",Long.class,f.session())).isEqualTo(1);
    }

    @Test void expiredProofAndForeignCustomerCannotBeAttributed() {
        var f=fixture();var other=fixture();
        db.update("UPDATE crm_identity_proof SET verified_at=clock_timestamp()-interval '10 minutes',expires_at=clock_timestamp()-interval '5 minutes' WHERE id=?",f.proof());
        assertThatThrownBy(()->tx.execute(s->service.attribute(f.owner(),f.session(),f.customer(),f.proof(),-1,null))).isInstanceOf(AppException.class);
        assertThatThrownBy(()->tx.execute(s->service.attribute(f.owner(),f.session(),other.customer(),other.proof(),-1,null))).isInstanceOf(AppException.class);
    }

    @Test void independentOtpBindsContextConsumesProofAndLeavesLoyaltyUntouched() {
        var f=fixture();
        var connection=new org.springframework.data.redis.connection.lettuce.LettuceConnectionFactory(REDIS.getHost(),REDIS.getMappedPort(6379));
        connection.afterPropertiesSet();
        try {
            var redis=new org.springframework.data.redis.core.StringRedisTemplate(connection);
            var limits=new com.infinitycorp.resto.auth.service.AuthRateLimit(redis);
            var hashes=new com.infinitycorp.resto.loyalty.identity.LoyaltyDeviceTokens(
                    "synthetic-crm-test-otp-key-at-least-32-bytes","synthetic-crm-test-session-key-at-least-32-bytes",new org.springframework.mock.env.MockEnvironment());
            String[] delivered={null};
            var controller=new com.infinitycorp.resto.crm.CrmVerificationController(db,redis,limits,hashes,
                    (phone,code)->delivered[0]=code,service,new DataSourceTransactionManager(db.getDataSource()));
            var request=new org.springframework.mock.web.MockHttpServletRequest();
            request.setRemoteAddr("192.0.2.1");
            var sent=controller.send(f.owner(),f.session(),new com.infinitycorp.resto.crm.CrmVerificationController.Send(f.customer(),true),request);
            assertThat(delivered[0]).matches("[0-9]{6}");
            assertThat(redis.getExpire("crm-otp:"+sent.challengeId())).isBetween(1L,300L);
            assertThatThrownBy(()->controller.send(f.owner(),f.session(),new com.infinitycorp.resto.crm.CrmVerificationController.Send(f.customer(),true),request)).isInstanceOf(AppException.class);
            var body=new com.infinitycorp.resto.crm.CrmVerificationController.Verify(f.customer(),sent.challengeId(),delivered[0],-1,null);
            var wrongActor=new AuthUser(UUID.randomUUID(),f.owner().restaurantId(),Role.MANAGER);
            assertThatThrownBy(()->controller.verify(wrongActor,f.session(),body,request)).isInstanceOf(AppException.class);
            assertThat(controller.verify(f.owner(),f.session(),body,request)).containsEntry("version",0L);
            assertThatThrownBy(()->controller.verify(f.owner(),f.session(),body,request)).isInstanceOf(AppException.class);
            assertThat(db.queryForObject("SELECT phone_verified FROM customer_profile WHERE id=?",Boolean.class,f.customer())).isTrue();
            assertThat(db.queryForObject("SELECT loyalty_account_id IS NULL FROM customer_profile WHERE id=?",Boolean.class,f.customer())).isTrue();
            assertThat(db.queryForObject("SELECT count(*) FROM loyalty_account WHERE restaurant_id=?",Long.class,f.owner().restaurantId())).isZero();
        } finally {connection.destroy();}
    }

    @Test void restrictedRuntimeCanAttributeAndReadButCannotMutateHistory() {
        var f=fixture();
        tx.execute(s->{db.execute("SET LOCAL ROLE resto_runtime");return service.attribute(f.owner(),f.session(),f.customer(),f.proof(),-1,null);});
        var summary=tx.execute(s->{db.execute("SET LOCAL ROLE resto_runtime");return new com.infinitycorp.resto.crm.CrmTransactionController(db).summary(f.owner(),f.customer());});
        assertThat(summary.visits()).isEqualTo(1);
        assertThatThrownBy(()->tx.execute(s->{db.execute("SET LOCAL ROLE resto_runtime");db.update("DELETE FROM crm_attribution_event WHERE session_id=?",f.session());return null;})).isInstanceOf(org.springframework.dao.DataAccessException.class);
    }

    @Test void legacyLoyaltyRemainsVisibleAndConflictingReplacementIsRejected() {
        var f=fixture();var account=UUID.randomUUID();var device=UUID.randomUUID();
        db.update("INSERT INTO loyalty_account(id,restaurant_id,normalized_phone) VALUES (?,?,'+919999999999')",account,f.owner().restaurantId());
        db.update("UPDATE customer_profile SET loyalty_account_id=? WHERE id=?",account,f.customer());
        db.update("INSERT INTO loyalty_device_identity(id,restaurant_id,session_id,account_id) VALUES (?,?,?,?)",device,f.owner().restaurantId(),f.session(),account);
        db.update("INSERT INTO session_loyalty_nomination(restaurant_id,session_id,device_id,account_id) VALUES (?,?,?,?)",f.owner().restaurantId(),f.session(),device,account);
        var history=new com.infinitycorp.resto.crm.CrmTransactionController(db).transactions(f.owner(),f.customer(),25,0).getBody();
        assertThat(history.items()).hasSize(1);
        assertThat(history.items().getFirst().attributionSource()).isEqualTo("LEGACY_LOYALTY");
        UUID replacement=UUID.randomUUID(),proof=UUID.randomUUID();
        db.update("INSERT INTO customer_profile(id,restaurant_id,normalized_phone) VALUES (?,?,'+919000000104')",replacement,f.owner().restaurantId());
        db.update("INSERT INTO crm_identity_proof(id,restaurant_id,session_id,customer_id,expires_at) VALUES (?,?,?,?,clock_timestamp()+interval '5 minutes')",proof,f.owner().restaurantId(),f.session(),replacement);
        assertThatThrownBy(()->tx.execute(s->service.attribute(f.owner(),f.session(),replacement,proof,-1,null))).isInstanceOf(AppException.class).hasMessageContaining("loyalty attribution");
    }
}
