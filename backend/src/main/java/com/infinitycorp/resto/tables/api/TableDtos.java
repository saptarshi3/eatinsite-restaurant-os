package com.infinitycorp.resto.tables.api;
import java.util.*;
import java.time.Instant;
import jakarta.validation.constraints.*;
public final class TableDtos {
 private TableDtos() {}
 @io.swagger.v3.oas.annotations.media.Schema(name="TableRequest")
 public record Request(@Min(1) int number,@Min(1) @Max(50) int capacity,@Size(max=40) String section) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="TableState")
 public record State(@NotNull Boolean outOfService) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="TableWaiter")
 public record Waiter(@NotNull UUID waiterId) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="TableView")
 public record View(UUID id,int number,int capacity,String section,boolean outOfService,String status,UUID sessionId,String sessionStatus,Instant startedAt,Instant occupiedAt,UUID waiterId,String waiterName,long orderedItemCount,boolean openServiceRequest,String billStatus,Instant serverTime) {}
}
