import { useCallback, useRef, useState, type TouchEvent } from 'react';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';

export interface UsePullToRefreshOptions {
  onRefresh: () => Promise<unknown> | void;
  threshold?: number;
  disabled?: boolean;
}

export interface UsePullToRefreshResult {
  pullDistance: number;
  isRefreshing: boolean;
  isReadyToRelease: boolean;
  handlers: {
    onTouchStart: (e: TouchEvent<HTMLElement>) => void;
    onTouchMove: (e: TouchEvent<HTMLElement>) => void;
    onTouchEnd: () => void;
  };
}

const MAX_PULL_PX = 104;

export function usePullToRefresh({
  onRefresh,
  threshold = 64,
  disabled = false,
}: UsePullToRefreshOptions): UsePullToRefreshResult {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const startYRef = useRef<number | null>(null);
  const hapticFiredRef = useRef(false);

  const onTouchStart = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      if (disabled || isRefreshing) return;
      if (window.scrollY > 2) return;
      const touch = e.touches[0];
      if (!touch) return;
      startYRef.current = touch.clientY;
      hapticFiredRef.current = false;
    },
    [disabled, isRefreshing],
  );

  const onTouchMove = useCallback(
    (e: TouchEvent<HTMLElement>) => {
      if (disabled || isRefreshing || startYRef.current === null) return;
      if (window.scrollY > 2) {
        startYRef.current = null;
        setPullDistance(0);
        return;
      }

      const touch = e.touches[0];
      if (!touch) return;
      const rawDelta = touch.clientY - startYRef.current;
      if (rawDelta <= 0) {
        setPullDistance(0);
        return;
      }

      // Rubber-band resistance curve
      const damped = Math.min(MAX_PULL_PX, rawDelta * 0.45);
      if (damped >= threshold && !hapticFiredRef.current) {
        hapticFiredRef.current = true;
        triggerHaptic(6);
      }
      setPullDistance(damped);
    },
    [disabled, isRefreshing, threshold],
  );

  const onTouchEnd = useCallback(() => {
    if (startYRef.current === null) return;
    startYRef.current = null;

    if (pullDistance >= threshold && !isRefreshing) {
      setIsRefreshing(true);
      setPullDistance(threshold * 0.75);
      Promise.resolve(onRefresh())
        .catch(() => {})
        .finally(() => {
          setIsRefreshing(false);
          setPullDistance(0);
        });
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, threshold, isRefreshing, onRefresh]);

  return {
    pullDistance,
    isRefreshing,
    isReadyToRelease: pullDistance >= threshold,
    handlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
    },
  };
}
