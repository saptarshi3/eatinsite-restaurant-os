import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { LayoutGrid, List, RefreshCw, Search, Settings, UtensilsCrossed } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { MenuCardSkeleton, Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { usePullToRefresh } from '@/features/qr-ordering/hooks/usePullToRefresh';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { MenuCategory, MenuItem } from '@/features/qr-ordering/types/api';
import { MenuItemCard } from './MenuItemCard';
import { SessionLockBanner } from './SessionLockBanner';
import { getCartQuantityForItem, isOrderingLocked } from './menuHelpers';
import { useCartQuery, useMenuQuery, useQuickCartActions } from './useMenuAndCart';

type LayoutMode = 'list' | 'grid';

const LAYOUT_STORAGE_KEY = 'menu-layout-mode';

function readInitialLayout(): LayoutMode {
  if (typeof window === 'undefined') return 'list';
  try {
    const stored = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    return stored === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

function isBestsellerItem(item: MenuItem): boolean {
  if (item.featured) return true;
  return item.tags?.some((tag) => /best\s*seller|popular|signature/i.test(tag)) ?? false;
}

export function MenuPage() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();

  const branding = useSessionStore((s) => s.branding);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const openSheet = useUiStore((s) => s.openSheet);

  const [layoutMode, setLayoutMode] = useState<LayoutMode>(readInitialLayout);
  const [activeCategoryId, setActiveCategoryId] = useState<string>('');
  const [vegOnly, setVegOnly] = useState(false);
  const [bestsellerOnly, setBestsellerOnly] = useState(false);

  const {
    data: menu,
    isLoading: isMenuLoading,
    isError: isMenuError,
    isFetching: isMenuFetching,
    refetch: refetchMenu,
  } = useMenuQuery();

  const { data: cart, refetch: refetchCart } = useCartQuery();
  const { pendingItemIds, handleInitialAdd, handleQuantityChange } = useQuickCartActions(cart);

  const orderingLocked = isOrderingLocked(sessionStatus);

  const allCategories = useMemo<MenuCategory[]>(() => {
    if (!menu?.categories) return [];
    return [...menu.categories]
      .filter((cat) => cat.items.length > 0)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  }, [menu]);

  const categories = useMemo<MenuCategory[]>(() => {
    if (!vegOnly && !bestsellerOnly) return allCategories;
    return allCategories
      .map((cat) => ({
        ...cat,
        items: cat.items.filter((item) => {
          if (vegOnly && item.dietary !== 'VEG' && item.dietary !== 'VEGAN') return false;
          if (bestsellerOnly && !isBestsellerItem(item)) return false;
          return true;
        }),
      }))
      .filter((cat) => cat.items.length > 0);
  }, [allCategories, vegOnly, bestsellerOnly]);

  const hasQuickFilter = vegOnly || bestsellerOnly;

  useEffect(() => {
    if (categories.length === 0) return;
    const exists = categories.some((cat) => cat.id === activeCategoryId);
    if (!exists && categories[0]) {
      setActiveCategoryId(categories[0].id);
    }
  }, [categories, activeCategoryId]);

  const railRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const sectionRefs = useRef<Map<string, HTMLElement>>(new Map());
  const programmaticScrollTimerRef = useRef<number | null>(null);
  const isProgrammaticScrollRef = useRef(false);

  const getStickyOffset = useCallback(() => {
    const railRect = railRef.current?.getBoundingClientRect();
    if (railRect) {
      return railRect.height + 48;
    }
    return 132;
  }, []);

  // Keep active category chip visible inside horizontal rail
  useEffect(() => {
    if (!activeCategoryId) return;
    const chipEl = chipRefs.current.get(activeCategoryId);
    chipEl?.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeCategoryId, prefersReducedMotion]);

  // Scroll-spy for category sections
  useEffect(() => {
    if (categories.length === 0) return;

    const handleScroll = () => {
      if (isProgrammaticScrollRef.current) return;

      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 16;
      if (atBottom) {
        const last = categories[categories.length - 1];
        if (last) setActiveCategoryId(last.id);
        return;
      }

      const threshold = getStickyOffset() + 28;
      let currentId = categories[0]?.id ?? '';

      for (const cat of categories) {
        const el = sectionRefs.current.get(cat.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= threshold) {
          currentId = cat.id;
        } else {
          break;
        }
      }

      if (currentId) {
        setActiveCategoryId((prev) => (prev === currentId ? prev : currentId));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [categories, getStickyOffset]);

  useEffect(() => {
    return () => {
      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }
    };
  }, []);

  const scrollToCategory = useCallback(
    (categoryId: string) => {
      triggerHaptic(6);
      setActiveCategoryId(categoryId);

      const sectionEl = sectionRefs.current.get(categoryId);
      if (!sectionEl) return;

      isProgrammaticScrollRef.current = true;
      if (programmaticScrollTimerRef.current !== null) {
        window.clearTimeout(programmaticScrollTimerRef.current);
      }

      const offset = getStickyOffset();
      const targetTop = Math.max(
        0,
        window.scrollY + sectionEl.getBoundingClientRect().top - offset,
      );

      window.scrollTo({
        top: targetTop,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });

      programmaticScrollTimerRef.current = window.setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 650);
    },
    [getStickyOffset, prefersReducedMotion],
  );

  const toggleLayoutMode = useCallback(() => {
    triggerHaptic(6);
    setLayoutMode((prev) => {
      const next: LayoutMode = prev === 'list' ? 'grid' : 'list';
      try {
        window.localStorage.setItem(LAYOUT_STORAGE_KEY, next);
      } catch {
        // Ignore storage restrictions
      }
      return next;
    });
  }, []);

  const { pullDistance, isRefreshing, isReadyToRelease, handlers } = usePullToRefresh({
    onRefresh: async () => {
      await Promise.all([refetchMenu(),refetchCart()]);
    },
    disabled: isMenuLoading,
  });

  const subtitle = tableLabel ? `${branding.name} · ${tableLabel}` : branding.name;

  return (
    <div className="pb-24" {...handlers}>
      {/* Pull-to-refresh indicator */}
      {(pullDistance > 0 || isRefreshing) && (
        <div
          aria-live="polite"
          style={{ height: `${Math.max(0, Math.round(pullDistance))}px` }}
          className="flex items-center justify-center overflow-hidden text-12 font-medium text-qr-ink-secondary transition-[height] duration-150"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-qr-hairline bg-qr-surface px-3 py-1 shadow-qr-card">
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5 text-qr-accent-ink transition-transform',
                isRefreshing && 'animate-spin motion-reduce:animate-none',
                isReadyToRelease && !isRefreshing && 'rotate-180',
              )}
            />
            <span>
              {isRefreshing
                ? 'Refreshing menu...'
                : isReadyToRelease
                  ? 'Release to refresh'
                  : 'Pull to refresh'}
            </span>
          </span>
        </div>
      )}

      <CollapsibleHeader
        title="Menu"
        subtitle={subtitle}
        rightSlot={
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                navigate('/qr/search');
              }}
              aria-label="Search menu"
              className="flex h-10 w-10 items-center justify-center rounded-full text-qr-ink-primary transition-colors hover:bg-qr-surface-2"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={toggleLayoutMode}
              aria-label={
                layoutMode === 'list' ? 'Switch to 2-column grid view' : 'Switch to list view'
              }
              aria-pressed={layoutMode === 'grid'}
              className="flex h-10 w-10 items-center justify-center rounded-full text-qr-ink-primary transition-colors hover:bg-qr-surface-2"
            >
              {layoutMode === 'list' ? (
                <LayoutGrid className="h-[18px] w-[18px]" />
              ) : (
                <List className="h-[18px] w-[18px]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                openSheet('settings');
              }}
              aria-label="Table and preferences"
              className="flex h-10 w-10 items-center justify-center rounded-full text-qr-ink-primary transition-colors hover:bg-qr-surface-2"
            >
              <Settings className="h-[18px] w-[18px]" />
            </button>
          </div>
        }
      />

      {orderingLocked && (
        <div className="px-5 pb-3">
          <SessionLockBanner sessionStatus={sessionStatus} />
        </div>
      )}

      {/* Loading skeleton */}
      {isMenuLoading && (
        <div className="space-y-4 px-5 pt-2">
          <div className="flex gap-2 overflow-hidden">
            <Skeleton className="h-9 w-24 shrink-0" rounded="full" />
            <Skeleton className="h-9 w-28 shrink-0" rounded="full" />
            <Skeleton className="h-9 w-20 shrink-0" rounded="full" />
            <Skeleton className="h-9 w-24 shrink-0" rounded="full" />
          </div>
          <MenuCardSkeleton />
          <MenuCardSkeleton />
          <MenuCardSkeleton />
          <MenuCardSkeleton />
        </div>
      )}

      {/* Error state */}
      {!isMenuLoading && isMenuError && (
        <div className="px-5 pt-2">
          <ErrorState
            title="Can't reach the restaurant"
            message="We could not load today's menu right now. Please check your connection and try again."
            onRetry={() => void refetchMenu()}
            retrying={isMenuFetching}
          />
        </div>
      )}

      {/* Empty menu state */}
      {!isMenuLoading && !isMenuError && allCategories.length === 0 && (
        <div className="px-5 pt-2">
          <EmptyState
            icon={<UtensilsCrossed className="h-5 w-5" />}
            title="Menu is being prepared"
            description="Today's dishes will appear here shortly. Pull down to check again."
            actionLabel="Refresh menu"
            onAction={() => void refetchMenu()}
          />
        </div>
      )}

      {/* Sticky Category Rail + Quick Filters + Menu Sections */}
      {!isMenuLoading && !isMenuError && allCategories.length > 0 && (
        <>
          <div
            ref={railRef}
            className="sticky top-[calc(48px+var(--safe-top))] z-20 border-b border-qr-hairline bg-[var(--bg-glass)] backdrop-blur-md"
          >
            {/* Compact quick filters strip */}
            <div className="flex items-center gap-2 px-5 pb-2 pt-2.5">
              <button
                type="button"
                aria-pressed={vegOnly}
                onClick={() => {
                  triggerHaptic(6);
                  setVegOnly((prev) => !prev);
                }}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors',
                  vegOnly
                    ? 'border-[#15803D]/40 bg-[#15803D]/10 text-[#15803D]'
                    : 'border-qr-hairline bg-qr-surface text-qr-ink-secondary hover:text-qr-ink-primary',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex h-3.5 w-3.5 items-center justify-center rounded-[3px] border',
                    vegOnly ? 'border-[#15803D]' : 'border-[#15803D]/70',
                  )}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                </span>
                <span>Veg</span>
              </button>

              <button
                type="button"
                aria-pressed={bestsellerOnly}
                onClick={() => {
                  triggerHaptic(6);
                  setBestsellerOnly((prev) => !prev);
                }}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition-colors',
                  bestsellerOnly
                    ? 'border-qr-ink-primary bg-qr-ink-primary text-qr-ink-inverse'
                    : 'border-qr-hairline bg-qr-surface text-qr-ink-secondary hover:text-qr-ink-primary',
                )}
              >
                <span>Bestseller</span>
              </button>

              {hasQuickFilter && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic(6);
                    setVegOnly(false);
                    setBestsellerOnly(false);
                  }}
                  className="ml-auto text-[12px] font-medium text-qr-accent-ink hover:underline"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Horizontal category chip rail */}
            {categories.length > 0 && (
              <nav
                aria-label="Menu categories"
                className="no-scrollbar flex items-center gap-1.5 overflow-x-auto px-5 pb-2.5"
              >
                {categories.map((category) => {
                  const isActive = category.id === activeCategoryId;
                  return (
                    <button
                      key={category.id}
                      ref={(el) => {
                        if (el) {
                          chipRefs.current.set(category.id, el);
                        } else {
                          chipRefs.current.delete(category.id);
                        }
                      }}
                      type="button"
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => scrollToCategory(category.id)}
                      className={cn(
                        'relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors',
                        isActive
                          ? 'text-qr-ink-inverse'
                          : 'text-qr-ink-secondary hover:bg-qr-surface-2 hover:text-qr-ink-primary',
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="menu-category-pill"
                          transition={SNAPPY_SPRING}
                          className="absolute inset-0 rounded-full bg-qr-ink-primary"
                        />
                      )}
                      <span className="relative z-10 whitespace-nowrap">{category.name}</span>
                      <span
                        className={cn(
                          'relative z-10 tabular-nums text-[12px]',
                          isActive ? 'opacity-70' : 'text-qr-ink-muted',
                        )}
                      >
                        {category.items.length}
                      </span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          {categories.length === 0 ? (
            <div className="px-5 pt-6">
              <EmptyState
                icon={<UtensilsCrossed className="h-5 w-5" />}
                title="No matching dishes"
                description="No dishes match your active filters right now."
                actionLabel="Reset filters"
                onAction={() => {
                  setVegOnly(false);
                  setBestsellerOnly(false);
                }}
              />
            </div>
          ) : (
            <div className="divide-y divide-hairline-strong/60 px-5">
              {categories.map((category) => (
                <section
                  key={category.id}
                  id={`category-${category.id}`}
                  ref={(el) => {
                    if (el) {
                      sectionRefs.current.set(category.id, el);
                    } else {
                      sectionRefs.current.delete(category.id);
                    }
                  }}
                  aria-labelledby={`category-heading-${category.id}`}
                  className="py-6 first:pt-5"
                >
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <div>
                      <h2
                        id={`category-heading-${category.id}`}
                        className="text-[18px] font-semibold tracking-[-0.01em] text-qr-ink-primary"
                      >
                        {category.name}
                      </h2>
                      {category.description && (
                        <p className="mt-0.5 text-[13px] text-qr-ink-secondary">
                          {category.description}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 tabular-nums text-[12px] font-medium text-qr-ink-muted">
                      {category.items.length}
                    </span>
                  </div>

                  <div
                    className={cn(
                      layoutMode === 'grid'
                        ? 'mt-4 grid grid-cols-2 gap-x-3.5 gap-y-5'
                        : 'flex flex-col',
                    )}
                  >
                    {category.items.map((item) => (
                      <MenuItemCard
                        key={item.id}
                        item={item}
                        branding={branding}
                        quantity={getCartQuantityForItem(cart, item.id)}
                        orderingLocked={orderingLocked}
                        isPending={pendingItemIds.has(item.id)}
                        variant={layoutMode}
                        onAdd={handleInitialAdd}
                        onQuantityChange={handleQuantityChange}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default MenuPage;
