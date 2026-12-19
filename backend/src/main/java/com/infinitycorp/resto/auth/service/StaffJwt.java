package com.infinitycorp.resto.auth.service;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import com.infinitycorp.resto.auth.repo.AuthRepository.Staff;
@Service
public class StaffJwt {
 private final SecretKey key;
 public StaffJwt(@Value("${app.jwt.secret:${JWT_ACCESS_SECRET}}") String secret) { key=Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8)); }
 public String issue(Staff u) { var now=Instant.now(); return Jwts.builder().issuer("resto").subject(u.id().toString()).claim("typ","acc").claim("rid",u.restaurantId().toString()).claim("role",u.role()).claim("tv",u.version()).issuedAt(Date.from(now)).expiration(Date.from(now.plusSeconds(900))).signWith(key).compact(); }
 public Claims parse(String token) { Claims c=Jwts.parser().verifyWith(key).requireIssuer("resto").require("typ","acc").build().parseSignedClaims(token).getPayload(); return c; }
}
