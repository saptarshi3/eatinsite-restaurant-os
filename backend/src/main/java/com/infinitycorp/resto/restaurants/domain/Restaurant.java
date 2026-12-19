package com.infinitycorp.resto.restaurants.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="restaurant")
public class Restaurant {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="name", length=150)
    private String name;
    @Column(name="gstin", length=15)
    private String gstin;
    @Column(name="address", columnDefinition="text")
    private String address;
    @Column(name="timezone", length=50)
    private String timezone;
    @Column(name="service_charge_bp")
    private Integer serviceChargeBp;
    @Column(name="browsing_idle_minutes")
    private Integer browsingIdleMinutes;
    @Column(name="prices_include_tax")
    private Boolean pricesIncludeTax;
    @Column(name="waiter_invite_code", length=32)
    private String waiterInviteCode;
    @Column(name="created_at")
    private Instant createdAt;
}
