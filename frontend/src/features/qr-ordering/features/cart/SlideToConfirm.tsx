import { useEffect, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type PanInfo,
  type ValueAnimationTransition,
} from 'framer-motion';
import { ArrowRight, ChevronsRight, Loader2 } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';

export interface SlideToConfirmProps {
  onConfirm: () => void;
  disabled?: boolean;
  loading?: boolean;
  label?: string;
  loadingLabel?: string;
  className?: string;
}

const THUMB_WIDTH = 56;
const TRACK_PADDING = 4;
const CONFIRM_THRESHOLD_RATIO = 0.85;
const SPRING_ANIM = SNAPPY_SPRING as ValueAnimationTransition<number>;

export function SlideToConfirm({
  onConfirm,
  disabled = false,
  loading = false,
  label = 'Slide to send to kitchen',
  loadingLabel = 'Sending to kitchen...',
  className,
}: SlideToConfirmProps) {
  const prefersReducedMotion = useReducedMotion();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [maxDragX, setMaxDragX] = useState(0);

  const x = useMotionValue(0);
  const fillWidth = useTransform(x, (val) => Math.max(THUMB_WIDTH, val + THUMB_WIDTH));
  const labelOpacity = useTransform(x, [0, Math.max(40, maxDragX * 0.55)], [1, 0]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const updateBounds = () => {
      const width = el.getBoundingClientRect().width;
      setMaxDragX(Math.max(0, width - THUMB_WIDTH - TRACK_PADDING * 2));
    };

    updateBounds();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateBounds);
      return () => window.removeEventListener('resize', updateBounds);
    }

    const observer = new ResizeObserver(updateBounds);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Reset thumb back to start if submission finishes without unmounting (e.g. error retry)
  useEffect(() => {
    if (!loading) {
      animate(x, 0, SPRING_ANIM);
    }
  }, [loading, x]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (disabled || loading || maxDragX <= 0) {
      animate(x, 0, SPRING_ANIM);
      return;
    }

    const currentX = Math.max(x.get(), info.offset.x);
    if (currentX >= maxDragX * CONFIRM_THRESHOLD_RATIO) {
      triggerHaptic([12, 30, 12]);
      animate(x, maxDragX, SPRING_ANIM);
      onConfirm();
      return;
    }

    animate(x, 0, SPRING_ANIM);
  };

  const isInteractive = !disabled && !loading && !prefersReducedMotion;

  return (
    <div
      ref={trackRef}
      aria-disabled={disabled || loading}
      className={cn(
        'relative flex h-14 w-full select-none items-center overflow-hidden rounded-full border border-qr-hairline bg-qr-surface-2 p-1 shadow-inner',
        (disabled || loading) && 'opacity-65',
        className,
      )}
    >
      {/* Dynamic accent track fill */}
      <motion.div
        aria-hidden="true"
        style={{ width: fillWidth }}
        className="pointer-events-none absolute left-1 top-1 bottom-1 rounded-full bg-qr-accent/15"
      />

      {/* Centered prompt label */}
      <motion.span
        style={{ opacity: loading ? 1 : labelOpacity }}
        className="pointer-events-none relative z-10 w-full px-16 text-center text-13 font-semibold text-qr-ink-primary"
      >
        {loading ? loadingLabel : label}
      </motion.span>

      {/* Draggable thumb */}
      <motion.div
        drag={isInteractive ? 'x' : false}
        dragConstraints={{ left: 0, right: maxDragX }}
        dragElastic={0}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        style={{ x }}
        whileTap={isInteractive ? { scale: 0.96 } : undefined}
        aria-hidden="true"
        className={cn(
          'absolute left-1 top-1 z-20 flex h-12 w-14 items-center justify-center rounded-full bg-qr-accent text-qr-accent-contrast shadow-qr-card',
          isInteractive ? 'cursor-grab touch-none active:cursor-grabbing' : 'cursor-default',
        )}
      >
        {loading ? (
          <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
        ) : prefersReducedMotion ? (
          <ArrowRight className="h-5 w-5" />
        ) : (
          <ChevronsRight className="h-5 w-5" />
        )}
      </motion.div>
    </div>
  );
}
