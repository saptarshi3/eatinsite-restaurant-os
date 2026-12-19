package com.infinitycorp.resto.tables.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="dining_table")
public class DiningTable {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="number")
    private Integer number;
    @Column(name="capacity")
    private Integer capacity;
    @Column(name="section", length=40)
    private String section;
    @Column(name="qr_token", length=64)
    private String qrToken;
    @Column(name="out_of_service")
    private Boolean outOfService;
    @Column(name="created_at")
    private Instant createdAt;
}
