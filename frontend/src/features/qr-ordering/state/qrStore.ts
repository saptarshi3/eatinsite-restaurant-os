import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useStore } from "@/store/useStore";
import type { Bill, CartLine, CustomerOrder, OrderItem } from "@/types";
import { RESTAURANT } from "@/data/seed";
import type {
  QrTheme,
  QrToast,
  SandboxMethod,
  SandboxPayment,
  ToastTone,
} from "../types";
import { METHOD_TO_PAYMENT } from "../types";

const round2 = (n: number) => Math.round(n * 100) / 100;

const uid = () => Math.random().toString(36).slice(2, 10);
const reference = () => {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  return `SBX-${stamp}-${Math.floor(1000 + Math.random() * 9000)}`;
};

interface StartPaymentInput {
  billId: string;
  tableId: string;
  amount: number;
  method: SandboxMethod;
}

interface QrState {
  theme: QrTheme;
  setTheme: (theme: QrTheme) => void;
  toggleTheme: () => void;

  toasts: QrToast[];
  notify: (message: string, tone?: ToastTone) => string;
  dismissToast: (id: string) => void;

  tableNotes: Record<string, string>;
  setTableNote: (tableId: string, note: string) => void;

  demoCarts: Record<string, CartLine[]>;
  demoOrders: CustomerOrder[];
  demoBills: Bill[];
  addToDemoCart: (tableId: string, line: Omit<CartLine, "id">) => void;
  updateDemoCartQty: (tableId: string, lineId: string, delta: number) => void;
  setDemoCartQty: (tableId: string, lineId: string, qty: number) => void;
  removeDemoCartLine: (tableId: string, lineId: string) => void;
  clearDemoCart: (tableId: string) => void;
  createDemoOrderBatch: (tableId: string, waiterName: string, note?: string) => CustomerOrder | null;
  requestDemoBill: (tableId: string) => Bill | null;

  payments: Record<string, SandboxPayment>;
  startPayment: (input: StartPaymentInput) => SandboxPayment;
  advancePayment: (id: string) => void;
  failPayment: (id: string, reason: string) => void;
  succeedPayment: (id: string) => void;
}

