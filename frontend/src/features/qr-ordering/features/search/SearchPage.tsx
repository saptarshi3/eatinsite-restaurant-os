import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Search, SlidersHorizontal, X } from 'lucide-react';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { Chip } from '@/features/qr-ordering/components/ui/Chip';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { MenuCardSkeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import { MenuItemCard } from '@/features/qr-ordering/features/menu/MenuItemCard';
import { SessionLockBanner } from '@/features/qr-ordering/features/menu/SessionLockBanner';
import {
  DIETARY_LABELS,
  SPICE_LABELS,
  getCartQuantityForItem,
  isItemSoldOut,
  isOrderingLocked,
} from '@/features/qr-ordering/features/menu/menuHelpers';
import { useCartQuery, useMenuQuery, useQuickCartActions } from '@/features/qr-ordering/features/menu/useMenuAndCart';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import type { DietaryPreference, MenuItem, SpiceLevel } from '@/features/qr-ordering/types/api';

const CANONICAL_DIETARY_ORDER: DietaryPreference[] = ['VEG', 'NON_VEG', 'VEGAN', 'EGG'];
const SPICE_OPTIONS: SpiceLevel[] = [0, 1, 2, 3];
type PriceBand = 'under-400' | '400-800' | '800-plus';
type SortMode = 'recommended' | 'price-asc' | 'price-desc';

const PRICE_BAND_LABELS: Record<PriceBand, string> = {
  'under-400': 'Under ₹400',
  '400-800': '₹400 – ₹800',
  '800-plus': '₹800+',
};

const SORT_LABELS: Record<SortMode, string> = {
  recommended: 'Recommended',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
};

interface FlattenedMenuItem {
  item: MenuItem;
  categoryName: string;
}

export function SearchPage() {
  const branding = useSessionStore((s) => s.branding);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const orderingLocked = isOrderingLocked(sessionStatus);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const [rawQuery, setRawQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedDietary, setSelectedDietary] = useState<DietaryPreference | null>(null);
  const [selectedSpice, setSelectedSpice] = useState<SpiceLevel | null>(null);
  const [selectedPriceBand, setSelectedPriceBand] = useState<PriceBand | null>(null);
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [inStockOnly, setInStockOnly] = useState(false);

  const {
    data: menu,
    isLoading: isMenuLoading,
    isError: isMenuError,
    isFetching: isMenuFetching,
    refetch: refetchMenu,
  } = useMenuQuery();

  const { data: cart } = useCartQuery();
  const { pendingItemIds, handleInitialAdd, handleQuantityChange } = useQuickCartActions(cart);

  // Auto-focus search input cleanly on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus({ preventScroll: true });
    }, 60);
    return () => window.clearTimeout(timer);
  }, []);

  // 250ms debounce for query text
  useEffect(() => {
    if (rawQuery === '') {
      setDebouncedQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(rawQuery);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [rawQuery]);

  const categories = useMemo(() => {
    if (!menu?.categories) return [];
    return [...menu.categories]
      .filter((c) => c.items.length > 0)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [menu]);

  const availableDietaryFilters = useMemo<DietaryPreference[]>(() => {
    const set = new Set<DietaryPreference>(['VEG', 'NON_VEG']);
    if (menu?.dietaryFilters) {
      for (const d of menu.dietaryFilters) set.add(d);
    }
    for (const cat of categories) {
      for (const item of cat.items) {
        if (item.dietary) set.add(item.dietary);
      }
    }
    return CANONICAL_DIETARY_ORDER.filter((d) => set.has(d));
  }, [menu, categories]);

  const allItems = useMemo<FlattenedMenuItem[]>(() => {
    const list: FlattenedMenuItem[] = [];
    for (const cat of categories) {
      for (const item of cat.items) {
        list.push({ item, categoryName: cat.name });
      }
    }
    return list;
  }, [categories]);

  const filteredItems = useMemo<FlattenedMenuItem[]>(() => {
    const q = debouncedQuery.trim().toLowerCase();

    const matched = allItems.filter(({ item }) => {
      if (selectedCategoryId && item.categoryId !== selectedCategoryId) {
        return false;
      }
      if (selectedDietary && item.dietary !== selectedDietary) {
        return false;
      }
      if (selectedSpice !== null && item.spiceLevel !== selectedSpice) {
        return false;
      }
      if (selectedPriceBand === 'under-400' && item.price >= 400) {
        return false;
      }
      if (selectedPriceBand === '400-800' && (item.price < 400 || item.price > 800)) {
        return false;
      }
      if (selectedPriceBand === '800-plus' && item.price <= 800) {
        return false;
      }
      if (inStockOnly && isItemSoldOut(item)) {
        return false;
      }
      if (q.length > 0) {
        const nameMatch = item.name.toLowerCase().includes(q);
        const descMatch = item.description ? item.description.toLowerCase().includes(q) : false;
        const tagMatch = item.tags?.some((tag) => tag.toLowerCase().includes(q)) ?? false;
        if (!nameMatch && !descMatch && !tagMatch) {
          return false;
        }
      }
      return true;
    });

    if (sortMode === 'price-asc') {
      return [...matched].sort((a, b) => a.item.price - b.item.price);
    }
    if (sortMode === 'price-desc') {
      return [...matched].sort((a, b) => b.item.price - a.item.price);
    }
    return matched;
  }, [
    allItems,
    debouncedQuery,
    selectedCategoryId,
    selectedDietary,
    selectedSpice,
    selectedPriceBand,
    sortMode,
    inStockOnly,
  ]);

  const hasActiveFilters = Boolean(
    debouncedQuery.trim() ||
    selectedCategoryId ||
    selectedDietary ||
    selectedSpice !== null ||
    selectedPriceBand !== null ||
    sortMode !== 'recommended' ||
    inStockOnly,
  );

  const clearAllFilters = useCallback(() => {
    triggerHaptic(6);
    setRawQuery('');
    setDebouncedQuery('');
    setSelectedCategoryId(null);
    setSelectedDietary(null);
    setSelectedSpice(null);
    setSelectedPriceBand(null);
    setSortMode('recommended');
    setInStockOnly(false);
    inputRef.current?.focus({ preventScroll: true });
  }, []);

  const selectedCategoryName = useMemo(() => {
    if (!selectedCategoryId) return null;
    return categories.find((c) => c.id === selectedCategoryId)?.name ?? null;
  }, [categories, selectedCategoryId]);

  const emptyTitle = debouncedQuery.trim()
    ? `Nothing matches '${debouncedQuery.trim()}'`
    : 'Nothing matches these filters';

  return (
    <div className="pb-20">
      <CollapsibleHeader title="Search" showBack />

      <div className="space-y-4 px-5 pt-1">
        {orderingLocked && <SessionLockBanner sessionStatus={sessionStatus} />}

        {/* Auto-focused Search Input (16px+ prevents iOS zoom) */}
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-qr-ink-muted"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            inputMode="search"
            autoFocus
            value={rawQuery}
            onChange={(e) => setRawQuery(e.target.value)}
            placeholder="Search dishes, ingredients..."
            aria-label="Search menu dishes"
            className="h-11 w-full rounded-[12px] border border-qr-hairline-strong bg-qr-surface pl-10 pr-11 text-[16px] text-qr-ink-primary placeholder:text-qr-ink-muted focus:border-qr-accent focus:outline-none"
          />
          {rawQuery.length > 0 && (
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                setRawQuery('');
                setDebouncedQuery('');
                inputRef.current?.focus({ preventScroll: true });
              }}
              aria-label="Clear search query"
              className="absolute right-0.5 flex h-10 w-10 items-center justify-center rounded-full text-qr-ink-secondary transition-colors hover:bg-qr-surface-2 hover:text-qr-ink-primary"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter Chips */}
        {!isMenuLoading && !isMenuError && allItems.length > 0 && (
          <div className="space-y-2.5">
            {/* Category filter rail */}
            {categories.length > 0 && (
              <div
                aria-label="Filter by category"
                className="no-scrollbar -mx-5 flex items-center gap-2 overflow-x-auto px-5 py-0.5"
              >
                <Chip
                  pill
                  selected={selectedCategoryId === null}
                  onClick={() => setSelectedCategoryId(null)}
                >
                  All categories
                </Chip>
                {categories.map((cat) => (
                  <Chip
                    key={cat.id}
                    pill
                    selected={selectedCategoryId === cat.id}
                    count={cat.items.length}
                    onClick={() =>
                      setSelectedCategoryId((prev) => (prev === cat.id ? null : cat.id))
                    }
                  >
                    {cat.name}
                  </Chip>
                ))}
              </div>
            )}

            {/* Dietary, Spice & In-stock rail */}
            <div
              aria-label="Filter by dietary, spice level, and availability"
              className="no-scrollbar -mx-5 flex items-center gap-2 overflow-x-auto px-5 py-0.5"
            >
              {availableDietaryFilters.map((dietary) => (
                <Chip
                  key={dietary}
                  pill
                  selected={selectedDietary === dietary}
                  icon={<VegNonVegMark dietary={dietary} />}
                  onClick={() => setSelectedDietary((prev) => (prev === dietary ? null : dietary))}
                >
                  {DIETARY_LABELS[dietary]}
                </Chip>
              ))}

              {SPICE_OPTIONS.map((spice) => (
                <Chip
                  key={`spice-${spice}`}
                  pill
                  selected={selectedSpice === spice}
                  icon={
                    spice > 0 ? <Flame className="h-3.5 w-3.5 text-qr-semantic-danger" /> : undefined
                  }
                  onClick={() => setSelectedSpice((prev) => (prev === spice ? null : spice))}
                >
                  {SPICE_LABELS[spice]}
                </Chip>
              ))}

              <Chip
                pill
                selected={inStockOnly}
                icon={<SlidersHorizontal className="h-3.5 w-3.5" />}
                onClick={() => setInStockOnly((prev) => !prev)}
              >
                In stock only
              </Chip>

              {(Object.keys(PRICE_BAND_LABELS) as PriceBand[]).map((band) => (
                <Chip
                  key={band}
                  pill
                  selected={selectedPriceBand === band}
                  onClick={() => setSelectedPriceBand((prev) => (prev === band ? null : band))}
                >
                  {PRICE_BAND_LABELS[band]}
                </Chip>
              ))}

              <Chip
                pill
                selected={sortMode !== 'recommended'}
                onClick={() =>
                  setSortMode((prev) =>
                    prev === 'recommended'
                      ? 'price-asc'
                      : prev === 'price-asc'
                        ? 'price-desc'
                        : 'recommended',
                  )
                }
              >
                {SORT_LABELS[sortMode]}
              </Chip>
            </div>
          </div>
        )}

        {/* Active Filter Summary Bar */}
        {!isMenuLoading && !isMenuError && hasActiveFilters && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-qr-card border border-qr-hairline bg-qr-surface-2/70 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 tabular-nums text-12 font-semibold text-qr-ink-primary">
                {filteredItems.length} {filteredItems.length === 1 ? 'match' : 'matches'}
              </span>

              {debouncedQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setRawQuery('');
                    setDebouncedQuery('');
                  }}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-qr-hairline bg-qr-surface px-2.5 text-12 font-medium text-qr-ink-primary"
                >
                  <span>&ldquo;{debouncedQuery.trim()}&rdquo;</span>
                  <X className="h-3 w-3 text-qr-ink-muted" />
                </button>
              )}

              {selectedCategoryName && (
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-qr-hairline bg-qr-surface px-2.5 text-12 font-medium text-qr-ink-primary"
                >
                  <span>{selectedCategoryName}</span>
                  <X className="h-3 w-3 text-qr-ink-muted" />
                </button>
              )}

              {selectedDietary && (
                <button
                  type="button"
                  onClick={() => setSelectedDietary(null)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-qr-hairline bg-qr-surface px-2.5 text-12 font-medium text-qr-ink-primary"
                >
                  <span>{DIETARY_LABELS[selectedDietary]}</span>
                  <X className="h-3 w-3 text-qr-ink-muted" />
                </button>
              )}

              {selectedSpice !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedSpice(null)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-qr-hairline bg-qr-surface px-2.5 text-12 font-medium text-qr-ink-primary"
                >
                  <span>{SPICE_LABELS[selectedSpice]}</span>
                  <X className="h-3 w-3 text-qr-ink-muted" />
                </button>
              )}

              {inStockOnly && (
                <button
                  type="button"
                  onClick={() => setInStockOnly(false)}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-qr-hairline bg-qr-surface px-2.5 text-12 font-medium text-qr-ink-primary"
                >
                  <span>In stock</span>
                  <X className="h-3 w-3 text-qr-ink-muted" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={clearAllFilters}
              className="min-h-[44px] px-2 text-12 font-semibold text-qr-accent-ink hover:underline"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Loading skeleton */}
        {isMenuLoading && (
          <div className="space-y-3 pt-1">
            <MenuCardSkeleton />
            <MenuCardSkeleton />
            <MenuCardSkeleton />
            <MenuCardSkeleton />
          </div>
        )}

        {/* Error state */}
        {!isMenuLoading && isMenuError && (
          <ErrorState
            title="Can't reach the restaurant"
            message="We could not load the menu to search right now. Please try again."
            onRetry={() => void refetchMenu()}
            retrying={isMenuFetching}
          />
        )}

        {/* Empty menu state */}
        {!isMenuLoading && !isMenuError && allItems.length === 0 && (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="Menu is being prepared"
            description="Once dishes are published by the restaurant, you can search them here."
          />
        )}

        {/* No results state */}
        {!isMenuLoading && !isMenuError && allItems.length > 0 && filteredItems.length === 0 && (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title={emptyTitle}
            description="Try a different keyword or adjust your active filters."
            actionLabel="Clear filters"
            onAction={clearAllFilters}
          />
        )}

        {/* Search results */}
        {!isMenuLoading && !isMenuError && filteredItems.length > 0 && (
          <div className="flex flex-col border-t border-qr-hairline">
            {!hasActiveFilters && (
              <p className="pt-3 tabular-nums text-[12px] font-medium text-qr-ink-muted">
                All {filteredItems.length} {filteredItems.length === 1 ? 'dish' : 'dishes'}
              </p>
            )}
            {filteredItems.map(({ item }) => (
              <MenuItemCard
                key={item.id}
                item={item}
                branding={branding}
                quantity={getCartQuantityForItem(cart, item.id)}
                orderingLocked={orderingLocked}
                isPending={pendingItemIds.has(item.id)}
                variant="list"
                highlightQuery={debouncedQuery}
                onAdd={handleInitialAdd}
                onQuantityChange={handleQuantityChange}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default SearchPage;
