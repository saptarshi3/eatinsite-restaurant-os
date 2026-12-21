package com.infinitycorp.resto;

import com.infinitycorp.resto.auth.service.AuthRateLimit;
import com.infinitycorp.resto.common.GuestSession;
import com.infinitycorp.resto.config.GuestRequestLimits;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.*;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import java.util.*;
import static org.mockito.Mockito.*;

class GuestRequestLimitsTest {
 @Test void policiesCoverGuestMutationsAndBothReceiptFormatsWithoutUsingCredentials(){
  var limits=mock(AuthRateLimit.class);var interceptor=new GuestRequestLimits(limits);
  var guest=new GuestSession(UUID.randomUUID(),UUID.randomUUID(),UUID.randomUUID());
  SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(guest,null,List.of()));
  String prefix="guest:"+guest.restaurantId()+":"+guest.sessionId()+":";
  try{
   for(String method:List.of("PUT","DELETE"))interceptor.preHandle(new MockHttpServletRequest(method,"/api/session/cart/items/test"),new MockHttpServletResponse(),new Object());
   verify(limits,times(2)).check(prefix+"cart",120,60);
   for(var entry:Map.of("orders/quote","quote","orders","order","payments/start","checkout","heartbeat","heartbeat").entrySet())interceptor.preHandle(new MockHttpServletRequest("POST","/api/session/"+entry.getKey()),new MockHttpServletResponse(),new Object());
   verify(limits).check(prefix+"quote",60,60);verify(limits).check(prefix+"order",20,60);verify(limits).check(prefix+"checkout",10,60);verify(limits).check(prefix+"heartbeat",30,60);
   for(String suffix:List.of("", "/pdf")){var request=new MockHttpServletRequest("GET","/api/public/receipts/synthetic"+suffix);request.setRemoteAddr("192.0.2.1");request.addHeader("X-Forwarded-For","untrusted");interceptor.preHandle(request,new MockHttpServletResponse(),new Object());}
   verify(limits,times(2)).check("guest-receipt:192.0.2.1",60,60);
  }finally{SecurityContextHolder.clearContext();}
 }
}
