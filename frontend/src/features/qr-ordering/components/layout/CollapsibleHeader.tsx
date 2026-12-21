import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';

export interface CollapsibleHeaderProps {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  showBack?: boolean;
  onBack?: () => void;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  collapseThreshold?: number;
  className?: string;
}

export function CollapsibleHeader({
  title,
  subtitle,
  eyebrow,
  showBack = false,
  onBack,
  leftSlot,
  rightSlot,
  collapseThreshold = 44,
  className,
}: CollapsibleHeaderProps) {
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > collapseThreshold;
      setCollapsed((prev) => (prev !== next ? next : prev));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [collapseThreshold]);

  const handleBack = () => {
    triggerHaptic(6);
    if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  return (
    <>
      {/* Sticky compact hairline bar */}
      <header
        className={cn(
          'sticky top-0 z-30 pt-safe transition-colors duration-150',
          collapsed
            ? 'border-b border-qr-hairline bg-[var(--bg-glass)] backdrop-blur-md'
            : 'border-b border-transparent bg-transparent',
          className,
        )}
      >
        <div className="flex h-12 items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-1.5">
            {showBack && (
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back"
                className="-ml-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-qr-control text-qr-ink-primary transition-colors hover:bg-qr-surface-2"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={2} />
              </button>
            )}
            {leftSlot}
          </div>

          <div
            className={cn(
              'min-w-0 flex-1 text-center transition-all duration-150',
              collapsed
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-0.5 opacity-0',
            )}
          >
            <p className="truncate font-display text-15 font-semibold text-qr-ink-primary">{title}</p>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-1">
            {rightSlot ?? <div className="w-9" aria-hidden="true" />}
          </div>
        </div>
      </header>

      {/* Clean compact display title */}
      <div className="px-4 pb-2.5 pt-1">
        {eyebrow && (
          <p className="mb-0.5 text-12 font-medium text-qr-ink-muted">{eyebrow}</p>
        )}
        <h1 className="font-display text-24 font-bold leading-tight text-qr-ink-primary">{title}</h1>
        {subtitle && <p className="mt-0.5 text-13 text-qr-ink-secondary">{subtitle}</p>}
      </div>
    </>
  );
}
