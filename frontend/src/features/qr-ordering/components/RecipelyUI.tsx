import { useEffect, type ReactNode } from "react";
import { ArrowRight, Check, Minus, Plus, X } from "lucide-react";

export function RecipelyMobileFrame({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="recipely-backdrop min-h-[100dvh] w-full bg-[#F2F6F6] flex justify-center">
      <div
        className={`recipely-shell relative flex min-h-[100dvh] w-full max-w-[430px] flex-col bg-white text-[#0A2533] shadow-[0_12px_48px_rgba(6,51,54,0.09)] ${className}`}
      >
        {children}
      </div>
    </div>
  );
}

export interface BottomNavItem {
  key: string;
  label: string;
  icon: ReactNode;
  active?: boolean;
  badge?: number;
  onClick?: () => void;
  href?: string;
}

export function RecipelyBottomNav({
  leftItems,
  rightItems,
  centerAction,
  renderLink,
}: {
  leftItems: BottomNavItem[];
  rightItems: BottomNavItem[];
  centerAction: {
    label: string;
    icon: ReactNode;
    badge?: number;
    onClick: () => void;
  };
  renderLink?: (item: BottomNavItem, className: string, content: ReactNode) => ReactNode;
}) {
  const renderItem = (item: BottomNavItem) => {
    const cls = `relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-[11px] font-semibold transition ${
      item.active ? "text-[#70B9BE]" : "text-[#97A2B0] hover:text-[#0A2533]"
    }`;
    const content = (
      <>
        <span className="relative flex items-center justify-center">
          {item.icon}
          {item.badge !== undefined && item.badge > 0 && (
            <span className="absolute -right-2.5 -top-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#042628] px-1 text-[9px] font-bold text-white">
              {item.badge}
            </span>
          )}
        </span>
        <span className="truncate max-w-full">{item.label}</span>
      </>
    );

    if (renderLink && item.href) {
      return renderLink(item, cls, content);
    }
    return (
      <button
        key={item.key}
        type="button"
        onClick={item.onClick}
        aria-current={item.active ? "page" : undefined}
        className={cls}
      >
        {content}
      </button>
    );
  };

  return (
    <nav
      aria-label="Guest navigation"
      className="fixed bottom-0 left-1/2 z-50 w-full max-w-[430px] -translate-x-1/2 rounded-t-[24px] bg-white px-3 pt-2 pb-[max(10px,env(safe-area-inset-bottom))] shadow-[0_-6px_28px_rgba(6,51,54,0.08)]"
    >
      <div className="grid grid-cols-[1fr_1fr_68px_1fr_1fr] items-center">
        {leftItems.map(renderItem)}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={centerAction.onClick}
            aria-label={centerAction.label}
            className="relative -mt-7 flex h-[54px] w-[54px] items-center justify-center rounded-full bg-[#042628] text-white shadow-[0_10px_24px_rgba(4,38,40,0.28)] transition hover:bg-[#0B3B3E] active:scale-95"
          >
            {centerAction.icon}
            {centerAction.badge !== undefined && centerAction.badge > 0 && (
              <span className="absolute -right-0.5 -top-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#70B9BE] px-1 text-[10px] font-extrabold text-white ring-2 ring-white">
                {centerAction.badge}
              </span>
            )}
          </button>
        </div>
        {rightItems.map(renderItem)}
      </div>
    </nav>
  );
}

