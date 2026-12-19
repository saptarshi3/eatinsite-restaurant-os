package com.infinitycorp.resto.billing.gateway;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import com.fasterxml.jackson.databind.*;
import java.util.*;
import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import javax.crypto.*;
import javax.crypto.spec.SecretKeySpec;
@Service
public class ConfiguredGateway implements PaymentGateway {
 private final String provider,key,secret,webhook;private final boolean dev;private final ObjectMapper json;private final JdbcTemplate db;
 private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
 public ConfiguredGateway(Environment env,ObjectMapper json,JdbcTemplate db){this.json=json;this.db=db;dev=env.matchesProfiles("dev");provider=env.getProperty("app.payments.provider",dev?"dev":"unconfigured");key=env.getProperty("RAZORPAY_KEY_ID","");secret=env.getProperty("RAZORPAY_KEY_SECRET","");webhook=env.getProperty("PAYMENT_WEBHOOK_SECRET","");}
 public String publicKey(){configured();return provider.equals("dev")?"development-only":key;}
 public String name(){return provider;}
 private void configured(){if(webhook.length()<32 || !(provider.equals("dev") && dev || provider.equals("razorpay") && key.startsWith("rzp_test_") && !secret.isBlank()))throw new AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"PAYMENT_UNAVAILABLE","Sandbox payment provider is not configured");}
 public Order create(UUID receipt,long amount){configured();if(provider.equals("dev")){String id="dev_"+receipt;db.update("INSERT INTO dev_gateway_order(order_id,amount_paise) VALUES (?,?) ON CONFLICT DO NOTHING",id,amount);return new Order(id,provider,"development-only",amount,"INR");}var r=api("POST","/orders",Map.of("amount",amount,"currency","INR","receipt",receipt.toString()));if(r.path("amount").asLong(-1)!=amount || !"INR".equals(r.path("currency").asText()))throw unavailable();return new Order(safe(r.path("id").asText()),provider,key,amount,"INR");}
 public boolean verify(byte[] raw,String signature){try{configured();if(signature==null || !signature.matches("[0-9a-fA-F]{64}"))return false;return MessageDigest.isEqual(HexFormat.of().parseHex(sign(raw)),HexFormat.of().parseHex(signature));}catch(RuntimeException e){return false;}}
 public String sign(byte[] raw){try{configured();Mac m=Mac.getInstance("HmacSHA256");m.init(new SecretKeySpec(webhook.getBytes(StandardCharsets.UTF_8),"HmacSHA256"));return HexFormat.of().formatHex(m.doFinal(raw));}catch(java.security.GeneralSecurityException e){throw unavailable();}}
 public Event parse(byte[] raw){try{var n=json.readTree(raw);var p=n.path("payload").path("payment").path("entity");String event=n.path("event").asText();if(!Set.of("payment.captured","payment.failed").contains(event))return new Event(com.infinitycorp.resto.auth.service.Tokens.hash(new String(raw,StandardCharsets.UTF_8)),null,null,0,"","IGNORED");if(!p.path("amount").isIntegralNumber()||!p.path("amount").canConvertToLong())throw new IllegalArgumentException();return new Event(com.infinitycorp.resto.auth.service.Tokens.hash(new String(raw,StandardCharsets.UTF_8)),p.path("order_id").asText(),p.path("id").asText(),p.path("amount").longValue(),p.path("currency").asText(),event.equals("payment.captured") && "captured".equals(p.path("status").asText())?"CAPTURED":event.equals("payment.failed")?"FAILED":"IGNORED");}catch(Exception e){throw new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"INVALID_WEBHOOK","Invalid payment event");}}
 public Optional<Event> fetch(String order){configured();if(provider.equals("dev"))return db.query("SELECT * FROM dev_gateway_order WHERE order_id=?",(r,n)->new Event("reconcile:"+order+":"+r.getString("state"),order,"pay_"+order,r.getLong("amount_paise"),"INR",r.getString("state")),order).stream().filter(e->!e.state().equals("PENDING")).findFirst();var payments=api("GET","/orders/"+safe(order)+"/payments",null);for(var p:payments.path("items"))if("captured".equals(p.path("status").asText()))return Optional.of(new Event("reconcile:"+p.path("id").asText(),order,p.path("id").asText(),p.path("amount").asLong(),"INR".equals(p.path("currency").asText())?"INR":p.path("currency").asText(),"CAPTURED"));return Optional.empty();}
 public Refund refund(String payment,long amount,UUID request){configured();if(provider.equals("dev"))return new Refund("refund_"+request,"SUCCEEDED",amount);var r=api("POST","/payments/"+safe(payment)+"/refund",Map.of("amount",amount,"receipt",request.toString()));return new Refund(safe(r.path("id").asText()),"processed".equals(r.path("status").asText())?"SUCCEEDED":"PENDING",r.path("amount").asLong());}
 public Refund fetchRefund(String id){configured();if(provider.equals("dev"))return new Refund(id,"SUCCEEDED",0);var r=api("GET","/refunds/"+safe(id),null);return new Refund(id,"processed".equals(r.path("status").asText())?"SUCCEEDED":"failed".equals(r.path("status").asText())?"FAILED":"PENDING",r.path("amount").asLong());}
 public Optional<Refund> refundStatus(String id){return Optional.of(fetchRefund(id));}
 public Optional<Refund> findRefund(String payment,UUID request){
  configured();if(provider.equals("dev"))return Optional.empty();
  // Bounded, read-only recovery: never infer success from an absent receipt or retry creation.
  var result=api("GET","/payments/"+safe(payment)+"/refunds?count=100",null);
  for(var r:result.path("items"))if(request.toString().equals(r.path("receipt").asText())&&payment.equals(r.path("payment_id").asText())&&r.path("amount").isIntegralNumber()&&r.path("amount").canConvertToLong())return Optional.of(new Refund(safe(r.path("id").asText()),"processed".equals(r.path("status").asText())?"SUCCEEDED":"failed".equals(r.path("status").asText())?"FAILED":"PENDING",r.path("amount").longValue()));
  return Optional.empty();
 }
 public byte[] simulate(String order,boolean captured){if(!dev || !provider.equals("dev"))throw AppException.notFound("Development checkout");db.update("UPDATE dev_gateway_order SET state=? WHERE order_id=?",captured?"CAPTURED":"FAILED",order);long amount=db.queryForObject("SELECT amount_paise FROM dev_gateway_order WHERE order_id=?",Long.class,order);try{return json.writeValueAsBytes(Map.of("event",captured?"payment.captured":"payment.failed","payload",Map.of("payment",Map.of("entity",Map.of("id","pay_"+order,"order_id",order,"amount",amount,"currency","INR","status",captured?"captured":"failed")))));}catch(Exception e){throw unavailable();}}
 private String safe(String id){if(id==null || !id.matches("[A-Za-z0-9_-]{1,100}"))throw unavailable();return id;}
 private JsonNode api(String method,String path,Object body){configured();try{var r=HttpRequest.newBuilder(URI.create("https://api.razorpay.com/v1"+path)).timeout(Duration.ofSeconds(15)).header("Authorization","Basic "+Base64.getEncoder().encodeToString((key+":"+secret).getBytes(StandardCharsets.UTF_8))).header("Content-Type","application/json");if(path.endsWith("/refund") && body instanceof Map<?,?> values)r.header("X-Refund-Idempotency",values.get("receipt").toString());if(method.equals("GET"))r.GET();else r.POST(HttpRequest.BodyPublishers.ofByteArray(json.writeValueAsBytes(body)));var response=client.send(r.build(),HttpResponse.BodyHandlers.ofByteArray());if(response.statusCode()/100!=2)throw unavailable();return json.readTree(response.body());}catch(Exception e){throw unavailable();}}
 private AppException unavailable(){return new AppException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE,"PROVIDER_UNAVAILABLE","Payment provider temporarily unavailable");}
}
