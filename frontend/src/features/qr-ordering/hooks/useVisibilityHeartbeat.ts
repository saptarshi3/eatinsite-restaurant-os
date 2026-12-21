import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { sendSessionHeartbeat } from '@/features/qr-ordering/api/endpoints';
import { wsManager } from '@/features/qr-ordering/lib/wsManager';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';

const MIN_HEARTBEAT_INTERVAL_MS = 20_000;

/**
 * Sends a lightweight session heartbeat when the user returns to the foreground
 * or on a periodic cadence while active, and refreshes core session queries.
 */
export function useVisibilityHeartbeat(enabled = true): void {
  const queryClient = useQueryClient();
  const token = useSessionStore((s) => s.token);
  const sessionId = useSessionStore((s) => s.sessionId);
  const lastPingRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled || !token || !sessionId) return;

    const ping = () => {
      const now = Date.now();
      if (now - lastPingRef.current < MIN_HEARTBEAT_INTERVAL_MS) return;
      lastPingRef.current = now;
      void sendSessionHeartbeat().catch(() => {
        // 401/403 are handled globally in apiRequest; ignore transient failures
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        ping();
        wsManager.connect(sessionId, token);
        void queryClient.invalidateQueries({ queryKey: ['session'] });
        void queryClient.invalidateQueries({ queryKey: ['orders'] });
        void queryClient.invalidateQueries({ queryKey: ['cart'] });
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        ping();
      }
    }, 60_000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.clearInterval(interval);
    };
  }, [enabled, token, sessionId, queryClient]);
}
