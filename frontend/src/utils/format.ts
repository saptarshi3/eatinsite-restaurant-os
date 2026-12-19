import type { TableStatus, OrderStatus } from "@/types";

export const rupee = (n: number): string =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export const rupee2 = (n: number): string =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function timeAgo(at: number): string {
  const s = Math.max(1, Math.floor((Date.now() - at) / 1000));
  if (s < 60) return `${s} sec ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  return `${Math.floor(h / 24)} d ago`;
}

export function minAgo(at: number): string {
  const m = Math.max(0, Math.floor((Date.now() - at) / 60000));
  return `${m} min`;
}

export function timeOfDayGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function longDate(d = new Date()): string {
  return d.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ---------- Table state machine ----------

const ALLOWED: Record<TableStatus, TableStatus[]> = {
  FREE: ["BROWSING", "RESERVED", "OUT_OF_SERVICE"],
  BROWSING: ["OCCUPIED", "FREE", "OUT_OF_SERVICE"],
  OCCUPIED: ["PAYMENT_PENDING", "OUT_OF_SERVICE"],
  PAYMENT_PENDING: ["NEEDS_CLEANING", "OUT_OF_SERVICE"],
  NEEDS_CLEANING: ["FREE", "OUT_OF_SERVICE"],
  RESERVED: ["FREE", "BROWSING", "OCCUPIED", "OUT_OF_SERVICE"],
  OUT_OF_SERVICE: ["FREE"],
};

export function canTransition(from: TableStatus, to: TableStatus): boolean {
  return ALLOWED[from].includes(to);
}

export function assertTransition(from: TableStatus, to: TableStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid table transition ${from} → ${to}`);
  }
}

export const STATUS_LABEL: Record<TableStatus, string> = {
  FREE: "Ready",
  BROWSING: "Browsing",
  OCCUPIED: "Seated",
  PAYMENT_PENDING: "Bill due",
  NEEDS_CLEANING: "Cleaning",
  RESERVED: "Reserved",
  OUT_OF_SERVICE: "Out of service",
};

export const STATUS_CHIP_CLASS: Record<TableStatus, string> = {
  FREE: "chip-green",
  BROWSING: "chip-blue",
  OCCUPIED: "chip-red",
  PAYMENT_PENDING: "chip-purple",
  NEEDS_CLEANING: "chip-amber",
  RESERVED: "chip-orange",
  OUT_OF_SERVICE: "chip-neutral",
};

export const STATUS_DOT: Record<TableStatus, string> = {
  FREE: "bg-mint-500",
  BROWSING: "bg-blue-500",
  OCCUPIED: "bg-coral-500",
  PAYMENT_PENDING: "bg-violet-500",
  NEEDS_CLEANING: "bg-amber-500",
  RESERVED: "bg-brand-500",
  OUT_OF_SERVICE: "bg-ink-300",
};

export const STATUS_TILE: Record<TableStatus, string> = {
  FREE: "bg-mint-50/70 border-mint-100 hover:border-mint-500/40",
  BROWSING: "bg-blue-50/70 border-blue-100 hover:border-blue-400/40",
  OCCUPIED: "bg-coral-50/70 border-coral-100 hover:border-coral-400/40",
  PAYMENT_PENDING: "bg-violet-50/70 border-violet-100 hover:border-violet-400/40",
  NEEDS_CLEANING: "bg-amber-50/70 border-amber-100 hover:border-amber-400/40",
  RESERVED: "bg-brand-50 border-brand-100 hover:border-brand-400/40",
  OUT_OF_SERVICE: "bg-cream-100 border-line",
};

export const ORDER_LABEL: Record<OrderStatus, string> = {
  NEW: "Order received",
  ACCEPTED: "Accepted",
  CANCELLED: "Cancelled",
  PREPARING: "Preparing",
  READY: "Ready to serve",
  SERVED: "Served",
};

export const ORDER_CHIP: Record<OrderStatus, string> = {
  NEW: "chip-blue",
  ACCEPTED: "chip-blue",
  CANCELLED: "chip-neutral",
  PREPARING: "chip-amber",
  READY: "chip-green",
  SERVED: "chip bg-brand-100 text-brand-800",
};

export const GST_RATE = 0.05;
