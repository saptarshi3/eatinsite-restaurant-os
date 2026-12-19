package com.infinitycorp.resto.orders.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="order_item")
public class OrderItem {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="order_id")
    private UUID orderId;
    @Column(name="menu_item_id")
    private UUID menuItemId;
    @Column(name="name_snapshot", length=120)
    private String nameSnapshot;
    @Column(name="unit_price_paise")
    private Long unitPricePaise;
    @Column(name="tax_rate_bp")
    private Integer taxRateBp;
    @Column(name="qty")
    private Integer qty;
    @Column(name="status", length=12)
    private String status;
    @Column(name="notes", length=200)
    private String notes;
    @Column(name="restaurant_id")
    private UUID restaurantId;
}
