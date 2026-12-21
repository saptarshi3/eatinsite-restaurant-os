import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, ChevronRight, Loader2, UtensilsCrossed } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { isApiError } from '@/features/qr-ordering/api/client';
import { getOrders, getServiceRequests } from '@/features/qr-ordering/api/endpoints';
import { CollapsibleHeader } from '@/features/qr-ordering/components/layout/CollapsibleHeader';
import { EmptyState } from '@/features/qr-ordering/components/ui/EmptyState';
import { ErrorState } from '@/features/qr-ordering/components/ui/ErrorState';
import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { OrderBatchCard } from '@/features/qr-ordering/features/orders/OrderBatchCard';
import { OrderBatchSkeleton } from '@/features/qr-ordering/features/orders/OrderBatchSkeleton';
import {
  notifyOrderCreated,
  notifyOrderStatusTransition,
  parseOrderWsPayload,
  prepareOrderedBatches,
} from '@/features/qr-ordering/features/orders/orderUtils';
import {
  isPendingServiceRequest,
  notifyServiceRequestTransition,
  parseServiceWsPayload,
} from '@/features/qr-ordering/features/service/serviceUtils';
import { usePullToRefresh } from '@/features/qr-ordering/hooks/usePullToRefresh';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { wsManager } from '@/features/qr-ordering/lib/wsManager';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore, type WsConnectionStatus } from '@/features/qr-ordering/store/uiStore';
import type { OrderBatch, OrderStatus, ServiceRequest } from '@/features/qr-ordering/types/api';

interface OrdersLocationState {
  highlightBatchId?: string;
}

function getConnectivityIndicator(
  wsStatus: WsConnectionStatus,
  isOnline: boolean,
): { label: string; dotClass: string } {
  if (!isOnline) {
    return { label: 'Offline', dotClass: 'bg-qr-semantic-danger' };
  }
  if (wsStatus === 'connected') {
    return { label: 'Live', dotClass: 'bg-qr-semantic-success' };
  }
  if (wsStatus === 'reconnecting' || wsStatus === 'connecting') {
    return { label: 'Syncing', dotClass: 'bg-qr-semantic-warning' };
  }
  return { label: 'Auto-sync', dotClass: 'bg-qr-semantic-warning' };
}

