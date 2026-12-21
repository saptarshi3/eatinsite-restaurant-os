import { cn } from '@/features/qr-ordering/lib/cn';
import type { OrderStatus, ServiceRequestStatus, SessionStatus } from '@/features/qr-ordering/types/api';

export type StatusTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface StatusBadgeProps {
  status: OrderStatus | ServiceRequestStatus | SessionStatus | string;
  label?: string;
  tone?: StatusTone;
  pulse?: boolean;
  className?: string;
}

const STATUS_CONFIG: Record<string, { label: string; tone: StatusTone; pulse?: boolean }> = {
  // OrderStatus
  PLACED: { label: 'Placed', tone: 'info' },
  ACCEPTED: { label: 'Accepted', tone: 'info' },
  PREPARING: { label: 'Preparing', tone: 'warning', pulse: true },
  READY: { label: 'Ready to Serve', tone: 'success', pulse: true },
  SERVED: { label: 'Served', tone: 'neutral' },
  CANCELLED: { label: 'Cancelled', tone: 'danger' },

  // ServiceRequestStatus
  SENT: { label: 'Sent', tone: 'info', pulse: true },
  ACKNOWLEDGED: { label: 'On the Way', tone: 'warning', pulse: true },
  RESOLVED: { label: 'Resolved', tone: 'success' },

  // SessionStatus
  BROWSING: { label: 'Browsing', tone: 'neutral' },
  OCCUPIED: { label: 'Active Table', tone: 'accent' },
  PAYMENT_PENDING: { label: 'Payment Pending', tone: 'warning', pulse: true },
  NEEDS_CLEANING: { label: 'Wrapping Up', tone: 'neutral' },
  CLOSED: { label: 'Closed', tone: 'neutral' },
};

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-qr-surface-2 text-qr-ink-secondary border-qr-hairline',
  accent: 'bg-qr-accent-soft text-qr-accent-ink border-qr-accent-soft-border',
  success: 'bg-qr-semantic-success-soft text-qr-semantic-success border-qr-semantic-success/20',
  warning: 'bg-qr-semantic-warning-soft text-qr-semantic-warning border-qr-semantic-warning/25',
  danger: 'bg-qr-semantic-danger-soft text-qr-semantic-danger border-qr-semantic-danger/20',
  info: 'bg-qr-semantic-info-soft text-qr-semantic-info border-qr-semantic-info/20',
};

const DOT_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-qr-ink-muted',
  accent: 'bg-qr-accent',
  success: 'bg-qr-semantic-success',
  warning: 'bg-qr-semantic-warning',
  danger: 'bg-qr-semantic-danger',
  info: 'bg-qr-semantic-info',
};

export function StatusBadge({ status, label, tone, pulse, className }: StatusBadgeProps) {
  const mapped = STATUS_CONFIG[status];
  const resolvedTone: StatusTone = tone ?? mapped?.tone ?? 'neutral';
  const resolvedLabel = label ?? mapped?.label ?? status.replace(/_/g, ' ');
  const shouldPulse = pulse ?? mapped?.pulse ?? false;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-12 font-medium leading-none',
        TONE_CLASSES[resolvedTone],
        className,
      )}
    >
      <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
        {shouldPulse && (
          <span
            className={cn(
              'absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 motion-reduce:hidden',
              DOT_CLASSES[resolvedTone],
            )}
          />
        )}
        <span
          className={cn('relative inline-flex h-1.5 w-1.5 rounded-full', DOT_CLASSES[resolvedTone])}
        />
      </span>
      <span>{resolvedLabel}</span>
    </span>
  );
}
