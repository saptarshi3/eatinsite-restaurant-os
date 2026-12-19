package com.infinitycorp.resto.auth.service;
import com.infinitycorp.resto.auth.repo.AuthRepository;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
@Component
public class StaffAuthenticationFilter extends OncePerRequestFilter {
 private final StaffJwt jwt;private final AuthRepository users;
 public StaffAuthenticationFilter(StaffJwt jwt,AuthRepository users) {this.jwt=jwt;this.users=users;}
 protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws IOException,ServletException {
  String header=req.getHeader("Authorization");
  if(header!=null && header.startsWith("Bearer ")) {
   try {
    var c=jwt.parse(header.substring(7));var u=users.id(UUID.fromString(c.getSubject())).orElseThrow();
    if("ACTIVE".equals(u.status()) && u.version()==c.get("tv",Integer.class) && u.restaurantId().toString().equals(c.get("rid",String.class)) && u.role().equals(c.get("role",String.class)))
     SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(AuthService.principal(u),null,List.of(new SimpleGrantedAuthority("ROLE_"+u.role()))));
   } catch(io.jsonwebtoken.JwtException | IllegalArgumentException | NoSuchElementException e) { SecurityContextHolder.clearContext(); }
  }
  chain.doFilter(req,res);
 }
}
