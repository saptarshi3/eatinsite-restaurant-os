import type { DiningTable, PaymentMethod } from "@/types";

/** A resolved QR session for one table in one restaurant. */
export interface QrSession {
  restaurantSlug: string;
  tableToken: string;
  table: DiningTable;
  waiterName: string;
  isOpen: boolean;
  preview: boolean;
  demo: boolean;
  canOrder: boolean;
}

export type SessionIssue =
  | "invalid"
  | "unavailable"
  | "reserved"
  | "closed"
  | "expired";

export interface SessionResolution {
  session?: QrSession;
  issue?: SessionIssue;
}

export type DietFilter = "all" | "veg" | "non-veg";
export type SpiceFilter = "any" | "mild" | "medium" | "hot";
export type MenuSort = "menu" | "price-asc" | "price-desc" | "quick";

export interface MenuFilters {
  q: string;
  category: string;
  diet: DietFilter;
  spice: SpiceFilter;
  avoidAllergens: string[];
  sort: MenuSort;
}

export const DEFAULT_FILTERS: MenuFilters = {
  q: "",
  category: "all",
  diet: "all",
  spice: "any",
  avoidAllergens: [],
  sort: "menu",
};

export type QrTheme = "light" | "dark";

export type ToastTone = "default" | "success" | "error";

export interface QrToast {
  id: string;
  message: string;
  tone: ToastTone;
}

/** Methods surfaced in the guest payment sheet. Card data is never collected. */
export type SandboxMethod = "UPI" | "CARD_COUNTER" | "CASH_COUNTER";

export type SandboxStatus = "pending" | "verifying" | "succeeded" | "failed";

export interface SandboxPayment {
  id: string;
  billId: string;
  tableId: string;
  amount: number;
  method: SandboxMethod;
  status: SandboxStatus;
  reference: string;
  createdAt: number;
  updatedAt: number;
  failureReason?: string;
}

export const METHOD_TO_PAYMENT: Record<SandboxMethod, PaymentMethod> = {
  UPI: "UPI",
  CARD_COUNTER: "Card",
  CASH_COUNTER: "Cash",
};

export const METHOD_LABEL: Record<SandboxMethod, string> = {
  UPI: "UPI · sandbox",
  CARD_COUNTER: "Card at the table",
  CASH_COUNTER: "Cash at the table",
};
