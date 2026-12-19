import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  Check,
  ChevronRight,
  Info,
  Minus,
  Plus,
  X,
} from "lucide-react";
import type { DietMarker, MenuBadge } from "@/types";
import { useQrStore } from "../state/qrStore";
import { money0 } from "../lib/pricing";

export function buttonClass(
  variant: "primary" | "outline" | "ghost" = "primary",
  opts: { size?: "md" | "sm"; block?: boolean; className?: string } = {}
): string {
  return [
    "qt-btn",
    variant === "primary" && "qt-btn-primary",
    variant === "outline" && "qt-btn-outline",
    variant === "ghost" && "qt-btn-ghost",
    opts.size === "sm" && "qt-btn-sm",
    opts.block && "qt-btn-block",
    opts.className ?? "",
  ]
    .filter(Boolean)
    .join(" ");
}

interface QButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "outline" | "ghost";
  size?: "md" | "sm";
  block?: boolean;
}

export function QButton({
  variant = "primary",
  size = "md",
  block,
  className,
  children,
  ...props
}: QButtonProps) {
  return (
    <button className={buttonClass(variant, { size, block, className })} {...props}>
      {children}
    </button>
  );
}

export function QIconButton({
  label,
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`qt-iconbtn ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function VegMark({ diet, size = 14 }: { diet: DietMarker; size?: number }) {
  const veg = diet === "VEG";
  return (
    <span
      role="img"
      aria-label={veg ? "Vegetarian" : "Non-vegetarian"}
      title={veg ? "Vegetarian" : "Non-vegetarian"}
      className="inline-flex shrink-0 items-center justify-center border"
      style={{
        width: size,
        height: size,
        borderColor: veg ? "#2F7D4F" : "#A63A3A",
        borderRadius: 2,
      }}
    >
      <span
        style={{
          width: size * 0.42,
          height: size * 0.42,
          borderRadius: 9999,
          background: veg ? "#2F7D4F" : "#A63A3A",
        }}
      />
    </span>
  );
}

export function SpiceMeter({ level, showLabel = true }: { level: 0 | 1 | 2; showLabel?: boolean }) {
  const labels = ["Mild", "Medium", "Hot"];
  return (
    <span className="inline-flex items-center gap-1.5" title={`Spice: ${labels[level]}`}>
      <span className="inline-flex items-end gap-[3px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="block w-[3px] rounded-full"
            style={{
              height: 5 + i * 3,
              background:
                i <= level ? "rgb(var(--qt-accent))" : "rgb(var(--qt-line))",
            }}
          />
        ))}
      </span>
      {showLabel && (
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-qt-muted">
          {labels[level]}
        </span>
      )}
      <span className="sr-only">Spice level: {labels[level]}</span>
    </span>
  );
}

const BADGE_COPY: Record<MenuBadge, string> = {
  bestseller: "Most ordered",
  signature: "House signature",
  chef: "Chef's choice",
};

export function DishBadge({ badge }: { badge?: MenuBadge | null }) {
  if (!badge) return null;
  return (
    <span className="inline-flex items-center gap-1.5 bg-qt-primary px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-qt-primary-fg">
      <span className="h-1 w-1 rounded-full bg-qt-accent" aria-hidden />
      {BADGE_COPY[badge]}
    </span>
  );
}

export function Price({
  value,
  className = "",
  decimals = false,
}: {
  value: number;
  className?: string;
  decimals?: boolean;
}) {
  return (
    <span className={`qt-money ${className}`}>
      {decimals ? `₹${value.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : money0(value)}
    </span>
  );
}

