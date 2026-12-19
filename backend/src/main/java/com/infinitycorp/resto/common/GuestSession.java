package com.infinitycorp.resto.common;

import java.util.UUID;
import java.util.Objects;
public record GuestSession(UUID sessionId, UUID tableId, UUID restaurantId) {
 public GuestSession { Objects.requireNonNull(sessionId); Objects.requireNonNull(tableId); Objects.requireNonNull(restaurantId); }
}
