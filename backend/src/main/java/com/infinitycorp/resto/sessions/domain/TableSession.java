package com.infinitycorp.resto.sessions.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="table_session")
public class TableSession {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="table_id")
    private UUID tableId;
    @Column(name="status", length=20)
    private String status;
    @Column(name="source", length=10)
    private String source;
    @Column(name="party_size")
    private Integer partySize;
    @Column(name="join_code", length=8)
    private String joinCode;
    @Column(name="started_at")
    private Instant startedAt;
    @Column(name="occupied_at")
    private Instant occupiedAt;
    @Column(name="last_activity_at")
    private Instant lastActivityAt;
    @Column(name="closed_at")
    private Instant closedAt;
    @Column(name="closed_reason", length=30)
    private String closedReason;
    @Version
    @Column(name="version")
    private Long version;
}
