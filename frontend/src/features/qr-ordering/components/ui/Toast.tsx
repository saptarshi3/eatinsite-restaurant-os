import { forwardRef, useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';
import { useUiStore, type ToastMessage, type ToastVariant } from '@/features/qr-ordering/store/uiStore';

const VARIANT_STYLES: Record<ToastVariant, string> = {
  default: 'border-qr-hairline bg-qr-surface text-qr-ink-primary',
  success: 'border-qr-semantic-success/30 bg-qr-surface text-qr-ink-primary',
  warning: 'border-qr-semantic-warning/35 bg-qr-surface text-qr-ink-primary',
  danger: 'border-qr-semantic-danger/35 bg-qr-surface text-qr-ink-primary',
};

function ToastIcon({ variant = 'default' }: { variant?: ToastVariant }) {
  switch (variant) {
    case 'success':
      return <CheckCircle2 className="h-4 w-4 shrink-0 text-qr-semantic-success" />;
    case 'warning':
      return <AlertCircle className="h-4 w-4 shrink-0 text-qr-semantic-warning" />;
    case 'danger':
      return <AlertCircle className="h-4 w-4 shrink-0 text-qr-semantic-danger" />;
    default:
      return <Info className="h-4 w-4 shrink-0 text-qr-accent" />;
  }
}

const ToastItem=forwardRef<HTMLDivElement,{toast:ToastMessage}>(function ToastItem({toast},ref) {
  const dismissToast = useUiStore((s) => s.dismissToast);

  useEffect(() => {
    const duration = toast.durationMs ?? 3600;
    if (duration <= 0) return;
    const timer = window.setTimeout(() => {
      dismissToast(toast.id);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [toast.id, toast.durationMs, dismissToast]);

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={SNAPPY_SPRING}
      role="status"
      aria-live="polite"
      className={cn(
        'pointer-events-auto flex w-full items-center gap-3 rounded-qr-card border px-4 py-3 shadow-qr-elevated',
        VARIANT_STYLES[toast.variant ?? 'default'],
      )}
    >
      <ToastIcon variant={toast.variant} />
      <div className="min-w-0 flex-1">
        <p className="text-13 font-medium leading-tight text-qr-ink-primary">{toast.title}</p>
        {toast.description && (
          <p className="mt-0.5 text-12 leading-snug text-qr-ink-secondary">{toast.description}</p>
        )}
      </div>

      {toast.actionLabel && toast.onAction && (
        <button
          type="button"
          onClick={() => {
            toast.onAction?.();
            dismissToast(toast.id);
          }}
          className="min-h-[44px] shrink-0 rounded-qr-control px-2.5 text-13 font-semibold text-qr-accent-ink hover:bg-qr-accent-soft"
        >
          {toast.actionLabel}
        </button>
      )}

      <button
        type="button"
        onClick={() => dismissToast(toast.id)}
        aria-label="Dismiss notification"
        className="-mr-1.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-qr-ink-muted transition-colors hover:bg-qr-surface-2 hover:text-qr-ink-primary"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  );
});

export function ToastViewport() {
  const toasts = useUiStore((s) => s.toasts);

  return (
    <div
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-[calc(88px+var(--safe-bottom))] z-[60]',
        'mx-auto flex w-full max-w-[430px] flex-col gap-2 px-5',
      )}
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} />
        ))}
      </AnimatePresence>
    </div>
  );
}
