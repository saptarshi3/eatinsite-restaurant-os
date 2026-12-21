import { cn } from '@/features/qr-ordering/lib/cn';
import type { DietaryPreference } from '@/features/qr-ordering/types/api';

export interface VegNonVegMarkProps {
  dietary: DietaryPreference;
  showLabel?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

const DIETARY_META: Record<
  DietaryPreference,
  { label: string; border: string; fill: string; shape: 'circle' | 'triangle' }
> = {
  VEG: {
    label: 'Vegetarian',
    border: 'border-qr-semantic-success',
    fill: 'bg-qr-semantic-success',
    shape: 'circle',
  },
  VEGAN: {
    label: 'Vegan',
    border: 'border-qr-semantic-success',
    fill: 'bg-qr-semantic-success',
    shape: 'circle',
  },
  NON_VEG: {
    label: 'Non-Vegetarian',
    border: 'border-qr-semantic-danger',
    fill: 'text-qr-semantic-danger',
    shape: 'triangle',
  },
  EGG: {
    label: 'Contains Egg',
    border: 'border-qr-semantic-warning',
    fill: 'bg-qr-semantic-warning',
    shape: 'circle',
  },
};

export function VegNonVegMark({
  dietary,
  showLabel = false,
  size = 'sm',
  className,
}: VegNonVegMarkProps) {
  const meta = DIETARY_META[dietary];
  const boxSize = size === 'sm' ? 'h-3.5 w-3.5 rounded-[4px]' : 'h-4 w-4 rounded-[4px]';

  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span
        aria-label={meta.label}
        title={meta.label}
        className={cn(
          'inline-flex shrink-0 items-center justify-center border-[1.5px]',
          boxSize,
          meta.border,
        )}
      >
        {meta.shape === 'triangle' ? (
          <svg
            viewBox="0 0 10 10"
            className={cn('h-2 w-2 fill-current', meta.fill)}
            aria-hidden="true"
          >
            <polygon points="5,1.5 9,8.5 1,8.5" />
          </svg>
        ) : (
          <span className={cn('h-1.5 w-1.5 rounded-full', meta.fill)} aria-hidden="true" />
        )}
      </span>
      {showLabel && <span className="text-12 font-medium text-qr-ink-secondary">{meta.label}</span>}
    </span>
  );
}
