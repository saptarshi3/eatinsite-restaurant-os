package com.infinitycorp.resto.common;

import jakarta.persistence.*;
import java.util.UUID;
/** Nullable version makes assigned UUID entities new to Spring Data until first persisted. */
@MappedSuperclass
public abstract class BaseEntity {
 @Id private UUID id=UUID.randomUUID();
 @Version private Long version;
 public UUID getId() { return id; }
 public Long getVersion() { return version; }
}
