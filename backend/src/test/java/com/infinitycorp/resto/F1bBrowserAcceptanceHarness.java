package com.infinitycorp.resto;

import com.infinitycorp.resto.billing.service.SplitService;
import com.infinitycorp.resto.common.Role;
import com.infinitycorp.resto.menu.api.MenuDtos;
import com.infinitycorp.resto.orders.api.OrderDtos;
import org.junit.jupiter.api.Test;
import java.nio.file.*;
import java.net.*;
import java.net.http.*;
import java.time.Instant;
import java.util.*;
import static org.assertj.core.api.Assertions.assertThat;

/** Explicitly selected only: disposable containers/random port; never connects to shared databases. */
class F1bBrowserAcceptanceHarness extends PhaseTwoIT {
 @org.springframework.test.context.DynamicPropertySource
 static void browserProperties(org.springframework.test.context.DynamicPropertyRegistry properties){properties.add("app.public-origin",()->"http://127.0.0.1:15187");}
 @Test void serveGuestFixture() throws Exception {
  if(!Boolean.getBoolean("f1b.browser"))return;
  assertThat(PG.getJdbcUrl()).contains(":"+PG.getMappedPort(5432)+"/");
  assertThat(PG.getMappedPort(5432)).isNotEqualTo(5432);
  var f=fixture();var cook=user(f.owner().restaurantId(),Role.KITCHEN);
  UUID category=db.queryForObject("SELECT category_id FROM menu_item WHERE id=?",UUID.class,f.dish());
  UUID second=menu.item(f.owner(),null,new MenuDtos.ItemRequest(category,"Synthetic dessert","Disposable acceptance fixture",12345L,500,MenuDtos.VegType.VEG,0,MenuDtos.Nutrient.NONE,"",5,1));
  db.update("UPDATE table_session SET status='OCCUPIED' WHERE id=? AND restaurant_id=?",f.guest().sessionId(),f.owner().restaurantId());
  String code=sessions.code(f.guest());
  var json=new com.fasterxml.jackson.databind.ObjectMapper();Path directory=Path.of("../tmp");
  var state=new LinkedHashMap<String,Object>();state.put("port",port);state.put("qr",f.qr());state.put("joinCode",code);state.put("dishId",f.dish());state.put("secondDishId",second);state.put("sessionId",f.guest().sessionId());state.put("restaurantId",f.owner().restaurantId());state.put("ownerEmail",f.email());state.put("kitchenEmail",cook.userId()+"@example.invalid");
  Files.writeString(directory.resolve("f1b-browser-state.json"),json.writeValueAsString(state));
  String access=auth.login(f.email(),"Phase-Two-Password-123!").accessToken();
  var request=HttpRequest.newBuilder(URI.create("http://localhost:"+port+"/v3/api-docs")).header("Authorization","Bearer "+access).GET().build();
  var contract=HttpClient.newHttpClient().send(request,HttpResponse.BodyHandlers.ofString());assertThat(contract.statusCode()).isEqualTo(200);
  Files.writeString(Path.of("api/openapi.json"),json.writerWithDefaultPrettyPrinter().writeValueAsString(json.readTree(contract.body()))+"\n");
  Path command=directory.resolve("f1b-browser-command"),done=directory.resolve("f1b-browser-done");
  Instant deadline=Instant.now().plusSeconds(1800);
  while(!Files.exists(done)&&Instant.now().isBefore(deadline)){
   if(Files.exists(command)){
    String action=Files.readString(command).trim();Files.delete(command);
    switch(action){
     case "price"->menu.item(f.owner(),f.dish(),new MenuDtos.ItemRequest(category,"Dish","Fresh",12345L,500,MenuDtos.VegType.VEG,1,MenuDtos.Nutrient.PROTEIN,"milk",10,0));
     case "ready"->{for(var order:orders.history(f.guest()))for(var item:order.items())for(var status:List.of(OrderDtos.Status.ACCEPTED,OrderDtos.Status.PREPARING,OrderDtos.Status.READY))kitchen.item(f.owner(),item.id(),status);}
     case "expire"->db.update("UPDATE table_session SET status='CLOSED',closed_at=now() WHERE id=? AND restaurant_id=?",f.guest().sessionId(),f.owner().restaurantId());
     case "split"->{var bill=billing.guest(f.guest());long total=bill.totals().totalPaise(),shareA=total/2,shareB=total-shareA;var created=splits.allocate(f.owner(),bill.id(),"AMOUNT",List.of(new SplitService.Payer("Payer A",shareA,null),new SplitService.Payer("Payer B",shareB,null)));var summary=created.stream().map(s->Map.of("id",s.id(),"payerLabel",s.payerLabel(),"amountPaise",s.amountPaise(),"taxPaise",s.taxPaise(),"paidPaise",s.paidPaise(),"reservedPaise",s.reservedPaise())).toList();Files.writeString(directory.resolve("f1b-browser-shares.json"),json.writerWithDefaultPrettyPrinter().writeValueAsString(summary));}
     case "assert"->{var evidence=new LinkedHashMap<String,Object>();evidence.put("orders",orders.history(f.guest()));evidence.put("payments",online.guest(f.guest()));evidence.put("bill",billing.guest(f.guest()));evidence.put("shares",splits.guest(f.guest()));evidence.put("kitchen",kitchen.queue(cook));evidence.put("loyaltyAccounts",db.queryForObject("SELECT count(*) FROM loyalty_account WHERE restaurant_id=?",Long.class,f.owner().restaurantId()));evidence.put("crmAttributions",db.queryForObject("SELECT count(*) FROM crm_session_attribution WHERE restaurant_id=?",Long.class,f.owner().restaurantId()));Files.writeString(directory.resolve("f1b-browser-verification.json"),json.findAndRegisterModules().writerWithDefaultPrettyPrinter().writeValueAsString(evidence));}
     default->throw new AssertionError("Unknown disposable fixture action");
    }
    Files.writeString(directory.resolve("f1b-browser-command-completed"),action);
   }
   Thread.sleep(300);
  }
  assertThat(Files.exists(done)).as("Browser acceptance completion signal").isTrue();
 }
}
