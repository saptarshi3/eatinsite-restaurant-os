import { useEffect, useState } from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';
import { motion, useReducedMotion } from 'framer-motion';
import { BellRing, BookOpen, Lock, Receipt, Utensils } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';
import type { OrderBatch, SessionStatus } from '@/features/qr-ordering/types/api';

export interface QuickActionsGridProps {
  cartCount: number;
  orders: OrderBatch[];
  sessionStatus: SessionStatus | null;
  onOpenCallWaiter: () => void;
}

function getOrderDotClass(activeOrders: OrderBatch[], totalOrders: number): string | null {
  if (totalOrders === 0) return null;
  if (activeOrders.some((o) => o.status === 'READY')) return 'bg-qr-semantic-success';
  if (activeOrders.some((o) => o.status === 'PREPARING')) return 'bg-qr-semantic-warning';
  if (activeOrders.length > 0) return 'bg-qr-semantic-info';
  return 'bg-ink-muted';
}

export function QuickActionsGrid({
  orders,
  sessionStatus,
  onOpenCallWaiter,
}: QuickActionsGridProps) {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [lockTooltipOpen, setLockTooltipOpen] = useState(false);

  const hasPlacedOrder = orders.length > 0;
  const activeOrders = orders.filter((o) => o.status !== 'SERVED');
  const orderDotClass = getOrderDotClass(activeOrders, orders.length);
  const hasActiveOrder = activeOrders.length > 0;

  useEffect(() => {
    if (!lockTooltipOpen) return;
    const timer = window.setTimeout(() => setLockTooltipOpen(false), 2600);
    return () => window.clearTimeout(timer);
  }, [lockTooltipOpen]);

  const go = (path: string) => {
    triggerHaptic(6);
    navigate(path);
  };

  const itemBase =
    'group flex flex-col items-center gap-2 rounded-qr-control py-1 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qr-accent focus-visible:ring-offset-2 focus-visible:ring-offset-qr-canvas';

  const iconBoxBase =
    'relative flex h-12 w-12 items-center justify-center rounded-qr-card border border-qr-hairline bg-qr-surface text-qr-ink-primary transition-colors group-hover:border-qr-hairline-strong group-hover:bg-qr-surface-2';

  return (
    <Tooltip.Provider delayDuration={180}>
      <section aria-label="Quick actions" className="grid grid-cols-4 gap-2">
        {/* Browse Menu */}
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          transition={SNAPPY_SPRING}
          onClick={() => go('/qr/menu')}
          className={itemBase}
        >
          <span className={cn(iconBoxBase, 'text-qr-accent-ink')}>
            <BookOpen className="h-[19px] w-[19px]" strokeWidth={1.75} />
          </span>
          <span className="text-12 font-medium leading-tight text-qr-ink-primary">Browse Menu</span>
        </motion.button>

        {/* My Orders */}
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          transition={SNAPPY_SPRING}
          onClick={() => go('/qr/orders')}
          className={itemBase}
        >
          <span className={iconBoxBase}>
            <Utensils className="h-[19px] w-[19px]" strokeWidth={1.75} />
            {orderDotClass && (
              <span
                aria-label={hasActiveOrder ? 'Active order' : 'Orders placed'}
                className={cn(
                  'absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-canvas',
                  orderDotClass,
                )}
              />
            )}
          </span>
          <span className="text-12 font-medium leading-tight text-qr-ink-primary">
            My Orders
            {hasActiveOrder && (
              <span className="ml-1 tabular-nums text-qr-accent-ink">({activeOrders.length})</span>
            )}
          </span>
        </motion.button>

        {/* Call Server */}
        <motion.button
          type="button"
          whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
          transition={SNAPPY_SPRING}
          onClick={() => {
            triggerHaptic(8);
            onOpenCallWaiter();
          }}
          className={itemBase}
        >
          <span className={iconBoxBase}>
            <BellRing className="h-[19px] w-[19px]" strokeWidth={1.75} />
          </span>
          <span className="text-12 font-medium leading-tight text-qr-ink-primary">Call Server</span>
        </motion.button>

        {/* View Bill */}
        <Tooltip.Root
          open={!hasPlacedOrder ? lockTooltipOpen : false}
          onOpenChange={(next) => {
            if (!hasPlacedOrder) setLockTooltipOpen(next);
          }}
        >
          <Tooltip.Trigger asChild>
            <motion.button
              type="button"
              aria-disabled={!hasPlacedOrder}
              whileTap={prefersReducedMotion ? undefined : { scale: hasPlacedOrder ? 0.96 : 0.99 }}
              transition={SNAPPY_SPRING}
              onClick={() => {
                if (!hasPlacedOrder) {
                  triggerHaptic([8, 30, 8]);
                  setLockTooltipOpen(true);
                  return;
                }
                go('/qr/bill');
              }}
              className={itemBase}
            >
              <span
                className={cn(
                  iconBoxBase,
                  !hasPlacedOrder
                    ? 'border-dashed border-qr-hairline-strong bg-qr-surface-2/60 text-qr-ink-muted'
                    : sessionStatus === 'PAYMENT_PENDING'
                      ? 'border-qr-accent-soft-border bg-qr-accent-soft text-qr-accent-ink'
                      : 'text-qr-ink-primary',
                )}
              >
                <Receipt className="h-[19px] w-[19px]" strokeWidth={1.75} />
                {!hasPlacedOrder && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-qr-hairline bg-qr-surface text-qr-ink-muted"
                  >
                    <Lock className="h-2.5 w-2.5" strokeWidth={2} />
                  </span>
                )}
              </span>
              <span
                className={cn(
                  'text-12 font-medium leading-tight',
                  hasPlacedOrder ? 'text-qr-ink-primary' : 'text-qr-ink-muted',
                )}
              >
                {sessionStatus === 'PAYMENT_PENDING' ? 'Pay Bill' : 'View Bill'}
              </span>
            </motion.button>
          </Tooltip.Trigger>

          {!hasPlacedOrder && (
            <Tooltip.Portal>
              <Tooltip.Content
                side="top"
                sideOffset={8}
                collisionPadding={16}
                className="z-50 max-w-[220px] rounded-qr-control border border-qr-hairline bg-qr-ink-primary px-3 py-2 text-center text-12 font-medium text-qr-ink-inverse shadow-qr-elevated"
              >
                Place an order first to view and pay your bill.
                <Tooltip.Arrow className="fill-ink-primary" />
              </Tooltip.Content>
            </Tooltip.Portal>
          )}
        </Tooltip.Root>
      </section>
    </Tooltip.Provider>
  );
}
