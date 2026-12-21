package com.infinitycorp.resto.config;

import com.infinitycorp.resto.auth.service.AuthRateLimit;
import com.infinitycorp.resto.common.GuestSession;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Shared Redis-backed rate-limit interceptor for guest ordering endpoints and public receipts.
 *
 * <p>Limits apply per authenticated {@code (restaurantId, sessionId, category)} for guest routes
 * and per container-supplied remote address for unauthenticated receipt downloads. Raw session
 * tokens are never placed in Redis bucket keys.
 */
@Configuration
public class GuestRequestLimits implements WebMvcConfigurer, HandlerInterceptor {
 private final AuthRateLimit limits;
 public GuestRequestLimits(AuthRateLimit limits){this.limits=limits;}
 @Override public void addInterceptors(InterceptorRegistry registry){registry.addInterceptor(this).addPathPatterns("/api/session/**","/api/public/receipts/**");}
 @Override public boolean preHandle(HttpServletRequest request,HttpServletResponse response,Object handler){
  String path=request.getRequestURI(),method=request.getMethod();
  if(path.startsWith("/api/public/receipts/") && "GET".equals(method)){
   // Remote address is supplied by the container; untrusted forwarding headers are ignored.
   limits.check("guest-receipt:"+request.getRemoteAddr(),60,60);return true;
  }
  var auth=SecurityContextHolder.getContext().getAuthentication();
  if(auth==null || !(auth.getPrincipal() instanceof GuestSession g))return true;
  String category=null;int max=60;
  if(path.startsWith("/api/session/cart") && !"GET".equals(method)){category="cart";max=120;}
  else if(path.equals("/api/session/orders/quote") && "POST".equals(method))category="quote";
  else if(path.equals("/api/session/orders") && "POST".equals(method)){category="order";max=20;}
  else if(path.equals("/api/session/payments/start") && "POST".equals(method)){category="checkout";max=10;}
  else if(path.equals("/api/session/heartbeat") && "POST".equals(method)){category="heartbeat";max=30;}
  if(category!=null)limits.check("guest:"+g.restaurantId()+":"+g.sessionId()+":"+category,max,60);
  return true;
 }
}
