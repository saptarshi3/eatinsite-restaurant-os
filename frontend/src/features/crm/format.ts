import { money } from "@/features/phase2/api";

export type DatePreset = "today" | "7d" | "30d" | "90d" | "custom";

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string; // YYYY-MM-DD
}

export const DATE_PRESETS: Array<{ key: DatePreset; label: string }> = [
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
  { key: "custom", label: "Custom" },
];

/**
 * Formats an integer paise value for display strictly via the shared `money()` helper.
 * Never performs float money arithmetic on balances or totals.
 */
export function formatPaise(paise: number | null | undefined): string {
  if (paise == null || !Number.isFinite(paise)) return "—";
  return money(Math.trunc(paise));
}

/**
 * Compact INR axis label formatter derived from integer paise (display-only).
 */
export function formatCompactPaise(paise: number): string {
  if (!Number.isFinite(paise) || paise <= 0) return "₹0";
  const rupees = Math.trunc(paise) / 100;
  if (rupees >= 100000) {
    const l = Math.round((rupees / 100000) * 10) / 10;
    return `₹${Number.isInteger(l) ? l : l.toFixed(1)}L`;
  }
  if (rupees >= 1000) {
    const k = Math.round((rupees / 1000) * 10) / 10;
    return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `₹${Math.round(rupees)}`;
}

/**
 * Formats basis points (0..10000) as a percentage string, e.g. 4250 -> "42.5%".
 */
export function formatBp(bp: number | null | undefined): string {
  if (bp == null || !Number.isFinite(bp)) return "—";
  return `${(bp / 100).toFixed(1)}%`;
}

/**
 * Converts a Date to YYYY-MM-DD in the given IANA timezone (or local browser timezone if omitted).
 */
export function toIsoDate(date: Date, timeZone?: string): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: timeZone || undefined,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(date);
}

/**
 * Shifts a YYYY-MM-DD calendar date by `deltaDays` without local DST drift.
 */
export function addCalendarDays(isoDate: string, deltaDays: number): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const utc = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + deltaDays);
  const shifted = new Date(utc);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Computes inclusive YYYY-MM-DD date range for a preset relative to `now` (and optional restaurant timezone).
 */
export function computeDateRange(
  preset: Exclude<DatePreset, "custom">,
  now: Date = new Date(),
  timeZone?: string
): DateRange {
  const today = toIsoDate(now, timeZone);
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "7d":
      return { from: addCalendarDays(today, -6), to: today };
    case "30d":
      return { from: addCalendarDays(today, -29), to: today };
    case "90d":
      return { from: addCalendarDays(today, -89), to: today };
  }
}

export function formatDateTime(iso: string | null | undefined, timeZone?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    timeZone: timeZone || undefined,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateOnly(iso: string | null | undefined): string {
  if (!iso) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (match) {
    const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    return d.toLocaleDateString("en-IN", {
      timeZone: "UTC",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatShortDay(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return isoDate;
  const d = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return d.toLocaleDateString("en-IN", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  });
}

export function displayCustomerName(fullName: string | null | undefined, phone: string): string {
  const trimmed = fullName?.trim();
  return trimmed ? trimmed : phone;
}

export function makeIdempotencyKey(prefix = "crm-loyalty"): string {
  const rand =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}:${rand}`.slice(0, 100);
}

export const SEGMENT_META: Record<
  string,
  { label: string; badgeClass: string; description: string }
> = {
  ALL: {
    label: "All",
    badgeClass: "bg-cream-100 text-ink-700 border-line",
    description: "All identifiable customers",
  },
  NEW: {
    label: "New",
    badgeClass: "bg-brand-50 text-brand-700 border-brand-200",
    description: "Joined recently with 1 or fewer visits",
  },
  REPEAT: {
    label: "Repeat",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    description: "2 or more verified paid visits",
  },
  VIP: {
    label: "VIP",
    badgeClass: "bg-violet-50 text-violet-700 border-violet-200",
    description: "High attributed lifetime spend",
  },
  LOYALTY_ACTIVE: {
    label: "Loyalty active",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
    description: "Positive points balance or loyalty activity",
  },
  AT_RISK: {
    label: "At risk",
    badgeClass: "bg-orange-50 text-orange-700 border-orange-200",
    description: "Previously active, nearing inactivity",
  },
  INACTIVE: {
    label: "Inactive",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
    description: "No recent verified visit in window",
  },
  CONSENTED: {
    label: "Consented",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
    description: "Opted in to at least one marketing channel",
  },
};

export function segmentLabel(code: string): string {
  return SEGMENT_META[code]?.label ?? code.replace(/_/g, " ");
}

export const CONSENT_CHANNELS = ["SMS", "EMAIL", "WHATSAPP", "PUSH"] as const;
export type ConsentChannel = (typeof CONSENT_CHANNELS)[number];

export const CONSENT_STATUSES = ["OPTED_IN", "OPTED_OUT", "UNSET"] as const;
export type ConsentStatus = (typeof CONSENT_STATUSES)[number];

export const CONSENT_CHANNEL_LABEL: Record<ConsentChannel, string> = {
  SMS: "SMS",
  EMAIL: "Email",
  WHATSAPP: "WhatsApp",
  PUSH: "Push",
};

export const CONSENT_STATUS_META: Record<
  ConsentStatus,
  { label: string; badgeClass: string }
> = {
  OPTED_IN: {
    label: "Opted in",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  OPTED_OUT: {
    label: "Opted out",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  UNSET: {
    label: "Unset",
    badgeClass: "bg-cream-100 text-ink-600 border-line",
  },
};

/**
 * Valid evidence sources for staff-captured OPTED_IN records (Decision 2).
 * Deliberately excludes "ADMIN_MANUAL" so staff cannot manufacture unbacked opt-in.
 */
export const OPT_IN_SOURCES = [
  { value: "PAPER_FORM", label: "Paper form" },
  { value: "WRITTEN_REQUEST", label: "Written request" },
  { value: "IN_PERSON_SIGNED", label: "In-person signed" },
  { value: "VERIFIED_WEB_FORM", label: "Verified web form" },
  { value: "EMAIL_CONFIRMATION", label: "Email confirmation" },
] as const;

export type OptInSource = (typeof OPT_IN_SOURCES)[number]["value"];

export const CONSENT_PURPOSE_OPTIONS = [
  "MARKETING_OFFERS",
  "PROMOTIONS",
  "NEWSLETTER",
  "LOYALTY_UPDATES",
  "EVENTS",
] as const;

export function toLocalDateTimeInputValue(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function fromLocalDateTimeInputValue(value: string): string | null {
  if (!value.trim()) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

export function parsePositiveIntStrict(raw: string): { ok: true; value: number | null } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: null };
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, error: "Must be a positive whole number." };
  }
  const n = Number(trimmed);
  if (!Number.isSafeInteger(n) || n < 1) {
    return { ok: false, error: "Must be a positive integer." };
  }
  return { ok: true, value: n };
}
