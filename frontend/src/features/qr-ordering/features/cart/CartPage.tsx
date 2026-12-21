import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  QrCode,
  RefreshCw,
  ShoppingBag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  addCartItem,
  clearCart,
  deleteCartItem,
  getCart,
  quoteOrder,
  updateCartItem,
} from '@/features/qr-ordering/api/endpoints';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { Sheet } from '@/features/qr-ordering/components/ui/Sheet';
import { ListRowSkeleton, ReceiptSkeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { CartItemRow } from '@/features/qr-ordering/features/cart/CartItemRow';
import { PriceChangeNotice } from './PriceChangeNotice';
import { QuoteBreakdownPanel, ReadOnlySessionBanner } from '@/features/qr-ordering/features/cart/CartPrimitives';
import {
  CART_QUERY_KEY,
  getQuoteSignature,
  hasBlockingCartIssues,
  isCartItemUnavailable,
  isSessionReadOnly,
  isUnavailabilityWarning,
  useFormatMoney,
} from '@/features/qr-ordering/features/cart/cartUtils';
import { usePullToRefresh } from '@/features/qr-ordering/hooks/usePullToRefresh';
import { GENTLE_SPRING, SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';
import { applyOptimisticCartQuantity, useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { CartItem, CartResponse } from '@/features/qr-ordering/types/api';

const QUOTE_DEBOUNCE_MS = 300;

export function CartPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const formatMoney = useFormatMoney();

  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const tableLabel = useSessionStore((s) => s.tableLabel);

  const wsStatus = useUiStore((s) => s.wsStatus);
  const addToast = useUiStore((s) => s.addToast);
  const openSheet = useUiStore((s) => s.openSheet);

  const localCart = useCartStore((s) => s.localCart);
  const externalUpdateNotice = useCartStore((s) => s.externalUpdateNotice);
  const clearExternalUpdate = useCartStore((s) => s.clearExternalUpdate);

  const hasSession = Boolean(token && sessionId);
  const readOnly = hasSession && isSessionReadOnly(sessionStatus);

  const [acknowledgedKeys, setAcknowledgedKeys] = useState<Set<string>>(() => new Set());
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const cartQuery = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: ({ signal }) => getCart(signal),
    enabled: hasSession,
    refetchInterval: wsStatus === 'polling' ? 8000 : false,
  });

  const cart = hasSession ? cartQuery.data : localCart;
  const items = useMemo(() => cart?.items ?? [], [cart?.items]);

  const quoteSignature = useMemo(() => getQuoteSignature(items), [items]);
  const [debouncedSignature, setDebouncedSignature] = useState(quoteSignature);

  useEffect(() => {
    if (items.length === 0) {
      setDebouncedSignature('');
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setDebouncedSignature(quoteSignature);
    }, QUOTE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [quoteSignature, items.length]);

  const isDebouncingQuote = items.length > 0 && quoteSignature !== debouncedSignature;

  const quoteQuery = useQuery({
    queryKey: ['order-quote', debouncedSignature],
    queryFn: () => quoteOrder(),
    enabled: hasSession && items.length > 0 && debouncedSignature.length > 0,
  });

  const handleRefresh = useCallback(async () => {
    if (!hasSession) return;
    await cartQuery.refetch();
    if (items.length > 0) {
      await quoteQuery.refetch();
    }
  }, [hasSession, cartQuery, quoteQuery, items.length]);

  const { pullDistance, isRefreshing, handlers } = usePullToRefresh({
    onRefresh: handleRefresh,
    disabled: !hasSession,
  });

  const updateQuantityMutation = useMutation({
    mutationFn: async ({
      cartItemId,
      quantity,
      notes,
    }: {
      cartItemId: string;
      quantity: number;
      notes?: string;
    }) => {
      if (!hasSession) {
        return useCartStore.getState().updateLocalCartItem(cartItemId, { quantity, notes });
      }
      return updateCartItem(cartItemId, { quantity, notes });
    },
    onMutate: async ({ cartItemId, quantity }) => {
      if (!hasSession) return { previousCart: undefined };
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previousCart = queryClient.getQueryData<CartResponse>(CART_QUERY_KEY);
      queryClient.setQueryData<CartResponse | undefined>(CART_QUERY_KEY, (old) =>
        applyOptimisticCartQuantity(old, cartItemId, quantity),
      );
      return { previousCart };
    },
    onError: (_error, _vars, context) => {
      if (context?.previousCart) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previousCart);
      }
      addToast({
        title: 'Could not update quantity',
        description: 'Please check your connection and try again.',
        variant: 'danger',
      });
    },
    onSuccess: (updatedCart) => {
      if (hasSession) {
        queryClient.setQueryData(CART_QUERY_KEY, updatedCart);
      }
    },
  });

  const updateNotesMutation = useMutation({
    mutationFn: async ({
      cartItemId,
      quantity,
      notes,
    }: {
      cartItemId: string;
      quantity: number;
      notes: string;
    }) => {
      if (!hasSession) {
        return useCartStore.getState().updateLocalCartItem(cartItemId, { quantity, notes });
      }
      return updateCartItem(cartItemId, { quantity, notes });
    },
    onSuccess: (updatedCart) => {
      if (hasSession) {
        queryClient.setQueryData(CART_QUERY_KEY, updatedCart);
      }
    },
    onError: () => {
      addToast({
        title: 'Could not save dish note',
        variant: 'danger',
      });
    },
  });

  const restoreItemMutation = useMutation({
    mutationFn: addCartItem,
    onSuccess: (updatedCart) => {
      queryClient.setQueryData(CART_QUERY_KEY, updatedCart);
    },
    onError: () => {
      addToast({
        title: 'Could not restore item',
        variant: 'danger',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ item }: { item: CartItem }) => {
      if (!hasSession) {
        return useCartStore.getState().removeLocalCartItem(item.id);
      }
      return deleteCartItem(item.id);
    },
    onMutate: async ({ item }) => {
      if (!hasSession) {
        return { previousCart: useCartStore.getState().localCart };
      }
      await queryClient.cancelQueries({ queryKey: CART_QUERY_KEY });
      const previousCart = queryClient.getQueryData<CartResponse>(CART_QUERY_KEY);
      queryClient.setQueryData<CartResponse | undefined>(CART_QUERY_KEY, (old) =>
        applyOptimisticCartQuantity(old, item.id, 0),
      );
      return { previousCart };
    },
    onError: (_error, _vars, context) => {
      if (hasSession && context?.previousCart) {
        queryClient.setQueryData(CART_QUERY_KEY, context.previousCart);
      }
      addToast({
        title: 'Could not remove item',
        variant: 'danger',
      });
    },
    onSuccess: (updatedCart, { item }, context) => {
      if (hasSession) {
        queryClient.setQueryData(CART_QUERY_KEY, updatedCart);
      }

      const canUndo = !isCartItemUnavailable(item);
      addToast({
        title: `Removed ${item.name}`,
        ...(canUndo
          ? {
              actionLabel: 'Undo',
              onAction: () => {
                if (!hasSession) {
                  if (context?.previousCart) {
                    useCartStore.getState().setLocalCart(context.previousCart);
                  }
                  return;
                }
                if (isSessionReadOnly(useSessionStore.getState().sessionStatus)) return;
                restoreItemMutation.mutate({
                  menuItemId: item.menuItemId,
                  quantity: item.quantity,
                  notes: item.notes ?? undefined,
                  selectedModifiers: item.selectedModifiers,
                });
              },
            }
          : {}),
      });
    },
  });

  const clearCartMutation = useMutation({
    mutationFn: async () => {
      if (!hasSession) {
        useCartStore.getState().clearLocalCart();
        return;
      }
      await clearCart();
    },
    onSuccess: () => {
      setClearConfirmOpen(false);
      if (hasSession) {
        void queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY });
      }
      addToast({ title: 'Cart cleared', variant: 'default' });
    },
    onError: () => {
      addToast({ title: 'Could not clear cart', variant: 'danger' });
    },
  });

  const handleAcknowledgeWarning = useCallback(
    async (item: CartItem) => {
      setAcknowledgedKeys((prev) => {
        const next = new Set(prev);
        next.add(`${item.id}:${item.unitPrice}`);
        return next;
      });
      await handleRefresh();
    },
    [handleRefresh],
  );

  const unattributedWarnings = useMemo(() => {
    const warnings = cart?.warnings ?? [];
    const itemIds = new Set(items.flatMap((i) => [i.id, i.menuItemId]));
    return warnings.filter((w) => !w.itemId || !itemIds.has(w.itemId));
  }, [cart?.warnings, items]);

  const blockingIssuesExist = hasBlockingCartIssues(cart);
  const canProceedToReview = items.length > 0 && !readOnly && !blockingIssuesExist;

  const isQuoteRecalculating =
    items.length > 0 && (isDebouncingQuote || quoteQuery.isFetching || quoteQuery.isLoading);
  const estimatedTotal = quoteQuery.data?.total ?? cart?.subtotal ?? 0;

  return (
    <div className="pb-28" {...handlers}>
      <CollapsibleHeader
        title="Table Cart"
        eyebrow={hasSession ? (tableLabel ?? undefined) : 'Browse Mode'}
        subtitle={
          items.length > 0
            ? `${cart?.itemCount ?? 0} ${(cart?.itemCount ?? 0) === 1 ? 'dish' : 'dishes'} selected`
            : undefined
        }
        showBack
        rightSlot={
          items.length > 0 && !readOnly ? (
            <button
              type="button"
              onClick={() => setClearConfirmOpen(true)}
              aria-label="Clear cart"
              className="flex h-11 w-11 items-center justify-center rounded-full text-qr-ink-secondary transition-colors hover:bg-qr-surface-2 hover:text-qr-semantic-danger"
            >
              <Trash2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
            </button>
          ) : undefined
        }
      />

      {/* Pull-to-refresh indicator */}
      {(pullDistance > 0 || isRefreshing) && (
        <div
          aria-live="polite"
          style={{ height: Math.max(isRefreshing ? 40 : 0, pullDistance * 0.55) }}
          className="flex items-center justify-center overflow-hidden text-12 font-medium text-qr-ink-secondary"
        >
          <RefreshCw
            className={`mr-1.5 h-3.5 w-3.5 ${isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''}`}
            aria-hidden="true"
          />
          <span>{isRefreshing ? 'Refreshing cart...' : 'Release to refresh'}</span>
        </div>
      )}

      <div className="space-y-4 px-5 pt-2">
        {/* Read-only session banner */}
        {readOnly && <ReadOnlySessionBanner status={sessionStatus} />}

        {/* Browse-only notice */}
        {!hasSession && items.length > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-qr-card border border-qr-accent-soft-border bg-qr-accent-soft/65 p-3.5">
            <div className="min-w-0">
              <p className="text-13 font-semibold text-qr-ink-primary">Browse-only cart</p>
              <p className="text-12 text-qr-ink-secondary">
                Connect your table QR or join code to send this order.
              </p>
            </div>
            <Button
              size="sm"
              leftIcon={<QrCode className="h-3.5 w-3.5" />}
              onClick={() => openSheet('table-connect')}
            >
              Connect
            </Button>
          </div>
        )}

        {/* Co-diner external update notice */}
        <AnimatePresence>
          {externalUpdateNotice && (
            <motion.div
              key={externalUpdateNotice.timestamp}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={SNAPPY_SPRING}
              role="status"
              className="flex items-center justify-between gap-3 rounded-qr-card border border-qr-accent-soft-border bg-qr-accent-soft px-3.5 py-2.5 text-qr-ink-primary"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-qr-surface text-qr-accent-ink shadow-sm">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-13 font-semibold leading-tight">Updated from another device</p>
                  <p className="truncate text-12 text-qr-ink-secondary">
                    {externalUpdateNotice.message}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={clearExternalUpdate}
                aria-label="Dismiss update notice"
                className="-mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-qr-ink-secondary transition-colors hover:bg-qr-surface hover:text-qr-ink-primary"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading state */}
        {hasSession && cartQuery.isLoading ? (
          <div className="space-y-3" aria-label="Loading cart">
            <ListRowSkeleton />
            <ListRowSkeleton />
            <ListRowSkeleton />
            <ReceiptSkeleton />
          </div>
        ) : hasSession && cartQuery.isError && !cart ? (
          <ErrorState
            title="Could not load your cart"
            message="We had trouble reaching your table cart. Please try again."
            onRetry={() => void cartQuery.refetch()}
            retrying={cartQuery.isFetching}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="Your table cart is empty"
            description="Items added by anyone at your table appear here."
            actionLabel="Browse Menu"
            onAction={() => navigate('/qr/menu')}
          />
        ) : (
          <>
            {/* General cart-level warnings not tied to a single item */}
            {unattributedWarnings.length > 0 && (
              <div
                role="alert"
                className="space-y-1.5 rounded-qr-card border border-semantic-warning/30 bg-semantic-warning-soft/55 p-3.5"
              >
                {unattributedWarnings.map((warning, idx) => (
                  <div key={`${warning.code}-${idx}`} className="flex items-start gap-2">
                    <AlertTriangle
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        isUnavailabilityWarning(warning)
                          ? 'text-qr-semantic-danger'
                          : 'text-qr-semantic-warning'
                      }`}
                      aria-hidden="true"
                    />
                    <p className="text-13 leading-snug text-qr-ink-primary">{warning.message}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Cart Items — single card container with hairline dividers */}
            <section
              aria-label="Cart items"
              className="overflow-hidden rounded-qr-card border border-qr-hairline bg-qr-surface divide-y divide-qr-hairline"
            >
              <AnimatePresence initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                    transition={GENTLE_SPRING}
                  >
                    <CartItemRow
                      item={item}
                      cartWarnings={cart?.warnings}
                      readOnly={readOnly}
                      isBusy={deleteMutation.isPending || restoreItemMutation.isPending}
                      acknowledged={acknowledgedKeys.has(`${item.id}:${item.unitPrice}`)}
                      onQuantityChange={(target, nextQty) =>
                        updateQuantityMutation.mutate({
                          cartItemId: target.id,
                          quantity: nextQty,
                          notes: target.notes ?? undefined,
                        })
                      }
                      onSaveNotes={async (target, notes) => {
                        await updateNotesMutation.mutateAsync({
                          cartItemId: target.id,
                          quantity: target.quantity,
                          notes,
                        });
                      }}
                      onDelete={(target) => deleteMutation.mutate({ item: target })}
                      onAcknowledgeWarning={(target) => void handleAcknowledgeWarning(target)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </section>

            {/* Backend Quote Breakdown */}
            <QuoteBreakdownPanel
              quote={quoteQuery.data}
              fallbackSubtotal={cart?.subtotal ?? 0}
              isRecalculating={isQuoteRecalculating}
              isError={quoteQuery.isError}
              onRetry={() => void quoteQuery.refetch()}
              title="Order estimate · final bill may include adjustments"
            />
            <PriceChangeNotice error={quoteQuery.error} />

            {/* Blocking warning helper */}
            {blockingIssuesExist && (
              <p role="status" className="text-center text-12 font-medium text-qr-semantic-danger">
                Remove unavailable items above to continue to order review.
              </p>
            )}

            {/* Sticky Review Order CTA above BottomNav */}
            <div className="sticky bottom-[calc(84px+var(--safe-bottom))] z-30 pt-2">
              <div className="rounded-[20px] border border-qr-hairline bg-[var(--bg-glass-elevated)] p-2 shadow-qr-card backdrop-blur-xl">
                {hasSession ? (
                  <Button
                    size="lg"
                    fullWidth
                    disabled={!canProceedToReview}
                    onClick={() => navigate('/qr/review')}
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    <span className="tabular-nums">
                      {isQuoteRecalculating
                        ? 'Review order'
                        : `Review order · ${formatMoney(estimatedTotal)}`}
                    </span>
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    fullWidth
                    onClick={() => openSheet('table-connect')}
                    leftIcon={<QrCode className="h-4 w-4" />}
                  >
                    <span className="tabular-nums">
                      {`Connect table · ${formatMoney(estimatedTotal)}`}
                    </span>
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Clear Cart Confirmation Sheet */}
      <Sheet
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="Clear all items?"
        description="This removes every dish currently in your cart."
      >
        <div className="flex gap-2.5 pt-2">
          <Button
            variant="secondary"
            fullWidth
            disabled={clearCartMutation.isPending}
            onClick={() => setClearConfirmOpen(false)}
          >
            Keep items
          </Button>
          <Button
            variant="danger"
            fullWidth
            loading={clearCartMutation.isPending}
            onClick={() => clearCartMutation.mutate()}
          >
            Clear cart
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

export default CartPage;