export function DemoNote({
  children,
  className = "",
  compact = false,
}: {
  children: ReactNode;
  className?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex items-start gap-2 border border-qt-accent/35 bg-qt-accent/[0.06] text-qt-muted ${
        compact ? "px-3 py-2" : "px-4 py-3"
      } ${className}`}
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-qt-accent" aria-hidden />
      <p className={`${compact ? "text-[10px]" : "text-[11px]"} leading-relaxed`}>{children}</p>
    </div>
  );
}

export function Notice({
  tone = "info",
  children,
  className = "",
}: {
  tone?: "info" | "warning" | "success" | "danger";
  children: ReactNode;
  className?: string;
}) {
  const styles = {
    info: "border-qt-line bg-qt-soft text-qt-muted",
    warning: "border-qt-accent/45 bg-qt-accent/[0.08] text-qt-ink",
    success: "border-qt-success/35 bg-qt-success/[0.08] text-qt-ink",
    danger: "border-qt-danger/35 bg-qt-danger/[0.07] text-qt-ink",
  }[tone];
  const Icon = tone === "warning" || tone === "danger" ? AlertTriangle : tone === "success" ? Check : Info;
  return (
    <div className={`flex items-start gap-2.5 border px-3.5 py-3 text-xs leading-relaxed ${styles} ${className}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export function SectionHeading({
  numeral,
  eyebrow,
  title,
  note,
  action,
  className = "",
}: {
  numeral?: string;
  eyebrow?: string;
  title: ReactNode;
  note?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        {(numeral || eyebrow) && (
          <div className="flex items-center gap-3">
            {numeral && (
              <span className="qt-italic text-[15px] leading-none text-qt-accent">{numeral}</span>
            )}
            {eyebrow && <span className="qt-eyebrow">{eyebrow}</span>}
          </div>
        )}
        <h2 className="qt-display mt-1.5 text-[30px] text-qt-ink sm:text-[36px]">{title}</h2>
        {note && <p className="mt-2 max-w-xl text-[12.5px] leading-relaxed text-qt-muted">{note}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stepper({
  value,
  onDecrease,
  onIncrease,
  min = 1,
  max = 20,
  label = "Quantity",
  compact = false,
  disabled = false,
}: {
  value: number;
  onDecrease: () => void;
  onIncrease: () => void;
  min?: number;
  max?: number;
  label?: string;
  compact?: boolean;
  disabled?: boolean;
}) {
  const size = compact ? "h-9 w-9" : "h-11 w-11";
  return (
    <div
      className={`inline-flex items-center border border-qt-line bg-qt-surface ${compact ? "gap-0.5" : "gap-1"}`}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        onClick={onDecrease}
        disabled={disabled || value <= min}
        aria-label={`Decrease ${label.toLowerCase()}`}
        className={`${size} inline-flex items-center justify-center text-qt-ink transition hover:bg-qt-soft disabled:opacity-35`}
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span
        className={`qt-money inline-flex items-center justify-center font-semibold text-qt-ink ${
          compact ? "min-w-6 text-xs" : "min-w-8 text-sm"
        }`}
        aria-live="polite"
        aria-atomic="true"
      >
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={disabled || value >= max}
        aria-label={`Increase ${label.toLowerCase()}`}
        className={`${size} inline-flex items-center justify-center text-qt-ink transition hover:bg-qt-soft disabled:opacity-35`}
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function QuantityPicker({
  value,
  onChange,
  max = 20,
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
}) {
  return (
    <Stepper
      value={value}
      min={1}
      max={max}
      label="Portion quantity"
      onDecrease={() => onChange(Math.max(1, value - 1))}
      onIncrease={() => onChange(Math.min(max, value + 1))}
    />
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon?: ReactNode;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center border border-dashed border-qt-line bg-qt-surface/60 px-6 py-14 text-center">
      {icon && <div className="mb-4 text-qt-accent">{icon}</div>}
      <h3 className="qt-display text-[28px] text-qt-ink">{title}</h3>
      <p className="mt-2 max-w-sm text-[12.5px] leading-relaxed text-qt-muted">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function TextLink({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      {children}
      <ChevronRight className="h-3 w-3" aria-hidden />
    </span>
  );
}

export function Sheet({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  labelledBy = "qt-sheet-title",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  labelledBy?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>(
        "button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])"
      );
      first?.focus();
    }, 30);

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusables = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(
          "button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])"
        )
      ).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer);
      returnFocus.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Close dialog"
        className="qt-backdrop qt-fade absolute inset-0"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={description ? `${labelledBy}-desc` : undefined}
        className="qt-sheet relative flex max-h-[90dvh] w-full flex-col border border-qt-line bg-qt-surface shadow-qt-lift sm:max-w-lg"
      >
        <div className="flex items-start justify-between gap-4 border-b border-qt-line px-5 py-4 sm:px-6">
          <div>
            <h2 id={labelledBy} className="qt-display text-[26px] leading-none text-qt-ink">
              {title}
            </h2>
            {description && (
              <p id={`${labelledBy}-desc`} className="mt-2 text-[11.5px] leading-relaxed text-qt-muted">
                {description}
              </p>
            )}
          </div>
          <QIconButton label="Close" onClick={onClose} className="-mr-2 -mt-1">
            <X className="h-4 w-4" />
          </QIconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && (
          <div className="qt-safe-bottom border-t border-qt-line bg-qt-surface px-5 py-4 sm:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ToastStack() {
  const toasts = useQrStore((s) => s.toasts);
  const dismiss = useQrStore((s) => s.dismissToast);
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(84px+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 px-4 md:bottom-8"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`qt-toast pointer-events-auto flex w-full max-w-sm items-center gap-3 border px-4 py-3 text-xs shadow-qt-lift ${
            toast.tone === "error"
              ? "border-qt-danger/40 bg-qt-surface text-qt-ink"
              : toast.tone === "success"
                ? "border-qt-success/40 bg-qt-surface text-qt-ink"
                : "border-qt-line bg-qt-surface text-qt-ink"
          }`}
        >
          {toast.tone === "success" ? (
            <Check className="h-4 w-4 shrink-0 text-qt-success" aria-hidden />
          ) : toast.tone === "error" ? (
            <AlertTriangle className="h-4 w-4 shrink-0 text-qt-danger" aria-hidden />
          ) : (
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-qt-accent" aria-hidden />
          )}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismiss(toast.id)}
            aria-label="Dismiss notification"
            className="text-qt-muted transition hover:text-qt-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
