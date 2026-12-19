package com.infinitycorp.resto.orders.api;
import com.infinitycorp.resto.orders.service.KitchenService;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import java.util.*;
@RestController
public class KitchenController {
 private final KitchenService kitchen;public KitchenController(KitchenService kitchen){this.kitchen=kitchen;}
 @GetMapping("/api/kitchen/orders") public List<OrderDtos.Order> queue(@AuthenticationPrincipal AuthUser u){return kitchen.queue(u);}
 @PatchMapping("/api/kitchen/items/{id}/status") public void item(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@Valid @RequestBody OrderDtos.Transition r){kitchen.item(u,id,r.status());}
}
