package com.infinitycorp.resto;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.restaurants.*;
import com.infinitycorp.resto.auth.service.*;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.*;
import java.util.*;
import java.util.concurrent.*;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev") @Testcontainers
class TenantMenuIT {
 @Container @ServiceConnection static final PostgreSQLContainer<?> PG=new PostgreSQLContainer<>("postgres:16");
 @Container static final GenericContainer<?> REDIS=new GenericContainer<>("redis:7").withExposedPorts(6379);
 @DynamicPropertySource static void properties(DynamicPropertyRegistry r){
  r.add("spring.flyway.url",PG::getJdbcUrl);r.add("spring.flyway.user",PG::getUsername);r.add("spring.flyway.password",PG::getPassword);
  r.add("spring.data.redis.host",REDIS::getHost);r.add("spring.data.redis.port",()->REDIS.getMappedPort(6379));r.add("spring.data.redis.password",()->"");
  r.add("app.auth.require-owner-mfa",()->false);r.add("app.tenants.invitation-interval-ms",()->3600000);r.add("app.jwt.secret",()->"lifecycle-test-staff-secret-thirty-two-bytes");r.add("JWT_SESSION_SECRET",()->"lifecycle-test-session-secret-thirty-two-bytes");r.add("OTP_HMAC_SECRET",()->"lifecycle-test-otp-secret-thirty-two-bytes");r.add("MFA_ENCRYPTION_KEY",()->"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
  r.add("app.loyalty.reconciliation-interval-ms",()->3600000);r.add("app.loyalty.expiry-interval-ms",()->3600000);r.add("app.partner.booking.no-show-interval-ms",()->3600000);r.add("app.partner.booking.refund-interval-ms",()->3600000);r.add("app.partner.booking.expiry-interval-ms",()->3600000);
 }

 @Autowired JdbcTemplate db;@Autowired TenantOnboarding onboarding;@Autowired AuthService auth;@Autowired TestRestTemplate http;
 @org.springframework.test.context.bean.override.mockito.MockitoBean LinkDelivery delivery;
 final Map<String,String> invitations=new ConcurrentHashMap<>();
 @BeforeEach void capture(){reset(delivery);invitations.clear();doAnswer(call->{assertThat(org.springframework.transaction.support.TransactionSynchronizationManager.isActualTransactionActive()).isFalse();invitations.put(call.getArgument(0),call.getArgument(1));return null;}).when(delivery).send(anyString(),anyString());}
 String email(){return UUID.randomUUID()+"@example.invalid";}
 String phone(){return "+1"+String.format(Locale.ROOT,"%014d",Math.floorMod(UUID.randomUUID().getMostSignificantBits(),100000000000000L));}
 AuthUser owner(UUID rid){return new AuthUser(db.queryForObject("SELECT id FROM app_user WHERE restaurant_id=? AND role='OWNER'",UUID.class,rid),rid,Role.OWNER);}
 @Test void concurrentTrustedProvisioningIsIdempotentAndOwnerUnique()throws Exception{
  String email=email(),phone=phone();UUID rid;
  try(var pool=Executors.newFixedThreadPool(3)){var a=pool.submit(()->onboarding.provision("New tenant","Owner",email,phone));var b=pool.submit(()->onboarding.provision("New tenant","Owner",email.toUpperCase(Locale.ROOT),phone));var c=pool.submit(()->onboarding.provision("New tenant","Owner",email,phone));rid=a.get(15,TimeUnit.SECONDS);assertThat(b.get(15,TimeUnit.SECONDS)).isEqualTo(rid);assertThat(c.get(15,TimeUnit.SECONDS)).isEqualTo(rid);}
  assertThat(db.queryForObject("SELECT count(*) FROM app_user WHERE restaurant_id=? AND role='OWNER'",Long.class,rid)).isEqualTo(1);assertThat(db.queryForObject("SELECT count(*) FROM password_token WHERE restaurant_id=?",Long.class,rid)).isEqualTo(1);
  assertThat(onboarding.setup(owner(rid)).initialSetupComplete()).isFalse();assertThat(onboarding.deliver(rid)).isTrue();assertThat(onboarding.deliver(rid)).isFalse();verify(delivery,times(1)).send(eq(email),anyString());
  assertThatThrownBy(()->onboarding.provision("Changed tenant","Owner",email,phone)).isInstanceOf(AppException.class);
  assertThatThrownBy(()->onboarding.provision("Other tenant","Other",email(),phone)).isInstanceOf(AppException.class);
  assertThat(db.queryForObject("SELECT encrypted_invitation FROM tenant_onboarding WHERE restaurant_id=?",String.class,rid)).isNull();
 }
 @Test void deliveryFailureRemainsExplicitlyPendingAndCannotActivateOrEscalateOwner(){
  String email=email(),phone=phone();UUID rid=onboarding.provision("Pending tenant","Owner",email,phone);doThrow(new IllegalStateException("Synthetic provider failure")).when(delivery).send(anyString(),anyString());assertThatThrownBy(()->onboarding.deliver(rid)).isInstanceOf(AppException.class);
  assertThat(onboarding.setup(owner(rid)).ownerState()).isEqualTo("INVITED");assertThat(onboarding.setup(owner(rid)).invitationDelivery()).isEqualTo("PENDING");assertThat(onboarding.setup(owner(rid)).initialSetupComplete()).isFalse();assertThat(onboarding.provision("Pending tenant","Owner",email,phone)).isEqualTo(rid);
  capture();db.update("UPDATE tenant_onboarding SET attempted_at=clock_timestamp()-interval '2 minutes' WHERE restaurant_id=?",rid);assertThat(onboarding.deliver(rid)).isTrue();String token=invitations.get(email);assertThat(token).isNotNull();auth.setPassword(token,"Synthetic-Owner-password-123!");assertThat(onboarding.setup(owner(rid)).ownerState()).isEqualTo("ACTIVE");
  assertThatThrownBy(()->auth.setPassword(token,"Synthetic-Owner-password-123!")).isInstanceOf(AppException.class);
  db.update("UPDATE app_user SET status='SUSPENDED' WHERE restaurant_id=?",rid);assertThat(onboarding.provision("Pending tenant","Owner",email,phone)).isEqualTo(rid);assertThat(onboarding.deliver(rid)).isFalse();assertThatThrownBy(()->auth.login(email,"Synthetic-Owner-password-123!")).isInstanceOf(AppException.class);assertThat(onboarding.setup(owner(rid)).ownerState()).isEqualTo("SUSPENDED");
  assertThatThrownBy(()->onboarding.setup(new AuthUser(owner(rid).userId(),rid,Role.WAITER))).isInstanceOf(AppException.class);
  assertThat(http.postForEntity("/api/admin/tenants",Map.of("restaurantId",rid),String.class).getStatusCode().value()).isEqualTo(401);
 }
 @Test void failedProvisioningAuditLeavesNoOrphanOrInvitation(){
  String email=email(),name="Atomic tenant "+UUID.randomUUID();db.execute("CREATE FUNCTION fail_tenant_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='TENANT_PROVISIONED' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_tenant BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_tenant_audit()");
  try{assertThatThrownBy(()->onboarding.provision(name,"Owner",email,phone())).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_tenant ON audit_log");db.execute("DROP FUNCTION fail_tenant_audit()");}
  assertThat(db.queryForObject("SELECT count(*) FROM restaurant WHERE name=?",Long.class,name)).isZero();assertThat(db.queryForObject("SELECT count(*) FROM app_user WHERE email=?",Long.class,email)).isZero();verifyNoInteractions(delivery);
 }

 @Autowired com.infinitycorp.resto.menu.service.MenuService menus;
 @Autowired com.infinitycorp.resto.menu.service.MenuLocalization localization;
 @Autowired com.infinitycorp.resto.menu.service.MenuRecommendations recommendations;
 record MenuFixture(AuthUser owner,UUID category,UUID item){}
 MenuFixture menuFixture(){UUID rid=onboarding.provision("Menu tenant","Owner",email(),phone());var u=owner(rid);UUID category=menus.category(u,null,new com.infinitycorp.resto.menu.api.MenuDtos.CategoryRequest("Base category",0,true));UUID item=menus.item(u,null,itemRequest(category,"Base Curry","Base description"));return new MenuFixture(u,category,item);}
 com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest itemRequest(UUID category,String name,String description){return new com.infinitycorp.resto.menu.api.MenuDtos.ItemRequest(category,name,description,10500L,500,com.infinitycorp.resto.menu.api.MenuDtos.VegType.VEG,1,com.infinitycorp.resto.menu.api.MenuDtos.Nutrient.NONE,"Milk",10,0);}
 void languages(MenuFixture f){localization.configure(f.owner(),new com.infinitycorp.resto.menu.service.MenuLocalization.Policy("en-in",List.of("en-IN","hi-in")));}
 com.infinitycorp.resto.menu.api.MenuDtos.Item localized(MenuFixture f,String locale){return localization.menu(f.owner().restaurantId(),locale).getFirst().items().getFirst();}
 @Test void localeFallbackIsFieldWiseAndNoLocaleRetainsOriginalContract(){
  var f=menuFixture();languages(f);localization.category(f.owner(),f.category(),"en-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.CategoryTranslation("English category"));localization.item(f.owner(),f.item(),"en-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation("English Curry","English description",null));localization.item(f.owner(),f.item(),"hi-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation("Hindi Curry",null,null));
  assertThat(localized(f,"hi-in").name()).isEqualTo("Hindi Curry");assertThat(localized(f,"hi-IN").description()).isEqualTo("English description");assertThat(localized(f,"hi-IN").allergens()).isEqualTo("Milk");assertThat(localization.menu(f.owner().restaurantId(),"hi-IN").getFirst().name()).isEqualTo("English category");assertThat(localized(f,"fr-FR").name()).isEqualTo("English Curry");
  assertThat(localization.menu(f.owner().restaurantId(),null)).isEqualTo(menus.menu(f.owner().restaurantId()));assertThat(localized(f,null).name()).isEqualTo("Base Curry");assertThat(localized(f,"hi-IN").pricePaise()).isEqualTo(10500);assertThat(localized(f,"hi-IN").taxRateBp()).isEqualTo(500);
 }
 @Test void disabledLocalesAndEmptySettingsRetainTranslationsButUseSafeFallback(){
  var f=menuFixture();languages(f);localization.item(f.owner(),f.item(),"hi-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation("Hindi Curry",null,null));assertThat(localized(f,"hi-IN").name()).isEqualTo("Hindi Curry");
  localization.configure(f.owner(),new com.infinitycorp.resto.menu.service.MenuLocalization.Policy("en-IN",List.of("en-IN")));assertThat(localized(f,"hi-IN").name()).isEqualTo("Base Curry");assertThat(db.queryForObject("SELECT count(*) FROM menu_item_translation WHERE restaurant_id=?",Long.class,f.owner().restaurantId())).isEqualTo(1);
  assertThatThrownBy(()->localization.item(f.owner(),f.item(),"hi-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation("Changed",null,null))).isInstanceOf(AppException.class);
  localization.configure(f.owner(),new com.infinitycorp.resto.menu.service.MenuLocalization.Policy(null,List.of()));assertThat(localization.policy(f.owner()).defaultLocale()).isNull();assertThat(localized(f,"hi-IN").name()).isEqualTo("Base Curry");
 }
 @Test void invalidDuplicateLocalesBlankFieldsAndCrossTenantReferencesAreRejected(){
  var a=menuFixture();var b=menuFixture();languages(a);languages(b);
  for(String locale:List.of("","en_US","und","en--US","x-private","en-INVALIDTOOLONG","../en"))assertThatThrownBy(()->com.infinitycorp.resto.menu.service.MenuLocalization.normalize(locale)).isInstanceOf(AppException.class);
  assertThat(com.infinitycorp.resto.menu.service.MenuLocalization.normalize("EN-in")).isEqualTo("en-IN");
  assertThatThrownBy(()->localization.configure(a.owner(),new com.infinitycorp.resto.menu.service.MenuLocalization.Policy("en-IN",List.of("en-in","EN-IN")))).isInstanceOf(AppException.class);
  assertThatThrownBy(()->localization.configure(a.owner(),new com.infinitycorp.resto.menu.service.MenuLocalization.Policy("fr-FR",List.of("en-IN")))).isInstanceOf(AppException.class);
  assertThatThrownBy(()->localization.item(a.owner(),a.item(),"hi-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation(" ",null,null))).isInstanceOf(AppException.class);
  assertThatThrownBy(()->localization.item(a.owner(),b.item(),"hi-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation("Wrong tenant",null,null))).isInstanceOf(AppException.class);
  assertThatThrownBy(()->localization.category(a.owner(),b.category(),"hi-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.CategoryTranslation("Wrong tenant"))).isInstanceOf(AppException.class);
  assertThatThrownBy(()->db.update("INSERT INTO menu_item_translation(restaurant_id,item_id,locale,name) VALUES (?,?,?,'Wrong tenant')",a.owner().restaurantId(),b.item(),"hi-IN")).isInstanceOf(org.springframework.dao.DataIntegrityViolationException.class);
  var waiter=new AuthUser(a.owner().userId(),a.owner().restaurantId(),Role.WAITER);assertThatThrownBy(()->localization.configure(waiter,new com.infinitycorp.resto.menu.service.MenuLocalization.Policy(null,List.of()))).isInstanceOf(AppException.class);
 }
 @Test void translationUpsertsBaseEditsAndSettingsInvalidateLocalizedRecommendations(){
  var f=menuFixture();languages(f);localization.item(f.owner(),f.item(),"hi-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation("First",null,null));assertThat(recommendations.suggestions(f.owner().restaurantId(),null,"hi-IN").getFirst().item().name()).isEqualTo("First");
  localization.item(f.owner(),f.item(),"hi-in",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation("Second",null,null));assertThat(recommendations.suggestions(f.owner().restaurantId(),null,"hi-IN").getFirst().item().name()).isEqualTo("Second");assertThat(db.queryForObject("SELECT count(*) FROM menu_item_translation WHERE restaurant_id=?",Long.class,f.owner().restaurantId())).isEqualTo(1);
  assertThat(recommendations.suggestions(f.owner().restaurantId(),null,"en-IN").getFirst().item().name()).isEqualTo("Base Curry");localization.remove(f.owner(),f.item(),"hi-IN",false);menus.item(f.owner(),f.item(),itemRequest(f.category(),"New base","Updated base description"));assertThat(localized(f,"hi-IN").name()).isEqualTo("New base");assertThat(localized(f,"hi-IN").description()).isEqualTo("Updated base description");
  menus.available(f.owner(),f.item(),false);assertThat(recommendations.suggestions(f.owner().restaurantId(),null,"hi-IN")).isEmpty();
 }
 @Test void translationAndVersionRollBackTogetherOnAuditFailure(){
  var f=menuFixture();languages(f);long before=db.queryForObject("SELECT menu_version FROM restaurant WHERE id=?",Long.class,f.owner().restaurantId());db.execute("CREATE FUNCTION fail_translation_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.action='MENU_ITEM_TRANSLATED' THEN RAISE EXCEPTION 'synthetic failure'; END IF; RETURN NEW; END $$");db.execute("CREATE TRIGGER test_fail_translation BEFORE INSERT ON audit_log FOR EACH ROW EXECUTE FUNCTION fail_translation_audit()");
  try{assertThatThrownBy(()->localization.item(f.owner(),f.item(),"hi-IN",new com.infinitycorp.resto.menu.service.MenuLocalization.ItemTranslation("Rollback",null,null))).isInstanceOf(org.springframework.dao.DataAccessException.class);}finally{db.execute("DROP TRIGGER test_fail_translation ON audit_log");db.execute("DROP FUNCTION fail_translation_audit()");}
  assertThat(db.queryForObject("SELECT menu_version FROM restaurant WHERE id=?",Long.class,f.owner().restaurantId())).isEqualTo(before);assertThat(localized(f,"hi-IN").name()).isEqualTo("Base Curry");
 }

 @Autowired org.springframework.data.redis.core.StringRedisTemplate securityCache;
 @Test void unsupportedLocalesReuseCanonicalCacheAndUnknownContextsCannotAllocateKeys(){
  var f=menuFixture();languages(f);
  for(String locale:List.of("fr-FR","de-DE","ja-JP","it-IT","es-ES","en-IN")){
   localization.menu(f.owner().restaurantId(),locale);
   recommendations.suggestions(f.owner().restaurantId(),null,locale);
  }
  var menus=securityCache.keys("menu-localized:"+f.owner().restaurantId()+":*");
  var rankings=securityCache.keys("menu-suggestions:"+f.owner().restaurantId()+":*");
  assertThat(menus).hasSize(1);assertThat(rankings).hasSize(1);
  for(String key:menus)assertThat(securityCache.getExpire(key)).isBetween(1L,21600L);
  for(int i=0;i<10;i++)assertThatThrownBy(()->recommendations.suggestions(f.owner().restaurantId(),UUID.randomUUID(),"fr-FR")).isInstanceOf(AppException.class);
  assertThat(securityCache.keys("menu-suggestions:"+f.owner().restaurantId()+":*")).hasSize(1);
 }
}
