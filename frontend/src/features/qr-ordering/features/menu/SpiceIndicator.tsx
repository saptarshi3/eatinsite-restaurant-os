import { Flame } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import type { SpiceLevel } from '@/features/qr-ordering/types/api';
import { SPICE_LABELS } from './menuHelpers';

export interface SpiceIndicatorProps {
  level: SpiceLevel;
  showLabel?: boolean;
  className?: string;
}

export function SpiceIndicator({ level, showLabel = false, className }: SpiceIndicatorProps) {
  if (!level || level <= 0) return null;

  const count = Math.min(3, Math.max(1, level)) as 1 | 2 | 3;
  const label = SPICE_LABELS[count];

  return (
    <span
      className={cn('inline-flex items-center gap-1 text-qr-semantic-danger', className)}
      aria-label={`Spice level: ${label}`}
      title={label}
    >
      <span className="inline-flex items-center" aria-hidden="true">
        {Array.from({ length: count }).map((_, idx) => (
          <Flame key={idx} className="h-3 w-3 fill-current stroke-[2]" />
        ))}
      </span>
      {showLabel && <span className="text-12 font-medium text-qr-ink-secondary">{label}</span>}
    </span>
  );
}
