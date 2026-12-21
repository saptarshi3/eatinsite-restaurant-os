/**
 * Shared mobile-frame shell for guest QR ordering routes (`/qr/*`).
 *
 * Applies per-restaurant theme/accent branding variables, manages the single session-scoped
 * native WebSocket/STOMP connection via `wsManager`, tracks online/visibility heartbeats, and
 * guards unauthenticated live navigation back to `/qr`.
 */
import '@/features/qr-ordering/styles/index.css';
import { Suspense, useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { matchPath, Navigate, Outlet, useLocation } from 'react-router-dom';
import { isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { BottomNav } from '@/features/qr-ordering/components/layout/BottomNav';
import { isBottomNavHidden } from '@/features/qr-ordering/components/layout/navVisibility';
import { GlobalOverlays } from '@/features/qr-ordering/components/layout/GlobalOverlays';
import { MobileFrame } from '@/features/qr-ordering/components/layout/MobileFrame';
import { OfflineBanner } from '@/features/qr-ordering/components/layout/OfflineBanner';
import { MenuCardSkeleton } from '@/features/qr-ordering/components/ui/Skeleton';
import { FloatingCartBar } from '@/features/qr-ordering/features/cart/FloatingCartBar';
import { useOnlineStatus } from '@/features/qr-ordering/hooks/useOnlineStatus';
import { useVisibilityHeartbeat } from '@/features/qr-ordering/hooks/useVisibilityHeartbeat';
import { applyRestaurantBranding, applyThemeMode } from '@/features/qr-ordering/lib/branding';
import { sharedAxisVariants } from '@/features/qr-ordering/lib/motion';
import { wsManager } from '@/features/qr-ordering/lib/wsManager';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';

function RouteFallback() {
  return (
    <div className="space-y-4 px-5 py-8">
      <MenuCardSkeleton />
      <MenuCardSkeleton />
      <MenuCardSkeleton />
    </div>
  );
}

export function AppShell() {
  const location = useLocation();
  const prefersReducedMotion = useReducedMotion();

  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const themeMode = useSessionStore((s) => s.themeMode);
  const branding = useSessionStore((s) => s.branding);
  const mockMode = isMockModeEnabled();

  useOnlineStatus();
  useVisibilityHeartbeat(Boolean(token && sessionId));

  // Keep system theme synced when user chooses 'system'
  useEffect(() => {
    applyThemeMode(themeMode);
    if (themeMode !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeMode('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [themeMode]);

  // Apply restaurant accent scale whenever branding updates
  useEffect(() => {
    applyRestaurantBranding(branding);
  }, [branding]);

  // Maintain single session-scoped STOMP/SockJS connection
  useEffect(() => {
    if (sessionId && token) {
      wsManager.connect(sessionId, token);
      return () => {
        wsManager.disconnect();
      };
    }
    wsManager.disconnect();
    return undefined;
  }, [mockMode, sessionId, token]);

  const path = location.pathname;
  const menuRoute = path === '/qr/menu' || path === '/qr/search' || Boolean(matchPath('/qr/item/:id', path));
  const liveRoute = menuRoute || ['/qr/cart','/qr/review','/qr/orders','/qr/bill','/qr/payment/status'].includes(path);
  const entryRoute = Boolean(matchPath('/qr/t/:token', path)) || (Boolean(matchPath('/qr/:restaurantSlug/:tableToken', path)) && !menuRoute && path !== '/qr/payment/status' && path !== '/qr/__preview');
  if (!mockMode && !entryRoute) {
    if (token && sessionId && !liveRoute) return <Navigate to="/qr/menu" replace />;
    if ((!token || !sessionId) && path !== '/qr') return <Navigate to="/qr" replace />;
  }

  const allowDesktopPreview = true;
  const navHidden = isBottomNavHidden(location.pathname);

  return (
    <div className="qr-app">
      <MobileFrame allowDesktopPreview={allowDesktopPreview}>
      <OfflineBanner />

      <main
        className={
          navHidden ? 'min-h-[100dvh] pb-safe' : 'min-h-[100dvh] pb-[calc(96px+var(--safe-bottom))]'
        }
      >
        <Suspense fallback={<RouteFallback />}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              variants={prefersReducedMotion ? undefined : sharedAxisVariants}
              initial={prefersReducedMotion ? false : 'initial'}
              animate="animate"
              exit={prefersReducedMotion ? undefined : 'exit'}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </main>

      <FloatingCartBar />
      <BottomNav />
      <GlobalOverlays />
      </MobileFrame>
    </div>
  );
}
