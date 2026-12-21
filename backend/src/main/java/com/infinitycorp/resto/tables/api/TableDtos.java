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
 @io.swagger.v3.oas.annotations.media.Schema(name="TableSectionRename")
 public record SectionRename(@NotBlank @Size(max=40) String fromSection,@NotBlank @Size(max=40) String toSection) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="TablePartySize")
 public record PartySize(@Min(1) @Max(50) int partySize) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="TableSectionSummary")
 public record SectionSummary(String section,int tableCount,int totalCapacity,int occupiedCount,int availableCount,long outstandingPaise) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="WaiterWorkload")
 public record WaiterWorkload(UUID waiterId,String waiterName,String status,boolean shiftActive,int assignedTableCount,int activeSessionCount,List<Integer> tableNumbers) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="TableView")
 public record View(
   UUID id,int number,int capacity,String section,boolean outOfService,String status,
   UUID sessionId,String sessionStatus,Integer partySize,Integer remainingSeats,
   Instant startedAt,Instant occupiedAt,UUID waiterId,String waiterName,
   long orderedItemCount,boolean openServiceRequest,String billStatus,
   UUID nextReservationId,Instant nextReservationAt,Integer nextReservationPartySize,
   String nextReservationStatus,String nextReservationGuestName,
   Instant serverTime
 ) {}
}
