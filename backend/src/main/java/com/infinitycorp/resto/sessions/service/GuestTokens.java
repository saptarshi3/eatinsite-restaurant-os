package com.infinitycorp.resto.sessions.service;
import com.infinitycorp.resto.common.*;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import io.jsonwebtoken.*;
import java.util.*;
import java.time.Instant;
@Service
public class GuestTokens {
 private final javax.crypto.SecretKey key;private final boolean configured;
 public GuestTokens(@Value("${JWT_SESSION_SECRET:}") String secret){configured=secret.length()>=32;key=io.jsonwebtoken.security.Keys.hmacShaKeyFor((configured?secret:"unconfigured-session-key-not-for-signing").getBytes(java.nio.charset.StandardCharsets.UTF_8));}
 public String issue(GuestSession guest){if(!configured)throw new IllegalStateException("Guest signing not configured");return Jwts.builder().issuer("resto").subject(guest.sessionId().toString()).id(UUID.randomUUID().toString()).claim("typ","gst").claim("rid",guest.restaurantId().toString()).claim("tid",guest.tableId().toString()).issuedAt(Date.from(Instant.now())).expiration(Date.from(Instant.now().plusSeconds(43200))).signWith(key).compact();}
 public GuestSession parse(String token){if(!configured)throw new JwtException("Guest signing unavailable");var c=Jwts.parser().verifyWith(key).requireIssuer("resto").require("typ","gst").build().parseSignedClaims(token).getPayload();return new GuestSession(UUID.fromString(c.getSubject()),UUID.fromString(c.get("tid",String.class)),UUID.fromString(c.get("rid",String.class)));}
}
