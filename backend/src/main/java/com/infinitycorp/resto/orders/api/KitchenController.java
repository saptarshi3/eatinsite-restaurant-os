package com.infinitycorp.resto.orders.api;

import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.orders.service.KitchenService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
public class KitchenController {
    private final KitchenService kitchen;

    public KitchenController(KitchenService kitchen) {
        this.kitchen = kitchen;
    }

    @GetMapping("/api/kitchen/orders")
    public List<KitchenService.KitchenOrder> queue(
        @AuthenticationPrincipal AuthUser u,
        @RequestParam(defaultValue = "false") boolean includeCompleted
    ) {
        return kitchen.queue(u, includeCompleted);
    }

    @GetMapping("/api/kitchen/metrics")
    public KitchenService.KitchenMetrics metrics(@AuthenticationPrincipal AuthUser u) {
        return kitchen.metrics(u);
    }

    @PatchMapping("/api/kitchen/items/{id}/status")
    public void item(
        @AuthenticationPrincipal AuthUser u,
        @PathVariable UUID id,
        @Valid @RequestBody OrderDtos.Transition r
    ) {
        kitchen.item(u, id, r.status());
    }

    @PatchMapping("/api/kitchen/items/{id}/cancel")
    public void cancel(
        @AuthenticationPrincipal AuthUser u,
        @PathVariable UUID id,
        @Valid @RequestBody OrderDtos.Cancel r
    ) {
        kitchen.cancelItem(u, id, r.reason());
    }
}
