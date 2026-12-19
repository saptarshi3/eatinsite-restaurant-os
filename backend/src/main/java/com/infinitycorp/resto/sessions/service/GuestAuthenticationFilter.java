package com.infinitycorp.resto.sessions.service;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.util.List;
@Component
public class GuestAuthenticationFilter extends OncePerRequestFilter {
 private final GuestTokens tokens;private final SessionService sessions;
 public GuestAuthenticationFilter(GuestTokens tokens,SessionService sessions){this.tokens=tokens;this.sessions=sessions;}
 protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws IOException,ServletException {
  String token=req.getHeader("X-Session-Token");if(token!=null && req.getRequestURI().startsWith("/api/session")){
   try{GuestSession g=tokens.parse(token);if(sessions.open(g)){org.springframework.security.core.context.SecurityContextHolder.getContext().setAuthentication(new org.springframework.security.authentication.UsernamePasswordAuthenticationToken(g,null,List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_GUEST"))));sessions.touch(g);}}
   catch(io.jsonwebtoken.JwtException|IllegalArgumentException ignored){}
  }
  chain.doFilter(req,res);
 }
}