export function RecipelyCategoryChips({
  items,
  activeKey,
  onSelect,
  className = "",
}: {
  items: Array<{ key: string; label: string }>;
  activeKey: string;
  onSelect: (key: string) => void;
  className?: string;
}) {
  return (
    <div
      className={`recipely-chips-bar flex gap-2.5 overflow-x-auto pb-1 ${className}`}
      role="tablist"
      aria-label="Menu categories"
    >
      {items.map((item) => {
        const active = item.key === activeKey;
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(item.key)}
            className={`shrink-0 whitespace-nowrap rounded-full px-5 py-2.5 text-[14px] font-semibold transition ${
              active
                ? "bg-[#70B9BE] text-white shadow-[0_4px_14px_rgba(112,185,190,0.32)]"
                : "bg-[#F1F5F5] text-[#0A2533] hover:bg-[#E6EBF2]"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

export function RecipelySectionHeader({
  title,
  actionLabel,
  onAction,
  actionHref,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  actionHref?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0A2533]">
        {title}
      </h2>
      {actionLabel &&
        (actionHref ? (
          <a
            href={actionHref}
            className="text-[14px] font-bold text-[#70B9BE] hover:text-[#4D979C]"
          >
            {actionLabel}
          </a>
        ) : onAction ? (
          <button
            type="button"
            onClick={onAction}
            className="text-[14px] font-bold text-[#70B9BE] hover:text-[#4D979C]"
          >
            {actionLabel}
          </button>
        ) : null)}
    </div>
  );
}

export function RecipelyQuantityControl({
  qty,
  onDecrease,
  onIncrease,
  disabled = false,
  label = "Item",
}: {
  qty: number;
  onDecrease: () => void;
  onIncrease: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <button
        type="button"
        onClick={onDecrease}
        disabled={disabled}
        aria-label={`Decrease ${label} quantity`}
        className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#E6EBF2] bg-white text-[#0A2533] transition hover:bg-[#F1F5F5] disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" strokeWidth={2.4} />
      </button>
      <span className="min-w-[18px] text-center text-[15px] font-bold text-[#0A2533] tabular-nums">
        {qty}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        disabled={disabled}
        aria-label={`Increase ${label} quantity`}
        className="flex h-8 w-8 items-center justify-center rounded-[9px] border border-[#70B9BE]/40 bg-[#F1F8F8] text-[#042628] transition hover:bg-[#70B9BE] hover:text-white disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={2.4} />
      </button>
    </div>
  );
}

export function RecipelyArrowButton({
  onClick,
  label,
}: {
  onClick?: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#042628] text-white transition hover:bg-[#0D3D40] active:scale-95"
    >
      <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
    </button>
  );
}

export function RecipelyBottomSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-[#042628]/40 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title ?? "Sheet"}
    >
      <div className="w-full max-w-[430px] max-h-[88dvh] overflow-y-auto rounded-t-[28px] bg-white px-6 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] shadow-[0_-12px_40px_rgba(6,51,54,0.18)]">
        <div className="mx-auto mb-4 h-[5px] w-[50px] rounded-full bg-[#E6EBF2]" aria-hidden />
        {(title || subtitle) && (
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              {title && (
                <h2 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0A2533]">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="mt-1 text-[13px] text-[#748189]">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F1F5F5] text-[#0A2533] transition hover:bg-[#E6EBF2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

const TIMELINE_STEPS = [
  { key: "PLACED", label: "Received", detail: "Sent to the kitchen" },
  { key: "ACCEPTED", label: "Accepted", detail: "Kitchen confirmed your batch" },
  { key: "PREPARING", label: "Preparing", detail: "Freshly cooking now" },
  { key: "READY", label: "Ready", detail: "Plated for your table" },
  { key: "SERVED", label: "Served", detail: "Delivered to your table" },
] as const;

export function RecipelyOrderTimeline({
  status,
  estimatedReadyAt,
}: {
  status?: string;
  estimatedReadyAt?: string | number;
}) {
  const normalized =
    status === "NEW"
      ? "PLACED"
      : status === "PLACED" ||
        status === "ACCEPTED" ||
        status === "PREPARING" ||
        status === "READY" ||
        status === "SERVED"
      ? status
      : "PLACED";
  const activeIdx = TIMELINE_STEPS.findIndex((s) => s.key === normalized);

  return (
    <div className="rounded-[18px] bg-[#F4F8F8] p-4">
      <ol aria-label="Live order progress" className="space-y-0">
        {TIMELINE_STEPS.map((step, idx) => {
          const complete = idx < activeIdx;
          const current = idx === activeIdx;
          return (
            <li
              key={step.key}
              data-complete={complete}
              aria-current={current ? "step" : undefined}
              className="relative flex gap-3.5 pb-5 last:pb-0"
            >
              {idx < TIMELINE_STEPS.length - 1 && (
                <span
                  aria-hidden
                  className={`absolute left-[11px] top-6 bottom-0 w-[2px] ${
                    complete ? "bg-[#70B9BE]" : "bg-[#DCE6E8]"
                  }`}
                />
              )}
              <span
                className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold transition ${
                  complete
                    ? "bg-[#70B9BE] text-white"
                    : current
                    ? "bg-[#042628] text-white ring-4 ring-[#70B9BE]/25"
                    : "border-2 border-[#D4E0E2] bg-white text-[#97A2B0]"
                }`}
              >
                {complete ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : idx + 1}
              </span>
              <div className="min-w-0 flex-1 pt-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[14px] ${
                      current
                        ? "font-extrabold text-[#042628]"
                        : complete
                        ? "font-bold text-[#0A2533]"
                        : "font-medium text-[#97A2B0]"
                    }`}
                  >
                    {step.label}
                  </span>
                  {current && estimatedReadyAt && step.key !== "SERVED" && (
                    <span className="rounded-full bg-[#70B9BE]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#2F7D82]">
                      Est.{" "}
                      {new Date(estimatedReadyAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
                {(current || complete) && (
                  <p className="mt-0.5 text-[12px] text-[#748189]">{step.detail}</p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
