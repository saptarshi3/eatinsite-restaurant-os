package com.infinitycorp.resto.billing.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="bill")
public class Bill {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="restaurant_id")
    private UUID restaurantId;
    @Column(name="session_id")
    private UUID sessionId;
    @Column(name="status", length=20)
    private String status;
    @Column(name="subtotal_paise")
    private Long subtotalPaise;
    @Column(name="tax_paise")
    private Long taxPaise;
    @Column(name="service_charge_paise")
    private Long serviceChargePaise;
    @Column(name="discount_paise")
    private Long discountPaise;
    @Column(name="advance_adjustment_paise")
    private Long advanceAdjustmentPaise;
    @Column(name="round_off_paise")
    private Long roundOffPaise;
    @Column(name="total_paise")
    private Long totalPaise;
    @Column(name="invoice_no", length=30)
    private String invoiceNo;
    @Column(name="created_at")
    private Instant createdAt;
    @Column(name="paid_at")
    private Instant paidAt;
    @Version
    @Column(name="version")
    private Long version;
}
