import { motion, useReducedMotion } from 'framer-motion';
import { BellRing, Check, Clock, MessageSquareText } from 'lucide-react';
import { StatusBadge } from '@/features/qr-ordering/components/ui/StatusBadge';
import { formatServiceTime, SERVICE_TIMELINE_STEPS } from '@/features/qr-ordering/features/service/serviceUtils';
import { cn } from '@/features/qr-ordering/lib/cn';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import type { ServiceRequest } from '@/features/qr-ordering/types/api';

export interface ServiceRequestProgressCardProps {
  request: ServiceRequest;
  className?: string;
}

export function ServiceRequestProgressCard({
  request,
  className,
}: ServiceRequestProgressCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const locale = useSessionStore((s) => s.branding.currencyLocale);

  const activeIndex = Math.max(
    0,
    SERVICE_TIMELINE_STEPS.findIndex((step) => step.status === request.status),
  );
  const progressPercent = (activeIndex / (SERVICE_TIMELINE_STEPS.length - 1)) * 100;
  const isResolved = request.status === 'RESOLVED';

  const sentTime = formatServiceTime(request.createdAt, locale);
  const acknowledgedTime = formatServiceTime(request.acknowledgedAt, locale);
  const resolvedTime = formatServiceTime(request.resolvedAt, locale);

  return (
    <div
      className={cn('rounded-qr-card border border-qr-hairline bg-qr-surface p-4 shadow-qr-card', className)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-12 font-medium uppercase tracking-[0.06em] text-qr-ink-muted">
            Active Request
          </p>
          <h3 className="mt-0.5 truncate font-qr-display text-17 font-semibold text-qr-ink-primary">
            {request.label ?? request.type}
          </h3>
        </div>
        <StatusBadge status={request.status} className="shrink-0" />
      </div>

      {/* Animated 3-Step Timeline */}
      <div className="relative mt-5 px-2" role="list" aria-label="Service request progress">
        {/* Track connecting step centers */}
        <div
          aria-hidden="true"
          className="absolute left-[16.666%] right-[16.666%] top-[13px] h-[2px] rounded-full bg-qr-surface-2"
        >
          <motion.div
            initial={false}
            animate={{ width: `${progressPercent}%` }}
            transition={
              prefersReducedMotion ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
            }
            className={cn('h-full rounded-full', isResolved ? 'bg-qr-semantic-success' : 'bg-qr-accent')}
          />
        </div>

        <div className="relative grid grid-cols-3">
          {SERVICE_TIMELINE_STEPS.map((step, index) => {
            const isCompleted = index < activeIndex || (index === activeIndex && isResolved);
            const isCurrent = index === activeIndex && !isResolved;

            return (
              <div
                key={step.status}
                role="listitem"
                aria-current={isCurrent ? 'step' : undefined}
                className="flex flex-col items-center text-center"
              >
                <div className="relative flex h-7 w-7 items-center justify-center">
                  {isCurrent && !prefersReducedMotion && (
                    <motion.span
                      aria-hidden="true"
                      animate={{ scale: [1, 1.5, 1], opacity: [0.45, 0, 0.45] }}
                      transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                      className="absolute inset-0 rounded-full bg-qr-accent/30"
                    />
                  )}
                  <div
                    className={cn(
                      'relative z-10 flex h-7 w-7 items-center justify-center rounded-full border transition-colors',
                      isCompleted &&
                        (isResolved
                          ? 'border-qr-semantic-success bg-qr-semantic-success text-white'
                          : 'border-qr-accent bg-qr-accent text-qr-accent-contrast'),
                      isCurrent && 'border-2 border-qr-accent bg-qr-surface text-qr-accent shadow-sm',
                      !isCompleted &&
                        !isCurrent &&
                        'border-qr-hairline-strong bg-qr-surface-2 text-qr-ink-muted',
                    )}
                  >
                    {isCompleted ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    ) : (
                      <span
                        className={cn(
                          'h-2 w-2 rounded-full',
                          isCurrent ? 'bg-qr-accent' : 'bg-qr-ink-muted/60',
                        )}
                      />
                    )}
                  </div>
                </div>

                <span
                  className={cn(
                    'mt-2 text-12 leading-tight',
                    isCurrent
                      ? 'font-semibold text-qr-ink-primary'
                      : isCompleted
                        ? 'font-medium text-qr-ink-secondary'
                        : 'text-qr-ink-muted',
                  )}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Note */}
      {request.note && (
        <div className="mt-4 flex items-start gap-2 rounded-qr-control border border-qr-hairline bg-qr-surface-2/60 px-3 py-2.5 text-13 text-qr-ink-secondary">
          <MessageSquareText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-qr-ink-muted" />
          <p className="leading-snug">{request.note}</p>
        </div>
      )}

      {/* Timestamps */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-qr-hairline pt-3 text-12 text-qr-ink-secondary">
        {sentTime && (
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="h-3.5 w-3.5 text-qr-ink-muted" />
            Sent {sentTime}
          </span>
        )}
        {acknowledgedTime && (
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <BellRing className="h-3.5 w-3.5 text-qr-semantic-warning" />
            Acknowledged {acknowledgedTime}
          </span>
        )}
        {resolvedTime && (
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Check className="h-3.5 w-3.5 text-qr-semantic-success" />
            Resolved {resolvedTime}
          </span>
        )}
      </div>

      {/* Duplicate Prevention Explanation */}
      {!isResolved && (
        <div className="mt-3.5 rounded-qr-control border border-qr-accent-soft-border bg-qr-accent-soft px-3.5 py-2.5 text-13 leading-snug text-qr-ink-primary">
          A team member has your request and is on the way.
        </div>
      )}
    </div>
  );
}
