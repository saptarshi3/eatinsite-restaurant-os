import { ReactNode } from "react";
import { X, UtensilsCrossed, ArrowUpRight, ArrowDownRight, Search, Inbox } from "lucide-react";
import { TableStatus } from "@/types";
import { STATUS_CHIP_CLASS, STATUS_LABEL } from "@/utils/format";

/* -------------------------------------------------------------------------- */
/*  Brand                                                                     */
/* -------------------------------------------------------------------------- */

export function BrandLogo({
  subtitle = "RESTAURANT OS",
  compact = false,
}: {
  subtitle?: string;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="gradient-warm flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-[0_8px_18px_-10px_rgba(244,101,122,0.9)]">
        <UtensilsCrossed className="h-[18px] w-[18px]" strokeWidth={2.4} />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="text-[17px] font-extrabold tracking-[-0.02em]">TableFlow</div>
          <div className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-ink-400">{subtitle}</div>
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
  eyebrow,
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
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-sm text-ink-500">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2.5">{action}</div>}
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
    <section className={`card ${padded ? "p-5 md:p-6" : ""} ${className}`}>
      {(title || action) && (
        <div className={`flex items-start justify-between gap-4 ${padded ? "mb-5" : "border-b border-line/70 p-5 md:px-6"}`}>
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
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
      <input
        className="input pl-11"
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
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            onClick={() => onChange(o.key)}
            aria-pressed={active}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold transition ${
              active
                ? "bg-ink-900 text-white shadow-card"
                : "border border-line bg-white text-ink-700 hover:border-ink-300 hover:bg-cream-50"
            }`}
          >
            {o.label}
            {typeof o.count === "number" && (
              <span className={`text-[11px] font-extrabold ${active ? "text-white/60" : "text-ink-400"}`}>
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
  green: "bg-mint-50 text-mint-700",
  blue: "bg-blue-50 text-blue-600",
  amber: "bg-amber-50 text-amber-600",
  purple: "bg-violet-50 text-violet-600",
  red: "bg-coral-50 text-coral-600",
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
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${TONES[tone]} ${className}`}>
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
    <span className={`inline-flex items-center gap-1 text-xs font-bold ${good ? "text-mint-700" : "text-coral-600"}`}>
      {up ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
      {Math.abs(value)}%<span className="font-semibold text-ink-400">{suffix}</span>
    </span>
  );
}

export function StatCard({
  icon,
  label,
  value,
  sub,
  tone = "orange",
}: {
  icon: ReactNode;
  label: string;
  value: string | number;
  sub?: ReactNode;
  tone?: "green" | "blue" | "amber" | "purple" | "red" | "orange";
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <IconTile tone={tone}>{icon}</IconTile>
      </div>
      <div className="mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-400">{label}</div>
      <div className="num mt-1 text-[26px] leading-none">{value}</div>
      {sub && <div className="mt-2 text-xs font-medium text-ink-500">{sub}</div>}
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
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-cream-50 px-6 py-12 text-center">
      <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-ink-400 shadow-card">
        {icon ?? <Inbox className="h-5 w-5" />}
      </span>
      <div className="font-bold">{title}</div>
      {note && <div className="mt-1 max-w-sm text-sm text-ink-500">{note}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function VegDot({ diet }: { diet: "VEG" | "NON_VEG" }) {
  return (
    <span
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white ${
        diet === "VEG" ? "bg-mint-500" : "bg-coral-500"
      }`}
      title={diet === "VEG" ? "Vegetarian" : "Non-vegetarian"}
    />
  );
}

export const HUE_BG: Record<string, string> = {
  green: "bg-gradient-to-br from-mint-50 to-mint-100 text-mint-700",
  amber: "bg-gradient-to-br from-amber-50 to-amber-100 text-amber-700",
  blue: "bg-gradient-to-br from-blue-50 to-blue-100 text-blue-700",
  red: "bg-gradient-to-br from-coral-50 to-coral-100 text-coral-600",
  purple: "bg-gradient-to-br from-violet-50 to-violet-100 text-violet-700",
  orange: "bg-gradient-to-br from-brand-50 to-brand-100 text-brand-700",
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
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
          checked ? "bg-ink-900" : "bg-cream-300"
        }`}
      >
        <span
          className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow transition ${
            checked ? "translate-x-[22px]" : "translate-x-[4px]"
          }`}
        />
      </span>
      {label && <span className={`text-sm font-semibold ${checked ? "text-ink-900" : "text-ink-500"}`}>{label}</span>}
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
  const pad = small ? "h-8 w-8" : "h-10 w-10";
  return (
    <div className="inline-flex items-center gap-0.5 rounded-full border border-line bg-white px-1.5 py-1.5">
      <button
        type="button"
        onClick={onDec}
        aria-label="Decrease quantity"
        className={`${pad} rounded-full text-lg font-bold text-ink-500 transition hover:bg-cream-100 hover:text-ink-900`}
      >
        −
      </button>
      <span className={`${small ? "w-6" : "w-8"} text-center text-sm font-extrabold tabular-nums`}>{qty}</span>
      <button
        type="button"
        onClick={onInc}
        aria-label="Increase quantity"
        className={`${pad} rounded-full text-lg font-bold text-brand-700 transition hover:bg-brand-50`}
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
      <div className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={`relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-4xl bg-white p-5 shadow-pop sm:rounded-4xl sm:p-6 ${
          wide ? "sm:max-w-2xl" : "sm:max-w-md"
        }`}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <h3 className="text-lg font-extrabold tracking-[-0.01em]">{title}</h3>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full p-1.5 text-ink-500 transition hover:bg-cream-100 hover:text-ink-900"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        </div>
        {children}
        {footer && <div className="mt-6">{footer}</div>}
      </div>
    </div>
  );
}
