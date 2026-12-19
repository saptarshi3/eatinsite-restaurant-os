package com.infinitycorp.resto.menu.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="menu_item")
public class MenuItem {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="category_id")
    private UUID categoryId;
    @Column(name="name", length=120)
    private String name;
    @Column(name="description", columnDefinition="text")
    private String description;
    @Column(name="price_paise")
    private Long pricePaise;
    @Column(name="tax_rate_bp")
    private Integer taxRateBp;
    @Column(name="veg_type", length=10)
    private String vegType;
    @Column(name="spice_level")
    private Short spiceLevel;
    @Column(name="main_nutrient", length=10)
    private String mainNutrient;
    @Column(name="allergens", length=200)
    private String allergens;
    @Column(name="prep_minutes")
    private Integer prepMinutes;
    @Column(name="image_key", length=300)
    private String imageKey;
    @Column(name="is_available")
    private Boolean isAvailable;
    @Column(name="sort_order")
    private Integer sortOrder;
    @Column(name="updated_at")
    private Instant updatedAt;
}
