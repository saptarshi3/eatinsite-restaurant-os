import { Clock, Lock, RotateCw } from 'lucide-react';
import { Button } from '@/features/qr-ordering/components/ui/Button';
import { Skeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { getReadOnlySessionCopy, useFormatMoney } from '@/features/qr-ordering/features/cart/cartUtils';
import { cn } from '@/features/qr-ordering/lib/cn';
import type { OrderQuoteResponse, SessionStatus } from '@/features/qr-ordering/types/api';

export interface ReadOnlySessionBannerProps {
  status: SessionStatus | null;
  className?: string;
}

export function ReadOnlySessionBanner({ status, className }: ReadOnlySessionBannerProps) {
  if (!status) return null;
  const copy = getReadOnlySessionCopy(status);

  return (
    <div
      role="status"
      className={cn(
        'rounded-qr-card border border-qr-semantic-warning/30 bg-qr-semantic-warning-soft/55 p-4',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-qr-surface text-qr-semantic-warning shadow-sm">
            <Lock className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-15 font-semibold text-qr-ink-primary">{copy.title}</p>
            <p className="mt-0.5 text-13 leading-snug text-qr-ink-secondary">{copy.description}</p>
          </div>
        </div>
        <StatusBadge status={status} className="shrink-0" />
      </div>
    </div>
  );
}

export interface QuoteBreakdownPanelProps {
  quote?: OrderQuoteResponse;
  fallbackSubtotal?: number;
  isRecalculating: boolean;
  isError?: boolean;
  onRetry?: () => void;
  showPrepTime?: boolean;
  title?: string;
  className?: string;
}

function AmountCell({
  loading,
  value,
  emphasize = false,
}: {
  loading: boolean;
  value: string;
  emphasize?: boolean;
}) {
  if (loading) {
    return <Skeleton className={cn('ml-auto', emphasize ? 'h-5 w-20' : 'h-4 w-16')} rounded="sm" />;
  }
  return (
    <span
      className={cn(
        'tabular-nums',
        emphasize ? 'text-17 font-semibold text-qr-ink-primary' : 'text-13 text-qr-ink-primary',
      )}
    >
      {value}
    </span>
  );
}

export function QuoteBreakdownPanel({
  quote,
  fallbackSubtotal = 0,
  isRecalculating,
  isError = false,
  onRetry,
  showPrepTime = false,
  title = 'Order summary',
  className,
}: QuoteBreakdownPanelProps) {
  const formatMoney = useFormatMoney();
  const displaySubtotal = quote?.subtotal ?? fallbackSubtotal;

  return (
    <section
      aria-label={title}
      className={cn('rounded-qr-card border border-qr-hairline bg-qr-surface p-4 shadow-qr-card', className)}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-qr-display text-15 font-semibold text-qr-ink-primary">{title}</h2>
        {showPrepTime && quote?.estimatedPrepMinutes != null && quote.estimatedPrepMinutes > 0 && (
          <span className="inline-flex items-center gap-1 rounded-full bg-qr-surface-2 px-2.5 py-1 text-12 font-medium text-qr-ink-secondary">
            <Clock className="h-3.5 w-3.5 text-qr-ink-muted" aria-hidden="true" />
            <span className="tabular-nums">~{quote.estimatedPrepMinutes} min prep</span>
          </span>
        )}
      </div>

      {isError && !quote ? (
        <div className="flex items-center justify-between gap-3 rounded-qr-control border border-qr-semantic-danger/25 bg-qr-semantic-danger-soft/45 px-3 py-2.5">
          <p className="text-13 text-qr-ink-primary">
            Unable to fetch taxes and total from the server.
          </p>
          {onRetry && (
            <Button
              size="sm"
              variant="secondary"
              onClick={onRetry}
              leftIcon={<RotateCw className="h-3.5 w-3.5" />}
            >
              Retry
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-3 text-13">
            <span className="text-qr-ink-secondary">Subtotal</span>
            <AmountCell loading={isRecalculating && !quote} value={formatMoney(displaySubtotal)} />
          </div>

          {isRecalculating && !quote ? (
            <>
              <div className="flex items-center justify-between gap-3 text-13">
                <Skeleton className="h-4 w-24" rounded="sm" />
                <Skeleton className="h-4 w-14" rounded="sm" />
              </div>
              <div className="flex items-center justify-between gap-3 text-13">
                <Skeleton className="h-4 w-20" rounded="sm" />
                <Skeleton className="h-4 w-14" rounded="sm" />
              </div>
            </>
          ) : (
            <>
              {quote?.taxes.map((tax, idx) => (
                <div
                  key={`${tax.label}-${idx}`}
                  className="flex items-center justify-between gap-3 text-13"
                >
                  <span className="text-qr-ink-secondary">
                    {tax.label}
                    {tax.ratePercent != null ? ` (${tax.ratePercent}%)` : ''}
                  </span>
                  <AmountCell loading={isRecalculating} value={formatMoney(tax.amount)} />
                </div>
              ))}

              {quote?.serviceCharge != null && quote.serviceCharge > 0 && (
                <div className="flex items-center justify-between gap-3 text-13">
                  <span className="text-qr-ink-secondary">Service charge</span>
                  <AmountCell loading={isRecalculating} value={formatMoney(quote.serviceCharge)} />
                </div>
              )}

              {quote?.discount != null && quote.discount > 0 && (
                <div className="flex items-center justify-between gap-3 text-13">
                  <span className="text-qr-semantic-success">Discount</span>
                  {isRecalculating ? (
                    <Skeleton className="ml-auto h-4 w-16" rounded="sm" />
                  ) : (
                    <span className="tabular-nums text-13 font-medium text-qr-semantic-success">
                      -{formatMoney(quote.discount)}
                    </span>
                  )}
                </div>
              )}
            </>
          )}

          <div className="border-t border-dashed border-qr-hairline pt-2.5">
            <div className="flex items-center justify-between gap-3">
              <span className="font-qr-display text-15 font-semibold text-qr-ink-primary">
                Estimated total
              </span>
              <AmountCell
                loading={isRecalculating || !quote}
                value={quote ? formatMoney(quote.total) : formatMoney(displaySubtotal)}
                emphasize
              />
            </div>
            {isError && quote && onRetry && (
              <div className="mt-2 flex items-center justify-between gap-2 text-12 text-qr-semantic-danger">
                <span>Could not refresh latest quote.</span>
                <button
                  type="button"
                  onClick={onRetry}
                  className="min-h-[44px] px-2 font-semibold underline underline-offset-2"
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
