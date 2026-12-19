package com.infinitycorp.resto.menu.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="menu_category")
public class MenuCategory {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="name", length=80)
    private String name;
    @Column(name="sort_order")
    private Integer sortOrder;
    @Column(name="is_active")
    private Boolean isActive;
}
