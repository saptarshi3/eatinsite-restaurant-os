package com.infinitycorp.resto;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.*;
import com.infinitycorp.resto.orders.api.OrderDtos;
import com.infinitycorp.resto.billing.api.BillingDtos;
import com.infinitycorp.resto.menu.api.MenuDtos;
import com.infinitycorp.resto.tables.api.TableDtos;
import java.util.*;
import java.util.concurrent.*;
import java.net.*;
import java.net.http.*;
import java.time.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.*;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.junit.jupiter.*;
import static org.assertj.core.api.Assertions.*;
@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("dev") @Testcontainers
class PhaseTwoIT {
 @Container @ServiceConnection static final PostgreSQLContainer<?> PG=new PostgreSQLContainer<>("postgres:16");
 @Container static final GenericContainer<?> REDIS=new GenericContainer<>("redis:7").withExposedPorts(6379);
 @DynamicPropertySource static void properties(DynamicPropertyRegistry r){
  r.add("spring.flyway.url",PG::getJdbcUrl);r.add("spring.flyway.user",PG::getUsername);r.add("spring.flyway.password",PG::getPassword);
  r.add("spring.data.redis.host",REDIS::getHost);r.add("spring.data.redis.port",()->REDIS.getMappedPort(6379));r.add("spring.data.redis.password",()->"");
  r.add("app.jwt.secret",()->"phase-two-test-staff-key-thirty-two-bytes");r.add("JWT_SESSION_SECRET",()->"phase-two-test-guest-key-thirty-two-bytes");r.add("OTP_HMAC_SECRET",()->"phase-two-test-otp-key-thirty-two-bytes");r.add("PAYMENT_WEBHOOK_SECRET",()->"phase-two-test-webhook-key-thirty-two-bytes");r.add("MFA_ENCRYPTION_KEY",()->"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=");
 }
 @Autowired org.springframework.jdbc.core.JdbcTemplate db;
 @Autowired org.springframework.security.crypto.password.PasswordEncoder passwords;
 @Autowired com.infinitycorp.resto.menu.service.MenuService menu;
 @Autowired com.infinitycorp.resto.tables.service.TableService tables;
 @Autowired com.infinitycorp.resto.sessions.service.SessionService sessions;
 @Autowired com.infinitycorp.resto.sessions.service.GuestTokens tokens;
 @Autowired com.infinitycorp.resto.orders.service.OrderService orders;
 @Autowired com.infinitycorp.resto.orders.service.KitchenService kitchen;
 @Autowired com.infinitycorp.resto.billing.service.BillingService billing;
 @Autowired com.infinitycorp.resto.billing.service.FinancialHistory history;
 @Autowired com.infinitycorp.resto.billing.service.SplitService splits;
 @Autowired com.infinitycorp.resto.billing.service.OnlinePayments online;
 @Autowired com.infinitycorp.resto.billing.service.RefundService refunds;
 @Autowired com.infinitycorp.resto.billing.gateway.ConfiguredGateway gateway;
 @Autowired com.infinitycorp.resto.billing.service.ReceiptPdf pdf;
 @Autowired com.infinitycorp.resto.staff.service.ShiftService shifts;
 @Autowired com.infinitycorp.resto.reports.ReportService reports;
 @Autowired com.infinitycorp.resto.reports.DashboardService dashboards;
 @Autowired AuthService auth;
 @Autowired com.infinitycorp.resto.realtime.PushDelivery push;
 @Autowired com.infinitycorp.resto.realtime.SocketAuth socketAuth;
 @Autowired org.springframework.transaction.PlatformTransactionManager transactions;
 @LocalServerPort int port;
 record Fixture(AuthUser owner,AuthUser waiter,AuthUser cashier,UUID table,GuestSession guest,UUID dish,String qr,String email){}
 Fixture fixture(){
  UUID rid=UUID.randomUUID();db.update("INSERT INTO restaurant(id,name) VALUES (?,?)",rid,"Phase two restaurant");
  AuthUser owner=user(rid,Role.OWNER),waiter=user(rid,Role.WAITER),cashier=user(rid,Role.CASHIER);UUID cat=menu.category(owner,null,new MenuDtos.CategoryRequest("Mains",0,true));
  UUID dish=menu.item(owner,null,new MenuDtos.ItemRequest(cat,"Dish","Fresh",10000L,500,MenuDtos.VegType.VEG,1,MenuDtos.Nutrient.PROTEIN,"milk",10,0));
  UUID table=tables.save(owner,null,new TableDtos.Request(1,4,"Main"));tables.assign(owner,table,waiter.userId());String qr=db.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,table);
  GuestSession guest=tokens.parse(sessions.scanOnce(qr,null).guestToken());return new Fixture(owner,waiter,cashier,table,guest,dish,qr,owner.userId()+"@example.invalid");
 }
 AuthUser user(UUID rid,Role role){UUID id=UUID.randomUUID();db.update("INSERT INTO app_user(id,restaurant_id,role,full_name,email,phone,password_hash,status) VALUES (?,?,?,?,?,?,?,'ACTIVE')",id,rid,role.name(),"Test "+role,id+"@example.invalid","+"+Long.toString(Math.abs(id.getMostSignificantBits())).substring(0,14),passwords.encode("Phase-Two-Password-123!"));return new AuthUser(id,rid,role);}
 OrderDtos.Order order(Fixture f){return orders.place(f.guest(),UUID.randomUUID().toString(),List.of(new OrderDtos.Line(f.dish(),1,null,10000L),new OrderDtos.Line(f.dish(),1,"second",10000L)),null);}
 @Test void guestOrderRetriesRequireTheOriginalPayloadAndIgnoreLineOrdering(){
  var f=fixture();String key=UUID.randomUUID().toString();
  var a=new OrderDtos.Line(f.dish(),1,"No salt",10000L);
  var b=new OrderDtos.Line(f.dish(),2,"Extra hot",10000L);
  var placed=orders.place(f.guest(),key,List.of(a,b),null);
  assertThat(orders.place(f.guest(),key,List.of(b,a),null).id()).isEqualTo(placed.id());
  assertThatThrownBy(()->orders.place(f.guest(),key,List.of(a),null)).isInstanceOf(AppException.class).hasMessageContaining("payload");
  assertThatThrownBy(()->orders.place(f.guest(),key,List.of(a,new OrderDtos.Line(f.dish(),2,"Changed",10000L)),null)).isInstanceOf(AppException.class);
  assertThat(db.queryForObject("SELECT count(*) FROM customer_order WHERE session_id=?",Long.class,f.guest().sessionId())).isEqualTo(1);
 }
 @Test void legacyOrderRetriesComparePersistedSnapshotsWithoutRepricing(){
  var f=fixture();String key=UUID.randomUUID().toString();var request=List.of(new OrderDtos.Line(f.dish(),1,"No salt",10000L));
  var placed=orders.place(f.guest(),key,request,null);
  db.update("UPDATE customer_order SET request_payload=NULL WHERE id=?",placed.id());
  db.update("UPDATE menu_item SET price_paise=12000 WHERE id=?",f.dish());
  assertThat(orders.place(f.guest(),key,request,null).id()).isEqualTo(placed.id());
  assertThatThrownBy(()->orders.place(f.guest(),key,List.of(new OrderDtos.Line(f.dish(),2,"No salt",10000L)),null)).isInstanceOf(AppException.class);
 }
 @Test void checkoutKeysReusePendingAndTerminalResultsAndRejectDifferentAmounts(){
  var f=fixture();order(f);billing.request(f.guest());String key=UUID.randomUUID().toString();
  var first=online.startIdempotent(f.guest(),5000L,null,key);
  assertThat(online.startIdempotent(f.guest(),5000L,null,key).paymentId()).isEqualTo(first.paymentId());
  assertThatThrownBy(()->online.startIdempotent(f.guest(),6000L,null,key)).isInstanceOf(AppException.class);
  String alias=UUID.randomUUID().toString();
  assertThat(online.startIdempotent(f.guest(),5000L,null,alias).paymentId()).isEqualTo(first.paymentId());
  online.simulate(f.guest(),first.paymentId(),false);
  assertThat(online.startIdempotent(f.guest(),5000L,null,key).paymentId()).isEqualTo(first.paymentId());
  assertThat(online.startIdempotent(f.guest(),5000L,null,alias).paymentId()).isEqualTo(first.paymentId());
  assertThat(db.queryForObject("SELECT count(*) FROM payment WHERE bill_id=?",Long.class,billing.guest(f.guest()).id())).isEqualTo(1);
  assertThatThrownBy(()->online.startIdempotent(f.guest(),5000L,null,"bad")).isInstanceOf(AppException.class);
 }
 @Test void liveGuestCartQuoteKitchenBillAndVerifiedReceiptJourney() throws Exception {
  var f=fixture();String token=tokens.issue(f.guest());var json=new com.fasterxml.jackson.databind.ObjectMapper();
  assertThat(guestHttp("GET","/api/session/cart",null,null,null).statusCode()).isEqualTo(401);
  String cartBody=json.writeValueAsString(Map.of("qty",2,"notes","No salt","expectedUnitPricePaise",10000));
  assertThat(guestHttp("PUT","/api/session/cart/items/"+f.dish(),cartBody,token,null).statusCode()).isEqualTo(200);
  String lines=guestHttp("GET","/api/session/cart",null,token,null).body();String body="{\"items\":"+lines+"}";
  var quote=guestHttp("POST","/api/session/orders/quote",body,token,null);assertThat(quote.statusCode()).isEqualTo(200);assertThat(json.readTree(quote.body()).path("totalPaise").asLong()).isEqualTo(21000);
  String key=UUID.randomUUID().toString();var placed=guestHttp("POST","/api/session/orders",body,token,key);assertThat(placed.statusCode()).isEqualTo(201);
  UUID orderId=UUID.fromString(json.readTree(placed.body()).path("id").asText());
  assertThat(guestHttp("POST","/api/session/orders",body,token,key).body()).isEqualTo(placed.body());
  assertThat(guestHttp("POST","/api/session/orders",body.replace("No salt","Changed"),token,key).statusCode()).isEqualTo(409);
  assertThat(guestHttp("GET","/api/session/cart",null,token,null).body()).isEqualTo("[]");
  assertThat(kitchen.queue(f.owner()).toString()).contains(orderId.toString());
  var item=orders.history(f.guest()).getFirst().items().getFirst();
  for(var status:List.of(OrderDtos.Status.ACCEPTED,OrderDtos.Status.PREPARING,OrderDtos.Status.READY))kitchen.item(f.owner(),item.id(),status);
  assertThat(guestHttp("GET","/api/session/orders",null,token,null).body()).contains("READY");
  assertThat(guestHttp("POST","/api/session/service-requests","{\"type\":\"CALL_WAITER\",\"message\":\"Assistance please\"}",token,null).statusCode()).isEqualTo(200);
  assertThat(guestHttp("POST","/api/session/bill/request",null,token,null).statusCode()).isEqualTo(200);
  var checkout=guestHttp("POST","/api/session/payments/start","{}",token,UUID.randomUUID().toString());assertThat(checkout.statusCode()).isEqualTo(200);
  UUID payment=UUID.fromString(json.readTree(checkout.body()).path("paymentId").asText());
  assertThat(guestHttp("GET","/api/session/payments",null,token,null).body()).contains("PENDING");
  assertThat(guestHttp("POST","/api/webhooks/payment","{}",null,null).statusCode()).isEqualTo(401);
  online.simulate(f.guest(),payment,true);
  assertThat(guestHttp("GET","/api/session/payments",null,token,null).body()).contains("SUCCEEDED");
  var bill=billing.guest(f.guest());assertThat(bill.status()).isEqualTo("PAID");assertThat(bill.duePaise()).isZero();
  String receipt=bill.receiptUrl().substring(bill.receiptUrl().lastIndexOf('/')+1);
  assertThat(guestHttp("GET","/api/public/receipts/"+receipt,null,null,null).body()).contains(bill.invoiceNo());
  var pdfRequest=HttpRequest.newBuilder(URI.create("http://localhost:"+port+"/api/public/receipts/"+receipt+"/pdf")).GET().build();
  var pdfResponse=HttpClient.newHttpClient().send(pdfRequest,HttpResponse.BodyHandlers.ofByteArray());assertThat(pdfResponse.statusCode()).isEqualTo(200);assertThat(new String(pdfResponse.body(),0,4,java.nio.charset.StandardCharsets.US_ASCII)).isEqualTo("%PDF");
 }
 @Test void guestRateLimitsTenantIsolationAndConcurrentReplay() throws Exception {
  var f=fixture();var other=fixture();String token=tokens.issue(f.guest());
  assertThat(guestHttp("PUT","/api/session/cart/items/"+other.dish(),"{\"qty\":1}",token,null).statusCode()).isEqualTo(404);
  String key=UUID.randomUUID().toString();var lines=List.of(new OrderDtos.Line(f.dish(),1,null,10000L));
  try(var executor=Executors.newFixedThreadPool(2)){
   var a=executor.submit(()->orders.place(f.guest(),key,lines,null));var b=executor.submit(()->orders.place(f.guest(),key,lines,null));assertThat(a.get(10,TimeUnit.SECONDS).id()).isEqualTo(b.get(10,TimeUnit.SECONDS).id());
  }
  for(int n=0;n<30;n++)assertThat(guestHttp("POST","/api/session/heartbeat",null,token,null).statusCode()).isEqualTo(200);
  var denied=guestHttp("POST","/api/session/heartbeat",null,token,null);assertThat(denied.statusCode()).isEqualTo(429);assertThat(denied.body()).contains("RATE_LIMITED").doesNotContain(token);
  assertThat(guestHttp("POST","/api/session/heartbeat",null,tokens.issue(other.guest()),null).statusCode()).isEqualTo(200);
 }
 private HttpResponse<String> guestHttp(String method,String path,String body,String token,String key)throws Exception{
  var request=HttpRequest.newBuilder(URI.create("http://localhost:"+port+path)).method(method,body==null?HttpRequest.BodyPublishers.noBody():HttpRequest.BodyPublishers.ofString(body));
  if(body!=null)request.header("Content-Type","application/json");if(token!=null)request.header("X-Session-Token",token);if(key!=null)request.header("Idempotency-Key",key);
  return HttpClient.newHttpClient().send(request.build(),HttpResponse.BodyHandlers.ofString());
 }
 @Test void guestSocketRejectsStaffSubscriptionsAndClientPublishing() throws Exception {
  var f=fixture();String guest=tokens.issue(f.guest());
  for(String forbidden:List.of("SUBSCRIBE\nid:forbidden\ndestination:/topic/restaurant."+f.owner().restaurantId()+".orders\n\n\u0000","SEND\ndestination:/app/orders\n\n{}\u0000")){
   var frames=new LinkedBlockingQueue<String>();
   var listener=new WebSocket.Listener(){StringBuilder body=new StringBuilder();public void onOpen(WebSocket socket){socket.request(1);}public CompletionStage<?> onText(WebSocket socket,CharSequence text,boolean last){body.append(text);if(last){frames.add(body.toString());body.setLength(0);}socket.request(1);return null;}};
   var socket=HttpClient.newHttpClient().newWebSocketBuilder().header("Origin","http://localhost:5173").buildAsync(URI.create("ws://localhost:"+port+"/ws"),listener).get(5,TimeUnit.SECONDS);
   try{
    socket.sendText("CONNECT\naccept-version:1.2\nheart-beat:0,0\nX-Session-Token:"+guest+"\n\n\u0000",true).join();
    assertThat(frames.poll(5,TimeUnit.SECONDS)).startsWith("CONNECTED");
    socket.sendText(forbidden,true).join();assertThat(frames.poll(5,TimeUnit.SECONDS)).startsWith("ERROR");
   }finally{socket.abort();}
  }
 }
 @Test void runtimeCanPersistCheckoutReplayWithoutAdministrativePrivileges(){
  var f=fixture();order(f);billing.request(f.guest());var pending=online.startShare(f.guest(),5000L,null);String key=UUID.randomUUID().toString();
  var tx=new org.springframework.transaction.support.TransactionTemplate(transactions);
  var result=tx.execute(status->{
   db.execute("SET LOCAL ROLE resto_runtime");
   assertThat(db.queryForObject("SELECT has_table_privilege(current_user,'guest_checkout_request','UPDATE')",Boolean.class)).isFalse();
   assertThat(db.queryForObject("SELECT has_table_privilege(current_user,'guest_checkout_request','DELETE')",Boolean.class)).isFalse();
   return online.startIdempotent(f.guest(),5000L,null,key);
  });
  assertThat(result.paymentId()).isEqualTo(pending.paymentId());assertThat(online.startIdempotent(f.guest(),5000L,null,key).paymentId()).isEqualTo(pending.paymentId());
 }
 @Test void dashboardReconcilesRetainedPaymentsCategoriesAndActiveSessions(){
  var f=fixture();order(f);var bill=billing.guest(f.guest());
  UUID category=menu.category(f.owner(),null,new MenuDtos.CategoryRequest("Desserts",1,true));
  UUID dish=menu.item(f.owner(),null,new MenuDtos.ItemRequest(category,"Dessert","Fresh",5000L,500,MenuDtos.VegType.VEG,1,MenuDtos.Nutrient.NONE,"",10,0));
  orders.place(f.guest(),UUID.randomUUID().toString(),List.of(new OrderDtos.Line(dish,1,null,5000L)),null);
  var other=fixture();order(other);var foreignBill=billing.guest(other.guest());
  UUID payment=UUID.randomUUID();
  db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status,paid_at) VALUES (?,?,?,'ONLINE',5000,'SUCCEEDED',now())",payment,f.owner().restaurantId(),bill.id());
  db.update("INSERT INTO payment(restaurant_id,bill_id,method,amount_paise,status,paid_at) VALUES (?,?,'CASH',1000,'SUCCEEDED',now()),(?,?,'CARD',2000,'PENDING',NULL),(?,?,'CASH',99999,'SUCCEEDED',now())",f.owner().restaurantId(),bill.id(),f.owner().restaurantId(),bill.id(),other.owner().restaurantId(),foreignBill.id());
  db.update("INSERT INTO payment_refund(restaurant_id,payment_id,amount_paise,reason,idempotency_key,status,requested_by) VALUES (?,?,500,'fixture',?,'SUCCEEDED',?)",f.owner().restaurantId(),payment,UUID.randomUUID().toString(),f.owner().userId());
  var current=dashboards.summary(f.owner(),null,null);
  assertThat(current.grossCapturedPaise()).isEqualTo(6000);assertThat(current.refundedPaise()).isEqualTo(500);assertThat(current.collectedPaise()).isEqualTo(5500);
  assertThat(current.categories()).extracting(com.infinitycorp.resto.reports.DashboardSummary.Category::name).containsExactlyInAnyOrder("Mains","Desserts");
  assertThat(current.categories().stream().mapToLong(com.infinitycorp.resto.reports.DashboardSummary.Category::collectedPaise).sum()).isEqualTo(5500);
  assertThat(current.sections()).singleElement().satisfies(section->{assertThat(section.section()).isEqualTo("Main");assertThat(section.active()).isEqualTo(1);});
  assertThat(current.activity()).anyMatch(e->e.kind().equals("NEW_ORDER"));
  assertThat(current.activity()).noneMatch(e->e.id().contains(foreignBill.id().toString()));
  assertThatThrownBy(()->dashboards.summary(f.waiter(),null,null)).isInstanceOf(AppException.class);
  assertThatThrownBy(()->dashboards.summary(f.owner(),LocalDate.now().minusDays(400),LocalDate.now())).isInstanceOf(AppException.class);
  db.update("UPDATE table_session SET status='CLOSED',closed_at=now() WHERE id=? AND restaurant_id=?",f.guest().sessionId(),f.owner().restaurantId());
  var closed=dashboards.summary(f.owner(),null,null);
  assertThat(closed.activeTables()).isZero();assertThat(closed.runningOutstandingPaise()).isZero();assertThat(closed.collectedPaise()).isEqualTo(5500);
 }
 @Test void batchPaymentsAreBoundedTenantScopedAndIncludeRefundTotals() throws Exception {
  var f=fixture();order(f);var first=billing.guest(f.guest());
  var table=tables.save(f.owner(),null,new TableDtos.Request(2,4,"Patio"));
  String qr=db.queryForObject("SELECT qr_token FROM dining_table WHERE id=?",String.class,table);
  var guest=tokens.parse(sessions.scanOnce(qr,null).guestToken());
  orders.place(guest,UUID.randomUUID().toString(),List.of(new OrderDtos.Line(f.dish(),1,null,10000L)),null);
  var second=billing.guest(guest);
  assertThat(first.createdAt()).isNotNull();assertThat(first.paidAt()).isNull();
  UUID payment=UUID.randomUUID();
  db.update("INSERT INTO payment(id,restaurant_id,bill_id,method,amount_paise,status,paid_at) VALUES (?,?,?,'ONLINE',5000,'SUCCEEDED',now())",payment,f.owner().restaurantId(),first.id());
  db.update("INSERT INTO payment(restaurant_id,bill_id,method,amount_paise,status,paid_at) VALUES (?,?,'CASH',1000,'SUCCEEDED',now()),(?,?,'CARD',2000,'PENDING',NULL)",f.owner().restaurantId(),first.id(),f.owner().restaurantId(),second.id());
  db.update("INSERT INTO payment_refund(restaurant_id,payment_id,amount_paise,reason,idempotency_key,status,requested_by) VALUES (?,?,500,'fixture',?,'SUCCEEDED',?),(?,?,250,'fixture',?,'PENDING',?)",f.owner().restaurantId(),payment,UUID.randomUUID().toString(),f.owner().userId(),f.owner().restaurantId(),payment,UUID.randomUUID().toString(),f.owner().userId());
  var rows=billing.paymentsForBills(f.cashier(),List.of(first.id(),second.id(),first.id()));
  assertThat(rows).hasSize(3);assertThat(rows).filteredOn(p->p.id().equals(payment)).singleElement().satisfies(p->{assertThat(p.refundedPaise()).isEqualTo(500);assertThat(p.paidAt()).isNotNull();});
  assertThat(billing.paymentsForBills(f.owner(),List.of())).isEmpty();
  assertThat(billing.paymentsForBills(f.waiter(),List.of(first.id()))).hasSize(2);
  assertThatThrownBy(()->billing.paymentsForBills(f.waiter(),List.of(second.id()))).isInstanceOf(AppException.class);
  var other=fixture();order(other);var otherBill=billing.guest(other.guest());
  assertThatThrownBy(()->billing.paymentsForBills(f.owner(),List.of(first.id(),otherBill.id()))).isInstanceOf(AppException.class);
  assertThatThrownBy(()->billing.paymentsForBills(f.owner(),List.of(UUID.randomUUID()))).isInstanceOf(AppException.class);
  assertThatThrownBy(()->billing.paymentsForBills(f.owner(),Collections.nCopies(101,first.id()))).isInstanceOf(AppException.class);
  String access=auth.login(f.email(),"Phase-Two-Password-123!").accessToken();
  assertThat(responseStatus("/api/bills/payments?billIds="+first.id()+","+second.id(),access)).isEqualTo(200);
  assertThat(responseStatus("/api/bills/payments?billIds=invalid",access)).isEqualTo(400);
  assertThat(responseStatus("/api/bills/payments?billIds="+otherBill.id(),access)).isEqualTo(404);
  assertThat(responseStatus("/api/bills/payments",access)).isEqualTo(200);
  assertThat(responseStatus("/api/bills/payments",null)).isEqualTo(401);
 }
 private int responseStatus(String path,String access) throws Exception {
  var request=HttpRequest.newBuilder(URI.create("http://localhost:"+port+path)).GET();
  if(access!=null)request.header("Authorization","Bearer "+access);
  return HttpClient.newHttpClient().send(request.build(),HttpResponse.BodyHandlers.discarding()).statusCode();
 }
 @Test void kitchenSplitsImmutableRevisionAndRollback()throws Exception {
  var f=fixture();var o=order(f);assertThatThrownBy(()->kitchen.queue(f.waiter())).isInstanceOf(AppException.class);
  kitchen.item(f.owner(),o.items().getFirst().id(),OrderDtos.Status.ACCEPTED);assertThatThrownBy(()->kitchen.item(f.owner(),o.items().getFirst().id(),OrderDtos.Status.SERVED)).isInstanceOf(AppException.class);
  var bill=billing.request(f.guest());assertThatThrownBy(()->splits.allocate(f.waiter(),bill.id(),"ITEM",List.of(new com.infinitycorp.resto.billing.service.SplitService.Payer("A",null,List.of(o.items().getFirst().id())),new com.infinitycorp.resto.billing.service.SplitService.Payer("B",null,List.of(o.items().getFirst().id()))))).isInstanceOf(AppException.class);
  var allocation=splits.allocate(f.waiter(),bill.id(),"ITEM",List.of(new com.infinitycorp.resto.billing.service.SplitService.Payer("A",null,List.of(o.items().getFirst().id())),new com.infinitycorp.resto.billing.service.SplitService.Payer("B",null,List.of(o.items().get(1).id()))));
  assertThat(allocation.stream().mapToLong(x->x.amountPaise()).sum()).isEqualTo(21000);assertThat(allocation.stream().mapToLong(x->x.taxPaise()).sum()).isEqualTo(1000);
  assertThatThrownBy(()->billing.record(f.cashier(),bill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CASH,21000L,null))).isInstanceOf(AppException.class);
  var a=allocation.getFirst();assertThatThrownBy(()->billing.recordAllocated(f.waiter(),bill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CASH,a.amountPaise()+1,null),a.id())).isInstanceOf(AppException.class);
  for(var s:allocation)billing.recordAllocated(f.cashier(),bill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CASH,s.amountPaise(),null),s.id());
  var paid=billing.staff(f.owner(),bill.id());String receipt=paid.receiptUrl().substring(paid.receiptUrl().lastIndexOf('/')+1);var original=billing.receipt(receipt);
  assertThatThrownBy(()->billing.reopen(f.waiter(),bill.id(),"Wrong payer")).isInstanceOf(AppException.class);
  var executor=Executors.newFixedThreadPool(2);try{var jobs=List.of(executor.submit(()->{billing.reopen(f.owner(),bill.id(),"Investigate reconciliation");return true;}),executor.submit(()->{billing.reopen(f.owner(),bill.id(),"Investigate reconciliation");return true;}));for(var j:jobs)j.get(10,TimeUnit.SECONDS);}finally{executor.shutdownNow();}
  var revision=history.list(f.owner(),bill.id());assertThat(revision).hasSize(1);UUID id=(UUID)revision.getFirst().get("id");var tx=new org.springframework.transaction.support.TransactionTemplate(transactions);
  assertThatThrownBy(()->tx.execute(s->{history.entry(f.owner(),id,-500,"Proposed review");throw new IllegalStateException("rollback");})).isInstanceOf(IllegalStateException.class);assertThat(history.entries(f.owner(),id)).isEmpty();
  history.entry(f.owner(),id,-500,"Accounting decision required");assertThat(billing.receipt(receipt)).isEqualTo(original);assertThat(billing.staff(f.owner(),bill.id()).status()).isEqualTo("PAID");
  assertThatThrownBy(()->db.update("DELETE FROM invoice_archive WHERE bill_id=?",bill.id())).isInstanceOf(org.springframework.dao.DataAccessException.class);
  byte[] bytes=pdf.render(original);try(var document=org.apache.pdfbox.Loader.loadPDF(bytes)){assertThat(new org.apache.pdfbox.text.PDFTextStripper().getText(document)).contains("210.00","GST","Invoice");}
 }
 @Test void cancellationRecomputesKitchenProgressFromRemainingItems(){
  var f=fixture();var order=order(f);UUID ready=order.items().getFirst().id(),cancelled=order.items().get(1).id();
  for(var state:List.of(OrderDtos.Status.ACCEPTED,OrderDtos.Status.PREPARING,OrderDtos.Status.READY))kitchen.item(f.owner(),ready,state);
  assertThat(orders.history(f.guest()).getFirst().status()).isEqualTo("PLACED");
  orders.cancelItem(f.waiter(),cancelled,"Guest removed uncooked item");
  assertThat(orders.history(f.guest()).getFirst().status()).isEqualTo("READY");
  orders.cancelItem(f.owner(),ready,"Manager cancellation after preparation");
  assertThat(orders.history(f.guest()).getFirst().status()).isEqualTo("CANCELLED");
  assertThat(kitchen.queue(f.owner())).isEmpty();
 }
 @Test void signedPaymentEventsReservationsRefundAndReports(){
  var f=fixture();order(f);var bill=billing.request(f.guest());var c=online.start(f.guest(),10500L);assertThat(online.start(f.guest(),10500L).paymentId()).isEqualTo(c.paymentId());
  assertThatThrownBy(()->billing.record(f.cashier(),bill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CASH,21000L,null))).isInstanceOf(AppException.class);
  byte[] raw=gateway.simulate(c.gatewayOrderId(),true);assertThatThrownBy(()->online.webhook(raw,"0".repeat(64))).isInstanceOf(AppException.class);
  String mismatched=new String(raw,java.nio.charset.StandardCharsets.UTF_8).replace("10500","10499");byte[] wrong=mismatched.getBytes(java.nio.charset.StandardCharsets.UTF_8);online.webhook(wrong,gateway.sign(wrong));assertThat(billing.guest(f.guest()).paidPaise()).isZero();
  online.webhook(raw,gateway.sign(raw));online.webhook(raw,gateway.sign(raw));assertThat(billing.guest(f.guest()).paidPaise()).isEqualTo(10500);
  byte[] failed=gateway.simulate(c.gatewayOrderId(),false);online.webhook(failed,gateway.sign(failed));assertThat(billing.guest(f.guest()).paidPaise()).isEqualTo(10500);
  billing.record(f.cashier(),bill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CARD,10500L,"counter"));
  UUID request=refunds.request(f.owner(),c.paymentId(),5000,"Customer refund","refund-key-123456");refunds.process(request);refunds.process(request);assertThat(refunds.list(f.owner())).hasSize(1);assertThat(billing.staff(f.owner(),bill.id()).status()).isEqualTo("PAID");
  assertThatThrownBy(()->refunds.request(f.cashier(),c.paymentId(),1,"No access","refund-key-cashier")).isInstanceOf(AppException.class);
  assertThatThrownBy(()->reports.read(f.cashier(),"sales",null,null,50,0)).isInstanceOf(AppException.class);
  assertThat(reports.read(f.owner(),"sales",null,null,50,0).rows()).hasSize(1);assertThat(reports.read(f.owner(),"reconciliation",null,null,50,0).rows()).hasSize(2);assertThat(reports.read(f.owner(),"waiters",null,null,50,0).rows()).hasSize(1);assertThat(reports.read(f.owner(),"items",null,null,50,0).rows()).hasSize(1);assertThatThrownBy(()->reports.read(f.owner(),"sales",LocalDate.of(2020,1,1),LocalDate.of(2026,1,1),50,0)).isInstanceOf(AppException.class);
  var outsider=new AuthUser(UUID.randomUUID(),UUID.randomUUID(),Role.OWNER);assertThatThrownBy(()->billing.staff(outsider,bill.id())).isInstanceOf(AppException.class);
 }
 @Test void runtimeRoleCanLockPayerAndSettleWithoutAdministrativePrivileges() throws Exception {
  var f=fixture();order(f);var bill=billing.request(f.guest());
  var shares=splits.allocate(f.owner(),bill.id(),"AMOUNT",List.of(new com.infinitycorp.resto.billing.service.SplitService.Payer("A",10500L,null),new com.infinitycorp.resto.billing.service.SplitService.Payer("B",10500L,null)));
  var tx=new org.springframework.transaction.support.TransactionTemplate(transactions);
  // Production runtime role must remain denied from dev_gateway_order, while still able to lock bill_share and settle manual payments.
  assertThatThrownBy(()->tx.execute(status->{db.execute("SET LOCAL ROLE resto_runtime");return online.startShare(f.guest(),null,shares.getFirst().id());}))
   .isInstanceOf(org.springframework.dao.DataAccessException.class)
   .hasRootCauseMessage("ERROR: permission denied for table dev_gateway_order");
  var prod=fixture();order(prod);var prodBill=billing.request(prod.guest());
  var prodShares=splits.allocate(prod.owner(),prodBill.id(),"AMOUNT",List.of(new com.infinitycorp.resto.billing.service.SplitService.Payer("A",10500L,null),new com.infinitycorp.resto.billing.service.SplitService.Payer("B",10500L,null)));
  tx.execute(status->{db.execute("SET LOCAL ROLE resto_runtime");db.queryForObject("SELECT id FROM bill_share WHERE id=? FOR UPDATE",UUID.class,prodShares.getFirst().id());billing.recordAllocated(prod.cashier(),prodBill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CASH,10500L,null),prodShares.getFirst().id());billing.recordAllocated(prod.cashier(),prodBill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CARD,10500L,null),prodShares.get(1).id());return null;});
  assertThat(billing.staff(prod.owner(),prodBill.id()).status()).isEqualTo("PAID");
  // Development/test payment simulation uses the dedicated resto_dev_runtime role provisioned by backend/ops/dev-runtime-role.sql.
  String devRoleSql=java.nio.file.Files.readString(java.nio.file.Path.of("ops","dev-runtime-role.sql"));
  db.execute(devRoleSql);
  tx.execute(status->{db.execute("SET LOCAL ROLE resto_dev_runtime");var checkout=online.startShare(f.guest(),null,shares.getFirst().id());byte[] raw=gateway.simulate(checkout.gatewayOrderId(),true);online.webhook(raw,gateway.sign(raw));billing.recordAllocated(f.cashier(),bill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CASH,10500L,null),shares.get(1).id());return null;});
  for(String forbidden:List.of("DELETE FROM dev_gateway_order WHERE false","DELETE FROM bill WHERE false","DELETE FROM payment WHERE false","CREATE TABLE public.forbidden_dev_ddl(id int)","CREATE ROLE forbidden_dev_role")){
   assertThatThrownBy(()->tx.executeWithoutResult(s->{db.execute("SET LOCAL ROLE resto_dev_runtime");db.execute(forbidden);})).isInstanceOf(org.springframework.dao.DataAccessException.class);
  }
  assertThat(billing.staff(f.owner(),bill.id()).status()).isEqualTo("PAID");
 }
 @Test void lateCaptureIsQuarantinedAndRefundableWithoutChangingInvoice(){
  var f=fixture();order(f);var bill=billing.request(f.guest());var checkout=online.start(f.guest(),10500L);
  byte[] failure=gateway.simulate(checkout.gatewayOrderId(),false);online.webhook(failure,gateway.sign(failure));
  billing.record(f.cashier(),bill.id(),UUID.randomUUID().toString(),new BillingDtos.Manual(BillingDtos.Method.CASH,21000L,null));
  byte[] late=gateway.simulate(checkout.gatewayOrderId(),true);online.webhook(late,gateway.sign(late));
  assertThat(db.queryForObject("SELECT captured_unallocated FROM payment WHERE id=?",Boolean.class,checkout.paymentId())).isTrue();
  assertThat(billing.staff(f.owner(),bill.id()).paidPaise()).isEqualTo(21000);
  UUID refund=refunds.request(f.owner(),checkout.paymentId(),10500,"Return excess capture","excess-refund-key");refunds.process(refund);
  assertThat(billing.staff(f.owner(),bill.id()).paidPaise()).isEqualTo(21000);
  assertThat(billing.staff(f.owner(),bill.id()).status()).isEqualTo("PAID");
 }
 @Test void shiftEndPreservesAssignmentHistoryAndSocketBoundaries()throws Exception {
  var f=fixture();assertThatThrownBy(()->push.subscribe(f.waiter(),"http://127.0.0.1/internal","bad","bad")).isInstanceOf(AppException.class);db.update("UPDATE app_user SET shift_managed=true WHERE id=?",f.waiter().userId());assertThatThrownBy(()->tables.assign(f.owner(),f.table(),f.waiter().userId())).isInstanceOf(AppException.class);shifts.start(f.waiter(),f.waiter().userId());shifts.end(f.waiter(),f.waiter().userId());assertThat(db.queryForObject("SELECT count(*) FROM waiter_assignment WHERE table_id=? AND valid_to IS NULL",Long.class,f.table())).isZero();assertThatThrownBy(()->tables.assign(f.owner(),f.table(),f.waiter().userId())).isInstanceOf(AppException.class);
  String access=auth.login(f.email(),"Phase-Two-Password-123!").accessToken();var principal=socketAuth.authenticate("Bearer "+access,null);
  assertThat(socketAuth.allowed(principal,"/topic/restaurant."+f.owner().restaurantId()+".admin")).isTrue();assertThat(socketAuth.allowed(principal,"/topic/restaurant."+UUID.randomUUID()+".tables")).isFalse();assertThat(socketAuth.allowed(principal,"/topic/restaurant."+f.owner().restaurantId()+".**")).isFalse();
  var g=socketAuth.authenticate(null,tokens.issue(f.guest()));assertThat(socketAuth.allowed(g,"/topic/session."+f.guest().sessionId())).isTrue();assertThat(socketAuth.allowed(g,"/topic/session."+UUID.randomUUID())).isFalse();assertThat(socketAuth.allowed(g,"/topic/restaurant."+f.owner().restaurantId()+".orders")).isFalse();
  var frames=new LinkedBlockingQueue<String>();var listener=new WebSocket.Listener(){StringBuilder data=new StringBuilder();public void onOpen(WebSocket w){w.request(1);}public CompletionStage<?> onText(WebSocket w,CharSequence t,boolean last){data.append(t);if(last){frames.add(data.toString());data.setLength(0);}w.request(1);return null;}};
  var socket=HttpClient.newHttpClient().newWebSocketBuilder().header("Origin","http://localhost:5173").buildAsync(URI.create("ws://localhost:"+port+"/ws"),listener).get(5,TimeUnit.SECONDS);
  try {
   socket.sendText("CONNECT\naccept-version:1.2\nheart-beat:0,0\nAuthorization:Bearer "+access+"\n\n\u0000",true).join();
   assertThat(frames.poll(5,TimeUnit.SECONDS)).startsWith("CONNECTED");
   socket.sendText("SUBSCRIBE\nid:own\ndestination:/topic/restaurant."+f.owner().restaurantId()+".tables\n\n\u0000",true).join();
   org.awaitility.Awaitility.await().atMost(Duration.ofSeconds(5)).untilAsserted(()->{tables.state(f.owner(),f.table(),true);assertThat(frames.poll(300,TimeUnit.MILLISECONDS)).startsWith("MESSAGE");});
   socket.sendText("SUBSCRIBE\nid:bad\ndestination:/topic/restaurant."+UUID.randomUUID()+".tables\n\n\u0000",true).join();
   org.awaitility.Awaitility.await().atMost(Duration.ofSeconds(5)).untilAsserted(()->assertThat(frames.poll(300,TimeUnit.MILLISECONDS)).startsWith("ERROR"));
  } finally {socket.abort();}
 }
}

