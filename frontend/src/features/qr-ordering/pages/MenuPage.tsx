import { useMemo, useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import type { QrSession, MenuFilters, DietFilter } from "../types";
import { DEFAULT_FILTERS } from "../types";
import { useStore } from "@/store/useStore";
import { useQrData } from "../lib/useQrData";
import {
  CATEGORY_META,
  allAllergens,
  countActiveFilters,
  filterMenu,
  getMenuSections,
  signatureDishes,
} from "../data/menu";
import { DishImage, DishRow, DishTile } from "../components/DishCard";
import MenuFilterSheet from "../components/MenuFilterSheet";
import { EmptyState, SectionHeading, buttonClass } from "../components/ui";

function categoryAnchorId(cat: string) {
  return `cat-${cat.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

type MenuTab = "menu" | "signatures" | "recent";

export default function QrMenuPage() {
  const session = useOutletContext<QrSession>();
  const menu = useStore((s) => s.menu);
  const { orders } = useQrData(session);
  const [searchParams, setSearchParams] = useSearchParams();
  const [filterOpen, setFilterOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<MenuTab>("menu");

  const filters: MenuFilters = useMemo(
    () => ({
      q: searchParams.get("q") ?? DEFAULT_FILTERS.q,
      category: searchParams.get("cat") ?? DEFAULT_FILTERS.category,
      diet: (searchParams.get("diet") as DietFilter) || DEFAULT_FILTERS.diet,
      spice:
        (searchParams.get("spice") as MenuFilters["spice"]) ||
        DEFAULT_FILTERS.spice,
      avoidAllergens: searchParams.get("allergens")
        ? searchParams.get("allergens")!.split(",").filter(Boolean)
        : DEFAULT_FILTERS.avoidAllergens,
      sort:
        (searchParams.get("sort") as MenuFilters["sort"]) ||
        DEFAULT_FILTERS.sort,
    }),
    [searchParams]
  );

  const updateFilters = (next: MenuFilters) => {
    const params = new URLSearchParams(searchParams);
    const setOrDel = (k: string, v: string, def: string) => {
      if (!v || v === def) params.delete(k);
      else params.set(k, v);
    };
    setOrDel("q", next.q.trim(), "");
    setOrDel("cat", next.category, "all");
    setOrDel("diet", next.diet, "all");
    setOrDel("spice", next.spice, "any");
    setOrDel("allergens", next.avoidAllergens.join(","), "");
    setOrDel("sort", next.sort, "menu");
    setSearchParams(params, { replace: true });
  };

  const activeFilterCount = countActiveFilters(filters);
  const isFiltering =
    Boolean(filters.q.trim()) ||
    activeFilterCount > 0 ||
    filters.category !== "all";

  const filteredItems = useMemo(() => filterMenu(menu, filters), [menu, filters]);
  const sections = useMemo(
    () => getMenuSections(filteredItems),
    [filteredItems]
  );
  const allSections = useMemo(() => getMenuSections(menu), [menu]);
  const featured = useMemo(() => signatureDishes(menu), [menu]);
  const allergensList = useMemo(() => allAllergens(menu), [menu]);

  const recentDishes = useMemo(() => {
    const seen = new Set<string>();
    const list: typeof menu = [];
    for (const order of orders) {
      if (order.tableId !== session.tableToken) continue;
      for (const item of order.items) {
        if (seen.has(item.menuItemId)) continue;
        const found = menu.find((m) => m.id === item.menuItemId);
        if (found) {
          seen.add(item.menuItemId);
          list.push(found);
        }
      }
    }
    return list;
  }, [orders, menu, session.tableToken]);

  const jumpToCategory = (category: string) => {
    setActiveTab("menu");
    if (isFiltering) {
      updateFilters({
        ...filters,
        category: filters.category === category ? "all" : category,
      });
      return;
    }
    const el = document.getElementById(categoryAnchorId(category));
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="qt-menu mx-auto px-4 py-5">
      {/* Prominent Search & Menu Discovery Header (Ref 3) */}
      <div className="border-b border-qt-line pb-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="qt-eyebrow qt-eyebrow-accent">Made for your table</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-qt-ink">
              What sounds good?
            </h1>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1 sm:w-80">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-qt-muted"
                aria-hidden
              />
              <input
                type="search"
                value={filters.q}
                onChange={(e) => {
                  setActiveTab("menu");
                  updateFilters({ ...filters, q: e.target.value });
                }}
                placeholder="Search dishes, ingredients…"
                aria-label="Search menu"
                className="min-h-[44px] w-full rounded-full border border-qt-line bg-qt-surface py-2.5 pl-11 pr-9 text-sm text-qt-ink transition placeholder:text-qt-muted/85 focus:border-qt-accent focus:outline-none focus:ring-2 focus:ring-qt-accent/20"
              />
              {filters.q && (
                <button
                  type="button"
                  onClick={() => updateFilters({ ...filters, q: "" })}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-qt-muted hover:bg-qt-soft hover:text-qt-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-4 text-[11px] font-bold uppercase tracking-[0.14em] transition ${
                activeFilterCount > 0
                  ? "border-qt-primary bg-qt-primary text-qt-primary-fg"
                  : "border-qt-line bg-qt-surface text-qt-ink hover:border-qt-accent"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-qt-primary-fg px-1.5 text-[10px] text-qt-primary">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Menu / Signatures / Table's Recent Tabs */}
        <div className="mt-5 flex items-center gap-6 border-t border-qt-line/60 pt-3">
          <button
            type="button"
            onClick={() => setActiveTab("menu")}
            className={`relative pb-2 text-xs font-bold uppercase tracking-[0.16em] transition ${
              activeTab === "menu" ? "text-qt-primary" : "text-qt-muted hover:text-qt-ink"
            }`}
          >
            Menu
            {activeTab === "menu" && (
              <span className="absolute inset-x-0 -bottom-px h-[2px] bg-qt-primary" aria-hidden />
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("signatures")}
            className={`relative flex items-center gap-1.5 pb-2 text-xs font-bold uppercase tracking-[0.16em] transition ${
              activeTab === "signatures" ? "text-qt-primary" : "text-qt-muted hover:text-qt-ink"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            <span>Signatures ({featured.length})</span>
            {activeTab === "signatures" && (
              <span className="absolute inset-x-0 -bottom-px h-[2px] bg-qt-primary" aria-hidden />
            )}
          </button>
          {recentDishes.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab("recent")}
              className={`relative pb-2 text-xs font-bold uppercase tracking-[0.16em] transition ${
                activeTab === "recent" ? "text-qt-primary" : "text-qt-muted hover:text-qt-ink"
              }`}
            >
              Ordered at Table ({recentDishes.length})
              {activeTab === "recent" && (
                <span className="absolute inset-x-0 -bottom-px h-[2px] bg-qt-primary" aria-hidden />
              )}
            </button>
          )}
        </div>
      </div>

      {activeTab === "signatures" ? (
        <section className="mt-7">
          <SectionHeading
            eyebrow="Chef's Recommendations"
            title="Signature dishes"
            note="House favourites and most-ordered plates from The Garden Table kitchen."
          />
          <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((item) => (
              <DishTile key={item.id} item={item} session={session} />
            ))}
          </div>
        </section>
      ) : activeTab === "recent" ? (
        <section className="mt-7">
          <SectionHeading
            eyebrow="This Table"
            title="Previously ordered"
            note="Dishes already sent to the kitchen for this table."
          />
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {recentDishes.map((item) => (
              <DishRow key={item.id} item={item} session={session} />
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* Diet Pills + Quick Category Jump Bar */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-qt-line/70 pb-4">
            {(["all", "veg", "non-veg"] as DietFilter[]).map((diet) => {
              const active = filters.diet === diet;
              const label =
                diet === "all"
                  ? "All dishes"
                  : diet === "veg"
                    ? "Vegetarian"
                    : "Non-Veg";
              return (
                <button
                  key={diet}
                  type="button"
                  onClick={() => updateFilters({ ...filters, diet })}
                  aria-pressed={active}
                  className={`min-h-[38px] rounded-full border px-4 text-[11px] font-bold uppercase tracking-[0.14em] transition ${
                    active
                      ? "border-qt-primary bg-qt-primary text-qt-primary-fg"
                      : "border-qt-line bg-qt-surface text-qt-ink hover:border-qt-accent/60"
                  }`}
                >
                  {label}
                </button>
              );
            })}
            {isFiltering && (
              <button
                type="button"
                onClick={() => updateFilters(DEFAULT_FILTERS)}
                className="ml-auto min-h-[38px] px-3 text-[11px] font-bold uppercase tracking-[0.14em] text-qt-primary underline underline-offset-4 hover:text-qt-ink"
              >
                Reset all
              </button>
            )}
          </div>

          {/* Visual Category Discovery Tiles (Ref 3) */}
          {!filters.q.trim() && (
            <section className="mt-6" aria-label="Browse by category">
              <div className="flex items-baseline justify-between">
                <p className="qt-eyebrow">Categories</p>
                {filters.category !== "all" && (
                  <button
                    type="button"
                    onClick={() => updateFilters({ ...filters, category: "all" })}
                    className="text-[11px] font-bold uppercase tracking-[0.14em] text-qt-primary underline underline-offset-4"
                  >
                    Show all categories
                  </button>
                )}
              </div>
              <div className="qt-scroll-x -mx-4 mt-3 flex gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-4">
                {allSections.map((sec, idx) => {
                  const meta = CATEGORY_META[sec.category];
                  const active = filters.category === sec.category;
                  const coverDish = sec.items.find((d) => d.image) ?? sec.items[0];
                  const isHighlighted = active || (!isFiltering && idx % 3 === 0);
                  return (
                    <button
                      key={sec.category}
                      type="button"
                      onClick={() => jumpToCategory(sec.category)}
                      className={`group flex w-[210px] shrink-0 items-center justify-between gap-3 border p-3 text-left transition sm:w-auto ${
                        active
                          ? "border-qt-primary bg-qt-primary text-qt-primary-fg shadow-qt-soft"
                          : isHighlighted
                            ? "border-qt-accent/40 bg-qt-soft text-qt-ink hover:border-qt-primary"
                            : "border-qt-line bg-qt-surface text-qt-ink hover:border-qt-accent"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        {meta && (
                          <span
                            className={`font-editorial text-xs italic ${
                              active ? "text-qt-primary-fg/80" : "text-qt-accent"
                            }`}
                          >
                            {meta.numeral}
                          </span>
                        )}
                        <div className="mt-0.5 truncate text-sm font-bold leading-snug">
                          {sec.category}
                        </div>
                        <div
                          className={`mt-1 text-[10.5px] font-medium ${
                            active ? "text-qt-primary-fg/80" : "text-qt-muted"
                          }`}
                        >
                          {sec.items.length} dish{sec.items.length === 1 ? "" : "es"}
                        </div>
                      </div>
                      {coverDish && (
                        <div className="h-14 w-14 shrink-0 overflow-hidden border border-black/10">
                          <DishImage item={coverDish} className="h-full w-full" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Featured / Chef's Signature Carousel (when not actively filtering) */}
          {!isFiltering && featured.length > 0 && (
            <section className="mt-9 border-b border-qt-line pb-9">
              <SectionHeading
                eyebrow="From Our Kitchen"
                title="Chef's recommendations"
                action={
                  <button
                    type="button"
                    onClick={() => setActiveTab("signatures")}
                    className="text-[11px] font-bold uppercase tracking-[0.14em] text-qt-primary underline underline-offset-4"
                  >
                    View all {featured.length}
                  </button>
                }
              />
              <div className="qt-scroll-x -mx-4 mt-5 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                {featured.slice(0, 4).map((item) => (
                  <div
                    key={item.id}
                    className="w-[260px] shrink-0 sm:w-auto"
                  >
                    <DishTile item={item} session={session} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Categorized Complete Menu */}
          {sections.length === 0 ? (
            <div className="mt-10">
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="No dishes match your filters"
                body="Try clearing your search or adjusting dietary and allergen filters to see the full kitchen menu."
                action={
                  <button
                    type="button"
                    onClick={() => updateFilters(DEFAULT_FILTERS)}
                    className={buttonClass("primary")}
                  >
                    Show full menu
                  </button>
                }
              />
            </div>
          ) : (
            <div className="mt-9 space-y-12">
              {sections.map((sec) => (
                <section
                  key={sec.category}
                  id={categoryAnchorId(sec.category)}
                  className="scroll-mt-28"
                >
                  <SectionHeading
                    numeral={sec.meta.numeral}
                    eyebrow={sec.meta.numeral ? `Section ${sec.meta.numeral}` : "Menu"}
                    title={sec.category}
                    note={sec.meta.note}
                    action={
                      <span className="text-xs font-medium text-qt-muted">
                        {sec.items.length} dish{sec.items.length === 1 ? "" : "es"}
                      </span>
                    }
                  />
                  <div className="mt-5 grid gap-4 md:grid-cols-2 md:gap-5">
                    {sec.items.map((item) => (
                      <DishRow key={item.id} item={item} session={session} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      <MenuFilterSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        filters={filters}
        onChange={updateFilters}
        allergens={allergensList}
        resultCount={filteredItems.length}
        onReset={() => updateFilters(DEFAULT_FILTERS)}
      />
    </div>
  );
}