export const useQrStore = create<QrState>()(
  persist(
    (set, get) => ({
      theme: "light",
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set({ theme: get().theme === "dark" ? "light" : "dark" }),

      toasts: [],
      notify: (message, tone = "default") => {
        const id = uid();
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message, tone }] }));
        window.setTimeout(() => get().dismissToast(id), 3400);
        return id;
      },
      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      tableNotes: {},
      setTableNote: (tableId, note) =>
        set((s) => ({ tableNotes: { ...s.tableNotes, [tableId]: note } })),

      demoCarts: {},
      demoOrders: [],
      demoBills: [],
      addToDemoCart: (tableId, line) =>
        set((s) => {
          const existing = s.demoCarts[tableId] ?? [];
          const key = (l: Omit<CartLine, "id">) =>
            [
              l.menuItemId,
              l.variantId ?? "",
              l.spice ?? "",
              [...l.addOnIds].sort().join(","),
              (l.note ?? "").trim().toLowerCase(),
            ].join("|");
          const targetKey = key(line);
          const match = existing.find((l) => key(l) === targetKey);
          const next = match
            ? existing.map((l) => (l.id === match.id ? { ...l, qty: l.qty + line.qty } : l))
            : [...existing, { ...line, id: `demo-cl-${uid()}` }];
          return { demoCarts: { ...s.demoCarts, [tableId]: next } };
        }),
      updateDemoCartQty: (tableId, lineId, delta) =>
        set((s) => {
          const existing = s.demoCarts[tableId] ?? [];
          const next = existing
            .map((l) => (l.id === lineId ? { ...l, qty: l.qty + delta } : l))
            .filter((l) => l.qty > 0);
          return { demoCarts: { ...s.demoCarts, [tableId]: next } };
        }),
      setDemoCartQty: (tableId, lineId, qty) =>
        set((s) => {
          const existing = s.demoCarts[tableId] ?? [];
          const next =
            qty <= 0
              ? existing.filter((l) => l.id !== lineId)
              : existing.map((l) => (l.id === lineId ? { ...l, qty } : l));
          return { demoCarts: { ...s.demoCarts, [tableId]: next } };
        }),
      removeDemoCartLine: (tableId, lineId) =>
        set((s) => ({
          demoCarts: {
            ...s.demoCarts,
            [tableId]: (s.demoCarts[tableId] ?? []).filter((l) => l.id !== lineId),
          },
        })),
      clearDemoCart: (tableId) =>
        set((s) => ({ demoCarts: { ...s.demoCarts, [tableId]: [] } })),
      createDemoOrderBatch: (tableId, waiterName, note) => {
        const cart = get().demoCarts[tableId] ?? [];
        if (cart.length === 0) return null;
        const prevOrders = get().demoOrders.filter((o) => o.tableId === tableId);
        const batch = prevOrders.reduce((m, o) => Math.max(m, o.batch), 0) + 1;
        const menu = useStore.getState().menu;
        const estMinutes = cart.reduce((max, l) => {
          const mi = menu.find((m) => m.id === l.menuItemId);
          return Math.max(max, mi?.prepMinutes ?? 15);
        }, 12);
        const items: OrderItem[] = cart.map((l) => ({
          id: `demo-oi-${uid()}`,
          menuItemId: l.menuItemId,
          name: l.name,
          qty: l.qty,
          variantLabel: l.variantLabel,
          unitPrice: l.unitPrice,
          spice: l.spice,
          addOnLabels: l.addOnLabels,
          addOnTotal: l.addOnTotal ?? 0,
          note: l.note || note,
          status: "NEW",
        }));
        const order: CustomerOrder = {
          id: 9000 + Math.floor(Math.random() * 999),
          tableId,
          waiterName,
          items,
          status: "NEW",
          receivedAt: Date.now(),
          estMinutes,
          batch,
        };
        set((s) => ({
          demoOrders: [order, ...s.demoOrders],
          demoCarts: { ...s.demoCarts, [tableId]: [] },
          tableNotes: { ...s.tableNotes, [tableId]: "" },
        }));
        return order;
      },
      requestDemoBill: (tableId) => {
        const existingPending = get().demoBills.find(
          (b) => b.tableId === tableId && b.status === "PENDING"
        );
        if (existingPending) return existingPending;
        const tableOrders = get().demoOrders.filter((o) => o.tableId === tableId);
        const allItems = tableOrders.flatMap((o) => o.items);
        if (allItems.length === 0) return null;
        const subtotal = round2(
          allItems.reduce((s, i) => s + (i.unitPrice + (i.addOnTotal ?? 0)) * i.qty, 0)
        );
        const gst = round2(subtotal * RESTAURANT.gstRate);
        const total = round2(subtotal + gst);
        const bill: Bill = {
          id: `DEMO-BILL-${Math.floor(1000 + Math.random() * 9000)}`,
          tableId,
          lines: allItems.map((i) => ({
            name: i.name,
            qty: i.qty,
            amount: round2((i.unitPrice + (i.addOnTotal ?? 0)) * i.qty),
          })),
          subtotal,
          gst,
          total,
          status: "PENDING",
          requestedAt: Date.now(),
        };
        set((s) => ({ demoBills: [bill, ...s.demoBills] }));
        return bill;
      },

      payments: {},
      startPayment: ({ billId, tableId, amount, method }) => {
        const existing = Object.values(get().payments).find(
          (p) => p.billId === billId && (p.status === "pending" || p.status === "verifying")
        );
        if (existing) return existing;
        const record: SandboxPayment = {
          id: uid(),
          billId,
          tableId,
          amount,
          method,
          status: "pending",
          reference: reference(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((s) => ({ payments: { ...s.payments, [record.id]: record } }));
        return record;
      },

      advancePayment: (id) =>
        set((s) => {
          const record = s.payments[id];
          if (!record || record.status !== "pending") return s;
          return {
            payments: {
              ...s.payments,
              [id]: { ...record, status: "verifying", updatedAt: Date.now() },
            },
          };
        }),

      failPayment: (id, reason) =>
        set((s) => {
          const record = s.payments[id];
          if (!record || !["pending", "verifying"].includes(record.status)) return s;
          return {
            payments: {
              ...s.payments,
              [id]: {
                ...record,
                status: "failed",
                failureReason: reason,
                updatedAt: Date.now(),
              },
            },
          };
        }),

      succeedPayment: (id) => {
        const record = get().payments[id];
        if (!record || !["pending", "verifying"].includes(record.status)) return;

        if (record.billId.startsWith("DEMO-BILL-")) {
          const demoBill = get().demoBills.find((b) => b.id === record.billId);
          if (!demoBill || demoBill.status !== "PENDING") {
            get().failPayment(id, "The demo bill is no longer awaiting payment.");
            return;
          }
          set((s) => ({
            demoBills: s.demoBills.map((b) =>
              b.id === record.billId
                ? { ...b, status: "PAID", method: METHOD_TO_PAYMENT[record.method], paidAt: Date.now() }
                : b
            ),
            payments: {
              ...s.payments,
              [id]: { ...record, status: "succeeded", updatedAt: Date.now() },
            },
          }));
          return;
        }

        const liveBill = useStore.getState().bills.find((b) => b.id === record.billId);
        if (!liveBill || liveBill.status !== "PENDING") {
          get().failPayment(id, "The bill is no longer awaiting payment.");
          return;
        }

        // Only a verified sandbox response is allowed to mark the bill paid.
        useStore
          .getState()
          .completeDemoPayment(record.tableId, METHOD_TO_PAYMENT[record.method], record.reference);

        set((s) => ({
          payments: {
            ...s.payments,
            [id]: { ...record, status: "succeeded", updatedAt: Date.now() },
          },
        }));
      },
    }),
    {
      name: "tableflow-qr-v1",
      partialize: (s) => ({
        theme: s.theme,
        payments: s.payments,
        tableNotes: s.tableNotes,
        demoCarts: s.demoCarts,
        demoOrders: s.demoOrders,
        demoBills: s.demoBills,
      }),
    }
  )
);

/** Rehydrate both stores when another tab writes to them. */
export function syncQrStoresAcrossTabs(): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === "tableflow-qr-v1") void useQrStore.persist.rehydrate();
    if (event.key === "tableflow-demo-v1") void useStore.persist.rehydrate();
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}
