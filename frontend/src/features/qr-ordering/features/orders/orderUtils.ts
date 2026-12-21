import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useUiStore, type ToastVariant } from '@/features/qr-ordering/store/uiStore';
import type { OrderBatch, OrderStatus } from '@/features/qr-ordering/types/api';

export const ORDER_TIMELINE_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'PLACED', label: 'Placed' },
  { status: 'ACCEPTED', label: 'Accepted' },
  { status: 'PREPARING', label: 'Preparing' },
  { status: 'READY', label: 'Ready' },
  { status: 'SERVED', label: 'Served' },
];

const notifiedOrderEvents = new Map<string, number>();
const DEDUP_WINDOW_MS = 12_000;

function recordAndCheckDedup(key: string): boolean {
  const now = Date.now();
  const prev = notifiedOrderEvents.get(key);
  if (prev !== undefined && now - prev < DEDUP_WINDOW_MS) {
    return false;
  }
  notifiedOrderEvents.set(key, now);

  if (notifiedOrderEvents.size > 60) {
    const oldest = notifiedOrderEvents.keys().next().value;
    if (oldest !== undefined) {
      notifiedOrderEvents.delete(oldest);
    }
  }
  return true;
}

/**
 * Formats an order ISO timestamp into a short local time string (e.g. "7:35 PM").
 */
export function formatOrderTime(iso?: string | null, locale?: string | null): string {
  if (!iso) return 'Just now';
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) return 'Just now';
  try {
    return new Intl.DateTimeFormat(locale || undefined, {
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
}

/**
 * Computes a calm ETA label from `estimatedReadyAt` when an order is still in progress.
 */
export function formatEstimatedRemaining(
  estimatedReadyAt?: string | null,
  status?: OrderStatus,
  nowMs = Date.now(),
): string | null {
  if (!estimatedReadyAt || status === 'SERVED') return null;
  const targetMs = Date.parse(estimatedReadyAt);
  if (Number.isNaN(targetMs)) return null;

  const diffMinutes = Math.ceil((targetMs - nowMs) / 60_000);
  if (diffMinutes <= 0) {
    return status === 'READY' ? 'Ready now' : 'Arriving shortly';
  }
  if (diffMinutes === 1) {
    return 'Est. ~1 min';
  }
  return `Est. ~${diffMinutes} min`;
}

/**
 * Returns calm hospitality toast copy for an order status update.
 */
export function getOrderStatusToastCopy(
  status: OrderStatus,
  batchNumber?: number,
): { title: string; variant: ToastVariant } {
  const orderRef = batchNumber !== undefined ? `Order #${batchNumber}` : 'Your order';

  switch (status) {
    case 'PLACED':
      return { title: `${orderRef} received by the kitchen`, variant: 'default' };
    case 'ACCEPTED':
      return { title: `${orderRef} has been accepted`, variant: 'default' };
    case 'PREPARING':
      return {
        title:
          batchNumber !== undefined
            ? `Kitchen started preparing Order #${batchNumber}`
            : 'Kitchen started preparing your order',
        variant: 'default',
      };
    case 'READY':
      return { title: `${orderRef} is ready to serve`, variant: 'success' };
    case 'SERVED':
      return { title: `${orderRef} has been served`, variant: 'success' };
    case 'CANCELLED':
      return { title: `${orderRef} was cancelled`, variant: 'danger' };
  }
}

/**
 * Emits a deduplicated subtle haptic and calm toast for `ORDER_CREATED`.
 */
export function notifyOrderCreated(batchKey: string, batchNumber?: number): void {
  if (!recordAndCheckDedup(`created:${batchKey}`)) return;
  triggerHaptic(10);
  const title =
    batchNumber !== undefined
      ? `Order #${batchNumber} sent to the kitchen`
      : 'New order sent to the kitchen';
  useUiStore.getState().addToast({ title, variant: 'success' });
}

/**
 * Emits a deduplicated subtle haptic and calm toast for `ORDER_STATUS_UPDATED`.
 */
export function notifyOrderStatusTransition(
  batchKey: string,
  status: OrderStatus,
  batchNumber?: number,
): void {
  if (!recordAndCheckDedup(`status:${batchKey}:${status}`)) return;
  triggerHaptic(10);
  const copy = getOrderStatusToastCopy(status, batchNumber);
  useUiStore.getState().addToast({ title: copy.title, variant: copy.variant });
}

function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    value === 'PLACED' ||
    value === 'ACCEPTED' ||
    value === 'PREPARING' ||
    value === 'READY' ||
    value === 'SERVED'
  );
}

/**
 * Safely parses untyped WebSocket payload fields for order events.
 */
export function parseOrderWsPayload(payload: unknown): {
  batchId?: string;
  batchNumber?: number;
  status?: OrderStatus;
} {
  if (!payload || typeof payload !== 'object') return {};
  const record = payload as Record<string, unknown>;

  const rawId = record.batchId ?? record.orderId ?? record.id;
  const batchId = typeof rawId === 'string' && rawId.length > 0 ? rawId : undefined;

  const rawNum = record.batchNumber;
  const batchNumber = typeof rawNum === 'number' && Number.isFinite(rawNum) ? rawNum : undefined;

  const status = isOrderStatus(record.status) ? record.status : undefined;

  return { batchId, batchNumber, status };
}

/**
 * Orders batches newest-first while preserving chronological batch numbering.
 */
export function prepareOrderedBatches(
  batches: OrderBatch[],
): { batch: OrderBatch; displayNumber: number }[] {
  const chronological = [...batches].sort((a, b) => {
    const numA = a.batchNumber ?? Number.MAX_SAFE_INTEGER;
    const numB = b.batchNumber ?? Number.MAX_SAFE_INTEGER;
    if (numA !== numB) return numA - numB;
    return Date.parse(a.placedAt) - Date.parse(b.placedAt);
  });

  const numbered = chronological.map((batch, index) => ({
    batch,
    displayNumber: batch.batchNumber ?? index + 1,
  }));

  return numbered.reverse();
}
