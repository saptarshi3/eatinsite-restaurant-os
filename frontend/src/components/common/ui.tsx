import { ReactNode } from "react";
import { X, ArrowUpRight, ArrowDownRight, Search, Inbox } from "lucide-react";
import { TableStatus } from "@/types";
import { STATUS_CHIP_CLASS, STATUS_LABEL } from "@/utils/format";

/* -------------------------------------------------------------------------- */
/*  Brand                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Platform-level eatinsite wordmark using the official supplied image asset.
 * Individual restaurants retain their own tenant names, logos, and branding
 * inside workspace headers, footers, receipts, and guest menus.
 */
export function BrandLogo({
  subtitle = "Restaurant POS",
  compact = false,
}: {
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <img
        src="/images/eatinsite-logo.webp"
        alt="eatinsite"
        className={`w-auto shrink-0 object-contain mix-blend-multiply ${compact ? "h-6" : "h-7"}`}
      />
      {!compact && subtitle && (
        <div className="border-l border-line pl-2 text-[11px] font-normal leading-tight text-ink-500">
          {subtitle}
        </div>
      )}
    </div>
  );
}

export function StatusChip({ status }: { status: TableStatus }) {
  return (
    <span className={STATUS_CHIP_CLASS[status]}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*  Layout primitives                                                         */
/* -------------------------------------------------------------------------- */

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-ink-500">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className = "",
  padded = true,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  padded?: boolean;
}) {
  return (
    <section className={`card ${padded ? "p-5" : ""} ${className}`}>
      {(title || action) && (
        <div className={`flex items-start justify-between gap-4 ${padded ? "mb-4" : "border-b border-line px-5 py-4"}`}>
          <div className="min-w-0">
            {title && <h2 className="section-title">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-ink-500">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder = "Search",
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" strokeWidth={1.75} />
      <input
        className="input pl-9"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
      />
    </div>
  );
}

export function FilterPills<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ key: T; label: string; count?: number }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={active}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
              active
                ? "bg-brand-600 text-white"
                : "border border-line bg-white text-ink-600 hover:border-ink-300 hover:bg-cream-50 hover:text-ink-900"
            }`}
          >
            {o.label}
            {typeof o.count === "number" && (
              <span className={`text-xs font-medium tabular-nums ${active ? "text-white/75" : "text-ink-400"}`}>
                {o.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Data display                                                              */
/* -------------------------------------------------------------------------- */

const TONES: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700",
  blue: "bg-brand-50 text-brand-700",
  amber: "bg-amber-50 text-amber-700",
  purple: "bg-violet-50 text-violet-700",
  red: "bg-rose-50 text-rose-700",
  orange: "bg-brand-50 text-brand-700",
};

export function IconTile({
  children,
  tone = "orange",
  className = "",
}: {
  children: ReactNode;
  tone?: keyof typeof TONES;
  className?: string;
}) {
  return (
    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

export function Trend({
  value,
  suffix = "vs. last week",
  inverse = false,
}: {
  value: number;
  suffix?: string;
  inverse?: boolean;
}) {
  const up = value >= 0;
  const good = inverse ? !up : up;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${good ? "text-emerald-700" : "text-rose-700"}`}>
      {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
      {Math.abs(value)}%<span className="font-normal text-ink-500">{suffix}</span>
    </span>
  );
}

export function StatCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  sub?: ReactNode;
  tone?: "green" | "blue" | "amber" | "purple" | "red" | "orange";
}) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-ink-500">{label}</span>
        {icon && <span className="shrink-0 text-ink-400 [&_svg]:h-4 [&_svg]:w-4">{icon}</span>}
      </div>
      <div className="num mt-2 text-[24px] leading-none text-ink-900">{value}</div>
      {sub && <div className="mt-2 text-xs text-ink-500">{sub}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  note,
  action,
}: {
  icon?: ReactNode;
  title: string;
  note?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-cream-50 px-6 py-10 text-center">
      <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-white text-ink-400">
        {icon ?? <Inbox className="h-5 w-5" strokeWidth={1.75} />}
      </span>
      <div className="text-sm font-semibold text-ink-900">{title}</div>
      {note && <div className="mt-1 max-w-sm text-sm text-ink-500">{note}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Authentic Indian FSSAI Veg / Non-Veg square symbol (12×12px border, 6×6px dot). */
export function VegDot({ diet }: { diet: "VEG" | "NON_VEG" }) {
  const isVeg = diet === "VEG";
  return (
    <span
      className={`inline-flex h-3 w-3 shrink-0 items-center justify-center rounded-[2px] border bg-white ${
        isVeg ? "border-[#15803D]" : "border-[#B42318]"
      }`}
      title={isVeg ? "Vegetarian" : "Non-vegetarian"}
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${isVeg ? "bg-[#15803D]" : "bg-[#B42318]"}`} />
    </span>
  );
}

export const HUE_BG: Record<string, string> = {
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  blue: "bg-brand-50 text-brand-700",
  red: "bg-rose-50 text-rose-700",
  purple: "bg-violet-50 text-violet-700",
  orange: "bg-brand-50 text-brand-700",
};

/* -------------------------------------------------------------------------- */
/*  Inputs                                                                    */
/* -------------------------------------------------------------------------- */

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: string;
}) {
  return (
    <button type="button" onClick={() => onChange(!checked)} className="flex items-center gap-2.5" aria-pressed={checked}>
      <span
        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
          checked ? "bg-brand-600" : "bg-cream-300"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-[3px]"
          }`}
        />
      </span>
      {label && <span className={`text-sm font-medium ${checked ? "text-ink-900" : "text-ink-500"}`}>{label}</span>}
    </button>
  );
}

export function QtyStepper({
  qty,
  onInc,
  onDec,
  small,
}: {
  qty: number;
  onInc: () => void;
  onDec: () => void;
  small?: boolean;
}) {
  const pad = small ? "h-7 w-7" : "h-8 w-8";
  return (
    <div className="inline-flex items-center gap-0.5 rounded-lg border border-line bg-white p-0.5">
      <button
        type="button"
        onClick={onDec}
        aria-label="Decrease quantity"
        className={`${pad} rounded-md text-base font-medium text-ink-600 transition-colors hover:bg-cream-100 hover:text-ink-900`}
      >
        −
      </button>
      <span className={`${small ? "w-6" : "w-7"} text-center text-sm font-semibold tabular-nums text-ink-900`}>{qty}</span>
      <button
        type="button"
        onClick={onInc}
        aria-label="Increase quantity"
        className={`${pad} rounded-md text-base font-medium text-brand-700 transition-colors hover:bg-brand-50`}
      >
        +
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Overlay                                                                   */
/* -------------------------------------------------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
  footer?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-ink-950/40" onClick={onClose} />
      <div
        className={`relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-xl border border-line bg-white p-5 shadow-pop sm:rounded-xl sm:p-6 ${
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-base font-semibold tracking-[-0.01em] text-ink-900">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1 text-ink-500 transition-colors hover:bg-cream-100 hover:text-ink-900"
          >
            <X className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </button>
        </div>
        {children}
        {footer && <div className="mt-5">{footer}</div>}
      </div>
    </div>
  );
}
