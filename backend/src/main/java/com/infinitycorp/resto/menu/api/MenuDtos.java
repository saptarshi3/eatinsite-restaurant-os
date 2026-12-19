package com.infinitycorp.resto.menu.api;
import java.util.*;
import jakarta.validation.constraints.*;
public final class MenuDtos {
 private MenuDtos() {}
 public enum VegType { VEG,NON_VEG,EGG }
 public enum Nutrient { PROTEIN,CARBS,BOTH,NONE }
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuCategoryRequest")
 public record CategoryRequest(@NotBlank @Size(max=80) String name,@Min(0) int sortOrder,@NotNull Boolean active) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuItemRequest")
 public record ItemRequest(@NotNull UUID categoryId,@NotBlank @Size(max=120) String name,@Size(max=1000) String description,@NotNull @Min(0) @Max(100000000) Long pricePaise,@NotNull @Min(0) @Max(4000) Integer taxRateBp,@NotNull VegType vegType,@Min(0) @Max(3) int spiceLevel,@NotNull Nutrient mainNutrient,@Size(max=200) String allergens,@Min(1) @Max(180) int prepMinutes,@Min(0) int sortOrder) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuItem")
 public record Item(UUID id,UUID categoryId,String name,String description,long pricePaise,int taxRateBp,String vegType,int spiceLevel,String mainNutrient,String allergens,int prepMinutes,String imageUrl,boolean available,int sortOrder) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuCategory")
 public record Category(UUID id,String name,int sortOrder,boolean active,List<Item> items) {}
 @io.swagger.v3.oas.annotations.media.Schema(name="MenuAvailability")
 public record Availability(@NotNull Boolean available) {}
}
