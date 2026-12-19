package com.infinitycorp.resto.common;

import java.util.UUID;
import java.util.Objects;
/** Identity supplied only by verified staff authentication, never request tenant input. */
public record AuthUser(UUID userId, UUID restaurantId, Role role) {
 public AuthUser { Objects.requireNonNull(userId); Objects.requireNonNull(restaurantId); Objects.requireNonNull(role); }
 public boolean isAdmin() { return role==Role.OWNER || role==Role.MANAGER; }
}
