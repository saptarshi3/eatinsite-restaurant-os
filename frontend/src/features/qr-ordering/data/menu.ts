import type { MenuItem } from "@/types";
import type { MenuFilters } from "../types";

export interface CategoryMeta {
  name: string;
  numeral: string;
  note: string;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  "Starters & Tandoor": {
    name: "Starters & Tandoor",
    numeral: "I",
    note: "Charcoal, smoke and a little heat — the first things to reach the table.",
  },
  "Main Course": {
    name: "Main Course",
    numeral: "II",
    note: "Slow-simmered gravies made for the middle of the table.",
  },
  "Biryani & Rice": {
    name: "Biryani & Rice",
    numeral: "III",
    note: "Sealed on dum, opened at the table, passed around.",
  },
  Breads: {
    name: "Breads",
    numeral: "IV",
    note: "From the tandoor to the table while still blistered and warm.",
  },
  Chinese: {
    name: "Chinese",
    numeral: "V",
    note: "The wok on full heat — smoky, sharp, unapologetic.",
  },
  "South Indian": {
    name: "South Indian",
    numeral: "VI",
    note: "Steamed, fermented and crisp. Quietly restorative.",
  },
  Desserts: {
    name: "Desserts",
    numeral: "VII",
    note: "Something cold, something warm, something sweet to finish.",
  },
  Beverages: {
    name: "Beverages",
    numeral: "VIII",
    note: "Cold, hot, spiced and restorative.",
  },
};

export interface MenuSection {
  category: string;
  meta: CategoryMeta;
  items: MenuItem[];
}

export function getMenuSections(menu: MenuItem[]): MenuSection[] {
  const map = new Map<string, MenuItem[]>();
  for (const item of menu) {
    const list = map.get(item.category) ?? [];
    list.push(item);
    map.set(item.category, list);
  }
  const ordered = Object.keys(CATEGORY_META).filter((c) => map.has(c));
  for (const category of map.keys()) {
    if (!ordered.includes(category)) ordered.push(category);
  }
  return ordered.map((category) => ({
    category,
    meta:
      CATEGORY_META[category] ?? {
        name: category,
        numeral: "·",
        note: "",
      },
    items: map.get(category) ?? [],
  }));
}

export function categoryNames(menu: MenuItem[]): string[] {
  return getMenuSections(menu).map((s) => s.category);
}

function searchable(item: MenuItem): string {
  return [
    item.name,
    item.description,
    item.longDescription ?? "",
    item.category,
    ...(item.tags ?? []),
    ...(item.ingredients ?? []),
  ]
    .join(" ")
    .toLowerCase();
}

export function filterMenu(menu: MenuItem[], filters: MenuFilters): MenuItem[] {
  const q = filters.q.trim().toLowerCase();
  const filtered = menu.filter((item) => {
    if (filters.category !== "all" && item.category !== filters.category) return false;
    if (filters.diet === "veg" && item.diet !== "VEG") return false;
    if (filters.diet === "non-veg" && item.diet !== "NON_VEG") return false;
    if (filters.spice === "mild" && item.spice !== 0) return false;
    if (filters.spice === "medium" && item.spice !== 1) return false;
    if (filters.spice === "hot" && item.spice !== 2) return false;
    if (filters.avoidAllergens.some((a) => item.allergens.includes(a))) return false;
    if (q && !searchable(item).includes(q)) return false;
    return true;
  });

  switch (filters.sort) {
    case "price-asc":
      return [...filtered].sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
    case "price-desc":
      return [...filtered].sort((a, b) => b.price - a.price || a.name.localeCompare(b.name));
    case "quick":
      return [...filtered].sort((a, b) => a.prepMinutes - b.prepMinutes || a.name.localeCompare(b.name));
    default:
      return filtered;
  }
}

export function countActiveFilters(filters: MenuFilters, ignoreQuery = false): number {
  let count = 0;
  if (!ignoreQuery && filters.q.trim()) count += 1;
  if (filters.category !== "all") count += 1;
  if (filters.diet !== "all") count += 1;
  if (filters.spice !== "any") count += 1;
  count += filters.avoidAllergens.length;
  if (filters.sort !== "menu") count += 1;
  return count;
}

export function signatureDishes(menu: MenuItem[], limit = 6): MenuItem[] {
  const preferred = menu.filter(
    (m) => m.available && (m.badge === "signature" || m.badge === "bestseller" || m.popular)
  );
  return preferred.slice(0, limit);
}

export function pairingsFor(menu: MenuItem[], item: MenuItem, limit = 3): MenuItem[] {
  const byId = (item.pairingIds ?? [])
    .map((id) => menu.find((m) => m.id === id))
    .filter((m): m is MenuItem => Boolean(m) && m!.id !== item.id);
  if (byId.length >= limit) return byId.slice(0, limit);
  const fallback = menu.filter(
    (m) =>
      m.id !== item.id &&
      m.available &&
      m.category !== item.category &&
      !byId.some((b) => b.id === m.id)
  );
  return [...byId, ...fallback].slice(0, limit);
}

export const ALLERGEN_ORDER = [
  "Dairy",
  "Nuts",
  "Gluten",
  "Fish",
  "Shellfish",
  "Soy",
  "Mustard",
  "Sesame",
  "Egg",
];

export function allAllergens(menu: MenuItem[]): string[] {
  const set = new Set<string>();
  for (const item of menu) {
    item.allergens.forEach((a) => set.add(a));
    (item.mayContain ?? []).forEach((a) => set.add(a));
  }
  return Array.from(set).sort((a, b) => {
    const ai = ALLERGEN_ORDER.indexOf(a);
    const bi = ALLERGEN_ORDER.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.localeCompare(b);
  });
}

export const SPICE_LABEL = ["Mild", "Medium", "Hot"] as const;

export const POPULAR_SEARCHES = [
  "Biryani",
  "Tandoor",
  "Vegetarian",
  "Dessert",
  "Slow-cooked",
];

export const DIET_LABEL: Record<MenuItem["diet"], string> = {
  VEG: "Vegetarian",
  NON_VEG: "Non-vegetarian",
};
