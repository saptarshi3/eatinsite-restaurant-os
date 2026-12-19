package com.infinitycorp.resto.staff.service;

import com.infinitycorp.resto.auth.service.AuthRateLimit;
import com.infinitycorp.resto.common.AppException;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

/** Runs before DispatcherServlet's multipart parsing, using the actual remote address. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 20)
public class RegistrationAbuseFilter extends OncePerRequestFilter {
 private final AuthRateLimit limits;
 public RegistrationAbuseFilter(AuthRateLimit limits){this.limits=limits;}
 @Override protected boolean shouldNotFilter(HttpServletRequest request){
  return !"POST".equals(request.getMethod())||!"/api/staff/register".equals(request.getRequestURI().substring(request.getContextPath().length()));
 }
 @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws IOException,ServletException{
  try{limits.check("staff-registration:"+request.getRemoteAddr(),10,600);}
  catch(AppException denied){response.setStatus(denied.status().value());response.setContentType("application/problem+json");response.getWriter().write("{\"status\":"+denied.status().value()+",\"code\":\"REGISTRATION_UNAVAILABLE\"}");return;}
  if(request.getContentLengthLong()>6L*1024*1024){response.sendError(413);return;}
  chain.doFilter(request,response);
 }
}
