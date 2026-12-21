package com.infinitycorp.resto.realtime;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.auth.service.*;
import com.infinitycorp.resto.auth.repo.AuthRepository;
import com.infinitycorp.resto.sessions.service.*;
import org.springframework.stereotype.Component;
import org.springframework.messaging.*;
import org.springframework.messaging.support.*;
import org.springframework.messaging.simp.stomp.*;
import java.security.Principal;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
/**
 * STOMP {@link ChannelInterceptor} enforcing authentication and topic-level authorization on
 * WebSocket frames.
 *
 * <p>Rejects client {@code SEND} frames outright (clients mutate state only over REST). Guests
 * may subscribe only to their own session topic and restaurant menu topic; {@code KITCHEN} staff
 * may subscribe only to the restaurant orders topic; {@code OWNER}/{@code MANAGER} additionally
 * receive admin and alert topics.
 */
@Component
public class SocketAuth implements ChannelInterceptor {
 public record Identity(String raw,boolean guest,UUID restaurantId,UUID userId,UUID sessionId,Role role) implements Principal {public String toString(){return getName();}public String getName(){return guest?"guest:"+sessionId:"staff:"+userId;}}
 private final StaffJwt staff;private final AuthRepository users;private final GuestTokens guests;private final SessionService sessions;
 private final Map<String,Identity> connected=new ConcurrentHashMap<>();
 public SocketAuth(StaffJwt staff,AuthRepository users,GuestTokens guests,SessionService sessions){this.staff=staff;this.users=users;this.guests=guests;this.sessions=sessions;}
 public Identity authenticate(String bearer,String guest) {
  try {
   if(bearer!=null && bearer.startsWith("Bearer ") && guest==null) {String raw=bearer.substring(7);var c=staff.parse(raw);var u=users.id(UUID.fromString(c.getSubject())).orElseThrow();if(!"ACTIVE".equals(u.status()) || u.version()!=c.get("tv",Integer.class) || !u.restaurantId().toString().equals(c.get("rid",String.class)) || !u.role().equals(c.get("role",String.class)))throw new IllegalArgumentException();return new Identity(raw,false,u.restaurantId(),u.id(),null,Role.valueOf(u.role()));}
   if(bearer==null && guest!=null){var g=guests.parse(guest);if(!sessions.open(g))throw new IllegalArgumentException();return new Identity(guest,true,g.restaurantId(),null,g.sessionId(),null);}
  }catch(RuntimeException ignored){}
  throw new MessagingException("Unauthenticated");
 }
 public boolean valid(Identity i){try{authenticate(i.guest()?null:"Bearer "+i.raw(),i.guest()?i.raw():null);return true;}catch(RuntimeException e){return false;}}
 public boolean allowed(Identity i,String destination){
  if(destination==null || !valid(i))return false;String r="/topic/restaurant."+i.restaurantId();
  if(i.guest())return destination.equals("/topic/session."+i.sessionId()) || destination.equals(r+".menu");
  if(i.role()==Role.KITCHEN)return destination.equals(r+".orders");
  if(destination.equals("/topic/waiter."+i.userId()))return true;
  if(destination.equals(r+".tables") || destination.equals(r+".orders") || destination.equals(r+".menu") || destination.equals(r+".reservations"))return true;
  return (i.role()==Role.OWNER || i.role()==Role.MANAGER) && (destination.equals(r+".admin") || destination.equals(r+".alerts"));
 }
 public Message<?> preSend(Message<?> message,MessageChannel channel){
  var h=MessageHeaderAccessor.getAccessor(message,StompHeaderAccessor.class);if(h==null)return message;
  if(h.getCommand()==StompCommand.CONNECT){String bearer=h.getFirstNativeHeader("Authorization"),guest=h.getFirstNativeHeader("X-Session-Token");h.removeNativeHeader("Authorization");h.removeNativeHeader("X-Session-Token");var i=authenticate(bearer,guest);h.setUser(i);connected.put(h.getSessionId(),i);}
  else if(h.getCommand()==StompCommand.DISCONNECT)connected.remove(h.getSessionId());
  else {var i=connected.get(h.getSessionId());if(i==null || !valid(i))throw new MessagingException("Unauthenticated");if(h.getCommand()==StompCommand.SEND)throw new MessagingException("Client publishing forbidden");if(h.getCommand()==StompCommand.SUBSCRIBE && !allowed(i,h.getDestination()))throw new MessagingException("Forbidden");}
  return message;
 }
 public boolean validSession(String id){var i=connected.get(id);return i==null || valid(i);}
 public void remove(String id){connected.remove(id);}
}
