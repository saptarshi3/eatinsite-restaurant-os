package com.infinitycorp.resto.staff.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="app_user")
public class AppUser {
    @Column(name="mfa_secret",columnDefinition="text")
    private String mfaSecret;
    @Column(name="mfa_last_step")
    private Long mfaLastStep;
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="role", length=20)
    private String role;
    @Column(name="full_name", length=120)
    private String fullName;
    @Column(name="email", length=255)
    private String email;
    @Column(name="phone", length=20)
    private String phone;
    @Column(name="password_hash", length=120)
    private String passwordHash;
    @Column(name="status", length=20)
    private String status;
    @Column(name="token_version")
    private Integer tokenVersion;
    @Column(name="failed_logins")
    private Integer failedLogins;
    @Column(name="locked_until")
    private Instant lockedUntil;
    @Column(name="created_at")
    private Instant createdAt;
    @Column(name="updated_at")
    private Instant updatedAt;
    public UUID getId() { return id; }
    public UUID getRestaurantId() { return restaurantId; }
    public String getRole() { return role; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getPasswordHash() { return passwordHash; }
    public String getStatus() { return status; }
    public Integer getTokenVersion() { return tokenVersion; }
    public Integer getFailedLogins() { return failedLogins; }
    public Instant getLockedUntil() { return lockedUntil; }
}
