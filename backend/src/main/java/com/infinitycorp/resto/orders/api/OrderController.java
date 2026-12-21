package com.infinitycorp.resto.orders.api;
import com.infinitycorp.resto.orders.api.OrderDtos.*;
import com.infinitycorp.resto.orders.service.*;
import com.infinitycorp.resto.common.*;
import com.infinitycorp.resto.tables.service.TableService;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
@RestController
public class OrderController {
 private final OrderService orders;private final PricingService pricing;private final CartService cart;private final TableService tables;private final com.infinitycorp.resto.tables.service.TableSummaryService summaries;
 public OrderController(OrderService orders,PricingService pricing,CartService cart,TableService tables,com.infinitycorp.resto.tables.service.TableSummaryService summaries){this.orders=orders;this.pricing=pricing;this.cart=cart;this.tables=tables;this.summaries=summaries;}
 @GetMapping("/api/session/cart") public List<Line> cart(@AuthenticationPrincipal GuestSession g){return cart.get(g);}
 @PutMapping("/api/session/cart/items/{id}") public void cart(@AuthenticationPrincipal GuestSession g,@PathVariable UUID id,@Valid @RequestBody Cart r){cart.put(g,id,r);}
 @DeleteMapping("/api/session/cart/items/{id}") public void remove(@AuthenticationPrincipal GuestSession g,@PathVariable UUID id){cart.put(g,id,new Cart(0,null,null));}
 @DeleteMapping("/api/session/cart") public void clear(@AuthenticationPrincipal GuestSession g){cart.clear(g);}
 @PostMapping("/api/session/orders/quote") public Quote quote(@AuthenticationPrincipal GuestSession g,@Valid @RequestBody Request r){return pricing.quote(g.restaurantId(),r.items());}
 @PostMapping("/api/session/orders") @ResponseStatus(org.springframework.http.HttpStatus.CREATED) public Order place(@AuthenticationPrincipal GuestSession g,@RequestHeader("Idempotency-Key") @Size(min=8,max=64) String key,@Valid @RequestBody Request r){return orders.place(g,key,r.items(),null);}
 @GetMapping("/api/session/orders") public List<Order> history(@AuthenticationPrincipal GuestSession g){return orders.history(g);}
 @GetMapping("/api/orders") public List<Order> staff(@AuthenticationPrincipal AuthUser u,@RequestParam(required=false) UUID tableId,@RequestParam(required=false) String status){return orders.staff(u,tableId,status);}
 @GetMapping("/api/tables/{id}/summary") public com.infinitycorp.resto.tables.service.TableSummaryService.Summary summary(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id){return summaries.summary(u,id);}
 @PostMapping("/api/tables/{id}/orders/quote") public Quote staffQuote(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Request r){if(u.role()==Role.CASHIER)throw AppException.forbidden("Ordering requires waiter or manager");tables.access(u,id);return pricing.quote(u.restaurantId(),r.items());}
 @PostMapping("/api/tables/{id}/orders") @ResponseStatus(org.springframework.http.HttpStatus.CREATED) public Order assisted(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@RequestHeader("Idempotency-Key") @Size(min=8,max=64) String key,@Valid @RequestBody Request r){return orders.assisted(u,id,key,r.items());}
 @PatchMapping("/api/orders/{id}/status") public void transition(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Transition r){orders.transition(u,id,r.status(),r.reason());}
 @PatchMapping("/api/order-items/{id}/cancel") public void cancel(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody Cancel r){orders.cancelItem(u,id,r.reason());}
}
