import { forwardRef, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  pill?: boolean;
  icon?: ReactNode;
  count?: number;
  haptic?: boolean;
}

export const Chip = forwardRef<HTMLButtonElement, ChipProps>(
  (
    {
      selected = false,
      pill = false,
      icon,
      count,
      haptic = true,
      className,
      children,
      onClick,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (haptic) triggerHaptic(6);
      onClick?.(e);
    };

    return (
      <button
        ref={ref}
        type={type}
        aria-pressed={selected}
        onClick={handleClick}
        className={cn(
          'inline-flex min-h-[44px] shrink-0 select-none items-center gap-1.5 px-3.5 text-13 font-medium',
          'border transition-all active:scale-[0.97]',
          pill ? 'rounded-full' : 'rounded-qr-control',
          selected
            ? 'border-qr-ink-primary bg-qr-ink-primary text-qr-ink-inverse shadow-sm'
            : 'border-qr-hairline bg-qr-surface text-qr-ink-secondary hover:border-qr-hairline-strong hover:text-qr-ink-primary',
          'disabled:pointer-events-none disabled:opacity-45',
          className,
        )}
        {...props}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="whitespace-nowrap">{children}</span>
        {count !== undefined && (
          <span
            className={cn(
              'ml-0.5 tabular-nums text-12',
              selected ? 'opacity-80' : 'text-qr-ink-muted',
            )}
          >
            {count}
          </span>
        )}
      </button>
    );
  },
);

Chip.displayName = 'Chip';
