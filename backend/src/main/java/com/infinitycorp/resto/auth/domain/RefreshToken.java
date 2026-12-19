package com.infinitycorp.resto.auth.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="refresh_token")
public class RefreshToken {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="user_id")
    private UUID userId;
    @Column(name="family_id")
    private UUID familyId;
    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.CHAR)
    @Column(name="token_hash", length=64, columnDefinition="char(64)")
    private String tokenHash;
    @Column(name="expires_at")
    private Instant expiresAt;
    @Column(name="used_at")
    private Instant usedAt;
    @Column(name="revoked")
    private Boolean revoked;
    @Column(name="restaurant_id")
    private UUID restaurantId;
}
