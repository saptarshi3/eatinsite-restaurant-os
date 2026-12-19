import { useMemo, useState } from "react";
import { Link, useOutletContext, useSearchParams } from "react-router-dom";
import { ArrowRight, Search, SlidersHorizontal, X } from "lucide-react";
import type { QrSession } from "../types";
import { DEFAULT_FILTERS, type MenuFilters } from "../types";
import {
  allAllergens,
  countActiveFilters,
  filterMenu,
  getMenuSections,
  POPULAR_SEARCHES,
} from "../data/menu";
import { qrPath } from "../lib/session";
import { useStore } from "@/store/useStore";
import { DishRow, DishTile } from "../components/DishCard";
import MenuFilterSheet from "../components/MenuFilterSheet";
import { EmptyState, QButton, buttonClass } from "../components/ui";

export default function SearchPage() {
  const session = useOutletContext<QrSession>();
  const menu = useStore((s) => s.menu);
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const [filters, setFilters] = useState<MenuFilters>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const allergens = useMemo(() => allAllergens(menu), [menu]);
  const effectiveFilters = useMemo(() => ({ ...filters, q: query }), [filters, query]);
  const results = useMemo(() => filterMenu(menu, effectiveFilters), [menu, effectiveFilters]);
  const sections = useMemo(() => getMenuSections(menu), [menu]);
  const activeCount = countActiveFilters(filters, true);

  const setQuery = (next: string) => {
    if (next) setParams({ q: next }, { replace: true });
    else setParams({}, { replace: true });
  };

  const clearAll = () => {
    setQuery("");
    setFilters({ ...DEFAULT_FILTERS });
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-14 pt-7 sm:px-6 lg:px-8 lg:pt-10">
      <div className="flex items-center gap-3">
        <span className="qt-eyebrow qt-eyebrow-accent">Search</span>
        <span className="h-px w-10 bg-qt-accent/60" aria-hidden />
      </div>
      <h1 className="qt-display mt-3 text-[44px] leading-[0.95] text-qt-ink sm:text-[56px]">
        Find your <span className="qt-italic text-qt-accent">dish.</span>
      </h1>

      <div className="sticky top-[62px] z-30 -mx-4 mt-6 border-y border-qt-line bg-qt-bg/95 px-4 py-3 backdrop-blur-md sm:top-[72px] sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="flex items-center gap-2"
        >
          <label htmlFor="qt-search" className="sr-only">
            Search the menu
          </label>
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-qt-muted" aria-hidden />
            <input
              id="qt-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setQuery("");
              }}
              autoFocus
              placeholder="Dish, ingredient or craving — try ‘biryani’"
              autoComplete="off"
              className="qt-field pl-10 pr-10"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-qt-muted transition hover:text-qt-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className={`inline-flex h-12 shrink-0 items-center gap-2 border px-3 text-[10px] font-bold uppercase tracking-[0.1em] transition ${
              activeCount
                ? "border-qt-primary bg-qt-primary text-qt-primary-fg"
                : "border-qt-line bg-qt-surface text-qt-ink hover:border-qt-accent/60"
            }`}
            aria-label={`Search filters${activeCount ? `, ${activeCount} active` : ""}`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span className="hidden sm:inline">Filters</span>
            {activeCount > 0 && (
              <span className="qt-money inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-qt-primary-fg px-1 text-[9px] text-qt-primary">
                {activeCount}
              </span>
            )}
          </button>
        </form>
      </div>

      {!query ? (
        <div className="mt-9 grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <div className="qt-eyebrow">Try a craving</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {POPULAR_SEARCHES.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="qt-chip"
                >
                  {term}
                  <ArrowRight className="h-3 w-3" aria-hidden />
                </button>
              ))}
            </div>

            <div className="mt-9 border-t border-qt-line pt-6">
              <div className="qt-eyebrow">Or start from a section</div>
              <div className="mt-3 grid">
                {sections.map((section) => (
                  <button
                    key={section.category}
                    type="button"
                    onClick={() => setQuery(section.category)}
                    className="group flex items-baseline justify-between gap-4 border-b border-qt-line py-3 text-left"
                  >
                    <span>
                      <span className="qt-display block text-[21px] leading-none text-qt-ink group-hover:text-qt-primary">
                        {section.category}
                      </span>
                      <span className="mt-1 block text-[10px] text-qt-muted">{section.meta.note}</span>
                    </span>
                    <span className="qt-money shrink-0 text-[10px] text-qt-muted">{section.items.length} dishes</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border border-qt-line bg-qt-surface p-6 sm:p-7">
            <div className="qt-italic text-[15px] text-qt-accent">A good place to begin</div>
            <h2 className="qt-display mt-2 text-[32px] leading-none text-qt-ink">
              Three dishes the kitchen loves
            </h2>
            <div className="mt-5 space-y-3">
              {sections
                .flatMap((s) => s.items)
                .filter((i) => i.badge === "signature" || i.badge === "bestseller")
                .slice(0, 3)
                .map((item, index) => (
                  <Link
                    key={item.id}
                    to={qrPath(session, `menu/${item.id}`)}
                    className="group flex items-center gap-3 border-b border-qt-line pb-3 last:border-0 last:pb-0"
                  >
                    <span className="qt-italic w-5 shrink-0 text-[15px] text-qt-accent">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold text-qt-ink group-hover:text-qt-primary">
                        {item.name}
                      </span>
                      <span className="mt-0.5 block truncate text-[10.5px] text-qt-muted">{item.description}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-qt-muted" aria-hidden />
                  </Link>
                ))}
            </div>
            <Link to={qrPath(session, "menu")} className={buttonClass("outline", { block: true, className: "mt-6" })}>
              Browse the full menu
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-qt-line pb-3">
            <div className="text-[12px] text-qt-muted">
              <span className="qt-money font-semibold text-qt-ink">{results.length}</span>{" "}
              {results.length === 1 ? "result" : "results"} for{" "}
              <span className="font-semibold text-qt-ink">“{query}”</span>
            </div>
            <button
              type="button"
              onClick={clearAll}
              className="text-[10px] font-bold uppercase tracking-[0.12em] text-qt-muted underline underline-offset-4 hover:text-qt-accent"
            >
              Clear search
            </button>
          </div>

          {results.length === 0 ? (
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="No dish by that name"
              body="Try a shorter search, or remove a filter. The kitchen may also have a special you can ask about."
              action={
                <div className="flex flex-wrap justify-center gap-3">
                  <QButton variant="outline" onClick={clearAll}>
                    Clear everything
                  </QButton>
                  <Link to={qrPath(session, "menu")} className={buttonClass("primary")}>
                    Browse the menu
                  </Link>
                </div>
              }
            />
          ) : (
            <>
              <div className="mt-1 lg:hidden">
                {results.map((item) => (
                  <DishRow key={item.id} item={item} session={session} />
                ))}
              </div>
              <div className="mt-4 hidden gap-4 sm:grid sm:grid-cols-2 lg:grid">
                {results.map((item) => (
                  <DishTile key={item.id} item={item} session={session} />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      <MenuFilterSheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={effectiveFilters}
        onChange={(next) => setFilters({ ...next, q: "" })}
        allergens={allergens}
        resultCount={results.length}
        onReset={() => setFilters({ ...DEFAULT_FILTERS })}
      />
    </div>
  );
}
