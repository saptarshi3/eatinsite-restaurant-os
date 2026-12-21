package com.infinitycorp.resto.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;

/**
 * Dual stateless Spring Security configuration separating guest and staff boundaries.
 *
 * <p>Chain 1 ({@code /api/session/**}) authenticates seated diners strictly via {@code X-Session-Token}
 * using {@link com.infinitycorp.resto.sessions.service.GuestAuthenticationFilter}. Chain 2 authenticates
 * staff members via JWT bearer tokens and enforces trusted {@code Origin} checks on cookie-based
 * refresh/logout endpoints to mitigate CSRF against the HttpOnly refresh cookie.
 */
@Configuration
public class SecurityConfig {
    /** BCrypt cost 12 password hasher shared across staff authentication and password setup. */
    @Bean
    org.springframework.security.crypto.password.PasswordEncoder passwords() { return new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(12); }
    /** Disable servlet auto-registration so {@code StaffAuthenticationFilter} runs only inside Chain 2. */
    @Bean
    org.springframework.boot.web.servlet.FilterRegistrationBean<com.infinitycorp.resto.auth.service.StaffAuthenticationFilter> staffRegistration(com.infinitycorp.resto.auth.service.StaffAuthenticationFilter filter) {
        var registration=new org.springframework.boot.web.servlet.FilterRegistrationBean<>(filter);registration.setEnabled(false);return registration;
    }
    /** Disable servlet auto-registration so {@code GuestAuthenticationFilter} runs only inside Chain 1. */
    @Bean
    org.springframework.boot.web.servlet.FilterRegistrationBean<com.infinitycorp.resto.sessions.service.GuestAuthenticationFilter> guestRegistration(com.infinitycorp.resto.sessions.service.GuestAuthenticationFilter filter) {
        var registration=new org.springframework.boot.web.servlet.FilterRegistrationBean<>(filter);registration.setEnabled(false);return registration;
    }
    /** Guest-only filter chain; rejects missing/invalid guest tokens with RFC 7807 problem JSON. */
    @Bean @org.springframework.core.annotation.Order(1)
    SecurityFilterChain guestChain(HttpSecurity http,com.infinitycorp.resto.sessions.service.GuestAuthenticationFilter guest) throws Exception {
        return http.securityMatcher("/api/session","/api/session/**").csrf(c->c.disable())
            .headers(headers->headers.httpStrictTransportSecurity(h->h.includeSubDomains(false).preload(false)))
            .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .addFilterBefore(guest,org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
            .authorizeHttpRequests(a->a.anyRequest().hasRole("GUEST"))
            .exceptionHandling(e->e.authenticationEntryPoint((req,res,ex)->{res.setStatus(401);res.setContentType("application/problem+json");res.getWriter().write("{\"status\":401,\"code\":\"BAD_GUEST_TOKEN\"}");})).build();
    }
    @Bean @org.springframework.core.annotation.Order(2)
    SecurityFilterChain securityFilterChain(HttpSecurity http, com.infinitycorp.resto.auth.service.StaffAuthenticationFilter staff, @org.springframework.beans.factory.annotation.Value("${app.public-origin:http://localhost:5173}") String origin) throws Exception {
        return http
                .csrf(c -> c.ignoringRequestMatchers("/api/auth/**","/api/admin/**","/api/staff/**","/api/tables/**","/api/public/t/**","/api/orders/**","/api/order-items/**","/api/service-requests/**","/api/bills/**","/api/shifts/**","/api/kitchen/**","/api/webhooks/payment","/api/webhooks/reservation-deposit","/api/reservations/**","/api/push/**"))
                .addFilterBefore(staff,org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
                .addFilterBefore(new org.springframework.web.filter.OncePerRequestFilter() {
                    protected void doFilterInternal(jakarta.servlet.http.HttpServletRequest req,jakarta.servlet.http.HttpServletResponse res,jakarta.servlet.FilterChain chain) throws java.io.IOException,jakarta.servlet.ServletException {
                        if(java.util.Set.of("/api/auth/refresh","/api/auth/logout").contains(req.getRequestURI()) && !origin.equals(req.getHeader("Origin"))) {
                            res.setStatus(403);res.setContentType("application/problem+json");res.getWriter().write("{\"status\":403,\"code\":\"ORIGIN_DENIED\"}");return;
                        }
                        chain.doFilter(req,res);
                    }
                },org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
                .headers(headers->headers.httpStrictTransportSecurity(h->h.includeSubDomains(false).preload(false)))
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(a -> a
                         .requestMatchers("/api/webhooks/payment","/api/webhooks/reservation-deposit").permitAll()
                        .requestMatchers("/ws","/ws/**").permitAll()
                        .requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
                        .requestMatchers("/api/public/t/**","/api/public/receipts/**").permitAll()
                        .requestMatchers("/api/staff/otp/**","/api/staff/register").permitAll()
                        .requestMatchers("/api/auth/login","/api/auth/refresh","/api/auth/logout","/api/auth/set-password","/api/auth/forgot-password").permitAll()
                        .requestMatchers("/api/push/**").hasAnyRole("OWNER","MANAGER","WAITER")
                        .requestMatchers("/api/kitchen/**").hasAnyRole("OWNER","MANAGER","KITCHEN")
                        .requestMatchers("/api/shifts/**").hasAnyRole("OWNER","MANAGER","WAITER")
                        .requestMatchers("/api/reservations/**").hasAnyRole("OWNER","MANAGER","WAITER")
                        .requestMatchers("/api/bills","/api/bills/**").hasAnyRole("OWNER","MANAGER","WAITER","CASHIER")
                        .requestMatchers("/api/service-requests","/api/service-requests/**").hasAnyRole("OWNER","MANAGER","WAITER")
                        .requestMatchers("/api/orders","/api/orders/**","/api/order-items/**").hasAnyRole("OWNER","MANAGER","WAITER","CASHIER")
                        .requestMatchers("/api/tables","/api/tables/**").hasAnyRole("OWNER","MANAGER","WAITER","CASHIER")
                        .requestMatchers("/api/menu").hasAnyRole("OWNER","MANAGER","WAITER","CASHIER")
                        .requestMatchers("/api/auth/me","/api/auth/logout").authenticated()
                        .requestMatchers("/api/admin/**","/v3/api-docs/**","/swagger-ui/**").hasAnyRole("OWNER","MANAGER")
                        .anyRequest().denyAll())
                .exceptionHandling(e -> e.authenticationEntryPoint((req,res,ex) -> {
                    res.setStatus(401);
                    res.setContentType("application/problem+json");
                    res.getWriter().write("{\"status\":401,\"title\":\"Unauthorized\",\"code\":\"UNAUTHORIZED\"}");
                }).accessDeniedHandler((req,res,ex) -> {
                    res.setStatus(403);
                    res.setContentType("application/problem+json");
                    res.getWriter().write("{\"status\":403,\"title\":\"Forbidden\",\"code\":\"FORBIDDEN\"}");
                }))
                .build();
    }
}
