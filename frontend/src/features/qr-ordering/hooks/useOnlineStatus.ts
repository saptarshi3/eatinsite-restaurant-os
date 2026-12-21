import { useEffect } from 'react';
import { wsManager } from '@/features/qr-ordering/lib/wsManager';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';

/**
 * Tracks browser connectivity and automatically reconnects the table WebSocket
 * when network connectivity resumes.
 */
export function useOnlineStatus(): boolean {
  const isOnline = useUiStore((s) => s.isOnline);
  const setIsOnline = useUiStore((s) => s.setIsOnline);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      const { sessionId, token } = useSessionStore.getState();
      if (sessionId && token) {
        wsManager.connect(sessionId, token);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    setIsOnline(navigator.onLine);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIsOnline]);

  return isOnline;
}
