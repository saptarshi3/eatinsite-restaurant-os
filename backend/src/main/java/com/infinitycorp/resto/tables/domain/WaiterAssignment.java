package com.infinitycorp.resto.tables.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="waiter_assignment")
public class WaiterAssignment {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="waiter_id")
    private UUID waiterId;
    @Column(name="table_id")
    private UUID tableId;
    @Column(name="valid_from")
    private Instant validFrom;
    @Column(name="valid_to")
    private Instant validTo;
}
