package com.infinitycorp.resto.config;
import com.infinitycorp.resto.realtime.SocketAuth;
import org.springframework.context.annotation.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.messaging.simp.config.*;
import org.springframework.scheduling.concurrent.ThreadPoolTaskScheduler;
import org.springframework.messaging.*;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.WebSocketHandlerDecorator;
import java.util.concurrent.*;
@Configuration @EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {
 private final SocketAuth auth;private final String origin;
 private final ConcurrentMap<String,WebSocketSession> sockets=new ConcurrentHashMap<>();
 public WebSocketConfig(SocketAuth auth,@org.springframework.beans.factory.annotation.Value("${app.public-origin:http://localhost:5173}") String origin){this.auth=auth;this.origin=origin;}
 @Bean public ThreadPoolTaskScheduler socketScheduler(){var s=new ThreadPoolTaskScheduler();s.setPoolSize(2);s.setThreadNamePrefix("stomp-");return s;}
 public void registerStompEndpoints(StompEndpointRegistry r){r.addEndpoint("/ws").setAllowedOrigins(origin);}
 public void configureMessageBroker(MessageBrokerRegistry r){r.enableSimpleBroker("/topic").setHeartbeatValue(new long[]{10000,10000}).setTaskScheduler(socketScheduler());r.setApplicationDestinationPrefixes("/app");}
 public void configureClientInboundChannel(ChannelRegistration r){r.interceptors(auth);}
 public void configureClientOutboundChannel(ChannelRegistration r){r.interceptors(new ChannelInterceptor(){public Message<?> preSend(Message<?> m,MessageChannel c){String id=SimpMessageHeaderAccessor.getSessionId(m.getHeaders());return id==null || auth.validSession(id)?m:null;}});}
 public void configureWebSocketTransport(WebSocketTransportRegistration r){r.setMessageSizeLimit(16384).setSendBufferSizeLimit(65536).setSendTimeLimit(10000);r.addDecoratorFactory(handler->new WebSocketHandlerDecorator(handler){
  public void afterConnectionEstablished(WebSocketSession s)throws Exception{sockets.put(s.getId(),s);super.afterConnectionEstablished(s);}
  public void afterConnectionClosed(WebSocketSession s,CloseStatus status)throws Exception{sockets.remove(s.getId());auth.remove(s.getId());super.afterConnectionClosed(s,status);}
 });}
 @org.springframework.scheduling.annotation.Scheduled(fixedDelay=15000)
 public void expire(){sockets.forEach((id,s)->{if(!auth.validSession(id))try{s.close(CloseStatus.POLICY_VIOLATION);}catch(java.io.IOException ignored){}});}
}
