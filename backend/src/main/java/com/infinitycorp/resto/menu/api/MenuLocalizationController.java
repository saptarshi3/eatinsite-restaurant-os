package com.infinitycorp.resto.menu.api;
import com.infinitycorp.resto.common.AuthUser;
import com.infinitycorp.resto.menu.service.MenuLocalization;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController @RequestMapping("/api/admin/menu")
public class MenuLocalizationController {
 private final MenuLocalization localization;
 public MenuLocalizationController(MenuLocalization localization){this.localization=localization;}
 @GetMapping("/locales") public MenuLocalization.Policy policy(@AuthenticationPrincipal AuthUser u){return localization.policy(u);}
 @PutMapping("/locales") public MenuLocalization.Policy configure(@AuthenticationPrincipal AuthUser u,@RequestBody MenuLocalization.Policy body){return localization.configure(u,body);}
 @PutMapping("/translations/categories/{id}/{locale}") public void category(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@PathVariable String locale,@RequestBody MenuLocalization.CategoryTranslation body){localization.category(u,id,locale,body);}
 @PutMapping("/translations/items/{id}/{locale}") public void item(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@PathVariable String locale,@RequestBody MenuLocalization.ItemTranslation body){localization.item(u,id,locale,body);}
 @DeleteMapping("/translations/categories/{id}/{locale}") public void removeCategory(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@PathVariable String locale){localization.remove(u,id,locale,true);}
 @DeleteMapping("/translations/items/{id}/{locale}") public void removeItem(@AuthenticationPrincipal AuthUser u,@PathVariable UUID id,@PathVariable String locale){localization.remove(u,id,locale,false);}
}
