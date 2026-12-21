import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ChevronRight,
  QrCode,
  RefreshCw,
  Search,
  Settings2,
  Share2,
  UtensilsCrossed,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  getCart,
  getMenuSuggestions,
  getOrders,
  getSessionInfo,
  getSessionMenu,
} from '@/features/qr-ordering/api/endpoints';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { ImageWithPlaceholder } from '@/features/qr-ordering/components/ui/ImageWithPlaceholder';
import { Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { QuickActionsGrid } from '@/features/qr-ordering/features/home/QuickActionsGrid';
import { SuggestionsCarousel } from '@/features/qr-ordering/features/home/SuggestionsCarousel';
import { usePullToRefresh } from '@/features/qr-ordering/hooks/usePullToRefresh';
import { cn } from '@/features/qr-ordering/lib/cn';
import { isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { GENTLE_SPRING, SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';
import { useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore, type WsConnectionStatus } from '@/features/qr-ordering/store/uiStore';
import type { OrderBatch } from '@/features/qr-ordering/types/api';

function formatTablePill(tableLabel?: string | null): string {
  const trimmed = tableLabel?.trim();
  if (!trimmed) return 'Table Session';
  return /^table\b/i.test(trimmed) ? trimmed : `Table ${trimmed}`;
}

function getWsIndicatorMeta(
  wsStatus: WsConnectionStatus,
  isOnline: boolean,
): { dotClass: string; label: string } {
  if (!isOnline) {
    return { dotClass: 'bg-ink-muted', label: 'Offline' };
  }
  switch (wsStatus) {
    case 'connected':
      return { dotClass: 'bg-qr-semantic-success', label: 'Live updates connected' };
    case 'connecting':
    case 'reconnecting':
    case 'polling':
      return { dotClass: 'bg-qr-semantic-warning', label: 'Reconnecting live updates' };
    default:
      return { dotClass: 'bg-ink-muted', label: 'Updates paused' };
  }
}

function selectFeaturedActiveBatch(orders: OrderBatch[]): OrderBatch | null {
  const active = orders.filter((o) => o.status !== 'SERVED');
  if (active.length === 0) return null;

  const sorted = [...active].sort((a, b) => {
    if (a.status === 'READY' && b.status !== 'READY') return -1;
    if (b.status === 'READY' && a.status !== 'READY') return 1;
    return new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime();
  });

  return sorted[0] ?? null;
}

function HomeHeaderActions({
  wsStatus,
  isOnline,
  onOpenSettings,
  showWsIndicator = true,
}: {
  wsStatus: WsConnectionStatus;
  isOnline: boolean;
  onOpenSettings: () => void;
  showWsIndicator?: boolean;
}) {
  const wsMeta = getWsIndicatorMeta(wsStatus, isOnline);

  return (
    <div className="flex items-center gap-1">
      {showWsIndicator && (
        <span
          role="status"
          aria-label={wsMeta.label}
          title={wsMeta.label}
          className="flex h-8 w-8 items-center justify-center rounded-full"
        >
          <span className={cn('h-2 w-2 rounded-full', wsMeta.dotClass)} />
        </span>
      )}

      <button
        type="button"
        aria-label="Table & Preferences"
        onClick={() => {
          triggerHaptic(6);
          onOpenSettings();
        }}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-qr-hairline bg-qr-surface text-qr-ink-primary transition-colors hover:bg-qr-surface-2"
      >
        <Settings2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </button>
    </div>
  );
}

function NoSessionWelcome({ onOpenSettings }: { onOpenSettings: () => void }) {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const mockMode = isMockModeEnabled();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const handleEnterDemoTable = useCallback(async () => {
    if (demoLoading) return;
    setDemoLoading(true);
    setDemoError(null);
    try {
      const res = await fetch('/api/public/t/dev-demo-target', { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        throw new Error(
          res.status === 404
            ? 'Demo table unavailable (ensure backend runs with dev profile).'
            : `Unable to open demo table (HTTP ${res.status}).`,
        );
      }
      const data = (await res.json()) as { qrToken?: string };
      if (!data?.qrToken) throw new Error('Server did not return a valid table token.');
      navigate(`/qr/t/${encodeURIComponent(data.qrToken)}`);
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Unable to reach backend demo table.');
    } finally {
      setDemoLoading(false);
    }
  }, [demoLoading, navigate]);

  return (
    <div className="pb-10">
      <CollapsibleHeader
        title="Table Dining"
        rightSlot={
          <HomeHeaderActions
            wsStatus="disconnected"
            isOnline
            onOpenSettings={onOpenSettings}
            showWsIndicator={false}
          />
        }
      />

      <div className="px-5 pt-4">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={GENTLE_SPRING}
          className="rounded-qr-card border border-qr-hairline bg-qr-surface p-6 text-center"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-qr-card border border-qr-hairline bg-qr-surface-2 text-qr-ink-primary">
            <QrCode className="h-6 w-6 stroke-[1.6]" />
          </div>

          <h2 className="mt-5 font-display text-22 font-semibold text-qr-ink-primary">
            Scan your table QR code
          </h2>

          <p className="mx-auto mt-2 max-w-[290px] text-14 leading-relaxed text-qr-ink-secondary">
            Point your camera at the QR code on your table to browse the menu, order together, and
            pay when you are ready.
          </p>

          <p className="mt-4 rounded-qr-control border border-qr-hairline bg-qr-surface-2 px-4 py-3 text-left text-13 leading-relaxed text-qr-ink-secondary">
            Already seated? Ask your server for a fresh QR code or the 6-character table join code.
          </p>

          <div className="mt-5 space-y-2.5">
            {import.meta.env.DEV && !mockMode && (
              <>
                <Button
                  fullWidth
                  loading={demoLoading}
                  leftIcon={<QrCode className="h-4 w-4" />}
                  onClick={() => void handleEnterDemoTable()}
                >
                  Enter Demo Table
                </Button>
                {demoError && (
                  <p role="alert" className="text-left text-12 font-medium text-qr-semantic-danger">
                    {demoError}
                  </p>
                )}
              </>
            )}
            {mockMode && <Button
              fullWidth
              leftIcon={<UtensilsCrossed className="h-4 w-4" />}
              onClick={() => {
                triggerHaptic(8);
                useSessionStore.getState().enterBrowseMode();
              }}
            >
              Continue Without Scanning QR
            </Button>}
            {mockMode && (
              <>
                <Button
                  variant="secondary"
                  fullWidth
                  leftIcon={<QrCode className="h-4 w-4" />}
                  onClick={() => navigate('/qr/t/table-12')}
                >
                  Open Table 12 (Demo Menu)
                </Button>
                <Button
                  variant="secondary"
                  fullWidth
                  leftIcon={<QrCode className="h-4 w-4" />}
                  onClick={() => navigate('/qr/t/join-demo')}
                >
                  Test 6-Digit Join Code
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              fullWidth
              leftIcon={<Settings2 className="h-4 w-4" />}
              onClick={onOpenSettings}
            >
              Appearance &amp; Preferences
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function SessionCheckingSkeleton({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <div className="space-y-5 pb-10">
      <CollapsibleHeader
        title="Opening Table"
        rightSlot={
          <HomeHeaderActions
            wsStatus="connecting"
            isOnline
            onOpenSettings={onOpenSettings}
            showWsIndicator={false}
          />
        }
      />
      <div className="space-y-5 px-5">
        <Skeleton className="h-12 w-full" rounded="control" />
        <div className="grid grid-cols-4 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <Skeleton className="h-12 w-12" rounded="card" />
              <Skeleton className="h-3 w-12" />
            </div>
          ))}
        </div>
        <div className="flex gap-3 overflow-hidden">
          {[0, 1].map((i) => (
            <div key={i} className="w-[164px] shrink-0 space-y-2">
              <Skeleton className="aspect-[4/3] w-full" rounded="card" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();

  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const browseOnly = useSessionStore((s) => s.browseOnly);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const branding = useSessionStore((s) => s.branding);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const applyEntryData = useSessionStore((s) => s.applyEntryData);
  const resetForTableChange = useSessionStore((s) => s.resetForTableChange);

  const localCart = useCartStore((s) => s.localCart);

  const wsStatus = useUiStore((s) => s.wsStatus);
  const isOnline = useUiStore((s) => s.isOnline);
  const openSheet = useUiStore((s) => s.openSheet);
  const openCallWaiter = useUiStore((s) => s.openCallWaiter);

  const hasToken = Boolean(token);
  const hasActiveSession = Boolean(token && sessionId);

  // If token exists, validate/refresh session info once when missing sessionId, or keep synced
  const sessionQuery = useQuery({
    queryKey: ['session'],
    queryFn: ({ signal }) => getSessionInfo(signal),
    enabled: hasToken,
    retry: hasActiveSession ? 1 : false,
  });

  useEffect(() => {
    const info = sessionQuery.data;
    if (!info || !token) return;
    if (info.status === 'CLOSED') {
      resetForTableChange();
      return;
    }
    applyEntryData(info, token);
  }, [sessionQuery.data, token, applyEntryData, resetForTableChange]);

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: ({ signal }) => getOrders(signal),
    enabled: hasActiveSession,
  });

  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: ({ signal }) => getCart(signal),
    enabled: hasActiveSession,
  });

  const suggestionsQuery = useQuery({
    queryKey: ['menu-suggestions', hasActiveSession ? 'session' : 'public'],
    queryFn: async ({ signal }) => {
      if (hasActiveSession) {
        return getMenuSuggestions(signal);
      }
      const menu = await getSessionMenu(signal);
      return menu.categories
        .flatMap((c) => c.items)
        .filter((i) => i.featured && i.available && !i.soldOut);
    },
    enabled: hasActiveSession || browseOnly,
    retry: false,
  });

  const handleRefresh = useCallback(async () => {
    await Promise.all([
      queryClient.refetchQueries({ queryKey: ['session'] }),
      queryClient.refetchQueries({ queryKey: ['orders'] }),
      queryClient.refetchQueries({ queryKey: ['cart'] }),
      queryClient.refetchQueries({ queryKey: ['menu-suggestions'] }),
    ]);
  }, [queryClient]);

  const pull = usePullToRefresh({
    onRefresh: handleRefresh,
    disabled: !hasActiveSession,
  });

  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);
  const activeOrders = useMemo(() => orders.filter((o) => o.status !== 'SERVED'), [orders]);
  const featuredActiveBatch = useMemo(() => selectFeaturedActiveBatch(orders), [orders]);

  const cartCount = useMemo(() => {
    const activeCart = hasActiveSession ? cartQuery.data : localCart;
    if (!activeCart) return 0;
    if (typeof activeCart.itemCount === 'number') return activeCart.itemCount;
    return activeCart.items.reduce((sum, item) => sum + item.quantity, 0);
  }, [hasActiveSession, cartQuery.data, localCart]);

  // No session yet: check if token validation is in flight, otherwise show scan QR welcome unless browseOnly
  if (!hasActiveSession && !browseOnly) {
    if (hasToken && sessionQuery.isPending) {
      return <SessionCheckingSkeleton onOpenSettings={() => openSheet('settings')} />;
    }
    return <NoSessionWelcome onOpenSettings={() => openSheet('settings')} />;
  }

  const tablePillText = hasActiveSession ? formatTablePill(tableLabel) : 'Browse Mode';
  const featuredBatchItemCount = featuredActiveBatch
    ? featuredActiveBatch.items.reduce((sum, item) => sum + item.quantity, 0)
    : 0;

  return (
    <div {...pull.handlers} className="pb-20">
      {/* Pull-to-refresh indicator */}
      {(pull.pullDistance > 0 || pull.isRefreshing) && (
        <div
          style={{ height: pull.isRefreshing ? 44 : Math.min(52, pull.pullDistance) }}
          className="flex items-center justify-center overflow-hidden transition-[height] duration-150"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-qr-hairline bg-qr-surface px-3 py-1 text-12 font-medium text-qr-ink-secondary shadow-sm">
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5 text-qr-accent-ink',
                pull.isRefreshing && 'animate-spin motion-reduce:animate-none',
                pull.isReadyToRelease && !pull.isRefreshing && 'rotate-180 transition-transform',
              )}
            />
            <span>
              {pull.isRefreshing
                ? 'Refreshing table...'
                : pull.isReadyToRelease
                  ? 'Release to refresh'
                  : 'Pull to refresh'}
            </span>
          </span>
        </div>
      )}

      <CollapsibleHeader
        title={branding.name}
        leftSlot={
          <span className="inline-flex items-center rounded-full border border-qr-hairline bg-qr-surface-2 px-2.5 py-1 text-12 font-medium text-qr-ink-primary">
            {tablePillText}
          </span>
        }
        rightSlot={
          <HomeHeaderActions
            wsStatus={wsStatus}
            isOnline={isOnline}
            onOpenSettings={() => openSheet('settings')}
          />
        }
      />

      <div className="space-y-6 pt-1">
        {/* Tap-to-search bar (classic food-first anchor) */}
        <div className="space-y-3 px-5">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              navigate('/qr/search');
            }}
            className="flex h-12 w-full items-center gap-3 rounded-qr-control border border-qr-hairline bg-qr-surface px-3.5 text-left shadow-sm transition-colors hover:border-qr-hairline-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qr-accent"
          >
            <Search className="h-[18px] w-[18px] shrink-0 text-qr-ink-muted" strokeWidth={1.75} />
            <span className="truncate text-14 text-qr-ink-muted">Search dishes, cuisines...</span>
          </button>

          {/* Quiet compact table status & share/connect strip */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              {branding.logoUrl && (
                <ImageWithPlaceholder
                  src={branding.logoUrl}
                  alt={branding.name}
                  aspectRatio="square"
                  className="h-6 w-6 shrink-0 rounded-full border border-qr-hairline"
                  priority
                />
              )}
              <StatusBadge
                status={hasActiveSession ? (sessionStatus ?? 'BROWSING') : 'BROWSING'}
              />
              <span className="truncate text-12 text-qr-ink-secondary">
                {!hasActiveSession
                  ? 'Connect table to order'
                  : sessionStatus === 'PAYMENT_PENDING'
                    ? 'Ready to settle'
                    : 'Shared table session'}
              </span>
            </div>

            {hasActiveSession ? (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  openSheet('join-code');
                }}
                aria-label="Share table code"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-qr-hairline bg-qr-surface px-3 text-12 font-medium text-qr-ink-primary transition-colors hover:bg-qr-surface-2"
              >
                <Share2 className="h-3.5 w-3.5 text-qr-accent-ink" aria-hidden="true" />
                <span>Code</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  openSheet('table-connect');
                }}
                aria-label="Connect to table"
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-qr-accent px-3 text-12 font-medium text-qr-accent-contrast transition-opacity hover:opacity-95"
              >
                <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Connect</span>
              </button>
            )}
          </div>
        </div>

        {/* Clean compact quick actions */}
        <div className="px-5">
          <QuickActionsGrid
            cartCount={cartCount}
            orders={orders}
            sessionStatus={sessionStatus}
            onOpenCallWaiter={() => openCallWaiter()}
          />
        </div>

        {/* Active order card (crisp surface with left accent bar, no gradient wash) */}
        {featuredActiveBatch && (
          <section aria-label="Active order status" className="px-5">
            <motion.button
              type="button"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
              transition={SNAPPY_SPRING}
              onClick={() => {
                triggerHaptic(6);
                navigate('/qr/orders');
              }}
              className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-qr-card border border-qr-hairline border-l-[3px] border-l-accent bg-qr-surface px-4 py-3 text-left transition-colors hover:bg-qr-surface-2/60"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-12 font-medium text-qr-ink-secondary">Active order</span>
                  <StatusBadge status={featuredActiveBatch.status} />
                </div>
                <p className="text-15 font-semibold tabular-nums text-qr-ink-primary">
                  Batch #{featuredActiveBatch.batchNumber ?? 1}
                  <span className="font-normal text-qr-ink-secondary">
                    {' '}
                    · {featuredBatchItemCount} {featuredBatchItemCount === 1 ? 'item' : 'items'}
                  </span>
                  {activeOrders.length > 1 && (
                    <span className="text-12 font-medium text-qr-accent-ink">
                      {' '}
                      (+{activeOrders.length - 1} more)
                    </span>
                  )}
                </p>
              </div>

              <ChevronRight className="h-4 w-4 shrink-0 text-qr-ink-muted" strokeWidth={1.75} />
            </motion.button>
          </section>
        )}

        {/* Recommended food carousel (gracefully hidden if empty/error) */}
        <SuggestionsCarousel
          items={suggestionsQuery.data}
          isLoading={suggestionsQuery.isPending}
          isError={suggestionsQuery.isError}
          branding={branding}
        />
      </div>
    </div>
  );
}

export default HomePage;
