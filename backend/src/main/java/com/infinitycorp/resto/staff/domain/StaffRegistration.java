package com.infinitycorp.resto.staff.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="staff_registration")
public class StaffRegistration {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="user_id")
    private UUID userId;
    @Column(name="document_key", length=300)
    private String documentKey;
    @Column(name="document_type", length=60)
    private String documentType;
    @Column(name="status", length=20)
    private String status;
    @Column(name="reviewed_by")
    private UUID reviewedBy;
    @Column(name="reviewed_at")
    private Instant reviewedAt;
    @Column(name="reject_reason", length=300)
    private String rejectReason;
    @Column(name="created_at")
    private Instant createdAt;
    @Column(name="restaurant_id")
    private UUID restaurantId;
}
