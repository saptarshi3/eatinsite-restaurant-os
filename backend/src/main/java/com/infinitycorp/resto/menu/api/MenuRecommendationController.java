package com.infinitycorp.resto.menu.api;
import com.infinitycorp.resto.common.GuestSession;
import com.infinitycorp.resto.menu.service.MenuRecommendations;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import java.util.*;

@RestController
public class MenuRecommendationController {
 private final MenuRecommendations recommendations;
 public MenuRecommendationController(MenuRecommendations recommendations){this.recommendations=recommendations;}
 @GetMapping("/api/session/menu/suggestions")
 @io.swagger.v3.oas.annotations.Operation(description="Up to 12 available dishes ranked by tenant paid-order co-occurrence, then quantity in the configured rolling history window. MENU_ORDER is an explicit no-history fallback. No customer data is returned. History cache TTL is 60 seconds; menu edits invalidate by tenant menu version.")
 public List<MenuRecommendations.Suggestion> suggestions(@AuthenticationPrincipal GuestSession guest,@RequestParam(required=false) UUID itemId,@RequestParam(required=false) String locale){return recommendations.suggestions(guest.restaurantId(),itemId,locale);}
}
