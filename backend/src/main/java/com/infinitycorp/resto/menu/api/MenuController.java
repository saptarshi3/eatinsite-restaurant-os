package com.infinitycorp.resto.menu.api;
import com.infinitycorp.resto.menu.service.MenuService;
import com.infinitycorp.resto.menu.api.MenuDtos.*;
import com.infinitycorp.resto.common.AuthUser;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import jakarta.validation.Valid;
import java.util.*;
@RestController
public class MenuController {
 private final MenuService menu;
 public MenuController(MenuService menu){this.menu=menu;}
 @GetMapping("/api/menu") public List<Category> read(@AuthenticationPrincipal AuthUser a){return menu.menu(a.restaurantId());}
 @GetMapping("/api/admin/menu-categories") public List<Category> categories(@AuthenticationPrincipal AuthUser a){return menu.categories(a.restaurantId(),true);}
 @PostMapping("/api/admin/menu-categories") @ResponseStatus(org.springframework.http.HttpStatus.CREATED) public Map<String,UUID> createCategory(@AuthenticationPrincipal AuthUser a,@Valid @RequestBody CategoryRequest r){return Map.of("id",menu.category(a,null,r));}
 @PutMapping("/api/admin/menu-categories/{id}") public Map<String,UUID> category(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id,@Valid @RequestBody CategoryRequest r){return Map.of("id",menu.category(a,id,r));}
 @DeleteMapping("/api/admin/menu-categories/{id}") public void deactivate(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id){menu.deactivate(a,id);}
 @GetMapping("/api/admin/menu-items") public List<Item> items(@AuthenticationPrincipal AuthUser a){return menu.items(a.restaurantId());}
 @PostMapping("/api/admin/menu-items") @ResponseStatus(org.springframework.http.HttpStatus.CREATED) public Map<String,UUID> create(@AuthenticationPrincipal AuthUser a,@Valid @RequestBody ItemRequest r){return Map.of("id",menu.item(a,null,r));}
 @PutMapping("/api/admin/menu-items/{id}") public Map<String,UUID> update(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id,@Valid @RequestBody ItemRequest r){return Map.of("id",menu.item(a,id,r));}
 @DeleteMapping("/api/admin/menu-items/{id}") public void delete(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id){menu.available(a,id,false);}
 @PatchMapping("/api/admin/menu-items/{id}/availability") public void available(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id,@Valid @RequestBody Availability r){menu.available(a,id,r.available());}
 @PostMapping(value="/api/admin/menu-items/{id}/image",consumes="multipart/form-data") public void image(@AuthenticationPrincipal AuthUser a,@PathVariable UUID id,@RequestPart("image") org.springframework.web.multipart.MultipartFile image){menu.image(a,id,image);}
}
