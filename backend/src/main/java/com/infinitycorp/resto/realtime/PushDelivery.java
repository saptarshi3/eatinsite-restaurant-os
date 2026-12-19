package com.infinitycorp.resto.realtime;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.Tokens;
import org.springframework.stereotype.Service;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.*;
import java.util.*;
import java.net.URI;
@Service
public class PushDelivery implements AutoCloseable {
 private final JdbcTemplate db;private final Environment env;
 private final java.util.concurrent.ExecutorService worker=new java.util.concurrent.ThreadPoolExecutor(1,2,30,java.util.concurrent.TimeUnit.SECONDS,new java.util.concurrent.ArrayBlockingQueue<>(100),r->{var t=new Thread(r,"web-push");t.setDaemon(true);return t;},new java.util.concurrent.ThreadPoolExecutor.DiscardPolicy());
 public PushDelivery(JdbcTemplate db,Environment env){this.db=db;this.env=env;}
 public String publicKey(){return env.getProperty("WEB_PUSH_PUBLIC_KEY","");}
 @Transactional public void subscribe(AuthUser u,String endpoint,String p256dh,String auth){
  if(u.role()!=Role.WAITER && !u.isAdmin())throw AppException.forbidden("Waiter or administrator required");
  URI uri;try{uri=URI.create(endpoint);}catch(RuntimeException e){throw invalid();}
  String host=uri.getHost();if(!"https".equals(uri.getScheme()) || host==null || uri.getUserInfo()!=null || uri.getFragment()!=null || uri.getPort()!=-1 && uri.getPort()!=443 || !(host.equals("fcm.googleapis.com") || host.endsWith(".push.services.mozilla.com") || host.equals("web.push.apple.com")))throw invalid();
  try{if(Base64.getUrlDecoder().decode(p256dh).length!=65 || Base64.getUrlDecoder().decode(auth).length!=16)throw invalid();}catch(IllegalArgumentException e){throw invalid();}
  String hash=Tokens.hash(endpoint);var existing=db.queryForList("SELECT user_id FROM push_subscription WHERE endpoint_hash=?",hash);if(!existing.isEmpty()){if(!u.userId().equals(existing.getFirst().get("user_id")))throw AppException.conflict("DEVICE_REGISTERED","Unsubscribe this device before changing accounts");return;}
  db.update("INSERT INTO push_subscription(endpoint_hash,restaurant_id,user_id,endpoint,p256dh,auth) VALUES (?,?,?,?,?,?)",hash,u.restaurantId(),u.userId(),endpoint,p256dh,auth);
 }
 @Transactional public void remove(AuthUser u,String endpoint){db.update("DELETE FROM push_subscription WHERE endpoint_hash=? AND restaurant_id=? AND user_id=?",Tokens.hash(endpoint),u.restaurantId(),u.userId());}
 @TransactionalEventListener(phase=TransactionPhase.AFTER_COMMIT)
 public void event(DomainEvent.ServiceRequested e){if(e.waiterId()!=null)worker.execute(()->deliver(e));}
 private void deliver(DomainEvent.ServiceRequested e){
  if(env.matchesProfiles("dev") && publicKey().isBlank()){PrivateArtifacts.write("push","Development alert\nRequest "+e.requestId());return;}
  String privateKey=env.getProperty("WEB_PUSH_PRIVATE_KEY",""),subject=env.getProperty("WEB_PUSH_SUBJECT","");if(publicKey().isBlank() || privateKey.isBlank() || subject.isBlank())return;
  for(var row:db.queryForList("SELECT s.* FROM push_subscription s JOIN app_user u ON u.id=s.user_id AND u.restaurant_id=s.restaurant_id WHERE s.restaurant_id=? AND s.user_id=? AND u.status='ACTIVE'",e.restaurantId(),e.waiterId())){
   try{java.security.Security.addProvider(new org.bouncycastle.jce.provider.BouncyCastleProvider());var service=new nl.martijndwars.webpush.PushService(publicKey(),privateKey,subject);var notification=new nl.martijndwars.webpush.Notification(row.get("endpoint").toString(),row.get("p256dh").toString(),row.get("auth").toString(),"{\"title\":\"Restaurant service\",\"body\":\"A service request is waiting\",\"url\":\"/waiter/requests\"}");var response=service.sendAsync(notification).get(15,java.util.concurrent.TimeUnit.SECONDS);int code=response.getStatusLine().getStatusCode();if(code==404 || code==410)db.update("DELETE FROM push_subscription WHERE endpoint_hash=?",row.get("endpoint_hash"));}catch(Exception ignored){/* Delivery failure must never roll back restaurant work or disclose subscription credentials. */}
  }
 }
 private AppException invalid(){return new AppException(org.springframework.http.HttpStatus.BAD_REQUEST,"INVALID_SUBSCRIPTION","Invalid push subscription");}
 public void close(){worker.shutdownNow();}
}
