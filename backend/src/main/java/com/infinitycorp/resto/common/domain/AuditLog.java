package com.infinitycorp.resto.common.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="audit_log")
public class AuditLog {
    @Id
    @GeneratedValue(strategy=GenerationType.IDENTITY)
    @Column(name="id")
    private Long id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="actor_id")
    private UUID actorId;
    @Column(name="action", length=60)
    private String action;
    @Column(name="entity", length=40)
    private String entity;
    @Column(name="entity_id", length=60)
    private String entityId;
    @org.hibernate.annotations.JdbcTypeCode(org.hibernate.type.SqlTypes.JSON)
    @Column(name="details")
    private String details;
    @Column(name="ip", length=45)
    private String ip;
    @Column(name="created_at")
    private Instant createdAt;
}
