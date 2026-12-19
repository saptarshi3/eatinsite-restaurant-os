package com.infinitycorp.resto.service.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="service_request")
public class ServiceRequest {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="session_id")
    private UUID sessionId;
    @Column(name="type", length=12)
    private String type;
    @Column(name="status", length=14)
    private String status;
    @Column(name="assigned_to")
    private UUID assignedTo;
    @Column(name="created_at")
    private Instant createdAt;
    @Column(name="acknowledged_at")
    private Instant acknowledgedAt;
    @Column(name="resolved_at")
    private Instant resolvedAt;
}
