package com.infinitycorp.resto;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Real services are required; absence of Docker must fail rather than skip this gate. */
@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class InfrastructureIT {
    @Container @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16");
    @Container
    static final GenericContainer<?> REDIS = new GenericContainer<>("redis:7").withExposedPorts(6379);

    @DynamicPropertySource
    static void redisProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.flyway.url", POSTGRES::getJdbcUrl);
        registry.add("spring.flyway.user", POSTGRES::getUsername);
        registry.add("spring.flyway.password", POSTGRES::getPassword);
        registry.add("app.auth.require-owner-mfa", () -> "false");
        registry.add("MFA_ENCRYPTION_KEY", () -> "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
        registry.add("OTP_HMAC_SECRET", () -> "test-only-otp-hmac-secret-of-thirty-two-bytes");
        registry.add("JWT_SESSION_SECRET", () -> "test-only-independent-session-signing-key-32-bytes");
        registry.add("app.jwt.secret", () -> "test-only-signing-key-of-at-least-thirty-two-bytes");
        registry.add("spring.data.redis.host", REDIS::getHost);
        registry.add("spring.data.redis.port", () -> REDIS.getMappedPort(6379));
        registry.add("spring.data.redis.password", () -> "");
    }

    @Autowired MockMvc http;
    @Autowired JdbcTemplate jdbc;

    @Test void infrastructureIsHealthyAndMigrationApplied() throws Exception {
        http.perform(get("/actuator/health")).andExpect(status().isOk());
        assertThat(jdbc.queryForObject("SELECT version FROM schema_marker", Integer.class)).isEqualTo(1);
    }

    @Test void businessAndDocumentationRoutesAreClosed() throws Exception {
        for (String path : new String[]{"/api/admin/tables", "/api/session", "/v3/api-docs"}) {
            http.perform(get(path)).andExpect(status().isUnauthorized()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("code").value(path.equals("/api/session")?"BAD_GUEST_TOKEN":"UNAUTHORIZED"));
        }
    }

    @Test void csrfDenialIsSafeJson() throws Exception {
        http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/unknown-protected-path"))
            .andExpect(status().isForbidden()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("code").value("FORBIDDEN"));
    }

    @Test void databaseRejectsCrossTenantLinksAndDuplicateOwners() {
        var a=java.util.UUID.randomUUID(); var b=java.util.UUID.randomUUID();
        jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?), (?,?)",a,"A",b,"B");
        var table=java.util.UUID.randomUUID();
        jdbc.update("INSERT INTO dining_table(id,restaurant_id,number,capacity,qr_token) VALUES (?,?,1,4,?)",table,a,java.util.UUID.randomUUID().toString());
        assertThat(org.assertj.core.api.Assertions.catchThrowable(()->jdbc.update("INSERT INTO table_session(restaurant_id,table_id,status,source) VALUES (?,?,'BROWSING','QR')",b,table))).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
        jdbc.update("INSERT INTO table_session(restaurant_id,table_id,status,source) VALUES (?,?,'BROWSING','QR')",a,table);
        assertThat(org.assertj.core.api.Assertions.catchThrowable(()->jdbc.update("INSERT INTO table_session(restaurant_id,table_id,status,source) VALUES (?,?,'BROWSING','QR')",a,table))).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
        jdbc.update("INSERT INTO app_user(restaurant_id,role,full_name,email,phone,status) VALUES (?,'OWNER','Owner',?,?,'INVITED')",a,a+"@test.invalid",a.toString().substring(0,18));
        assertThat(org.assertj.core.api.Assertions.catchThrowable(()->jdbc.update("INSERT INTO app_user(restaurant_id,role,full_name,email,phone,status) VALUES (?,'OWNER','Other',?,?,'INVITED')",a,b+"@test.invalid",b.toString().substring(0,18)))).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
    }

    @Test void auditRuntimeRoleCannotDeleteAndCorrelationIsSafe() throws Exception {
        assertThat(jdbc.queryForObject("SELECT has_table_privilege('resto_runtime','audit_log','DELETE')",Boolean.class)).isFalse();
        assertThat(jdbc.queryForObject("SELECT has_table_privilege('resto_runtime','audit_log','INSERT')",Boolean.class)).isTrue();
        http.perform(get("/api/session").header("X-Request-Id","safe-request-123"))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header().string("X-Request-Id","safe-request-123"));
    }

    @Autowired com.infinitycorp.resto.common.AuditService audit;
    @Autowired org.springframework.transaction.PlatformTransactionManager transactions;
    @Autowired jakarta.persistence.EntityManagerFactory entities;
    @Autowired org.springframework.core.env.Environment environment;

    @Test void mappedSchemaDriftIsDetected() {
        var schema=entities.unwrap(org.hibernate.SessionFactory.class).getSchemaManager();
        schema.validateMappedObjects();
        jdbc.execute("ALTER TABLE menu_category RENAME COLUMN name TO missing_name");
        try { org.assertj.core.api.Assertions.assertThatThrownBy(schema::validateMappedObjects).isInstanceOf(org.hibernate.tool.schema.spi.SchemaManagementException.class); }
        finally { jdbc.execute("ALTER TABLE menu_category RENAME COLUMN missing_name TO name"); }
        jdbc.execute("ALTER TABLE menu_category ALTER COLUMN sort_order TYPE text USING sort_order::text");
        try { org.assertj.core.api.Assertions.assertThatThrownBy(schema::validateMappedObjects).isInstanceOf(org.hibernate.tool.schema.spi.SchemaManagementException.class); }
        finally { jdbc.execute("ALTER TABLE menu_category ALTER COLUMN sort_order TYPE int USING sort_order::integer"); }
        schema.validateMappedObjects();
    }

    @Test void auditCommitsAndRollsBackWithBusinessWork() throws Exception {
        String provisioning=java.nio.file.Files.readString(java.nio.file.Path.of("ops/runtime-role.sql"));
        jdbc.execute(provisioning); jdbc.execute(provisioning);
        var actor=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),java.util.UUID.randomUUID(),com.infinitycorp.resto.common.Role.OWNER);
        var tx=new org.springframework.transaction.support.TransactionTemplate(transactions);
        tx.executeWithoutResult(st->{jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",actor.restaurantId(),"Audit test");audit.log(actor,"TEST_COMMIT","restaurant",actor.restaurantId().toString(),java.util.Map.of());});
        assertThat(jdbc.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=?",Long.class,actor.restaurantId())).isEqualTo(1);
        tx.executeWithoutResult(st->{jdbc.update("UPDATE restaurant SET name='rolled back' WHERE id=?",actor.restaurantId());audit.log(actor,"TEST_ROLLBACK","restaurant",null,java.util.Map.of());st.setRollbackOnly();});
        assertThat(jdbc.queryForObject("SELECT name FROM restaurant WHERE id=?",String.class,actor.restaurantId())).isEqualTo("Audit test");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM audit_log WHERE restaurant_id=?",Long.class,actor.restaurantId())).isEqualTo(1);
        // The test migration connection is the owner; exercise runtime permissions on one physical connection.
        jdbc.execute((org.springframework.jdbc.core.ConnectionCallback<Void>) c->{
          try(var statement=c.createStatement()) {
            statement.execute("SET ROLE resto_runtime");
            try {
              statement.execute("INSERT INTO audit_log(action) VALUES ('RUNTIME_INSERT')");
              for(String sql:new String[]{"UPDATE audit_log SET action='tamper'","DELETE FROM audit_log","TRUNCATE audit_log","UPDATE flyway_schema_history SET success=false"}) {
                org.assertj.core.api.Assertions.assertThatThrownBy(()->statement.execute(sql)).isInstanceOf(java.sql.SQLException.class).satisfies(e->assertThat(((java.sql.SQLException)e).getSQLState()).isEqualTo("42501"));
              }
            } finally { statement.execute("RESET ROLE"); }
          } return null;
        });
        assertThat(jdbc.queryForObject("SELECT current_user",String.class)).isNotBlank();
    }

    @Test void developmentFixturesAreScopedAndRepeatable() throws Exception {
        String id="00000000-0000-0000-0000-000000000001";
        boolean dev=environment.matchesProfiles("dev");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM restaurant WHERE id=CAST(? AS uuid)",Long.class,id)).isEqualTo(dev?1:0);
        if(!dev) return;
        String seed=new org.springframework.core.io.ClassPathResource("db/dev/R__demo_seed.sql").getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        jdbc.execute(seed); jdbc.execute(seed);
        for(var expected:java.util.Map.of("dining_table",10L,"menu_category",3L,"menu_item",15L,"app_user",1L).entrySet())
          assertThat(jdbc.queryForObject("SELECT count(*) FROM "+expected.getKey()+" WHERE restaurant_id=CAST(? AS uuid)",Long.class,id)).isEqualTo(expected.getValue());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM app_user WHERE restaurant_id=CAST(? AS uuid) AND (status<>'INVITED' OR password_hash IS NOT NULL)",Long.class,id)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM password_token WHERE restaurant_id='00000000-0000-0000-0000-000000000001'",Long.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM refresh_token WHERE restaurant_id='00000000-0000-0000-0000-000000000001'",Long.class)).isZero();
    }

    @org.springframework.boot.test.mock.mockito.MockBean com.infinitycorp.resto.auth.service.LinkDelivery linkDelivery;
    @Autowired com.infinitycorp.resto.auth.service.PasswordLinks passwordLinks;
    @Autowired com.infinitycorp.resto.auth.service.StaffMfa mfa;
    @Autowired com.infinitycorp.resto.auth.repo.AuthRepository authRepository;
    @Autowired org.springframework.security.crypto.password.PasswordEncoder passwords;
    @Autowired com.infinitycorp.resto.auth.service.AuthService authentication;
    @Autowired com.infinitycorp.resto.auth.service.StaffJwt staffJwt;
    @Test void staffProfileReturnsOnlyAuthenticatedRestaurantMetadata() throws Exception {
        var first = java.util.UUID.randomUUID();
        var second = java.util.UUID.randomUUID();
        var user = java.util.UUID.randomUUID();
        jdbc.update("INSERT INTO restaurant(id,name,address,timezone) VALUES (?,?,?,?)", first,"First fixture","First address","Asia/Kolkata");
        jdbc.update("INSERT INTO restaurant(id,name,address,timezone) VALUES (?,?,?,?)", second,"Second fixture","Other address","UTC");
        jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Owner',?,?,'ACTIVE')",user,first,user+"@test.invalid",user.toString().substring(0,18));
        var token = staffJwt.issue(authRepository.id(user).orElseThrow());
        http.perform(get("/api/auth/me").param("restaurantId",second.toString()).header("Authorization","Bearer "+token))
            .andExpect(status().isOk())
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("restaurantId").value(first.toString()))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("restaurantName").value("First fixture"))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("restaurantAddress").value("First address"))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("restaurantTimezone").value("Asia/Kolkata"));
        http.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }
    @Test void staffLoginRefreshReplayRevocationAndLockout() throws Exception {
        var rid=java.util.UUID.randomUUID();var uid=java.util.UUID.randomUUID();String token=com.infinitycorp.resto.auth.service.Tokens.random();
        jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Authentication test");
        jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Owner',?,?,'INVITED')",uid,rid,uid+"@test.invalid",uid.toString().substring(0,18));
        jdbc.update("INSERT INTO password_token(user_id,restaurant_id,token_hash,purpose,expires_at) VALUES (?,?,?,'INVITE',now()+interval '1 hour')",uid,rid,com.infinitycorp.resto.auth.service.Tokens.hash(token));
        authentication.setPassword(token,"Strong-test-password-123!");
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.setPassword(token,"Strong-test-password-123!")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/login").contentType("application/json").content("{\"identifier\":\""+uid+"@test.invalid\",\"password\":\"Strong-test-password-123!\"}"))
            .andExpect(status().isOk()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie().httpOnly("rt",true)).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie().secure("rt",true))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("accessToken").isString()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("refreshRaw").doesNotExist());
        var login=authentication.login(uid+"@test.invalid","Strong-test-password-123!");
        http.perform(get("/api/auth/me").header("Authorization","Bearer "+login.accessToken())).andExpect(status().isOk()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("restaurantId").value(rid.toString()));
        http.perform(get("/api/auth/me").header("Authorization","Bearer invalid.token.value")).andExpect(status().isUnauthorized());
        jdbc.update("UPDATE app_user SET status='SUSPENDED' WHERE id=?",uid);
        http.perform(get("/api/auth/me").header("Authorization","Bearer "+login.accessToken())).andExpect(status().isUnauthorized());
        jdbc.update("UPDATE app_user SET status='ACTIVE' WHERE id=?",uid);
        var rotated=authentication.refresh(login.refreshRaw());
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.refresh(login.refreshRaw())).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.refresh(rotated.refreshRaw())).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        authentication.logout(new com.infinitycorp.resto.common.AuthUser(uid,rid,com.infinitycorp.resto.common.Role.OWNER),"",true);
        http.perform(get("/api/auth/me").header("Authorization","Bearer "+login.accessToken())).andExpect(status().isUnauthorized());
        for(int n=0;n<5;n++) org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.login(uid+"@test.invalid","wrong-password")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.login(uid+"@test.invalid","Strong-test-password-123!")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/refresh").header("Origin","https://evil.invalid")).andExpect(status().isForbidden());
    }

    @Test void provisioningAndPasswordResetUseOneTimeHashedLinks() throws Exception {
        String email=java.util.UUID.randomUUID()+"@example.invalid";
        passwordLinks.provision("Product test","Owner",email,"+919"+System.nanoTime()%1000000000);
        var capture=org.mockito.ArgumentCaptor.forClass(String.class);
        org.mockito.Mockito.verify(linkDelivery).send(org.mockito.ArgumentMatchers.eq(email),capture.capture());
        String invite=capture.getValue();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM password_token WHERE token_hash=?",Long.class,com.infinitycorp.resto.auth.service.Tokens.hash(invite))).isEqualTo(1);
        authentication.setPassword(invite,"Initial-Password-123!");
        passwordLinks.forgot(email);
        var all=org.mockito.ArgumentCaptor.forClass(String.class);
        org.mockito.Mockito.verify(linkDelivery,org.mockito.Mockito.times(2)).send(org.mockito.ArgumentMatchers.eq(email),all.capture());
        String reset=all.getAllValues().getLast();
        authentication.setPassword(reset,"New-Password-456!");
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.login(email,"Initial-Password-123!")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        assertThat(authentication.login(email,"New-Password-456!").accessToken()).isNotBlank();
        var ownerId=jdbc.queryForObject("SELECT id FROM app_user WHERE email=?",java.util.UUID.class,email);
        assertThat(new com.infinitycorp.resto.auth.service.StaffMfa(authRepository,"",true).verify(ownerId,null)).isFalse();
        mfa.enroll(email);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.login(email,"New-Password-456!")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        byte[] encrypted=java.util.Base64.getDecoder().decode(jdbc.queryForObject("SELECT mfa_secret FROM app_user WHERE email=?",String.class,email));
        var cipher=javax.crypto.Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(javax.crypto.Cipher.DECRYPT_MODE,new javax.crypto.spec.SecretKeySpec(new byte[32],"AES"),new javax.crypto.spec.GCMParameterSpec(128,java.util.Arrays.copyOf(encrypted,12)));
        byte[] seed=cipher.doFinal(java.util.Arrays.copyOfRange(encrypted,12,encrypted.length));
        String code=com.infinitycorp.resto.auth.service.StaffMfa.totp(seed,java.time.Instant.now().getEpochSecond()/30);
        assertThat(authentication.login(email,"New-Password-456!",code).accessToken()).isNotBlank();
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.login(email,"New-Password-456!",code)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);

        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.setPassword(reset,"Other-Password-789!")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
    }

    @org.springframework.boot.test.mock.mockito.MockBean com.infinitycorp.resto.staff.service.SmsSender smsSender;
    @org.springframework.boot.test.mock.mockito.MockBean com.infinitycorp.resto.staff.service.CaptchaVerifier captchaVerifier;
    @org.springframework.boot.test.mock.mockito.MockBean com.infinitycorp.resto.common.StorageService storage;
    @Autowired com.infinitycorp.resto.staff.service.OnboardingService onboarding;
    @Autowired com.infinitycorp.resto.staff.service.StaffService staffService;
    @Autowired org.springframework.data.redis.core.StringRedisTemplate redis;

    @Test void waiterOnboardingTenantReviewAndRevocation() {
        var rid=java.util.UUID.randomUUID();var adminId=java.util.UUID.randomUUID();
        jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Onboarding test");
        jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Owner',?,?,'INVITED')",adminId,rid,adminId+"@example.invalid",adminId.toString().substring(0,18));
        var admin=new com.infinitycorp.resto.common.AuthUser(adminId,rid,com.infinitycorp.resto.common.Role.OWNER);
        String invite=onboarding.rotate(admin);String phone="+919"+String.format("%09d",new java.security.SecureRandom().nextInt(1000000000));
        org.mockito.Mockito.when(captchaVerifier.verify(org.mockito.ArgumentMatchers.anyString(),org.mockito.ArgumentMatchers.anyString())).thenReturn(true);
        onboarding.send(phone,invite,"test","127.0.0.2");
        var otp=org.mockito.ArgumentCaptor.forClass(String.class);org.mockito.Mockito.verify(smsSender).send(org.mockito.ArgumentMatchers.eq(phone),otp.capture());
        String proof=onboarding.verify(phone,invite,otp.getValue(),"127.0.0.2");
        org.assertj.core.api.Assertions.assertThatThrownBy(()->onboarding.verify(phone,invite,otp.getValue(),"127.0.0.2")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        org.mockito.Mockito.when(storage.document(org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.any(),org.mockito.ArgumentMatchers.any())).thenReturn(new com.infinitycorp.resto.common.StorageService.Stored("private-key","application/pdf"));
        String email=java.util.UUID.randomUUID()+"@example.invalid";
        var id=staffService.register(proof,invite,"Waiter",email,phone,"Waiter-Password-123!","Waiter-Password-123!",new org.springframework.mock.web.MockMultipartFile("document","id.pdf","application/pdf","%PDF-1.7".getBytes()));
        assertThat(jdbc.queryForObject("SELECT shift_managed FROM app_user WHERE id=?",Boolean.class,id)).isTrue();
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.login(email,"Waiter-Password-123!")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        var outsider=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),java.util.UUID.randomUUID(),com.infinitycorp.resto.common.Role.OWNER);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->staffService.review(outsider,id,"APPROVED",null)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->staffService.document(outsider,id)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        staffService.review(admin,id,"APPROVED",null);
        var login=authentication.login(email,"Waiter-Password-123!");assertThat(login.role()).isEqualTo("WAITER");
        staffService.suspend(admin,id);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.refresh(login.refreshRaw())).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        String rotated=onboarding.rotate(admin);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->onboarding.invitation(invite)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        assertThat(onboarding.invitation(rotated)).isEqualTo(rid);
    }

    @Test void otpExpiresAndSixWrongAttemptsBurnTheCode() {
        var rid=java.util.UUID.randomUUID();jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"OTP test");
        var admin=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),rid,com.infinitycorp.resto.common.Role.OWNER);String invite=onboarding.rotate(admin);
        org.mockito.Mockito.when(captchaVerifier.verify(org.mockito.ArgumentMatchers.anyString(),org.mockito.ArgumentMatchers.anyString())).thenReturn(true);
        String phone="+918"+String.format("%09d",new java.security.SecureRandom().nextInt(1000000000));
        onboarding.send(phone,invite,"test","127.0.0.3");var capture=org.mockito.ArgumentCaptor.forClass(String.class);org.mockito.Mockito.verify(smsSender).send(org.mockito.ArgumentMatchers.eq(phone),capture.capture());
        String key="otp:"+com.infinitycorp.resto.auth.service.Tokens.hash(phone+":"+com.infinitycorp.resto.auth.service.Tokens.hash(invite));
        assertThat(redis.getExpire(key)).isBetween(290L,300L);
        String wrong=capture.getValue().equals("000000")?"000001":"000000";
        for(int n=0;n<6;n++)org.assertj.core.api.Assertions.assertThatThrownBy(()->onboarding.verify(phone,invite,wrong,"127.0.0.3")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        assertThat(redis.hasKey(key)).isFalse();
        String expiredPhone="+917"+String.format("%09d",new java.security.SecureRandom().nextInt(1000000000));
        onboarding.send(expiredPhone,invite,"test","127.0.0.3");var expiredOtp=org.mockito.ArgumentCaptor.forClass(String.class);org.mockito.Mockito.verify(smsSender).send(org.mockito.ArgumentMatchers.eq(expiredPhone),expiredOtp.capture());
        String expiredKey="otp:"+com.infinitycorp.resto.auth.service.Tokens.hash(expiredPhone+":"+com.infinitycorp.resto.auth.service.Tokens.hash(invite));
        redis.expire(expiredKey,java.time.Duration.ofMillis(100));
        org.awaitility.Awaitility.await().atMost(java.time.Duration.ofSeconds(2)).until(()->!Boolean.TRUE.equals(redis.hasKey(expiredKey)));
        org.assertj.core.api.Assertions.assertThatThrownBy(()->onboarding.verify(expiredPhone,invite,expiredOtp.getValue(),"127.0.0.3")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);

        org.assertj.core.api.Assertions.assertThatThrownBy(()->onboarding.verify(phone,invite,capture.getValue(),"127.0.0.3")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
    }

    @Autowired com.infinitycorp.resto.menu.service.MenuService menuService;
    @Test void tenantMenuCacheAndCategoryVisibility() {
        var rid=java.util.UUID.randomUUID();jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Menu test");
        var admin=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),rid,com.infinitycorp.resto.common.Role.OWNER);
        var category=menuService.category(admin,null,new com.infinitycorp.resto.menu.api.MenuDtos.CategoryRequest("Mains",0,true));
        var request=new com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest(category,"Dish","Description",10000L,500,com.infinitycorp.resto.menu.api.MenuDtos.VegType.VEG,1,com.infinitycorp.resto.menu.api.MenuDtos.Nutrient.PROTEIN,"milk",15,0);
        var item=menuService.item(admin,null,request);assertThat(menuService.menu(rid).getFirst().items().getFirst().available()).isTrue();
        menuService.available(admin,item,false);assertThat(menuService.menu(rid).getFirst().items().getFirst().available()).isFalse();
        var changed=new com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest(category,"Dish","Description",12000L,500,com.infinitycorp.resto.menu.api.MenuDtos.VegType.VEG,1,com.infinitycorp.resto.menu.api.MenuDtos.Nutrient.PROTEIN,"milk",15,0);
        menuService.item(admin,item,changed);assertThat(menuService.menu(rid).getFirst().items().getFirst().pricePaise()).isEqualTo(12000);
        var other=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),java.util.UUID.randomUUID(),com.infinitycorp.resto.common.Role.OWNER);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->menuService.available(other,item,true)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        menuService.deactivate(admin,category);assertThat(menuService.menu(rid)).isEmpty();
        menuService.category(admin,category,new com.infinitycorp.resto.menu.api.MenuDtos.CategoryRequest("Mains",0,true));assertThat(menuService.menu(rid)).hasSize(1);
        var menuKeys=redis.keys("menu:"+rid+":*");if(menuKeys!=null && !menuKeys.isEmpty())redis.delete(menuKeys);
        assertThat(menuService.menu(rid).getFirst().items().getFirst().pricePaise()).isEqualTo(12000);

    }

    @Autowired com.infinitycorp.resto.tables.service.TableService tablesService;
    @Test void tableQrRotationAssignmentAndTenantFiltering() throws Exception {
        var rid=java.util.UUID.randomUUID();jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Tables test");
        var admin=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),rid,com.infinitycorp.resto.common.Role.OWNER);
        var id=tablesService.save(admin,null,new com.infinitycorp.resto.tables.api.TableDtos.Request(1,4,"Main"));
        byte[] png=tablesService.qr(admin,id);
        var image=javax.imageio.ImageIO.read(new java.io.ByteArrayInputStream(png));var bitmap=new com.google.zxing.BinaryBitmap(new com.google.zxing.common.HybridBinarizer(new com.google.zxing.client.j2se.BufferedImageLuminanceSource(image)));
        String url=new com.google.zxing.MultiFormatReader().decode(bitmap,java.util.Map.of(com.google.zxing.DecodeHintType.PURE_BARCODE,true)).getText();assertThat(url).contains("/t/").doesNotContain(id.toString());
        String previous=jdbc.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,id);tablesService.rotate(admin,id);assertThat(jdbc.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,id)).isNotEqualTo(previous);
        var waiter=java.util.UUID.randomUUID();jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'WAITER','Waiter',?,?,'ACTIVE')",waiter,rid,waiter+"@test.invalid",waiter.toString().substring(0,18));
        tablesService.assign(admin,id,waiter);tablesService.assign(admin,id,waiter);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM waiter_assignment WHERE table_id=? AND valid_to IS NULL",Long.class,id)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM waiter_assignment WHERE table_id=?",Long.class,id)).isEqualTo(2);
        assertThat(tablesService.map(admin).getFirst().status()).isEqualTo("FREE");
        var outsider=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),java.util.UUID.randomUUID(),com.infinitycorp.resto.common.Role.OWNER);
        assertThat(tablesService.map(outsider)).isEmpty();org.assertj.core.api.Assertions.assertThatThrownBy(()->tablesService.qr(outsider,id)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
    }

    @Autowired com.infinitycorp.resto.sessions.service.SessionService sessionService;
    @Autowired com.infinitycorp.resto.sessions.service.QrScanFacade scanService;
    @Autowired com.infinitycorp.resto.sessions.service.GuestTokens guestTokens;
    @Test void concurrentPhonesJoinOneSessionAndExpiryRespectsOrders() throws Exception {
        var rid=java.util.UUID.randomUUID();jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Session test");
        var admin=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),rid,com.infinitycorp.resto.common.Role.OWNER);
        var table=tablesService.save(admin,null,new com.infinitycorp.resto.tables.api.TableDtos.Request(1,4,"Main"));String qr=jdbc.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,table);
        var pool=java.util.concurrent.Executors.newFixedThreadPool(8);var gate=new java.util.concurrent.CountDownLatch(1);var tasks=new java.util.ArrayList<java.util.concurrent.Future<com.infinitycorp.resto.sessions.service.SessionService.Scan>>();
        try {for(int n=0;n<8;n++){final int phone=n;tasks.add(pool.submit(()->{gate.await();return scanService.scan(qr,null,"10.0.0."+phone);}));}gate.countDown();for(var task:tasks)assertThat(task.get(20,java.util.concurrent.TimeUnit.SECONDS).guestToken()).isNotBlank();}
        finally {pool.shutdownNow();}
        assertThat(jdbc.queryForObject("SELECT count(*) FROM table_session WHERE table_id=? AND status<>'CLOSED'",Long.class,table)).isEqualTo(1);
        var result=scanService.scan(qr,null,"10.0.1.1");var guest=guestTokens.parse(result.guestToken());
        assertThat(scanService.scan(qr,result.guestToken(),"10.0.1.1").outcome()).isEqualTo("RESUMED");
        http.perform(get("/api/session").header("X-Session-Token",result.guestToken())).andExpect(status().isOk());
        http.perform(get("/api/auth/me").header("Authorization","Bearer "+result.guestToken())).andExpect(status().isUnauthorized());
        jdbc.update("UPDATE table_session SET status='OCCUPIED' WHERE id=?",guest.sessionId());
        assertThat(scanService.scan(qr,null,"10.0.1.2").outcome()).isEqualTo("JOIN_CODE_REQUIRED");
        org.assertj.core.api.Assertions.assertThatThrownBy(()->sessionService.join(qr,"AAAAAA")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        assertThat(sessionService.join(qr,sessionService.code(guest)).guestToken()).isNotBlank();
        jdbc.update("UPDATE table_session SET status='BROWSING',last_activity_at=now()-interval '1 hour' WHERE id=?",guest.sessionId());
        jdbc.update("INSERT INTO customer_order(restaurant_id,session_id,batch_no,placed_by,idempotency_key) VALUES (?,?,1,'CUSTOMER',?)",rid,guest.sessionId(),java.util.UUID.randomUUID().toString());
        sessionService.expire();assertThat(sessionService.open(guest)).isTrue();
        var second=tablesService.save(admin,null,new com.infinitycorp.resto.tables.api.TableDtos.Request(2,4,"Main"));String qr2=jdbc.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,second);
        var idle=guestTokens.parse(scanService.scan(qr2,null,"10.0.2.1").guestToken());jdbc.update("UPDATE table_session SET last_activity_at=now()-interval '1 hour' WHERE id=?",idle.sessionId());sessionService.expire();assertThat(sessionService.open(idle)).isFalse();
    }

    @Autowired com.infinitycorp.resto.orders.service.OrderService orderService;
    @Autowired com.infinitycorp.resto.orders.service.PricingService pricingService;
    @Autowired com.infinitycorp.resto.orders.service.CartService carts;
    @Test void pricedOrdersAreIdempotentScopedAndGuardUnpaidRelease() throws Exception {
        var rid=java.util.UUID.randomUUID();jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Order test");
        var admin=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),rid,com.infinitycorp.resto.common.Role.OWNER);
        var category=menuService.category(admin,null,new com.infinitycorp.resto.menu.api.MenuDtos.CategoryRequest("Mains",0,true));
        var request=new com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest(category,"Dish","Description",3333L,500,com.infinitycorp.resto.menu.api.MenuDtos.VegType.VEG,1,com.infinitycorp.resto.menu.api.MenuDtos.Nutrient.PROTEIN,"milk",15,0);
        var item=menuService.item(admin,null,request);var table=tablesService.save(admin,null,new com.infinitycorp.resto.tables.api.TableDtos.Request(1,4,"Main"));String qr=jdbc.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,table);
        var guest=guestTokens.parse(scanService.scan(qr,null,"10.3.0.1").guestToken());
        var lines=java.util.List.of(new com.infinitycorp.resto.orders.api.OrderDtos.Line(item,3,"less salt",3333L));
        org.assertj.core.api.Assertions.assertThatThrownBy(()->pricingService.quote(rid,java.util.List.of(new com.infinitycorp.resto.orders.api.OrderDtos.Line(item,1,null,3333L,999,false)))).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->pricingService.quote(rid,java.util.List.of(new com.infinitycorp.resto.orders.api.OrderDtos.Line(item,1,null,3333L,500,true)))).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        var quote=pricingService.quote(rid,lines);assertThat(quote.subtotalPaise()).isEqualTo(9999);assertThat(quote.taxPaise()).isEqualTo(500);
        carts.put(guest,item,new com.infinitycorp.resto.orders.api.OrderDtos.Cart(3,"less salt",3333L));assertThat(carts.get(guest)).hasSize(1);
        var pool=java.util.concurrent.Executors.newFixedThreadPool(2);var gate=new java.util.concurrent.CountDownLatch(1);var tasks=new java.util.ArrayList<java.util.concurrent.Future<com.infinitycorp.resto.orders.api.OrderDtos.Order>>();String key=java.util.UUID.randomUUID().toString();
        try {for(int n=0;n<2;n++)tasks.add(pool.submit(()->{gate.await();return orderService.place(guest,key,lines,null);}));gate.countDown();assertThat(tasks.get(0).get(20,java.util.concurrent.TimeUnit.SECONDS).id()).isEqualTo(tasks.get(1).get(20,java.util.concurrent.TimeUnit.SECONDS).id());}finally{pool.shutdownNow();}
        assertThat(orderService.history(guest)).hasSize(1);assertThat(carts.get(guest)).isEmpty();assertThat(sessionService.state(guest).status()).isEqualTo("OCCUPIED");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM bill WHERE session_id=?",Long.class,guest.sessionId())).isEqualTo(1);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->sessionService.free(admin,table,null)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        menuService.available(admin,item,false);org.assertj.core.api.Assertions.assertThatThrownBy(()->pricingService.quote(rid,lines)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);menuService.available(admin,item,true);
        menuService.item(admin,item,new com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest(category,"Dish","Description",4000L,500,com.infinitycorp.resto.menu.api.MenuDtos.VegType.VEG,1,com.infinitycorp.resto.menu.api.MenuDtos.Nutrient.PROTEIN,"milk",15,0));
        org.assertj.core.api.Assertions.assertThatThrownBy(()->orderService.place(guest,java.util.UUID.randomUUID().toString(),lines,null)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        assertThat(orderService.history(guest).getFirst().items().getFirst().unitPricePaise()).isEqualTo(3333);
        var wa=java.util.UUID.randomUUID();var wb=java.util.UUID.randomUUID();
        for(var id:java.util.List.of(wa,wb))jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'WAITER','Waiter',?,?,'ACTIVE')",id,rid,id+"@test.invalid",id.toString().substring(0,18));
        tablesService.assign(admin,table,wa);var waiterA=new com.infinitycorp.resto.common.AuthUser(wa,rid,com.infinitycorp.resto.common.Role.WAITER);var waiterB=new com.infinitycorp.resto.common.AuthUser(wb,rid,com.infinitycorp.resto.common.Role.WAITER);
        assertThat(orderService.staff(waiterA,null,null)).hasSize(1);assertThat(orderService.staff(waiterB,null,null)).isEmpty();
        org.assertj.core.api.Assertions.assertThatThrownBy(()->orderService.assisted(waiterB,table,java.util.UUID.randomUUID().toString(),lines)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        var order=orderService.history(guest).getFirst();
        org.assertj.core.api.Assertions.assertThatThrownBy(()->orderService.transition(waiterA,order.id(),com.infinitycorp.resto.orders.api.OrderDtos.Status.ACCEPTED,null)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        orderService.transition(admin,order.id(),com.infinitycorp.resto.orders.api.OrderDtos.Status.ACCEPTED,null);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->orderService.transition(waiterA,order.id(),com.infinitycorp.resto.orders.api.OrderDtos.Status.PREPARING,null)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        orderService.transition(admin,order.id(),com.infinitycorp.resto.orders.api.OrderDtos.Status.PREPARING,null);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->orderService.transition(waiterA,order.id(),com.infinitycorp.resto.orders.api.OrderDtos.Status.CANCELLED,"Changed mind")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
    }

    @Autowired com.infinitycorp.resto.service.service.ServiceRequestService helpRequests;
    @Test void waiterRequestsDeduplicateAuthorizeAndEscalate() {
        var rid=java.util.UUID.randomUUID();jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Help test");
        var admin=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),rid,com.infinitycorp.resto.common.Role.OWNER);
        var table=tablesService.save(admin,null,new com.infinitycorp.resto.tables.api.TableDtos.Request(1,4,"Main"));var waiterId=java.util.UUID.randomUUID();
        jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'WAITER','Waiter',?,?,'ACTIVE')",waiterId,rid,waiterId+"@test.invalid",waiterId.toString().substring(0,18));tablesService.assign(admin,table,waiterId);
        var waiter=new com.infinitycorp.resto.common.AuthUser(waiterId,rid,com.infinitycorp.resto.common.Role.WAITER);String qr=jdbc.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,table);var guest=guestTokens.parse(scanService.scan(qr,null,"10.4.0.1").guestToken());
        var request=helpRequests.create(guest,com.infinitycorp.resto.service.api.ServiceDtos.Type.CALL_WAITER,"Water please");assertThat(request.assignedTo()).isEqualTo(waiterId);
        assertThat(helpRequests.create(guest,com.infinitycorp.resto.service.api.ServiceDtos.Type.CALL_WAITER,"Repeated tap").id()).isEqualTo(request.id());assertThat(helpRequests.staff(waiter)).hasSize(1);
        var other=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),java.util.UUID.randomUUID(),com.infinitycorp.resto.common.Role.OWNER);assertThat(helpRequests.staff(other)).isEmpty();org.assertj.core.api.Assertions.assertThatThrownBy(()->helpRequests.action(other,request.id(),false)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        jdbc.update("UPDATE service_request SET last_assigned_at=now()-interval '91 seconds' WHERE id=?",request.id());helpRequests.escalate();assertThat(helpRequests.guest(guest).getFirst().status()).isEqualTo("ESCALATED");
        helpRequests.action(waiter,request.id(),false);helpRequests.action(waiter,request.id(),true);assertThat(helpRequests.guest(guest).getFirst().status()).isEqualTo("RESOLVED");
    }

    @Autowired com.infinitycorp.resto.billing.service.BillingService billingService;
    @Test void partialCounterPaymentsAtomicInvoicesAndCleaningRelease() throws Exception {
        var rid=java.util.UUID.randomUUID();var owner=java.util.UUID.randomUUID();jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Billing test");jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Owner',?,?,'ACTIVE')",owner,rid,owner+"@test.invalid",owner.toString().substring(0,18));
        var admin=new com.infinitycorp.resto.common.AuthUser(owner,rid,com.infinitycorp.resto.common.Role.OWNER);var category=menuService.category(admin,null,new com.infinitycorp.resto.menu.api.MenuDtos.CategoryRequest("Mains",0,true));
        var item=menuService.item(admin,null,new com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest(category,"Dish","Description",10000L,500,com.infinitycorp.resto.menu.api.MenuDtos.VegType.VEG,0,com.infinitycorp.resto.menu.api.MenuDtos.Nutrient.NONE,"",10,0));
        var guests=new java.util.ArrayList<com.infinitycorp.resto.common.GuestSession>();var bills=new java.util.ArrayList<com.infinitycorp.resto.billing.api.BillingDtos.Bill>();
        for(int number=1;number<=2;number++){
          var table=tablesService.save(admin,null,new com.infinitycorp.resto.tables.api.TableDtos.Request(number,4,"Main"));String qr=jdbc.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,table);var guest=guestTokens.parse(scanService.scan(qr,null,"10.5.0."+number).guestToken());guests.add(guest);
          orderService.place(guest,java.util.UUID.randomUUID().toString(),java.util.List.of(new com.infinitycorp.resto.orders.api.OrderDtos.Line(item,1,null,10000L)),null);var bill=billingService.request(guest);bills.add(bill);assertThat(bill.totals().totalPaise()).isEqualTo(10500);
          org.assertj.core.api.Assertions.assertThatThrownBy(()->orderService.place(guest,java.util.UUID.randomUUID().toString(),java.util.List.of(new com.infinitycorp.resto.orders.api.OrderDtos.Line(item,1,null,10000L)),null)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        }
        String cashKey=java.util.UUID.randomUUID().toString();var cash=new com.infinitycorp.resto.billing.api.BillingDtos.Manual(com.infinitycorp.resto.billing.api.BillingDtos.Method.CASH,5000L,"counter");
        var partial=billingService.record(admin,bills.getFirst().id(),cashKey,cash);assertThat(partial.bill().status()).isEqualTo("PAYMENT_REQUESTED");assertThat(partial.bill().duePaise()).isEqualTo(5500);
        assertThat(billingService.record(admin,bills.getFirst().id(),cashKey,cash).payment().id()).isEqualTo(partial.payment().id());
        org.assertj.core.api.Assertions.assertThatThrownBy(()->billingService.reopen(admin,bills.getFirst().id(),"more food")).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->sessionService.free(admin,guests.getFirst().tableId(),null)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        var pool=java.util.concurrent.Executors.newFixedThreadPool(2);var gate=new java.util.concurrent.CountDownLatch(1);var tasks=new java.util.ArrayList<java.util.concurrent.Future<com.infinitycorp.resto.billing.api.BillingDtos.Paid>>();
        try {for(int n=0;n<2;n++){final int index=n;tasks.add(pool.submit(()->{gate.await();return billingService.record(admin,bills.get(index).id(),java.util.UUID.randomUUID().toString(),new com.infinitycorp.resto.billing.api.BillingDtos.Manual(com.infinitycorp.resto.billing.api.BillingDtos.Method.CARD,index==0?5500L:10500L,"POS"));}));}gate.countDown();var first=tasks.get(0).get(20,java.util.concurrent.TimeUnit.SECONDS);var second=tasks.get(1).get(20,java.util.concurrent.TimeUnit.SECONDS);assertThat(first.bill().status()).isEqualTo("PAID");assertThat(first.bill().invoiceNo()).isNotEqualTo(second.bill().invoiceNo());}
        finally {pool.shutdownNow();}
        assertThat(sessionService.state(guests.getFirst()).status()).isEqualTo("NEEDS_CLEANING");var paid=billingService.guest(guests.getFirst());String receipt=paid.receiptUrl().substring(paid.receiptUrl().lastIndexOf('/')+1);sessionService.free(admin,guests.getFirst().tableId(),null);assertThat(sessionService.open(guests.getFirst())).isFalse();assertThat(billingService.receipt(receipt).invoiceNo()).isEqualTo(paid.invoiceNo());
        http.perform(get("/api/public/receipts/"+receipt)).andExpect(status().isOk()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath("sessionId").doesNotExist());
        var outsider=new com.infinitycorp.resto.common.AuthUser(java.util.UUID.randomUUID(),java.util.UUID.randomUUID(),com.infinitycorp.resto.common.Role.OWNER);org.assertj.core.api.Assertions.assertThatThrownBy(()->billingService.staff(outsider,paid.id())).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
    }

    @Test void invalidCaptchaDoesNotConsumeSmsDeliveryQuota() {
        var rid=java.util.UUID.randomUUID();var uid=java.util.UUID.randomUUID();
        jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,'Captcha security fixture')",rid);
        jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,status) VALUES (?,?,'OWNER','Owner',?,?,'INVITED')",uid,rid,uid+"@example.invalid",uid.toString().substring(0,18));
        String invite=onboarding.rotate(new com.infinitycorp.resto.common.AuthUser(uid,rid,com.infinitycorp.resto.common.Role.OWNER));
        String phone="+15550001234",ip="captcha-"+rid;
        org.mockito.Mockito.when(captchaVerifier.verify("invalid",ip)).thenReturn(false);
        for(int i=0;i<5;i++)org.assertj.core.api.Assertions.assertThatThrownBy(()->onboarding.send(phone,invite,"invalid",ip)).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        assertThat(redis.hasKey("rate:"+com.infinitycorp.resto.auth.service.Tokens.hash("otp-phone:"+phone))).isFalse();
        org.mockito.Mockito.when(captchaVerifier.verify("valid",ip)).thenReturn(true);
        onboarding.send(phone,invite,"valid",ip);
        assertThat(redis.opsForValue().get("rate:"+com.infinitycorp.resto.auth.service.Tokens.hash("otp-phone:"+phone))).isEqualTo("1");
    }

    @Test void runtimeCoreDeleteAndDdlPermissionsAreRestricted(){
        var tx=new org.springframework.transaction.support.TransactionTemplate(transactions);
        for(String sql:java.util.List.of("DELETE FROM restaurant WHERE false","DELETE FROM bill WHERE false","DELETE FROM payment WHERE false","CREATE TABLE public.forbidden_runtime_ddl(id integer)","CREATE TEMP TABLE forbidden_runtime_temp(id integer)","CREATE ROLE forbidden_runtime_role")){
            org.assertj.core.api.Assertions.assertThatThrownBy(()->tx.executeWithoutResult(x->{jdbc.execute("SET LOCAL ROLE resto_runtime");jdbc.execute(sql);})).isInstanceOf(org.springframework.dao.DataAccessException.class);
        }
        assertThat(jdbc.queryForObject("SELECT has_table_privilege('resto_runtime','dev_gateway_order','SELECT')",Boolean.class)).isFalse();
        for(String table:java.util.List.of("bill_share","bill_share_item","push_subscription","session_loyalty_nomination","menu_category_translation","menu_item_translation"))assertThat(jdbc.queryForObject("SELECT has_table_privilege('resto_runtime',?,'DELETE')",Boolean.class,table)).isTrue();
    }

    @Test void responseSecurityHeadersAreSingleAndHstsRequiresSecureRequest() throws Exception {
        http.perform(get("/actuator/health")).andExpect(status().isOk())
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header().string("Referrer-Policy","no-referrer"))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header().string("X-Content-Type-Options","nosniff"))
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header().doesNotExist("Strict-Transport-Security"));
        var secure=http.perform(get("/actuator/health").secure(true)).andExpect(status().isOk()).andReturn().getResponse();
        assertThat(secure.getHeaders("Content-Security-Policy")).hasSize(1);
        assertThat(secure.getHeader("Strict-Transport-Security")).contains("max-age=").doesNotContain("includeSubDomains","preload");
        http.perform(get("/api/session")).andExpect(status().isUnauthorized()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header().string("Cache-Control","no-store"));
    }
    @Test void cookieOnlyLogoutRevokesItsFamilyAndRequiresTrustedOrigin() throws Exception {
        var rid=java.util.UUID.randomUUID();var uid=java.util.UUID.randomUUID();
        jdbc.update("INSERT INTO restaurant(id,name) VALUES (?,'Logout fixture')",rid);
        jdbc.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,password_hash,status) VALUES (?,?,'WAITER','Logout user',?,?,?,'ACTIVE')",uid,rid,uid+"@example.invalid",uid.toString().substring(0,18),passwords.encode("Synthetic-Logout-Password-123!"));
        var first=authentication.login(uid+"@example.invalid","Synthetic-Logout-Password-123!");
        var second=authentication.login(uid+"@example.invalid","Synthetic-Logout-Password-123!");
        http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/logout").header("Origin","https://untrusted.example").cookie(new jakarta.servlet.http.Cookie("rt",first.refreshRaw()))).andExpect(status().isForbidden());
        http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/logout").header("Origin","http://localhost:5173").cookie(new jakarta.servlet.http.Cookie("rt",first.refreshRaw()))).andExpect(status().isNoContent()).andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.header().string("Set-Cookie",org.hamcrest.Matchers.containsString("Max-Age=0")));
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.refresh(first.refreshRaw())).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
        var rotated=authentication.refresh(second.refreshRaw());assertThat(rotated.accessToken()).isNotBlank();
        http.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/auth/logout?all=true").header("Origin","http://localhost:5173")).andExpect(status().isUnauthorized());
        authentication.logout(new com.infinitycorp.resto.common.AuthUser(uid,rid,com.infinitycorp.resto.common.Role.WAITER),rotated.refreshRaw(),true);
        org.assertj.core.api.Assertions.assertThatThrownBy(()->authentication.refresh(rotated.refreshRaw())).isInstanceOf(com.infinitycorp.resto.common.AppException.class);
    }
}


