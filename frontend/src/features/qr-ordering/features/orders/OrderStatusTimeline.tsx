import { motion, useReducedMotion } from 'framer-motion';
import { Bell, Check, ChefHat, Clock, UtensilsCrossed } from 'lucide-react';
import { ORDER_TIMELINE_STEPS } from '@/features/qr-ordering/features/orders/orderUtils';
import { cn } from '@/features/qr-ordering/lib/cn';
import type { OrderStatus } from '@/features/qr-ordering/types/api';

export interface OrderStatusTimelineProps {
  status: OrderStatus;
  className?: string;
}

function getStepIcon(status: OrderStatus) {
  switch (status) {
    case 'PLACED':
      return Clock;
    case 'ACCEPTED':
      return Check;
    case 'PREPARING':
      return ChefHat;
    case 'READY':
      return Bell;
    case 'SERVED':
    case 'CANCELLED':
      return UtensilsCrossed;
  }
}

export function OrderStatusTimeline({ status, className }: OrderStatusTimelineProps) {
  const prefersReducedMotion = useReducedMotion();

  const activeIndex = Math.max(
    0,
    ORDER_TIMELINE_STEPS.findIndex((step) => step.status === status),
  );
  const progressPercent = (activeIndex / (ORDER_TIMELINE_STEPS.length - 1)) * 100;
  const isServed = status === 'SERVED';

  return (
    <div
      className={cn('relative pt-1', className)}
      role="list"
      aria-label="Order preparation progress"
    >
      {/* Background & Animated Progress Track connecting first and last step centers */}
      <div
        aria-hidden="true"
        className="absolute left-[10%] right-[10%] top-[17px] h-[2px] rounded-full bg-qr-surface-2"
      >
        <motion.div
          initial={false}
          animate={{ width: `${progressPercent}%` }}
          transition={
            prefersReducedMotion ? { duration: 0 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
          }
          className={cn('h-full rounded-full', isServed ? 'bg-qr-semantic-success' : 'bg-qr-accent')}
        />
      </div>

      {/* 5 Stepper Nodes */}
      <div className="relative grid grid-cols-5">
        {ORDER_TIMELINE_STEPS.map((step, index) => {
          const isCompleted = index < activeIndex || (index === activeIndex && isServed);
          const isCurrent = index === activeIndex && !isServed;
          const Icon = getStepIcon(step.status);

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
                    animate={{ scale: [1, 1.55, 1], opacity: [0.45, 0, 0.45] }}
                    transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                    className="absolute inset-0 rounded-full bg-qr-accent/30"
                  />
                )}
                <div
                  className={cn(
                    'relative z-10 flex h-7 w-7 items-center justify-center rounded-full border transition-colors',
                    isCompleted &&
                      (isServed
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
                    <Icon className="h-3.5 w-3.5" strokeWidth={isCurrent ? 2.1 : 1.75} />
                  )}
                </div>
              </div>

              <span
                className={cn(
                  'mt-1.5 whitespace-nowrap text-[11px] leading-tight',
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
  );
}
