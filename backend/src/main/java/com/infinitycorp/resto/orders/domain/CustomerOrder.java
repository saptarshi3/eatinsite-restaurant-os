package com.infinitycorp.resto.orders.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="customer_order")
public class CustomerOrder {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="session_id")
    private UUID sessionId;
    @Column(name="batch_no")
    private Integer batchNo;
    @Column(name="status", length=12)
    private String status;
    @Column(name="placed_by", length=10)
    private String placedBy;
    @Column(name="placed_by_user")
    private UUID placedByUser;
    @Column(name="idempotency_key", length=64)
    private String idempotencyKey;
    @Column(name="placed_at")
    private Instant placedAt;
    @Column(name="est_ready_at")
    private Instant estReadyAt;
}