export function OrdersPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const tableLabel = useSessionStore((s) => s.tableLabel);

  const wsStatus = useUiStore((s) => s.wsStatus);
  const isOnline = useUiStore((s) => s.isOnline);
  const openReorderForBatch = useUiStore((s) => s.openReorderForBatch);
  const openCallWaiter = useUiStore((s) => s.openCallWaiter);

  const hasSession = Boolean(token && sessionId);
  const pollInterval = hasSession && wsStatus !== 'connected' ? 6000 : false;

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: ({ signal }) => getOrders(signal),
    enabled: hasSession,
    refetchInterval: pollInterval,
  });

  const serviceRequestsQuery = useQuery({
    queryKey: ['service-requests'],
    queryFn: ({ signal }) => getServiceRequests(signal),
    enabled: hasSession,
    refetchInterval: pollInterval,
  });

  // Live ticker for estimatedReadyAt countdowns
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  // Brief highlight for newly placed batch navigated from ReviewPage
  const routeHighlightId = (location.state as OrdersLocationState | null)?.highlightBatchId ?? null;
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(routeHighlightId);
  const highlightedCardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!routeHighlightId) return;
    setActiveHighlightId(routeHighlightId);
    const timer = window.setTimeout(() => {
      setActiveHighlightId((current) => (current === routeHighlightId ? null : current));
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [routeHighlightId]);

  useEffect(() => {
    if (!activeHighlightId || !highlightedCardRef.current) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    highlightedCardRef.current.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      block: 'center',
    });
  }, [activeHighlightId, ordersQuery.data]);

  // Real-time WebSocket subscriptions
  useEffect(() => {
    const unsubscribe = wsManager.subscribe((event) => {
      if (event.type === 'ORDER_CREATED') {
        const parsed = parseOrderWsPayload(event.payload);
        notifyOrderCreated(parsed.batchId ?? event.timestamp, parsed.batchNumber);
        return;
      }

      if (event.type === 'ORDER_STATUS_UPDATED') {
        const parsed = parseOrderWsPayload(event.payload);
        const cachedOrders = queryClient.getQueryData<OrderBatch[]>(['orders']);
        const matched = parsed.batchId
          ? cachedOrders?.find((b) => b.id === parsed.batchId)
          : undefined;
        const resolvedNumber = parsed.batchNumber ?? matched?.batchNumber;

        if (parsed.status) {
          notifyOrderStatusTransition(
            parsed.batchId ?? event.timestamp,
            parsed.status,
            resolvedNumber,
          );
        } else {
          triggerHaptic(10);
          useUiStore.getState().addToast({
            title:
              resolvedNumber !== undefined
                ? `Order #${resolvedNumber} updated`
                : 'Your order status updated',
            variant: 'default',
          });
        }
        return;
      }

      if (event.type === 'SERVICE_REQUEST_UPDATED') {
        const parsed = parseServiceWsPayload(event.payload);
        if (parsed.status === 'ACKNOWLEDGED' || parsed.status === 'RESOLVED') {
          const cachedRequests = queryClient.getQueryData<ServiceRequest[]>(['service-requests']);
          const matched = parsed.id ? cachedRequests?.find((r) => r.id === parsed.id) : undefined;
          notifyServiceRequestTransition(
            parsed.id ?? event.timestamp,
            parsed.status,
            parsed.label ?? matched?.label ?? matched?.type,
            10,
          );
        } else {
          triggerHaptic(10);
        }
      }
    });

    return unsubscribe;
  }, [queryClient]);

  // Polling fallback transition detection when socket is disconnected
  const prevOrderStatusesRef = useRef<Map<string, OrderStatus> | null>(null);
  useEffect(() => {
    const batches = ordersQuery.data;
    if (!batches) return;

    if (prevOrderStatusesRef.current === null) {
      prevOrderStatusesRef.current = new Map(batches.map((b) => [b.id, b.status]));
      return;
    }

    const prevMap = prevOrderStatusesRef.current;
    for (const batch of batches) {
      const prevStatus = prevMap.get(batch.id);
      if (!prevStatus) {
        notifyOrderCreated(batch.id, batch.batchNumber);
      } else if (prevStatus !== batch.status) {
        notifyOrderStatusTransition(batch.id, batch.status, batch.batchNumber);
      }
      prevMap.set(batch.id, batch.status);
    }
  }, [ordersQuery.data]);

  const orderedBatches = useMemo(() => {
    if (!ordersQuery.data) return [];
    return prepareOrderedBatches(ordersQuery.data);
  }, [ordersQuery.data]);

  const activeServiceRequest = useMemo(() => {
    const list = serviceRequestsQuery.data;
    if (!list || list.length === 0) return null;
    const sorted = [...list].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return sorted.find(isPendingServiceRequest) ?? null;
  }, [serviceRequestsQuery.data]);

  const pullToRefresh = usePullToRefresh({
    disabled: !hasSession,
    onRefresh: async () => {
      await Promise.all([ordersQuery.refetch(), serviceRequestsQuery.refetch()]);
    },
  });

  const connectivity = getConnectivityIndicator(wsStatus, isOnline);

  return (
    <div className="pb-8" {...pullToRefresh.handlers}>
      {/* Pull-to-refresh indicator */}
      {(pullToRefresh.pullDistance > 0 || pullToRefresh.isRefreshing) && (
        <div
          style={{
            height: pullToRefresh.isRefreshing ? 44 : Math.max(0, pullToRefresh.pullDistance),
          }}
          className="flex items-center justify-center overflow-hidden text-12 text-qr-ink-secondary transition-[height] duration-150"
          aria-live="polite"
        >
          <div className="flex items-center gap-2">
            <Loader2
              className={cn('h-4 w-4 text-accent', pullToRefresh.isRefreshing && 'animate-spin')}
              style={
                pullToRefresh.isRefreshing
                  ? undefined
                  : { transform: `rotate(${Math.min(180, pullToRefresh.pullDistance * 2.5)}deg)` }
              }
            />
            <span>
              {pullToRefresh.isRefreshing
                ? 'Refreshing orders...'
                : pullToRefresh.isReadyToRelease
                  ? 'Release to refresh'
                  : 'Pull to refresh'}
            </span>
          </div>
        </div>
      )}

      <CollapsibleHeader
        title="Orders"
        eyebrow={tableLabel ?? undefined}
        subtitle={
          orderedBatches.length > 0
            ? `${orderedBatches.length} kitchen ${orderedBatches.length === 1 ? 'batch' : 'batches'}`
            : undefined
        }
        rightSlot={
          <div className="flex items-center gap-1.5">
            {/* Connectivity pill */}
            <div
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-qr-hairline bg-qr-surface px-2.5 text-12 font-medium text-qr-ink-secondary"
              aria-label={`Order sync status: ${connectivity.label}`}
            >
              <span
                className={cn('h-2 w-2 shrink-0 rounded-full', connectivity.dotClass)}
                aria-hidden="true"
              />
              <span>{connectivity.label}</span>
            </div>

            {/* Call Waiter quick button */}
            <button
              type="button"
              onClick={() => {
                triggerHaptic(6);
                openCallWaiter();
              }}
              aria-label="Call waiter"
              className="relative flex min-h-[44px] items-center gap-1.5 rounded-full border border-qr-hairline bg-qr-surface px-3.5 text-12 font-medium text-qr-ink-primary shadow-sm transition-colors hover:bg-qr-surface-2"
            >
              <BellRing className="h-3.5 w-3.5 text-qr-accent-ink" />
              <span>Waiter</span>
              {activeServiceRequest && (
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-qr-semantic-warning" />
              )}
            </button>
          </div>
        }
      />

      <div className="space-y-4 px-5 pt-1">
        {/* Optional live service request status strip */}
        {activeServiceRequest && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic(6);
              openCallWaiter();
            }}
            className="flex w-full items-center justify-between gap-3 rounded-qr-card border border-qr-hairline bg-qr-surface px-4 py-3 text-left shadow-qr-card transition-colors hover:bg-qr-surface-2/50"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-qr-gold-soft text-qr-gold-ink">
                <BellRing className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="truncate text-13 font-semibold text-qr-ink-primary">
                  {activeServiceRequest.label ?? activeServiceRequest.type}
                </p>
                <p className="truncate text-12 text-qr-ink-secondary">
                  {activeServiceRequest.status === 'ACKNOWLEDGED'
                    ? 'A team member is on the way'
                    : 'Request sent to your server'}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <StatusBadge status={activeServiceRequest.status} />
              <ChevronRight className="h-4 w-4 text-qr-ink-muted" />
            </div>
          </button>
        )}

        {/* Main Orders Content */}
        {!hasSession ? (
          <EmptyState
            icon={<UtensilsCrossed className="h-5 w-5" />}
            title="No active table session"
            description="Scan the QR code at your table to view and track live kitchen orders."
          />
        ) : ordersQuery.isLoading ? (
          <div className="space-y-4">
            <OrderBatchSkeleton />
            <OrderBatchSkeleton />
          </div>
        ) : ordersQuery.isError ? (
          <ErrorState
            title="Unable to load orders"
            message={
              isApiError(ordersQuery.error)
                ? ordersQuery.error.model.message
                : 'We could not fetch your table orders right now.'
            }
            onRetry={() => void ordersQuery.refetch()}
            retrying={ordersQuery.isRefetching}
          />
        ) : orderedBatches.length === 0 ? (
          <EmptyState
            icon={<UtensilsCrossed className="h-5 w-5" />}
            title="No orders placed yet"
            description="Your table's kitchen batches and live preparation progress will appear here."
            actionLabel="Browse Menu"
            onAction={() => navigate('/qr/menu')}
            secondaryActionLabel="Call Waiter"
            onSecondaryAction={() => openCallWaiter()}
          />
        ) : (
          <div className="space-y-4">
            {orderedBatches.map(({ batch, displayNumber }) => {
              const isHighlighted = activeHighlightId === batch.id;
              return (
                <OrderBatchCard
                  key={batch.id}
                  ref={isHighlighted ? highlightedCardRef : undefined}
                  batch={batch}
                  displayNumber={displayNumber}
                  nowMs={nowMs}
                  highlighted={isHighlighted}
                  onReorder={(targetBatch) => openReorderForBatch(targetBatch)}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default OrdersPage;
