import type { TableStatus, OrderStatus, FloorZone, DiningTable } from "@/types";

export const FLOOR_ZONES: FloorZone[] = [
  "Main dining area",
  "First floor",
  "Second floor",
  "Third floor",
];

export function tableFloor(table?: Pick<DiningTable, "id" | "label" | "floor" | "section"> | null): FloorZone {
  if (!table) return "Main dining area";
  if ("section" in table) return table.section?.trim() || "Unassigned";
  if (table.floor && FLOOR_ZONES.includes(table.floor)) return table.floor;
  const raw = table.label ?? table.id;
  const num = Number.parseInt(raw.replace(/\D/g, ""), 10);
  if (!Number.isFinite(num) || num <= 8) return "Main dining area";
  if (num <= 14) return "First floor";
  if (num <= 20) return "Second floor";
  return "Third floor";
}

export const rupee = (n: number): string =>
  "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

export const rupee2 = (n: number): string =>
  "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function timeAgo(at: number): string {
  if (!Number.isFinite(at)) return "Time unavailable";
  const s = Math.max(1, Math.floor((Date.now() - at) / 1000));
  if (s < 60) return `${s} sec ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hr ago`;
  return `${Math.floor(h / 24)} d ago`;
}

export function minAgo(at: number): string {
  if (!Number.isFinite(at)) return "Time unavailable";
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

import { ORDER_STATUS_META, TABLE_STATUS_META } from "@/utils/status";

export const STATUS_LABEL: Record<TableStatus, string> = {
  FREE: TABLE_STATUS_META.FREE.label,
  BROWSING: TABLE_STATUS_META.BROWSING.label,
  OCCUPIED: TABLE_STATUS_META.OCCUPIED.label,
  PAYMENT_PENDING: TABLE_STATUS_META.PAYMENT_PENDING.label,
  NEEDS_CLEANING: TABLE_STATUS_META.NEEDS_CLEANING.label,
  RESERVED: TABLE_STATUS_META.RESERVED.label,
  OUT_OF_SERVICE: TABLE_STATUS_META.OUT_OF_SERVICE.label,
};

export const STATUS_CHIP_CLASS: Record<TableStatus, string> = {
  FREE: TABLE_STATUS_META.FREE.badgeClass,
  BROWSING: TABLE_STATUS_META.BROWSING.badgeClass,
  OCCUPIED: TABLE_STATUS_META.OCCUPIED.badgeClass,
  PAYMENT_PENDING: TABLE_STATUS_META.PAYMENT_PENDING.badgeClass,
  NEEDS_CLEANING: TABLE_STATUS_META.NEEDS_CLEANING.badgeClass,
  RESERVED: TABLE_STATUS_META.RESERVED.badgeClass,
  OUT_OF_SERVICE: TABLE_STATUS_META.OUT_OF_SERVICE.badgeClass,
};

export const STATUS_DOT: Record<TableStatus, string> = {
  FREE: TABLE_STATUS_META.FREE.dotClass,
  BROWSING: TABLE_STATUS_META.BROWSING.dotClass,
  OCCUPIED: TABLE_STATUS_META.OCCUPIED.dotClass,
  PAYMENT_PENDING: TABLE_STATUS_META.PAYMENT_PENDING.dotClass,
  NEEDS_CLEANING: TABLE_STATUS_META.NEEDS_CLEANING.dotClass,
  RESERVED: TABLE_STATUS_META.RESERVED.dotClass,
  OUT_OF_SERVICE: TABLE_STATUS_META.OUT_OF_SERVICE.dotClass,
};

export const STATUS_TILE: Record<TableStatus, string> = {
  FREE: TABLE_STATUS_META.FREE.tileClass,
  BROWSING: TABLE_STATUS_META.BROWSING.tileClass,
  OCCUPIED: TABLE_STATUS_META.OCCUPIED.tileClass,
  PAYMENT_PENDING: TABLE_STATUS_META.PAYMENT_PENDING.tileClass,
  NEEDS_CLEANING: TABLE_STATUS_META.NEEDS_CLEANING.tileClass,
  RESERVED: TABLE_STATUS_META.RESERVED.tileClass,
  OUT_OF_SERVICE: TABLE_STATUS_META.OUT_OF_SERVICE.tileClass,
};

export const ORDER_LABEL: Record<OrderStatus, string> = {
  NEW: ORDER_STATUS_META.NEW.label,
  ACCEPTED: ORDER_STATUS_META.ACCEPTED.label,
  CANCELLED: ORDER_STATUS_META.CANCELLED.label,
  PREPARING: ORDER_STATUS_META.PREPARING.label,
  READY: ORDER_STATUS_META.READY.label,
  SERVED: ORDER_STATUS_META.SERVED.label,
};

export const ORDER_CHIP: Record<OrderStatus, string> = {
  NEW: ORDER_STATUS_META.NEW.badgeClass,
  ACCEPTED: ORDER_STATUS_META.ACCEPTED.badgeClass,
  CANCELLED: ORDER_STATUS_META.CANCELLED.badgeClass,
  PREPARING: ORDER_STATUS_META.PREPARING.badgeClass,
  READY: ORDER_STATUS_META.READY.badgeClass,
  SERVED: ORDER_STATUS_META.SERVED.badgeClass,
};

export const GST_RATE = 0.05;
