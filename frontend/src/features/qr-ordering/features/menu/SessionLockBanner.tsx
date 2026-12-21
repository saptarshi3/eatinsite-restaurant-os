import { Lock } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import type { SessionStatus } from '@/features/qr-ordering/types/api';
import { isOrderingLocked } from './menuHelpers';

export interface SessionLockBannerProps {
  sessionStatus: SessionStatus | null;
  className?: string;
}

const LOCK_COPY: Record<
  'PAYMENT_PENDING' | 'NEEDS_CLEANING' | 'CLOSED',
  { title: string; description: string }
> = {
  PAYMENT_PENDING: {
    title: 'Bill requested — ordering paused',
    description: 'Your table is settling the bill. You can still browse the menu.',
  },
  NEEDS_CLEANING: {
    title: 'Table session wrapping up',
    description: 'This dining session has ended and ordering is now disabled.',
  },
  CLOSED: {
    title: 'Table session closed',
    description: 'Ordering is unavailable because this session is closed.',
  },
};

export function SessionLockBanner({ sessionStatus, className }: SessionLockBannerProps) {
  if (!isOrderingLocked(sessionStatus) || !sessionStatus) {
    return null;
  }

  const copy = LOCK_COPY[sessionStatus as 'PAYMENT_PENDING' | 'NEEDS_CLEANING' | 'CLOSED'];

  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-3 rounded-qr-card border border-qr-semantic-warning/25 bg-qr-semantic-warning-soft px-4 py-3',
        className,
      )}
    >
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-qr-surface text-qr-semantic-warning shadow-sm">
        <Lock className="h-3.5 w-3.5" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-13 font-semibold text-qr-ink-primary">{copy.title}</p>
        <p className="mt-0.5 text-12 leading-snug text-qr-ink-secondary">{copy.description}</p>
      </div>
    </div>
  );
}
