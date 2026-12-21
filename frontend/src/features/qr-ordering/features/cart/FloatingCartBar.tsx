import { useCallback, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { ChevronRight, ShoppingBag } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { getCart } from '@/features/qr-ordering/api/endpoints';
import { CART_QUERY_KEY, useFormatMoney } from '@/features/qr-ordering/features/cart/cartUtils';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { GENTLE_SPRING } from '@/features/qr-ordering/lib/motion';
import { useCartStore } from '@/features/qr-ordering/store/cartStore';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';

const ALLOWED_PATHS = new Set(['/qr', '/qr/menu', '/qr/search']);

export function FloatingCartBar() {
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const formatMoney = useFormatMoney();

  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const wsStatus = useUiStore((s) => s.wsStatus);
  const localCart = useCartStore((s) => s.localCart);
  const hasSession = Boolean(token && sessionId);

  const isAllowedRoute = ALLOWED_PATHS.has(location.pathname);

  const { data: serverCart } = useQuery({
    queryKey: CART_QUERY_KEY,
    queryFn: ({ signal }) => getCart(signal),
    enabled: hasSession,
    refetchInterval: wsStatus === 'polling' ? 8000 : false,
  });

  const cart = hasSession ? serverCart : localCart;

  const itemCount = cart?.itemCount ?? 0;
  const subtotal = cart?.subtotal ?? 0;
  const isVisible = isAllowedRoute && itemCount > 0;

  const badgeRef = useRef<HTMLSpanElement | null>(null);
  const prevCountRef = useRef(itemCount);
  const badgeControls = useAnimationControls();

  const measureBadgeRect = useCallback(() => {
    const el = badgeRef.current;
    if (!el || !isVisible) {
      useUiStore.getState().setCartBadgeTargetRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    useUiStore.getState().setCartBadgeTargetRect({
      x: rect.left,
      y: rect.top,
      width: rect.width,
      height: rect.height,
    });
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) {
      useUiStore.getState().setCartBadgeTargetRect(null);
      return;
    }

    measureBadgeRect();

    const handleResize = () => measureBadgeRect();
    window.addEventListener('resize', handleResize);

    const el = badgeRef.current;
    let observer: ResizeObserver | null = null;
    if (el && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => measureBadgeRect());
      observer.observe(el);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [isVisible, itemCount, measureBadgeRect]);

  useEffect(() => {
    const prevCount = prevCountRef.current;
    prevCountRef.current = itemCount;

    if (!isVisible || prefersReducedMotion) return;
    if (itemCount > prevCount && prevCount >= 0) {
      void badgeControls.start({
        scale: [1, 1.24, 0.94, 1],
        transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
      });
    }
  }, [itemCount, isVisible, prefersReducedMotion, badgeControls]);

  const handleOpenCart = () => {
    triggerHaptic(8);
    navigate('/qr/cart');
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="floating-cart-bar"
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 24 }}
          animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
          transition={GENTLE_SPRING}
          onAnimationComplete={measureBadgeRect}
          className="pointer-events-none fixed inset-x-0 bottom-[calc(64px+var(--safe-bottom))] z-40 mx-auto w-full max-w-[430px] px-4 pb-2"
        >
          <motion.button
            type="button"
            onClick={handleOpenCart}
            whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
            aria-label={`View cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}, ${formatMoney(subtotal)}`}
            className="pointer-events-auto flex min-h-[52px] w-full items-center justify-between gap-3 rounded-qr-control bg-qr-accent px-4 py-2 text-qr-accent-contrast shadow-qr-elevated transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qr-accent focus-visible:ring-offset-2"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <motion.span
                ref={badgeRef}
                animate={badgeControls}
                className="inline-flex h-7 min-w-[28px] shrink-0 items-center justify-center gap-1 rounded-[7px] bg-white/16 px-2 tabular-nums text-12 font-semibold"
              >
                <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{itemCount}</span>
              </motion.span>

              <div className="flex min-w-0 items-center gap-2 truncate text-13">
                <span className="font-medium opacity-90">
                  {itemCount} {itemCount === 1 ? 'item' : 'items'}
                </span>
                <span className="h-3 w-px bg-white/25" aria-hidden="true" />
                <span className="tabular-nums text-15 font-semibold leading-none">
                  {formatMoney(subtotal)}
                </span>
              </div>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1 text-13 font-semibold tracking-[0.01em]">
              <span>View cart</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
