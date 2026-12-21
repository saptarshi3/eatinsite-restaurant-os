import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';
import type { ServiceRequest, ServiceRequestStatus } from '@/features/qr-ordering/types/api';

export interface ServiceCategoryOption {
  type: string;
  label: string;
}

export const DEFAULT_SERVICE_CATEGORIES: ServiceCategoryOption[] = [
  { type: 'Water', label: 'Water' },
  { type: 'Cutlery', label: 'Cutlery' },
  { type: 'Assistance', label: 'Assistance' },
  { type: 'Issue with order', label: 'Issue with order' },
  { type: 'Other', label: 'Other' },
];

export const SERVICE_TIMELINE_STEPS: { status: ServiceRequestStatus; label: string }[] = [
  { status: 'SENT', label: 'Sent' },
  { status: 'ACKNOWLEDGED', label: 'Acknowledged' },
  { status: 'RESOLVED', label: 'Resolved' },
];

const notifiedTransitions = new Map<string, number>();
const DEDUP_WINDOW_MS = 12_000;

/**
 * Formats an ISO timestamp into a short local time string (e.g. "7:42 PM").
 */
export function formatServiceTime(iso?: string | null, locale?: string | null): string | null {
  if (!iso) return null;
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) return null;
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
 * Checks whether a service request is still awaiting completion.
 */
export function isPendingServiceRequest(request: ServiceRequest): boolean {
  return request.status === 'SENT' || request.status === 'ACKNOWLEDGED';
}

/**
 * Emits a deduplicated calm toast and tactile haptic when a service request
 * advances to ACKNOWLEDGED or RESOLVED.
 */
export function notifyServiceRequestTransition(
  requestKey: string,
  status: ServiceRequestStatus,
  requestLabel?: string,
  hapticDurationMs = 8,
): void {
  if (status !== 'ACKNOWLEDGED' && status !== 'RESOLVED') return;

  const dedupKey = `${requestKey}:${status}`;
  const now = Date.now();
  const prev = notifiedTransitions.get(dedupKey);
  if (prev !== undefined && now - prev < DEDUP_WINDOW_MS) {
    return;
  }
  notifiedTransitions.set(dedupKey, now);

  if (notifiedTransitions.size > 40) {
    const oldestKey = notifiedTransitions.keys().next().value;
    if (oldestKey !== undefined) {
      notifiedTransitions.delete(oldestKey);
    }
  }

  triggerHaptic(hapticDurationMs);
  const { addToast } = useUiStore.getState();

  if (status === 'ACKNOWLEDGED') {
    addToast({
      title: 'A team member is on the way',
      description: requestLabel ? `Your "${requestLabel}" request was acknowledged.` : undefined,
      variant: 'default',
    });
  } else {
    addToast({
      title: 'Service request resolved',
      description: requestLabel ? `Your "${requestLabel}" request is complete.` : undefined,
      variant: 'success',
    });
  }
}

/**
 * Safely extracts service request status/label fields from an untyped WebSocket payload.
 */
export function parseServiceWsPayload(payload: unknown): {
  id?: string;
  status?: ServiceRequestStatus;
  label?: string;
} {
  if (!payload || typeof payload !== 'object') return {};
  const record = payload as Record<string, unknown>;

  const rawId = record.id ?? record.requestId ?? record.serviceRequestId;
  const id = typeof rawId === 'string' && rawId.length > 0 ? rawId : undefined;

  const rawStatus = record.status;
  const status: ServiceRequestStatus | undefined =
    rawStatus === 'SENT' || rawStatus === 'ACKNOWLEDGED' || rawStatus === 'RESOLVED'
      ? rawStatus
      : undefined;

  const rawLabel = record.label ?? record.type;
  const label = typeof rawLabel === 'string' && rawLabel.length > 0 ? rawLabel : undefined;

  return { id, status, label };
}
