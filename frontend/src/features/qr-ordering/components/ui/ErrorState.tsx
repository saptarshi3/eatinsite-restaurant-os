import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { cn } from '@/features/qr-ordering/lib/cn';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  retrying?: boolean;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this section right now. Please try again.',
  onRetry,
  retryLabel = 'Try again',
  retrying = false,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-qr-card border border-qr-semantic-danger/20 bg-qr-surface px-6 py-9 text-center shadow-qr-card',
        className,
      )}
    >
      <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-qr-semantic-danger-soft text-qr-semantic-danger">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="font-qr-display text-17 font-semibold text-qr-ink-primary">{title}</h3>
      <p className="mt-1.5 max-w-[290px] text-13 leading-relaxed text-qr-ink-secondary">{message}</p>
      {onRetry && (
        <Button
          size="sm"
          variant="secondary"
          loading={retrying}
          onClick={onRetry}
          leftIcon={<RotateCw className="h-3.5 w-3.5" />}
          className="mt-5"
        >
          {retryLabel}
        </Button>
      )}
    </div>
  );
}
