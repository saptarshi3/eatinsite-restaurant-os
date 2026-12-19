package com.infinitycorp.resto.config;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;

@Component @Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class ApiSecurityHeaders extends OncePerRequestFilter {
 @Override protected void doFilterInternal(HttpServletRequest request,HttpServletResponse response,FilterChain chain)throws IOException,ServletException{
  response.setHeader("Referrer-Policy","no-referrer");
  response.setHeader("Permissions-Policy","camera=(), microphone=(), geolocation=(), payment=(self)");
  response.setHeader("X-Content-Type-Options","nosniff");
  response.setHeader("X-Frame-Options","DENY");
  String path=request.getRequestURI().substring(request.getContextPath().length());
  response.setHeader("Content-Security-Policy",path.startsWith("/swagger-ui")
   ? "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'"
   : "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  if(path.startsWith("/api/"))response.setHeader("Cache-Control","no-store");
  chain.doFilter(request,response);
 }
}
