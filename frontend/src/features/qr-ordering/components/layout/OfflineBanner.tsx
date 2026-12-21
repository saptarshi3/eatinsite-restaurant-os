import { AnimatePresence, motion } from 'framer-motion';
import { RefreshCw, WifiOff } from 'lucide-react';
import { useUiStore } from '@/features/qr-ordering/store/uiStore';

export function OfflineBanner() {
  const isOnline = useUiStore((s) => s.isOnline);
  const wsStatus = useUiStore((s) => s.wsStatus);

  const showOffline = !isOnline;
  const showPollingFallback = isOnline && wsStatus === 'polling';

  return (
    <AnimatePresence>
      {(showOffline || showPollingFallback) && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="sticky top-0 z-40 overflow-hidden"
        >
          {showOffline ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 bg-qr-semantic-danger px-4 py-2 text-12 font-medium text-white"
            >
              <WifiOff className="h-3.5 w-3.5 shrink-0" />
              <span>You&apos;re offline. Reconnecting automatically when signal returns.</span>
            </div>
          ) : (
            <div
              role="status"
              className="flex items-center justify-center gap-2 bg-qr-surface-2 px-4 py-1.5 text-12 font-medium text-qr-ink-secondary border-b border-qr-hairline"
            >
              <RefreshCw className="h-3 w-3 shrink-0 animate-spin text-qr-accent-ink motion-reduce:animate-none" />
              <span>Live updates switched to periodic sync</span>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
