package com.infinitycorp.resto.realtime;
import org.springframework.stereotype.Component;
import org.springframework.context.annotation.*;
import org.springframework.transaction.event.*;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.connection.*;
import org.springframework.data.redis.listener.*;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.jdbc.core.JdbcTemplate;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.*;
/**
 * Bridges committed domain events across instances via Redis pub/sub and routes minimal
 * invalidation payloads to authorized STOMP topics.
 *
 * <p>Uses {@link TransactionPhase#AFTER_COMMIT} so subscribers never observe uncommitted database
 * state. Clients treat pushed messages strictly as refresh triggers (IDs only) and re-fetch
 * authoritative state over authenticated REST endpoints.
 */
@Component
public class EventBridge {
 private final StringRedisTemplate redis;private final ObjectMapper json;private final SimpMessagingTemplate ws;private final JdbcTemplate db;
 public EventBridge(StringRedisTemplate redis,ObjectMapper json,SimpMessagingTemplate ws,JdbcTemplate db){this.redis=redis;this.json=json;this.ws=ws;this.db=db;}
 @TransactionalEventListener(phase=TransactionPhase.AFTER_COMMIT,fallbackExecution=false)
 public void publish(DomainEvent event){try{redis.convertAndSend("resto.events",json.writeValueAsString(event));}catch(Exception ignored){route(event);}}
 @Bean public RedisMessageListenerContainer eventSubscriber(RedisConnectionFactory connection){var c=new RedisMessageListenerContainer();c.setConnectionFactory(connection);c.addMessageListener((message,pattern)->{try{route(json.readValue(message.getBody(),DomainEvent.class));}catch(Exception ignored){/* Invalid internal payloads cannot become browser messages. */}},new ChannelTopic("resto.events"));return c;}
 public void route(DomainEvent e){
  String r="/topic/restaurant."+e.restaurantId();
  switch(e){
   case DomainEvent.TableChanged t->ws.convertAndSend(r+".tables",Map.of("tableId",t.tableId()));
   case DomainEvent.OrderPlaced o->{ws.convertAndSend(r+".orders",Map.of("orderId",o.orderId(),"tableId",o.tableId()));ws.convertAndSend(r+".tables",Map.of("tableId",o.tableId()));var session=db.query("SELECT session_id FROM customer_order WHERE id=? AND restaurant_id=?",(row,n)->row.getObject(1,UUID.class),o.orderId(),o.restaurantId());if(!session.isEmpty())ws.convertAndSend("/topic/session."+session.getFirst(),Map.of("orderId",o.orderId()));}
   case DomainEvent.OrderChanged o->{ws.convertAndSend("/topic/session."+o.sessionId(),Map.of("orderId",o.orderId()));ws.convertAndSend(r+".orders",Map.of("orderId",o.orderId()));}
   case DomainEvent.ServiceRequested q->{ws.convertAndSend("/topic/session."+q.sessionId(),Map.of("requestId",q.requestId()));var ids=db.query("SELECT table_id FROM table_session WHERE id=? AND restaurant_id=?",(row,n)->row.getObject(1,UUID.class),q.sessionId(),q.restaurantId());if(!ids.isEmpty())ws.convertAndSend(r+".alerts",Map.of("requestId",q.requestId(),"tableId",ids.getFirst()));if(q.waiterId()!=null)ws.convertAndSend("/topic/waiter."+q.waiterId(),Map.of("requestId",q.requestId()));}
   case DomainEvent.PaymentCompleted p->{ws.convertAndSend("/topic/session."+p.sessionId(),Map.of("paid",true));ws.convertAndSend(r+".tables",Map.of("tableId",p.tableId()));}
   case DomainEvent.MenuChanged m->ws.convertAndSend(r+".menu",Map.of("changed",true));
   case DomainEvent.StaffPending s->ws.convertAndSend(r+".admin",Map.of("pendingStaff",s.userId()));
   case DomainEvent.ReservationChanged rv->{ws.convertAndSend(r+".tables",Map.of("tableId",rv.tableId(),"reservationId",rv.reservationId()));ws.convertAndSend(r+".reservations",Map.of("reservationId",rv.reservationId(),"tableId",rv.tableId()));}
  }
 }
}
