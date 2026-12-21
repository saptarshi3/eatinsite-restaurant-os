package com.infinitycorp.resto.realtime;
import java.util.UUID;
import com.fasterxml.jackson.annotation.*;
@JsonTypeInfo(use=JsonTypeInfo.Id.NAME,property="type")
@JsonSubTypes({
 @JsonSubTypes.Type(value=DomainEvent.TableChanged.class,name="TABLE_CHANGED"),
 @JsonSubTypes.Type(value=DomainEvent.OrderPlaced.class,name="ORDER_PLACED"),
 @JsonSubTypes.Type(value=DomainEvent.OrderChanged.class,name="ORDER_CHANGED"),
 @JsonSubTypes.Type(value=DomainEvent.ServiceRequested.class,name="SERVICE_REQUESTED"),
 @JsonSubTypes.Type(value=DomainEvent.PaymentCompleted.class,name="PAYMENT_COMPLETED"),
 @JsonSubTypes.Type(value=DomainEvent.MenuChanged.class,name="MENU_CHANGED"),
 @JsonSubTypes.Type(value=DomainEvent.StaffPending.class,name="STAFF_PENDING"),
 @JsonSubTypes.Type(value=DomainEvent.ReservationChanged.class,name="RESERVATION_CHANGED")})
public sealed interface DomainEvent {
 UUID restaurantId();
 record TableChanged(UUID restaurantId,UUID tableId) implements DomainEvent {}
 record OrderPlaced(UUID restaurantId,UUID tableId,UUID orderId) implements DomainEvent {}
 record OrderChanged(UUID restaurantId,UUID sessionId,UUID orderId) implements DomainEvent {}
 record ServiceRequested(UUID restaurantId,UUID sessionId,UUID requestId,UUID waiterId) implements DomainEvent {}
 record PaymentCompleted(UUID restaurantId,UUID tableId,UUID sessionId,UUID billId) implements DomainEvent {}
 record MenuChanged(UUID restaurantId) implements DomainEvent {}
 record StaffPending(UUID restaurantId,UUID userId) implements DomainEvent {}
 record ReservationChanged(UUID restaurantId,UUID reservationId,UUID tableId) implements DomainEvent {}
}
