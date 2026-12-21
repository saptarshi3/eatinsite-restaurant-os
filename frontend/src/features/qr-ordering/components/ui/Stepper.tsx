import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';

export interface StepperProps {
  value: number;
  onChange: (nextValue: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  showTrashAtMin?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  ariaLabelPrefix?: string;
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 99,
  disabled = false,
  showTrashAtMin = false,
  size = 'md',
  className,
  ariaLabelPrefix = 'Quantity',
}: StepperProps) {
  const prevValueRef = useRef(value);
  const direction = value >= prevValueRef.current ? 1 : -1;
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    prevValueRef.current = value;
  }, [value]);

  const canDecrement = !disabled && value > min;
  const canIncrement = !disabled && value < max;

  const handleDecrement = () => {
    if (!canDecrement) return;
    triggerHaptic(8);
    onChange(Math.max(min, value - 1));
  };

  const handleIncrement = () => {
    if (!canIncrement) return;
    triggerHaptic(8);
    onChange(Math.min(max, value + 1));
  };

  const isTrash = showTrashAtMin && value === 1 && min === 0;

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border border-qr-hairline bg-qr-surface-2',
        size === 'sm' ? 'h-11 px-0.5' : 'h-11 px-1',
        disabled && 'opacity-50',
        className,
      )}
      role="group"
      aria-label={ariaLabelPrefix}
    >
      <motion.button
        type="button"
        whileTap={canDecrement ? { scale: 0.9 } : undefined}
        transition={SNAPPY_SPRING}
        disabled={!canDecrement}
        onClick={handleDecrement}
        aria-label={isTrash ? `Remove ${ariaLabelPrefix}` : `Decrease ${ariaLabelPrefix}`}
        className="flex h-11 w-11 items-center justify-center rounded-full text-qr-ink-primary transition-colors hover:bg-qr-surface disabled:pointer-events-none disabled:opacity-35"
      >
        {isTrash ? (
          <Trash2 className="h-4 w-4 text-qr-semantic-danger" />
        ) : (
          <Minus className="h-4 w-4" />
        )}
      </motion.button>

      <div className="relative flex h-6 min-w-[28px] items-center justify-center overflow-hidden px-1">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.span
            key={value}
            custom={direction}
            initial={
              prefersReducedMotion ? { opacity: 0 } : { y: direction > 0 ? 14 : -14, opacity: 0 }
            }
            animate={prefersReducedMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
            exit={
              prefersReducedMotion ? { opacity: 0 } : { y: direction > 0 ? -14 : 14, opacity: 0 }
            }
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="tabular-nums text-15 font-semibold text-qr-ink-primary"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>

      <motion.button
        type="button"
        whileTap={canIncrement ? { scale: 0.9 } : undefined}
        transition={SNAPPY_SPRING}
        disabled={!canIncrement}
        onClick={handleIncrement}
        aria-label={`Increase ${ariaLabelPrefix}`}
        className="flex h-11 w-11 items-center justify-center rounded-full text-qr-ink-primary transition-colors hover:bg-qr-surface disabled:pointer-events-none disabled:opacity-35"
      >
        <Plus className="h-4 w-4" />
      </motion.button>
    </div>
  );
}
