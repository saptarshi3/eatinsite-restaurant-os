import type { DiningTable, User } from "@/types";
import { RESTAURANT } from "@/data/seed";
import type { QrSession, SessionIssue, SessionResolution } from "../types";

export interface ResolveInput {
  restaurantSlug: string;
  tableToken: string;
  tables: DiningTable[];
  users: User[];
  state?: string | null;
  preview?: boolean;
  demo?: boolean;
  now?: Date;
}

export function formatTableLabel(token: string): string {
  const digits = token.replace(/^[A-Za-z]+/, "");
  return digits ? `Table ${digits}` : token;
}

export function isWithinServiceHours(now = new Date()): boolean {
  const minutes = now.getHours() * 60 + now.getMinutes();
  const { openMinutes, closeMinutes } = RESTAURANT.hours;
  if (closeMinutes >= openMinutes) {
    return minutes >= openMinutes && minutes < closeMinutes;
  }
  return minutes >= openMinutes || minutes < closeMinutes;
}

export function resolveSession(input: ResolveInput): SessionResolution {
  const { restaurantSlug, tableToken, tables, users, state, preview = false, demo = false, now = new Date() } = input;

  if (restaurantSlug !== RESTAURANT.slug) {
    return { issue: "invalid" };
  }
  if (state === "expired") return { issue: "expired" };
  if (state === "closed") return { issue: "closed" };
  if (state === "unavailable") return { issue: "unavailable" };
  if (state === "reserved") return { issue: "reserved" };

  const table = tables.find(
    (t) => t.id.toLowerCase() === tableToken.trim().toLowerCase()
  );
  if (!table) return { issue: "invalid" };
  if (table.status === "OUT_OF_SERVICE") return { issue: "unavailable" };
  if (table.status === "RESERVED") return { issue: "reserved" };

  const open = isWithinServiceHours(now);
  if (!open && !preview && !demo) return { issue: "closed" };

  const waiter = users.find((u) => u.id === table.waiterId);
  const session: QrSession = {
    restaurantSlug,
    tableToken: table.id,
    table,
    waiterName: waiter?.name.split(" ")[0] ?? "the floor team",
    isOpen: open,
    preview: preview || demo,
    demo,
    canOrder: demo || !["OUT_OF_SERVICE", "NEEDS_CLEANING"].includes(table.status),
  };
  return { session };
}

export type QrPath =
  | ""
  | "menu"
  | "search"
  | "cart"
  | "checkout"
  | "orders"
  | "rewards"
  | "bill"
  | "pay"
  | `menu/${string}`
  | `order/${string}`
  | `order/${string}/confirmed`
  | `pay/result/${string}`;

export function qrPath(
  session: Pick<QrSession, "restaurantSlug" | "tableToken" | "preview" | "demo">,
  sub: QrPath = ""
): string {
  const base = `/qr/${session.restaurantSlug}/${session.tableToken}`;
  const path = sub ? `${base}/${sub}` : base;
  const params = new URLSearchParams();
  if (session.preview && !session.demo) params.set("preview", "1");
  if (session.demo) {
    params.set("preview", "1");
    params.set("demo", "1");
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export const SESSION_ISSUE_COPY: Record<
  SessionIssue,
  { title: string; body: string; icon: "qr" | "clock" | "table" | "calendar" | "alert" }
> = {
  invalid: {
    title: "This QR code isn't recognised",
    body: "The link may be incomplete, or it belongs to a different restaurant. Ask your server for the code on your table, or open the demo table below.",
    icon: "qr",
  },
  unavailable: {
    title: "This table is out of service",
    body: "The floor team has taken this table off service for now. A member of the team can move you to another table and give you a fresh code.",
    icon: "table",
  },
  reserved: {
    title: "This table is reserved",
    body: "A reservation is held for this table. Please speak with the floor team, who can seat you at the next available table.",
    icon: "calendar",
  },
  closed: {
    title: "The kitchen is closed",
    body: `We serve from ${RESTAURANT.kitchenOpens} to ${RESTAURANT.kitchenCloses}. You can still preview the menu, or ask the team about the next service.`,
    icon: "clock",
  },
  expired: {
    title: "This table session has ended",
    body: "Table sessions refresh between guests. Scan the QR code on your table again, or ask a member of the team for help.",
    icon: "alert",
  },
};
