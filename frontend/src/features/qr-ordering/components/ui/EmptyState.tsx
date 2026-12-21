import type { ReactNode } from 'react';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { cn } from '@/features/qr-ordering/lib/cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-qr-card border border-qr-hairline bg-qr-surface px-6 py-10 text-center shadow-qr-card',
        className,
      )}
    >
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-qr-surface-2 text-qr-ink-secondary">
          {icon}
        </div>
      )}
      <h3 className="font-qr-display text-17 font-semibold text-qr-ink-primary">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-[280px] text-13 leading-relaxed text-qr-ink-secondary">
          {description}
        </p>
      )}
      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <Button size="sm" variant="secondary" onClick={onSecondaryAction}>
              {secondaryActionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
