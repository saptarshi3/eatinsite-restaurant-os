import { type ReactNode } from 'react';
import { Smartphone, UtensilsCrossed } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';

export interface MobileFrameProps {
  children: ReactNode;
  allowDesktopPreview?: boolean;
  className?: string;
}

export function MobileFrame({
  children,
  allowDesktopPreview = false,
  className,
}: MobileFrameProps) {
  const branding = useSessionStore((s) => s.branding);
  const tableLabel = useSessionStore((s) => s.tableLabel);

  return (
    <>
      {/* Mobile experience (<= 500px, or desktop preview mode) */}
      <div
        className={cn(
          'relative mx-auto min-h-[100dvh] w-full max-w-[430px] bg-qr-canvas text-qr-ink-primary',
          allowDesktopPreview
            ? 'block min-[501px]:my-6 min-[501px]:min-h-[844px] min-[501px]:overflow-hidden min-[501px]:rounded-[36px] min-[501px]:border min-[501px]:border-qr-hairline min-[501px]:shadow-qr-elevated'
            : 'min-[501px]:hidden',
          className,
        )}
      >
        {children}
      </div>

      {/* Desktop / Tablet Guard (> 500px) */}
      {!allowDesktopPreview && (
        <div className="hidden min-h-[100dvh] w-full items-center justify-center bg-qr-canvas px-6 py-12 min-[501px]:flex">
          <div className="w-full max-w-[400px] rounded-[28px] border border-qr-hairline bg-qr-surface p-8 text-center shadow-qr-elevated">
            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-qr-hairline bg-qr-surface-2">
              {branding.logoUrl ? (
                <img
                  src={branding.logoUrl}
                  alt={branding.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <UtensilsCrossed className="h-7 w-7 text-qr-accent" strokeWidth={1.75} />
              )}
            </div>

            {branding.name && (
              <p className="text-12 font-semibold uppercase tracking-[0.12em] text-qr-ink-muted">
                {branding.name}
              </p>
            )}

            <h1 className="mt-2 font-qr-display text-24 font-semibold text-qr-ink-primary">
              Please open this on your phone
            </h1>

            <p className="mt-3 text-15 leading-relaxed text-qr-ink-secondary">
              This table ordering experience is crafted exclusively for mobile screens. Scan the QR
              code on your table with your phone&apos;s camera to browse and order.
            </p>

            {tableLabel && (
              <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-qr-hairline bg-qr-surface-2 px-3.5 py-1.5 text-13 font-medium text-qr-ink-primary">
                <Smartphone className="h-4 w-4 text-qr-accent" />
                <span>{tableLabel}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
