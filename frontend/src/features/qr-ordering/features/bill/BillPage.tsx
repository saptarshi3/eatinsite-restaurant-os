import { useCallback, useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BellRing,
  CheckCircle2,
  ExternalLink,
  Lock,
  Printer,
  Receipt,
  RefreshCw,
  Share2,
  Utensils,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { isApiError } from '@/features/qr-ordering/api/client';
import { getBill, getOrders, getSessionInfo, requestBill } from '@/features/qr-ordering/api/endpoints';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { ReceiptSkeleton, Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { isSafeHttpUrl } from '@/features/qr-ordering/features/bill/paymentAdapter';
import { PaymentMethodSheet } from '@/features/qr-ordering/features/bill/PaymentMethodSheet';
import { ReceiptCard } from '@/features/qr-ordering/features/bill/ReceiptCard';
import { usePullToRefresh } from '@/features/qr-ordering/hooks/usePullToRefresh';
import { cn } from '@/features/qr-ordering/lib/cn';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { BillResponse, OrderBatch } from '@/features/qr-ordering/types/api';

const FINALIZED_BILL_STATUSES = new Set([
  'FINALIZED',
  'PAYMENT_PENDING',
  'PAYMENT_REQUESTED',
  'PARTIALLY_PAID',
  'PAID',
  'SETTLED',
  'CLOSED',
]);

function isBillFinalized(bill: BillResponse | null | undefined): bill is BillResponse {
  if (!bill || bill.items.length === 0) return false;
  return FINALIZED_BILL_STATUSES.has(bill.status.trim().toUpperCase());
}

interface OrderSummaryItem {
  key: string;
  name: string;
  quantity: number;
  lineTotal: number;
}

function summarizeOrderBatches(orders: OrderBatch[]): {
  items: OrderSummaryItem[];
  totalItemCount: number;
  subtotal: number;
} {
  const map = new Map<string, OrderSummaryItem>();
  let totalItemCount = 0;
  let subtotal = 0;

  for (const batch of orders) {
    subtotal += batch.subtotal;
    for (const item of batch.items) {
      totalItemCount += item.quantity;
      const key = `${item.menuItemId}::${item.unitPrice}::${item.name}`;
      const existing = map.get(key);
      if (existing) {
        existing.quantity += item.quantity;
        existing.lineTotal += item.lineTotal;
      } else {
        map.set(key, {
          key,
          name: item.name,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        });
      }
    }
  }

  return {
    items: Array.from(map.values()),
    totalItemCount,
    subtotal,
  };
}

export function BillPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const token = useSessionStore((s) => s.token);
  const branding = useSessionStore((s) => s.branding);
  const tableLabel = useSessionStore((s) => s.tableLabel);
  const sessionStatus = useSessionStore((s) => s.sessionStatus);
  const setSessionStatus = useSessionStore((s) => s.setSessionStatus);
  const applyEntryData = useSessionStore((s) => s.applyEntryData);

  const openCallWaiter = useUiStore((s) => s.openCallWaiter);
  const addToast = useUiStore((s) => s.addToast);
  const wsStatus = useUiStore((s) => s.wsStatus);

  const [methodSheetOpen, setMethodSheetOpen] = useState(false);

  const sessionQuery = useQuery({
    queryKey: ['session'],
    queryFn: ({ signal }) => getSessionInfo(signal),
    enabled: Boolean(token),
    refetchInterval: wsStatus === 'polling' ? 8000 : false,
  });

  useEffect(() => {
    if (sessionQuery.data) {
      applyEntryData(sessionQuery.data);
    }
  }, [sessionQuery.data, applyEntryData]);

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: ({ signal }) => getOrders(signal),
    enabled: Boolean(token),
    refetchInterval: wsStatus === 'polling' ? 8000 : false,
  });

  const billQuery = useQuery({
    queryKey: ['bill'],
    queryFn: async ({ signal }) => {
      try {
        return await getBill(signal);
      } catch (err) {
        if (isApiError(err) && err.model.status === 404) {
          return null;
        }
        throw err;
      }
    },
    enabled: Boolean(token),
    refetchInterval: wsStatus === 'polling' ? 8000 : false,
  });

  const requestBillMutation = useMutation({
    mutationFn: () => requestBill(),
    onSuccess: (billData) => {
      triggerHaptic(12);
      setSessionStatus('PAYMENT_PENDING');
      queryClient.setQueryData(['bill'], billData);
      void queryClient.invalidateQueries({ queryKey: ['bill'] });
      void queryClient.invalidateQueries({ queryKey: ['session'] });
      addToast({
        title: 'Bill requested',
        description: 'Your itemized check is ready.',
        variant: 'success',
      });
    },
    onError: (err) => {
      addToast({
        title: 'Could not request bill',
        description: isApiError(err) ? err.model.message : 'Please try again in a moment.',
        variant: 'danger',
      });
    },
  });

  const handleRefresh = useCallback(async () => {
    await Promise.all([ordersQuery.refetch(), billQuery.refetch(), sessionQuery.refetch()]);
  }, [ordersQuery, billQuery, sessionQuery]);

  const { pullDistance, isRefreshing, isReadyToRelease, handlers } = usePullToRefresh({
    onRefresh: handleRefresh,
    disabled: !token,
  });

  const orders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);
  const bill = billQuery.data ?? null;
  const orderSummary = useMemo(() => summarizeOrderBatches(orders), [orders]);

  const currencyOptions = {
    currencyCode: bill?.currencyCode ?? branding.currencyCode,
    locale: branding.currencyLocale,
  };

  const isSessionEndedOrCleaning = sessionStatus === 'NEEDS_CLEANING' || sessionStatus === 'CLOSED';
  const isPaymentPending = sessionStatus === 'PAYMENT_PENDING';

  const shouldShowReceipt =
    Boolean(bill && bill.items.length > 0) &&
    (isPaymentPending || isSessionEndedOrCleaning || isBillFinalized(bill));

  const showPayBar =
    shouldShowReceipt && bill !== null && bill.balanceDue > 0 && !isSessionEndedOrCleaning;

  const isInitialLoading = Boolean(token) && (ordersQuery.isLoading || billQuery.isLoading);

  const queryError = ordersQuery.isError
    ? ordersQuery.error
    : billQuery.isError
      ? billQuery.error
      : null;

  return (
    <div className={cn('min-h-[80dvh]', showPayBar ? 'pb-28' : 'pb-8')} {...handlers}>
      {/* Pull-to-refresh indicator */}
      {(pullDistance > 0 || isRefreshing) && (
        <div
          className="flex items-center justify-center overflow-hidden transition-all duration-150"
          style={{ height: Math.max(isRefreshing ? 44 : 0, pullDistance) }}
          aria-live="polite"
        >
          <div className="flex items-center gap-2 text-12 font-medium text-qr-ink-secondary">
            <RefreshCw
              className={cn(
                'h-3.5 w-3.5 text-accent transition-transform',
                isRefreshing && 'animate-spin',
                isReadyToRelease && !isRefreshing && 'rotate-180',
              )}
            />
            <span>
              {isRefreshing
                ? 'Refreshing check...'
                : isReadyToRelease
                  ? 'Release to refresh'
                  : 'Pull to refresh'}
            </span>
          </div>
        </div>
      )}

      <CollapsibleHeader
        title="Bill"
        eyebrow={tableLabel ?? branding.name}
        rightSlot={sessionStatus ? <StatusBadge status={sessionStatus} /> : undefined}
      />

      <div className="space-y-4 px-5 pt-2">
        {/* No active session */}
        {!token && (
          <EmptyState
            icon={<Receipt className="h-5 w-5" />}
            title="No active table session"
            description="Scan the QR code at your table to view orders and settle your bill."
          />
        )}

        {/* Loading skeleton */}
        {token && isInitialLoading && (
          <div className="space-y-4">
            <ReceiptSkeleton />
            <div className="rounded-qr-card border border-qr-hairline bg-qr-surface p-4">
              <Skeleton className="h-12 w-full" rounded="control" />
            </div>
          </div>
        )}

        {/* Error state */}
        {token && !isInitialLoading && queryError && (
          <ErrorState
            title="Unable to load your bill"
            message={
              isApiError(queryError)
                ? queryError.model.message
                : 'We could not reach the restaurant server. Please try again.'
            }
            onRetry={handleRefresh}
            retrying={ordersQuery.isFetching || billQuery.isFetching}
          />
        )}

        {/* 1. Pre-order lock: no orders placed yet and no bill exists */}
        {token && !isInitialLoading && !queryError && orders.length === 0 && !bill && (
          <EmptyState
            icon={<Lock className="h-5 w-5" />}
            title="Your bill unlocks after your first order"
            description="Once you send an order to the kitchen, your itemized check and payment options will appear here."
            actionLabel="Browse Menu"
            onAction={() => navigate('/qr/menu')}
          />
        )}

        {/* 2. Request Bill step: orders exist, session not yet PAYMENT_PENDING, bill not finalized */}
        {token &&
          !isInitialLoading &&
          !queryError &&
          orders.length > 0 &&
          !shouldShowReceipt &&
          !isPaymentPending &&
          !isSessionEndedOrCleaning && (
            <div className="space-y-4">
              <div className="rounded-qr-card border border-qr-hairline bg-qr-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-12 font-medium text-qr-ink-muted">
                      Running table summary
                    </p>
                    <h2 className="mt-0.5 font-display text-18 font-semibold text-qr-ink-primary">
                      {orders.length} {orders.length === 1 ? 'order batch' : 'order batches'} ·{' '}
                      {orderSummary.totalItemCount}{' '}
                      {orderSummary.totalItemCount === 1 ? 'item' : 'items'}
                    </h2>
                  </div>
                  <StatusBadge status={sessionStatus ?? 'OCCUPIED'} />
                </div>

                <ul className="mt-4 divide-y divide-qr-hairline border-y border-qr-hairline">
                  {(bill?.items.length ? bill.items : orderSummary.items).map((item, idx) => (
                    <li
                      key={'id' in item ? item.id : `${item.key}-${idx}`}
                      className="flex items-center justify-between gap-3 py-2.5 text-13"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-medium tabular-nums text-qr-ink-secondary">
                          {item.quantity}×
                        </span>
                        <span className="truncate text-qr-ink-primary">{item.name}</span>
                      </div>
                      <span className="shrink-0 tabular-nums font-medium text-qr-ink-primary">
                        {formatCurrency(item.lineTotal, currencyOptions)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-baseline justify-between border-t border-dashed border-qr-hairline-strong pt-3.5">
                  <span className="text-13 text-qr-ink-secondary">Items subtotal</span>
                  <span className="font-display text-20 font-semibold tabular-nums text-qr-ink-primary">
                    {formatCurrency(bill?.subtotal ?? orderSummary.subtotal, currencyOptions)}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-qr-card border border-qr-hairline bg-qr-surface-2 p-4">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-qr-gold-soft text-qr-gold-ink">
                  <Lock className="h-4 w-4" />
                </div>
                <p className="text-13 leading-relaxed text-qr-ink-secondary">
                  Requesting your bill calculates final taxes and locks further ordering for this
                  table.
                </p>
              </div>

              <Button
                fullWidth
                size="lg"
                loading={requestBillMutation.isPending}
                onClick={() => requestBillMutation.mutate()}
              >
                Request bill
              </Button>

              <Button
                fullWidth
                variant="ghost"
                size="sm"
                leftIcon={<Utensils className="h-4 w-4" />}
                onClick={() => navigate('/qr/menu')}
              >
                Order more items first
              </Button>
            </div>
          )}

        {/* Fallback if PAYMENT_PENDING is active but bill document is not yet returned */}
        {token &&
          !isInitialLoading &&
          !queryError &&
          orders.length > 0 &&
          isPaymentPending &&
          (!bill || bill.items.length === 0) && (
            <EmptyState
              icon={<Receipt className="h-5 w-5" />}
              title="Preparing your itemized check"
              description="Your bill request has been received. Refresh to load the latest itemized total."
              actionLabel="Refresh bill"
              onAction={() => void billQuery.refetch()}
              secondaryActionLabel="Call server"
              onSecondaryAction={() => openCallWaiter('Assistance')}
            />
          )}

        {/* 3. Refined Enterprise Receipt View */}
        {token && !isInitialLoading && !queryError && shouldShowReceipt && bill && (
          <div className="space-y-4">
            <ReceiptCard
              bill={bill}
              restaurantName={branding.name}
              tableLabel={tableLabel}
              sessionStatus={sessionStatus}
              currencyLocale={branding.currencyLocale}
            />

            {/* Settled / Table wrapping up state */}
            {(bill.balanceDue <= 0 || isSessionEndedOrCleaning) && (
              <div className="space-y-3 rounded-qr-card border border-qr-hairline bg-qr-surface p-5 shadow-qr-card">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-semantic-success-soft text-qr-semantic-success">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-display text-17 font-semibold text-qr-ink-primary">
                        Check settled
                      </p>
                      <StatusBadge status={sessionStatus ?? 'NEEDS_CLEANING'} />
                    </div>
                    <p className="text-13 leading-relaxed text-qr-ink-secondary">
                      Thank you. Our team will reset your table shortly.
                    </p>
                    {bill.transactionRef && (
                      <p className="pt-1 text-12 tabular-nums text-qr-ink-muted">
                        Ref: {bill.transactionRef}
                      </p>
                    )}
                  </div>
                </div>

                {isSafeHttpUrl(bill.receiptUrl) && (
                  <Button
                    fullWidth
                    variant="secondary"
                    rightIcon={<ExternalLink className="h-4 w-4" />}
                    onClick={() => {
                        // The public receipt screen lives in this frontend, including behind a dev proxy.
                        const receipt=new URL(bill.receiptUrl!,window.location.origin);
                        if(/^\/receipt\/[A-Za-z0-9_-]+$/.test(receipt.pathname))navigate(receipt.pathname);
                        else window.open(bill.receiptUrl!, '_blank', 'noopener,noreferrer');
                    }}
                  >
                    Download / View receipt
                  </Button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 print:hidden">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Printer className="h-4 w-4" />}
                onClick={() => {
                  triggerHaptic(6);
                  window.print();
                }}
              >
                Print receipt
              </Button>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Share2 className="h-4 w-4" />}
                onClick={() => {
                  triggerHaptic(6);
                  const summary = `${branding.name} · ${tableLabel ?? 'Table'} · Total ${formatCurrency(bill.total, currencyOptions)}`;
                  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                    void navigator
                      .share({ title: `${branding.name} Receipt`, text: summary })
                      .catch(() => {});
                  } else if (typeof navigator !== 'undefined' && navigator.clipboard) {
                    void navigator.clipboard.writeText(summary);
                    addToast({ title: 'Receipt summary copied', variant: 'success' });
                  }
                }}
              >
                Share receipt
              </Button>
            </div>

            {/* Server assistance option while awaiting payment */}
            {bill.balanceDue > 0 && !isSessionEndedOrCleaning && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic(6);
                  openCallWaiter('Assistance');
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 py-2 text-13 font-medium text-qr-ink-secondary transition-colors hover:text-qr-ink-primary"
              >
                <BellRing className="h-3.5 w-3.5" />
                <span>Prefer to pay at the table? Call your server</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Sticky Pay Now Bar */}
      {showPayBar && bill && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(82px+var(--safe-bottom))] z-30 mx-auto w-full max-w-[430px] px-5">
          <div className="pointer-events-auto flex items-center justify-between gap-3 rounded-qr-card border border-qr-hairline bg-[var(--bg-glass-elevated)] p-3 pl-4 shadow-qr-card backdrop-blur-xl">
            <div className="min-w-0">
              <p className="text-12 font-medium text-qr-ink-muted">Balance due</p>
              <p className="truncate font-display text-20 font-semibold tabular-nums text-qr-ink-primary">
                {formatCurrency(bill.balanceDue, currencyOptions)}
              </p>
            </div>
            <Button
              size="lg"
              onClick={() => {
                triggerHaptic(8);
                setMethodSheetOpen(true);
              }}
              className="shrink-0 px-7"
            >
              Pay now
            </Button>
          </div>
        </div>
      )}

      {/* Payment Method Sheet */}
      {bill && (
        <PaymentMethodSheet
          open={methodSheetOpen}
          onOpenChange={setMethodSheetOpen}
          bill={bill}
          restaurantName={branding.name}
          tableLabel={tableLabel}
          currencyLocale={branding.currencyLocale}
          onCallServer={() => openCallWaiter('Assistance')}
        />
      )}
    </div>
  );
}

export default BillPage;
