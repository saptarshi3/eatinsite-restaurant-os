import { forwardRef } from 'react';
import { Clock, MessageSquareText, RotateCcw } from 'lucide-react';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { VegNonVegMark } from '@/features/qr-ordering/components/ui/VegNonVegMark';
import { OrderStatusTimeline } from '@/features/qr-ordering/features/orders/OrderStatusTimeline';
import { formatEstimatedRemaining, formatOrderTime } from '@/features/qr-ordering/features/orders/orderUtils';
import { cn } from '@/features/qr-ordering/lib/cn';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import type { OrderBatch } from '@/features/qr-ordering/types/api';

export interface OrderBatchCardProps {
  batch: OrderBatch;
  displayNumber: number;
  nowMs: number;
  highlighted?: boolean;
  onReorder: (batch: OrderBatch) => void;
}

export const OrderBatchCard = forwardRef<HTMLElement, OrderBatchCardProps>(
  ({ batch, displayNumber, nowMs, highlighted = false, onReorder }, ref) => {
    const branding = useSessionStore((s) => s.branding);
    const currencyOpts = {
      currencyCode: branding.currencyCode,
      locale: branding.currencyLocale,
    };

    const submittedTime = formatOrderTime(batch.placedAt, branding.currencyLocale);
    const etaText = formatEstimatedRemaining(batch.estimatedReadyAt, batch.status, nowMs);

    return (
      <article
        ref={ref}
        aria-label={`Batch #${displayNumber}`}
        className={cn(
          'rounded-qr-card border bg-qr-surface p-4 transition-colors duration-300',
          highlighted ? 'border-qr-accent/60 ring-1 ring-qr-accent/20' : 'border-qr-hairline',
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <h2 className="font-display text-16 font-semibold text-qr-ink-primary">
                Batch #{displayNumber}
              </h2>
              <span className="text-12 text-qr-ink-muted">·</span>
              <span className="tabular-nums text-12 text-qr-ink-muted">{submittedTime}</span>
            </div>
            {etaText && (
              <p className="mt-1 inline-flex items-center gap-1 text-12 font-medium text-qr-ink-secondary">
                <Clock className="h-3.5 w-3.5 shrink-0 text-qr-ink-muted" />
                <span className="tabular-nums">{etaText}</span>
              </p>
            )}
          </div>
          <StatusBadge status={batch.status} className="shrink-0" />
        </div>

        {/* 5-step Animated Timeline or Cancelled Notice */}
        {batch.status === 'CANCELLED' ? (
          <div className="mt-4 rounded-qr-control border border-semantic-danger/25 bg-semantic-danger-soft/60 px-3.5 py-2.5 text-13 text-qr-semantic-danger">
            This order batch was cancelled. Please speak with your server if you need assistance.
          </div>
        ) : (
          <OrderStatusTimeline status={batch.status} className="mt-4" />
        )}

        {/* Item List */}
        <ul className="mt-4 divide-y divide-qr-hairline border-y border-qr-hairline">
          {batch.items.map((item) => {
            const modifierSummary = item.selectedModifiers
              ?.map((mod) => mod.optionName)
              .filter(Boolean)
              .join(', ');

            return (
              <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="mt-0.5 shrink-0 tabular-nums text-13 font-semibold text-qr-ink-primary">
                    {item.quantity}x
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.dietary && (
                        <VegNonVegMark dietary={item.dietary} size="sm" className="shrink-0" />
                      )}
                      <span className="text-15 font-medium leading-snug text-qr-ink-primary">
                        {item.name}
                      </span>
                    </div>

                    {modifierSummary && (
                      <p className="mt-0.5 text-12 leading-snug text-qr-ink-secondary">
                        {modifierSummary}
                      </p>
                    )}

                    {item.notes && (
                      <p className="mt-1 text-12 italic leading-snug text-qr-ink-secondary">
                        “{item.notes}”
                      </p>
                    )}

                    {item.status && (
                      <div className="mt-1.5">
                        <StatusBadge status={item.status} className="px-2 py-0.5 text-[11px]" />
                      </div>
                    )}
                  </div>
                </div>

                <span className="mt-0.5 shrink-0 tabular-nums text-15 font-medium text-qr-ink-primary">
                  {formatCurrency(item.lineTotal, currencyOpts)}
                </span>
              </li>
            );
          })}
        </ul>

        {/* Batch Kitchen Note */}
        {batch.notes && (
          <div className="mt-3 flex items-start gap-2 rounded-qr-control bg-qr-surface-2/60 px-3 py-2 text-12 text-qr-ink-secondary">
            <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-qr-ink-muted" />
            <p className="leading-snug">{batch.notes}</p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-3.5 flex items-center justify-between gap-3 pt-0.5">
          <div>
            <p className="text-12 text-qr-ink-muted">Batch total</p>
            <p className="tabular-nums font-display text-16 font-semibold text-qr-ink-primary">
              {formatCurrency(batch.total, currencyOpts)}
            </p>
          </div>

          <Button
            size="sm"
            variant="secondary"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={() => onReorder(batch)}
          >
            Order again
          </Button>
        </div>
      </article>
    );
  },
);

OrderBatchCard.displayName = 'OrderBatchCard';
