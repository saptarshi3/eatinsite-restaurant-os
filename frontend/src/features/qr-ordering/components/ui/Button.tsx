import { forwardRef, type MouseEvent, type ReactNode } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { cn } from '@/features/qr-ordering/lib/cn';
import { triggerHaptic } from '@/features/qr-ordering/lib/haptics';
import { SNAPPY_SPRING } from '@/features/qr-ordering/lib/motion';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  haptic?: boolean;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-qr-accent !text-white shadow-qr-card hover:brightness-[1.04] active:brightness-95',
  secondary:
    'bg-qr-surface-2 text-qr-ink-primary border border-qr-hairline hover:bg-qr-surface active:bg-qr-surface-2',
  outline: 'bg-transparent text-qr-ink-primary border border-qr-hairline-strong hover:bg-qr-surface-2/70',
  ghost: 'bg-transparent text-qr-ink-secondary hover:text-qr-ink-primary hover:bg-qr-surface-2/60',
  danger: 'bg-qr-semantic-danger text-white shadow-qr-card hover:brightness-105',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3.5 text-13 rounded-qr-control gap-1.5',
  md: 'min-h-[48px] px-5 text-15 rounded-qr-control gap-2',
  lg: 'min-h-[54px] px-6 text-17 rounded-[16px] gap-2.5',
  icon: 'h-11 w-11 min-h-[44px] min-w-[44px] p-0 rounded-full',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      leftIcon,
      rightIcon,
      haptic = true,
      disabled,
      className,
      children,
      onClick,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = Boolean(disabled || loading);

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (isDisabled) return;
      if (haptic) triggerHaptic(8);
      onClick?.(e);
    };

    return (
      <motion.button
        ref={ref}
        type={type}
        disabled={isDisabled}
        whileTap={isDisabled ? undefined : { scale: 0.97 }}
        transition={SNAPPY_SPRING}
        onClick={handleClick}
        className={cn(
          'inline-flex select-none items-center justify-center font-medium transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-qr-accent focus-visible:ring-offset-2',
          'disabled:pointer-events-none disabled:opacity-45',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth && 'w-full',
          className,
        )}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children !== undefined && children !== null && (
          <span className="truncate">{children}</span>
        )}
        {!loading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </motion.button>
    );
  },
);

Button.displayName = 'Button';
