package com.infinitycorp.resto.orders.api;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import java.time.Instant;
public final class OrderDtos {
 private OrderDtos() {}
 public enum Status { PLACED,ACCEPTED,PREPARING,READY,SERVED,CANCELLED }
 @io.swagger.v3.oas.annotations.media.Schema(name="OrderLine")
 public record Line(@NotNull UUID menuItemId,@Min(1) @Max(50) int qty,@Size(max=200) String notes,@Min(0) Long expectedUnitPricePaise,@Min(0) @Max(4000) Integer expectedTaxRateBp,Boolean expectedPricesIncludeTax) {
 public Line(UUID menuItemId,int qty,String notes,Long expectedUnitPricePaise) { this(menuItemId,qty,notes,expectedUnitPricePaise,null,null); }
 }
 @io.swagger.v3.oas.annotations.media.Schema(name="OrderRequest")
 public record Request(@NotEmpty @Size(max=30) List<@Valid Line> items) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="OrderPriced")
 public record Priced(UUID menuItemId,String name,long unitPricePaise,int taxRateBp,int qty,long netPaise,long taxPaise,int prepMinutes,boolean pricesIncludeTax,String notes) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="OrderQuote")
 public record Quote(List<Priced> lines,long subtotalPaise,long taxPaise,long totalPaise,int estimateMinutes,List<String> warnings) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="OrderItem")
 public record Item(UUID id,UUID menuItemId,String name,long unitPricePaise,int taxRateBp,int qty,String status,String notes) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="Order")
 public record Order(UUID id,UUID sessionId,UUID tableId,int tableNumber,int batchNo,String status,String placedBy,Instant placedAt,Instant estimatedReadyAt,List<Item> items) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="OrderTransition")
 public record Transition(@NotNull Status status,@Size(max=300) String reason) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="OrderCancel")
 public record Cancel(@NotBlank @Size(max=300) String reason) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="OrderCart")
 public record Cart(@Min(0) @Max(50) int qty,@Size(max=200) String notes,@Min(0) Long expectedUnitPricePaise) {}
}
