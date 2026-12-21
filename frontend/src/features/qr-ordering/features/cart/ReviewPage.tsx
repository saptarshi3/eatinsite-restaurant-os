import { useEffect, useMemo, useRef, useState } from 'react';
import * as Checkbox from '@radix-ui/react-checkbox';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, ChefHat, ShoppingBag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isApiError } from '@/features/qr-ordering/api/client';
import { getCart, placeOrder, quoteOrder } from '@/features/qr-ordering/api/endpoints';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { ListRowSkeleton, ReceiptSkeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import { QuoteBreakdownPanel, ReadOnlySessionBanner } from '@/features/qr-ordering/features/cart/CartPrimitives';
import { SlideToConfirm } from '@/features/qr-ordering/features/cart/SlideToConfirm';
import { PriceChangeNotice } from './PriceChangeNotice';
import {
  CART_QUERY_KEY,
  getQuoteSignature,
  hasCartItemPriceChanged,
  isCartItemUnavailable,
  isSessionReadOnly,
  isUnavailabilityWarning,
  mergeUniqueWarnings,
  ORDERS_QUERY_KEY,
  SESSION_QUERY_KEY,
  useFormatMoney,
} from '@/features/qr-ordering/features/cart/cartUtils';
import { cn } from '@/features/qr-ordering/lib/cn';
import { isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { GENTLE_SPRING } from '@/features/qr-ordering/lib/motion';
import { useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { OrderBatch } from '@/features/qr-ordering/types/api';

const CONFIRMATION_REDIRECT_MS = 1000;

export function ReviewPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();
  const formatMoney = useFormatMoney();

  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const pendingSubmission=useCartStore(s=>s.pendingSubmission);

  const wsStatus = useUiStore((s) => s.wsStatus);
  const addToast = useUiStore((s) => s.addToast);

  const hasSession = Boolean(token && sessionId);
  const readOnly = isSessionReadOnly(sessionStatus);

  const [kitchenNote, setKitchenNote] = useState('');
  const [warningsAcknowledged, setWarningsAcknowledged] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedBatch, setConfirmedBatch] = useState<OrderBatch | null>(null);

  const inFlightRef = useRef(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const cartQuery = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: ({ signal }) => getCart(signal),
    enabled: hasSession && !confirmedBatch,
    refetchInterval: wsStatus === 'polling' && !confirmedBatch ? 8000 : false,
  });

  const cart = cartQuery.data;
  const items = useMemo(() => cart?.items ?? [], [cart?.items]);
  const quoteSignature = useMemo(() => getQuoteSignature(items), [items]);

  const quoteQuery = useQuery({
    queryKey: ['order-quote', quoteSignature],
    queryFn: () => quoteOrder(),
    enabled: hasSession && items.length > 0 && !confirmedBatch,
  });

  const allWarnings = useMemo(
    () => mergeUniqueWarnings(cart?.warnings, quoteQuery.data?.warnings),
    [cart?.warnings, quoteQuery.data?.warnings],
  );

  const hasUnavailableItems = useMemo(
    () => items.some(isCartItemUnavailable) || allWarnings.some((w) => isUnavailabilityWarning(w)),
    [items, allWarnings],
  );

  const hasPriceOrAdvisoryWarnings = useMemo(
    () =>
      items.some(hasCartItemPriceChanged) || allWarnings.some((w) => !isUnavailabilityWarning(w)),
    [items, allWarnings],
  );

  // Reset acknowledgement when warnings signature changes
  const warningSignature = useMemo(
    () =>
      `${hasUnavailableItems}|${allWarnings.map((w) => `${w.code}:${w.message}`).join('|')}|${items
        .filter(hasCartItemPriceChanged)
        .map((i) => `${i.id}:${i.unitPrice}`)
        .join('|')}`,
    [hasUnavailableItems, allWarnings, items],
  );

  useEffect(() => {
    setWarningsAcknowledged(false);
  }, [warningSignature]);

  const placeOrderMutation = useMutation({
    mutationFn: async () => {
      const idempotencyKey = useCartStore.getState().ensureIdempotencyKey();
      const trimmed = kitchenNote.trim();
      return placeOrder({ notes: trimmed ? trimmed : undefined,items:quoteQuery.data?.requestItems }, idempotencyKey);
    },
    onSuccess: async (batch) => {
      // Rotate key ONLY after server confirms order creation
      useCartStore.getState().rotateIdempotencyKey();
      setSubmitError(null);
      setConfirmedBatch(batch);
      triggerHaptic([10, 40, 15]);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: CART_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ORDERS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY }),
      ]);

      redirectTimerRef.current = window.setTimeout(() => {
        navigate('/qr/orders', {
          replace: true,
          state: { highlightBatchId: batch.id },
        });
      }, CONFIRMATION_REDIRECT_MS);
    },
    onError: (error) => {
      // Keep the exact same idempotencyKey in cartStore so retries remain safe
      inFlightRef.current = false;
      const message = isApiError(error)
        ? error.model.message
        : 'Unable to send your order right now. Please try again.';
      setSubmitError(message);
      addToast({
        title: 'Order not sent',
        description: message,
        variant: 'danger',
      });
    },
  });

  const handleConfirmOrder = () => {
    if (
      inFlightRef.current ||
      placeOrderMutation.isPending ||
      confirmedBatch ||
      (readOnly && !pendingSubmission) ||
      items.length === 0 ||
      (hasUnavailableItems && !pendingSubmission) ||
      (!pendingSubmission && (!quoteQuery.data || quoteQuery.isError || quoteQuery.isFetching)) ||
      (hasPriceOrAdvisoryWarnings && !warningsAcknowledged && !pendingSubmission)
    ) {
      return;
    }

    inFlightRef.current = true;
    setSubmitError(null);
    placeOrderMutation.mutate();
  };

  if (confirmedBatch) {
    return (
      <div className="flex min-h-[80dvh] flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
          transition={GENTLE_SPRING}
          className="flex w-full max-w-[340px] flex-col items-center rounded-qr-card border border-qr-hairline bg-qr-surface px-6 py-10 shadow-qr-elevated"
        >
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-semantic-success-soft text-qr-semantic-success">
            <svg viewBox="0 0 32 32" className="h-8 w-8" fill="none" aria-hidden="true">
              <motion.path
                d="M7 16.5L13.5 22.5L25 10.5"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={28}
                initial={prefersReducedMotion ? { strokeDashoffset: 0 } : { strokeDashoffset: 28 }}
                animate={{ strokeDashoffset: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
          </div>
          <h1 className="font-display text-24 font-semibold text-qr-ink-primary">Sent to the kitchen</h1>
          <p className="mt-2 text-15 text-qr-ink-secondary">
            {confirmedBatch.batchNumber != null
              ? `Batch #${confirmedBatch.batchNumber} has been received.`
              : 'Your table order has been received.'}
          </p>
          <Button
            size="sm"
            variant="secondary"
            className="mt-6"
            onClick={() => {
              if (redirectTimerRef.current !== null) {
                window.clearTimeout(redirectTimerRef.current);
              }
              navigate('/qr/orders', {
                replace: true,
                state: { highlightBatchId: confirmedBatch.id },
              });
            }}
          >
            Track live order
          </Button>
        </motion.div>
      </div>
    );
  }

  const isSubmitting = placeOrderMutation.isPending;
  const isQuoteLoadingInitial = items.length > 0 && quoteQuery.isLoading && !quoteQuery.data;
  const canSubmit =
    items.length > 0 &&
    (!readOnly || Boolean(pendingSubmission)) &&
    !isSubmitting &&
    (!isQuoteLoadingInitial || Boolean(pendingSubmission)) &&
    (Boolean(pendingSubmission) || (Boolean(quoteQuery.data) && !quoteQuery.isError && !quoteQuery.isFetching)) &&
    (!hasUnavailableItems || Boolean(pendingSubmission)) &&
    (!hasPriceOrAdvisoryWarnings || warningsAcknowledged || Boolean(pendingSubmission));

  return (
    <div className="pb-10">
      <CollapsibleHeader
        title="Review Order"
        eyebrow={tableLabel ?? undefined}
        subtitle={
          items.length > 0 ? 'Confirm your dishes before they go to the kitchen' : undefined
        }
        showBack
      />

      <div className="space-y-4 px-5 pt-2">
        {pendingSubmission && <p role="status" className="rounded border p-3">The previous submission awaits confirmation. Retry the original request below; editing is paused to prevent duplicate orders.</p>}
        {readOnly && <ReadOnlySessionBanner status={sessionStatus} />}

        {hasSession && cartQuery.isLoading ? (
          <div className="space-y-3" aria-label="Loading order review">
            <ListRowSkeleton />
            <ListRowSkeleton />
            <ReceiptSkeleton />
          </div>
        ) : hasSession && cartQuery.isError && !cart ? (
          <ErrorState
            title="Could not load order review"
            message="We had trouble loading your cart. Please retry."
            onRetry={() => void cartQuery.refetch()}
            retrying={cartQuery.isFetching}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="Nothing to review"
            description="Add dishes to your cart before sending an order to the kitchen."
            actionLabel="Browse Menu"
            onAction={() => navigate('/qr/menu')}
          />
        ) : (
          <>
            {/* Blocking Warnings Panel (Unavailable items or Price changes / notices) */}
            {(hasUnavailableItems || hasPriceOrAdvisoryWarnings) && (
              <section
                role="alert"
                aria-label="Order warnings"
                className={cn(
                  'space-y-3 rounded-qr-card border p-4',
                  hasUnavailableItems
                    ? 'border-semantic-danger/35 bg-semantic-danger-soft/55'
                    : 'border-semantic-warning/35 bg-semantic-warning-soft/55',
                )}
              >
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    className={cn(
                      'mt-0.5 h-5 w-5 shrink-0',
                      hasUnavailableItems ? 'text-qr-semantic-danger' : 'text-qr-semantic-warning',
                    )}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h2 className="font-display text-15 font-semibold text-qr-ink-primary">
                      {hasUnavailableItems
                        ? 'Action needed before ordering'
                        : 'Please review updates'}
                    </h2>
                    <ul className="space-y-1 text-13 text-qr-ink-primary">
                      {items.filter(isCartItemUnavailable).map((item) => (
                        <li key={`unavail-${item.id}`}>
                          &bull; <span className="font-medium">{item.name}</span> is currently
                          unavailable.
                        </li>
                      ))}
                      {items
                        .filter(
                          (item) => !isCartItemUnavailable(item) && hasCartItemPriceChanged(item),
                        )
                        .map((item) => (
                          <li key={`price-${item.id}`}>
                            &bull; <span className="font-medium">{item.name}</span> updated from{' '}
                            <span className="tabular-nums line-through opacity-70">
                              {formatMoney(item.originalPrice!)}
                            </span>{' '}
                            to{' '}
                            <span className="tabular-nums font-semibold">
                              {formatMoney(item.unitPrice)}
                            </span>
                            .
                          </li>
                        ))}
                      {allWarnings.map((warning, idx) => (
                        <li key={`warn-${warning.code}-${idx}`}>&bull; {warning.message}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {hasUnavailableItems ? (
                  <Button size="sm" variant="danger" fullWidth onClick={() => navigate('/qr/cart')}>
                    Return to cart to fix unavailable dishes
                  </Button>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    <label className="flex cursor-pointer items-start gap-2.5 rounded-qr-control bg-qr-surface/80 p-3">
                      <Checkbox.Root
                        checked={warningsAcknowledged}
                        disabled={isSubmitting || readOnly}
                        onCheckedChange={(checked) => setWarningsAcknowledged(checked === true)}
                        className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border border-qr-hairline-strong bg-qr-surface text-qr-accent-contrast data-[state=checked]:border-qr-accent data-[state=checked]:bg-qr-accent"
                      >
                        <Checkbox.Indicator>
                          <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                        </Checkbox.Indicator>
                      </Checkbox.Root>
                      <span className="text-13 font-medium leading-snug text-qr-ink-primary">
                        I acknowledge these updates and want to place the order
                      </span>
                    </label>

                    <Button
                      size="sm"
                      variant="ghost"
                      fullWidth
                      disabled={isSubmitting}
                      onClick={() => navigate('/qr/cart')}
                    >
                      Back to cart
                    </Button>
                  </div>
                )}
              </section>
            )}

            {/* Order Items Summary */}
            <section
              aria-label="Dishes in this order"
              className="rounded-qr-card border border-qr-hairline bg-qr-surface p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-15 font-semibold text-qr-ink-primary">
                  Dishes ({cart?.itemCount ?? 0})
                </h2>
                {!readOnly && (
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => navigate('/qr/cart')}
                    className="-mr-2 min-h-[44px] px-2 text-13 font-medium text-qr-accent-ink hover:underline disabled:opacity-45"
                  >
                    Edit cart
                  </button>
                )}
              </div>

              <ul className="divide-y divide-qr-hairline">
                {items.map((item) => {
                  const unavailable = isCartItemUnavailable(item);
                  return (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-6 min-w-[26px] shrink-0 items-center justify-center rounded-[7px] bg-qr-surface-2 px-1.5 tabular-nums text-12 font-medium text-qr-ink-primary">
                              {item.quantity}x
                            </span>
                            {item.dietary && <VegNonVegMark dietary={item.dietary} size="sm" />}
                            <span
                              className={cn(
                                'truncate text-14 font-medium',
                                unavailable ? 'text-qr-ink-muted line-through' : 'text-qr-ink-primary',
                              )}
                            >
                              {item.name}
                            </span>
                          </div>

                          {item.selectedModifiers && item.selectedModifiers.length > 0 && (
                            <p className="mt-1 pl-8 text-12 text-qr-ink-muted">
                              {item.selectedModifiers.map((m) => m.optionName).join(', ')}
                            </p>
                          )}

                          {item.notes && (
                            <p className="mt-1 pl-8 text-12 italic text-qr-ink-secondary">
                              Note: &ldquo;{item.notes}&rdquo;
                            </p>
                          )}
                        </div>

                        <span className="shrink-0 tabular-nums text-14 font-medium text-qr-ink-primary">
                          {formatMoney(item.lineTotal)}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Optional Kitchen Note */}
            {isMockModeEnabled() && <section className="rounded-qr-card border border-qr-hairline bg-qr-surface p-4">
              <label
                htmlFor="kitchen-order-note"
                className="mb-2 flex items-center justify-between text-15 font-semibold text-qr-ink-primary"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ChefHat className="h-4 w-4 text-qr-ink-secondary" aria-hidden="true" />
                  <span>Kitchen note (optional)</span>
                </span>
                <span className="tabular-nums text-12 font-normal text-qr-ink-muted">
                  {kitchenNote.length}/300
                </span>
              </label>
              <textarea
                id="kitchen-order-note"
                rows={2}
                maxLength={300}
                disabled={readOnly || isSubmitting}
                value={kitchenNote}
                onChange={(e) => setKitchenNote(e.target.value)}
                placeholder="Allergies, plating preferences, or timing requests..."
                className="w-full resize-none rounded-qr-control border border-qr-hairline bg-qr-surface-2 px-3 py-2.5 text-[16px] text-qr-ink-primary placeholder:text-qr-ink-muted focus:border-qr-accent focus:outline-none disabled:opacity-55"
              />
            </section>}

            {/* Quote Breakdown with Prep Time */}
            <PriceChangeNotice error={quoteQuery.error} />
            <QuoteBreakdownPanel
              quote={quoteQuery.data}
              fallbackSubtotal={cart?.subtotal ?? 0}
              isRecalculating={quoteQuery.isFetching || quoteQuery.isLoading}
              isError={quoteQuery.isError}
              onRetry={() => void quoteQuery.refetch()}
              showPrepTime
              title="Order estimate · final bill may include adjustments"
            />

            {/* Error Alert on failed order submission */}
            {submitError && (
              <div
                role="alert"
                className="rounded-qr-card border border-semantic-danger/30 bg-semantic-danger-soft/55 px-4 py-3 text-13 text-qr-ink-primary"
              >
                <p className="font-semibold text-qr-semantic-danger">Could not place order</p>
                <p className="mt-0.5 text-qr-ink-secondary">
                  {submitError} Your order reference is preserved so retrying will not duplicate
                  your dishes.
                </p>
              </div>
            )}

            {/* Confirmation Controls: Slide-to-confirm + Accessible Place order fallback */}
            <section aria-label="Confirm order" className="space-y-3 pt-1">
              <SlideToConfirm
                onConfirm={handleConfirmOrder}
                disabled={!canSubmit}
                loading={isSubmitting}
                label={
                  quoteQuery.data
                    ? `Slide to send · ${formatMoney(quoteQuery.data.total)}`
                    : 'Slide to send to kitchen'
                }
              />

              <Button
                type="button"
                size="lg"
                variant={prefersReducedMotion ? 'primary' : 'outline'}
                fullWidth
                loading={isSubmitting}
                disabled={!canSubmit}
                onClick={handleConfirmOrder}
              >
                Place order
              </Button>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default ReviewPage;
