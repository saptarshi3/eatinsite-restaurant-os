package com.infinitycorp.resto.service.api;
import java.util.*;
import java.time.Instant;
import jakarta.validation.constraints.*;
public final class ServiceDtos {
 private ServiceDtos() {}
 public enum Type { CALL_WAITER,BILL }
 @io.swagger.v3.oas.annotations.media.Schema(name="ServiceCreate")
 public record Create(@NotNull Type type,@Size(max=200) String message) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="ServiceAssign")
 public record Assign(@NotNull UUID waiterId) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="ServiceView")
 public record View(UUID id,UUID sessionId,UUID tableId,int tableNumber,String type,String message,String status,UUID assignedTo,Instant createdAt,Instant acknowledgedAt,Instant resolvedAt) {}
}
