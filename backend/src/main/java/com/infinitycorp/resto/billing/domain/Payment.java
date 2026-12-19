package com.infinitycorp.resto.billing.domain;

import jakarta.persistence.*;
import java.util.UUID;
import java.time.Instant;

/** Persistence mapping for the guide core schema; no business API is exposed. */
@Entity
@Table(name="payment")
public class Payment {
    @Id
    @Column(name="id")
    private UUID id;
    @Column(name="bill_id")
    private UUID billId;
    @Column(name="method", length=10)
    private String method;
    @Column(name="amount_paise")
    private Long amountPaise;
    @Column(name="status", length=10)
    private String status;
    @Column(name="gateway_order_id", length=80)
    private String gatewayOrderId;
    @Column(name="gateway_payment_id", length=80)
    private String gatewayPaymentId;
    @Column(name="recorded_by")
    private UUID recordedBy;
    @Column(name="created_at")
    private Instant createdAt;
    @Column(name="paid_at")
    private Instant paidAt;
    @Column(name="restaurant_id")
    private UUID restaurantId;
}
