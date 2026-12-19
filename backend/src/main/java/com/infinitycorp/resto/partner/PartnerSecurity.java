package com.infinitycorp.resto.partner;
import com.infinitycorp.resto.auth.service.AuthRateLimit;
import com.infinitycorp.resto.common.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.*;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.http.HttpStatus;
import java.util.*;
@Configuration
public class PartnerSecurity {
 @Bean @Order(0) SecurityFilterChain partnerChain(HttpSecurity http,PartnerKeys keys,AuthRateLimit limiter,ObjectMapper json,Environment env)throws Exception{
  int perKey=env.getProperty("app.partner.rate.key-limit",Integer.class,120),perIp=env.getProperty("app.partner.rate.invalid-ip-limit",Integer.class,30),seconds=env.getProperty("app.partner.rate.window-seconds",Integer.class,60);
  if(perKey<1||perIp<1||seconds<1)throw new IllegalStateException("Partner rate configuration must be positive");
  var filter=new OncePerRequestFilter(){protected void doFilterInternal(jakarta.servlet.http.HttpServletRequest request,jakarta.servlet.http.HttpServletResponse response,jakarta.servlet.FilterChain chain)throws java.io.IOException,jakarta.servlet.ServletException{
   try{
    PartnerPrincipal principal;
    try{principal=keys.authenticate(request.getHeader("X-Partner-Key"));}
    catch(AppException failure){if(failure.status()!=HttpStatus.UNAUTHORIZED)throw failure;limiter.check("partner-invalid:"+request.getRemoteAddr(),perIp,seconds);throw request.getHeader("X-Partner-Key")==null?new AppException(HttpStatus.UNAUTHORIZED,"UNAUTHORIZED","Partner credentials required"):failure;}
    limiter.check("partner-key:"+principal.partnerKeyId(),perKey,seconds);
    SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(principal,null,List.of(new SimpleGrantedAuthority("ROLE_PARTNER"))));
   }catch(AppException failure){if(failure.status()==HttpStatus.TOO_MANY_REQUESTS)response.setHeader("Retry-After",Integer.toString(seconds));response.setStatus(failure.status().value());response.setContentType("application/problem+json");json.writeValue(response.getOutputStream(),ApiExceptionHandler.problem(failure.status(),failure.code(),failure.getMessage()));return;}catch(org.springframework.dao.DataAccessException failure){response.setStatus(503);response.setContentType("application/problem+json");json.writeValue(response.getOutputStream(),ApiExceptionHandler.problem(HttpStatus.SERVICE_UNAVAILABLE,"PARTNER_UNAVAILABLE","Partner authentication temporarily unavailable"));return;}
   chain.doFilter(request,response);
  }};
  return http.securityMatcher("/api/partner","/api/partner/**").csrf(c->c.disable()).headers(headers->headers.httpStrictTransportSecurity(h->h.includeSubDomains(false).preload(false)))
            .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS)).addFilterBefore(filter,org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class).authorizeHttpRequests(a->a.anyRequest().hasRole("PARTNER")).build();
 }
}
