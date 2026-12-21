import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Activity,
  Bill,
  CartLine,
  CustomerOrder,
  DiningTable,
  FloorZone,
  MenuItem,
  OrderItem,
  OrderStatus,
  Payment,
  PaymentMethod,
  ServiceRequest,
  TableStatus,
  User,
  WeeklySalesPoint,
} from "@/types";
import {
  seedActivity, seedBills, seedMenu, seedOrders, seedPayments, seedRequests,
  seedTables, seedUsers, seedWeeklySales, RESTAURANT,
} from "@/data/seed";
import { assertTransition, GST_RATE } from "@/utils/format";

// ---------- helpers ----------
const uid = () => Math.random().toString(36).slice(2, 10);
const todaySalesFrom = (payments: Payment[]): number =>
  payments.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amount, 0);

export interface TableFlowState {
  // data
  tables: DiningTable[];
  users: User[];
  menu: MenuItem[];
  orders: CustomerOrder[];
  carts: Record<string, CartLine[]>;
  bills: Bill[];
  payments: Payment[];
  requests: ServiceRequest[];
  activity: Activity[];
  weeklySales: WeeklySalesPoint[];
  orderSeq: number;
  soundOn: boolean;
  orderIdCounter: number;

  // derived selectors (functions)
  tableById: (id: string) => DiningTable | undefined;
  waiterName: (id: string | null) => string;
  activeStaff: () => User[];
  pendingApplications: () => User[];
  ordersForTable: (tableId: string) => CustomerOrder[];
  cartForTable: (tableId: string) => CartLine[];
  cartTotals: (tableId: string) => { subtotal: number; gst: number; total: number; count: number };
  billForTable: (tableId: string) => Bill | undefined;
  requestsForTable: (tableId: string) => ServiceRequest[];
  openRequests: () => ServiceRequest[];
  todaySales: () => number;
  ordersToday: () => number;
  tablesInUse: () => number;
  avgBill: () => number;
  collectedToday: () => number;
  kitchenCounts: () => { newCount: number; preparing: number; ready: number };

  // actions: tables & sessions
  createTableSession: (tableId: string) => void;
  transitionTableStatus: (tableId: string, to: TableStatus) => void;
  seatGuests: (tableId: string, guests: number, waiterId?: string | null) => void;
  markTableCleaned: (tableId: string) => void;
  freeTable: (tableId: string) => void;
  assignWaiter: (tableId: string, waiterId: string | null) => void;
  setGuestCount: (tableId: string, guests: number) => void;
  addTable: (seats: number, floor?: FloorZone) => void;
  toggleOutOfService: (tableId: string) => void;

  // actions: cart & ordering
  addToCart: (tableId: string, line: Omit<CartLine, "id" | "name">) => void;
  updateCartQty: (tableId: string, lineId: string, delta: number) => void;
  setCartQty: (tableId: string, lineId: string, qty: number) => void;
  removeCartLine: (tableId: string, lineId: string) => void;
  clearCart: (tableId: string) => void;
  createOrderBatch: (tableId: string, waiterName: string, note?: string) => number | null;
  orderingLocked: (tableId: string) => boolean;

  // actions: kitchen
  setOrderStatus: (orderId: number, status: OrderStatus) => void;

  // actions: billing & payments
  requestTableBill: (tableId: string) => void;
  completeDemoPayment: (tableId: string, method: PaymentMethod, reference?: string) => void;
  recordCounterPayment: (billId: string) => void;

  // actions: service requests
  createServiceRequest: (tableId: string, type: ServiceRequest["type"], message: string) => void;
  acknowledgeRequest: (id: string) => void;
  resolveRequest: (id: string) => void;

  // actions: staff
  approveApplication: (id: string) => void;
  rejectApplication: (id: string, reason: string) => void;
  suspendStaff: (id: string) => void;
  reactivateStaff: (id: string) => void;
  submitWaiterApplication: (data: { name: string; phone: string; email: string; docName: string }) => void;

  // actions: menu
  addMenuItem: (item: Omit<MenuItem, "id">) => void;
  updateMenuItem: (id: string, patch: Partial<MenuItem>) => void;
  deleteMenuItem: (id: string) => void;

  // misc
  toggleSound: () => void;
  pushActivity: (a: Omit<Activity, "id" | "at">) => void;
  resetDemo: () => void;
}

const STORE_KEY = "tableflow-demo-v1";

export const useStore = create<TableFlowState>()(
  persist(
    (set, get) => ({
      tables: seedTables(),
      users: seedUsers(),
      menu: seedMenu(),
      orders: seedOrders(),
      carts: {},
      bills: seedBills(),
      payments: seedPayments(),
      requests: seedRequests(),
      activity: seedActivity(),
      weeklySales: seedWeeklySales(),
      orderSeq: 1047,
      orderIdCounter: 1047,
      soundOn: true,

      // ---------- selectors ----------
      tableById: (id) => get().tables.find((t) => t.id === id),
      waiterName: (id) => get().users.find((u) => u.id === id)?.name.split(" ")[0] ?? "—",
      activeStaff: () => get().users.filter((u) => u.status === "ACTIVE" && u.role !== "owner"),
      pendingApplications: () => get().users.filter((u) => u.status === "PENDING"),
      ordersForTable: (tableId) => get().orders.filter((o) => o.tableId === tableId).sort((a, b) => b.receivedAt - a.receivedAt),
      cartForTable: (tableId) => get().carts[tableId] ?? [],
      cartTotals: (tableId) => {
        const lines = get().carts[tableId] ?? [];
        const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.qty + l.addOnTotal * l.qty, 0);
        const gst = Math.round(subtotal * GST_RATE * 100) / 100;
        return { subtotal, gst, total: subtotal + gst, count: lines.reduce((s, l) => s + l.qty, 0) };
      },
      billForTable: (tableId) =>
        get().bills.filter((b) => b.tableId === tableId).sort((a, b) => b.requestedAt - a.requestedAt)[0],
      requestsForTable: (tableId) =>
        get().requests.filter((r) => r.tableId === tableId).sort((a, b) => b.at - a.at),
      openRequests: () => get().requests.filter((r) => r.status !== "RESOLVED"),
      todaySales: () => todaySalesFrom(get().payments),
      ordersToday: () => get().orders.length + 40,
      tablesInUse: () =>
        get().tables.filter((t) => !["FREE", "OUT_OF_SERVICE"].includes(t.status)).length,
      avgBill: () => {
        const paid = get().payments.filter((p) => p.status === "PAID");
        if (!paid.length) return 0;
        return Math.round(todaySalesFrom(paid) / paid.length);
      },
      collectedToday: () => todaySalesFrom(get().payments),
      kitchenCounts: () => {
        const os = get().orders;
        return {
          newCount: os.filter((o) => o.status === "NEW").length,
          preparing: os.filter((o) => o.status === "PREPARING").length,
          ready: os.filter((o) => o.status === "READY").length,
        };
      },

      // ---------- tables & sessions ----------
      createTableSession: (tableId) => {
        const t = get().tableById(tableId);
        if (!t) return;
        if (t.status === "FREE") {
          set((s) => ({
            tables: s.tables.map((x) =>
              x.id === tableId ? { ...x, status: "BROWSING", seatedAt: Date.now(), guests: null } : x
            ),
          }));
        }
      },

      transitionTableStatus: (tableId, to) => {
        const t = get().tableById(tableId);
        if (!t) return;
        assertTransition(t.status, to);
        set((s) => ({
          tables: s.tables.map((x) =>
            x.id === tableId
              ? { ...x, status: to, seatedAt: to === "FREE" ? null : (x.seatedAt ?? Date.now()) }
              : x
          ),
        }));
      },

      seatGuests: (tableId, guests, waiterId) => {
        const t = get().tableById(tableId);
        if (!t) return;
        if (t.status === "FREE") {
          assertTransition(t.status, "BROWSING");
          set((s) => ({
            tables: s.tables.map((x) =>
              x.id === tableId ? { ...x, status: "BROWSING", seatedAt: Date.now(), guests } : x
            ),
          }));
        }
        const cur = get().tableById(tableId)!;
        assertTransition(cur.status, "OCCUPIED");
        set((s) => ({
          tables: s.tables.map((x) =>
            x.id === tableId
              ? { ...x, status: "OCCUPIED", guests, waiterId: waiterId ?? x.waiterId, seatedAt: x.seatedAt ?? Date.now() }
              : x
          ),
        }));
      },

      markTableCleaned: (tableId) => {
        const t = get().tableById(tableId);
        if (!t || t.status !== "NEEDS_CLEANING") return;
        set((s) => ({
          tables: s.tables.map((x) =>
            x.id === tableId ? { ...x, status: "FREE", guests: null, waiterId: null, seatedAt: null } : x
          ),
        }));
        get().pushActivity({ kind: "CLEANED", title: "Table cleaned", detail: `Table ${tableId} is ready for guests` });
      },

      freeTable: (tableId) => {
        const t = get().tableById(tableId);
        if (!t) return;
        if (t.status === "BROWSING") {
          get().transitionTableStatus(tableId, "FREE");
        } else if (t.status === "NEEDS_CLEANING") {
          get().markTableCleaned(tableId);
        }
      },

      assignWaiter: (tableId, waiterId) =>
        set((s) => ({ tables: s.tables.map((x) => (x.id === tableId ? { ...x, waiterId } : x)) })),

      setGuestCount: (tableId, guests) =>
        set((s) => ({ tables: s.tables.map((x) => (x.id === tableId ? { ...x, guests } : x)) })),

      addTable: (seats, floor) => {
        const n = get().tables.length + 1;
        const id = `T${String(n).padStart(2, "0")}`;
        set((s) => ({
          tables: [
            ...s.tables,
            {
              id,
              seats,
              floor: floor ?? "Main dining area",
              status: "FREE",
              guests: null,
              waiterId: null,
              seatedAt: null,
            },
          ],
        }));
      },

      toggleOutOfService: (tableId) => {
        const t = get().tableById(tableId);
        if (!t) return;
        const to = t.status === "OUT_OF_SERVICE" ? "FREE" : "OUT_OF_SERVICE";
        assertTransition(t.status, to);
        get().transitionTableStatus(tableId, to);
      },

      // ---------- cart & ordering ----------
      addToCart: (tableId, line) =>
        set((s) => {
          const lines = s.carts[tableId] ?? [];
          const mi = s.menu.find((m) => m.id === line.menuItemId);
          const full = { ...line, name: mi?.name ?? "Dish", id: uid() };
          const signature = (l: typeof full) =>
            [
              l.menuItemId,
              l.variantId ?? "",
              l.spice ?? "",
              [...l.addOnIds].sort().join(","),
              (l.note ?? "").trim().toLowerCase(),
            ].join("|");
          const existing = lines.find((l) => signature(l) === signature(full));
          if (existing) {
            return {
              carts: {
                ...s.carts,
                [tableId]: lines.map((l) =>
                  l.id === existing.id ? { ...l, qty: l.qty + full.qty } : l
                ),
              },
            };
          }
          return { carts: { ...s.carts, [tableId]: [...lines, full] } };
        }),

      updateCartQty: (tableId, lineId, delta) =>
        set((s) => {
          const lines = (s.carts[tableId] ?? [])
            .map((l) => (l.id === lineId ? { ...l, qty: l.qty + delta } : l))
            .filter((l) => l.qty > 0);
          return { carts: { ...s.carts, [tableId]: lines } };
        }),

      setCartQty: (tableId, lineId, qty) =>
        set((s) => {
          const next = Math.max(0, Math.min(20, Math.round(qty)));
          const lines = (s.carts[tableId] ?? [])
            .map((l) => (l.id === lineId ? { ...l, qty: next } : l))
            .filter((l) => l.qty > 0);
          return { carts: { ...s.carts, [tableId]: lines } };
        }),

      removeCartLine: (tableId, lineId) =>
        set((s) => ({
          carts: { ...s.carts, [tableId]: (s.carts[tableId] ?? []).filter((l) => l.id !== lineId) },
        })),

      clearCart: (tableId) => set((s) => ({ carts: { ...s.carts, [tableId]: [] } })),

      orderingLocked: (tableId) => {
        const t = get().tableById(tableId);
        if (t?.status === "PAYMENT_PENDING") return true;
        const bill = get().billForTable(tableId);
        return bill?.status === "PENDING";
      },

      createOrderBatch: (tableId, waiterName, note) => {
        const state = get();
        if (state.orderingLocked(tableId)) return null;
        const lines = state.carts[tableId] ?? [];
        if (!lines.length) return null;
        const t = state.tableById(tableId);
        if (!t || t.status === "OUT_OF_SERVICE") return null;

        // availability re-check
        for (const l of lines) {
          const mi = state.menu.find((m) => m.id === l.menuItemId);
          if (!mi || !mi.available) return null;
        }

        const id = state.orderIdCounter;
        const items: OrderItem[] = lines.map((l) => ({
          id: uid(),
          menuItemId: l.menuItemId,
          name: l.variantLabel ? `${l.name} (${l.variantLabel})` : l.name,
          qty: l.qty,
          unitPrice: l.unitPrice,
          addOnTotal: l.addOnTotal,
          variantLabel: l.variantLabel,
          spice: l.spice,
          addOnLabels: l.addOnLabels,
          note: l.note ?? note,
          status: "NEW",
        }));
        const est = Math.max(...lines.map((l) => state.menu.find((m) => m.id === l.menuItemId)?.prepMinutes ?? 12));
        const batchNo = (state.orders.filter((o) => o.tableId === tableId).length ?? 0) + 1;

        const order: CustomerOrder = {
          id, tableId, waiterName, items, status: "NEW",
          receivedAt: Date.now(), estMinutes: est, batch: batchNo,
        };

        set((s) => ({
          orders: [...s.orders, order],
          carts: { ...s.carts, [tableId]: [] },
          orderIdCounter: s.orderIdCounter + 1,
        }));

        // BROWSING → OCCUPIED on first order
        const cur = get().tableById(tableId);
        if (cur && cur.status === "BROWSING") get().transitionTableStatus(tableId, "OCCUPIED");

        get().pushActivity({
          kind: "NEW_ORDER",
          title: "New order received",
          detail: `Table ${tableId} · ${items.length} item${items.length > 1 ? "s" : ""}`,
        });
        return id;
      },

      // ---------- kitchen ----------
      setOrderStatus: (orderId, status) =>
        set((s) => ({
          orders: s.orders.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status,
                  items: o.items.map((i) => ({ ...i, status })),
                  startedAt: status === "PREPARING" ? Date.now() : o.startedAt,
                  readyAt: status === "READY" ? Date.now() : o.readyAt,
                  servedAt: status === "SERVED" ? Date.now() : o.servedAt,
                }
              : o
          ),
        })),

      // ---------- billing & payments ----------
      requestTableBill: (tableId) => {
        const state = get();
        const existing = state.billForTable(tableId);
        if (existing && existing.status === "PENDING") return;
        const lastPaid = state.bills
          .filter((b) => b.tableId === tableId && b.status === "PAID")
          .sort((a, b) => (b.paidAt ?? b.requestedAt) - (a.paidAt ?? a.requestedAt))[0];
        const since = lastPaid ? lastPaid.paidAt ?? lastPaid.requestedAt : 0;
        const orders = state.ordersForTable(tableId).filter((o) => o.receivedAt > since);
        const allItems = orders.flatMap((o) => o.items);
        if (!allItems.length) return;
        const lines = aggregateLines(allItems);
        const subtotal = lines.reduce((s, l) => s + l.amount, 0);
        const gst = Math.round(subtotal * GST_RATE * 100) / 100;
        const bill: Bill = {
          id: `BILL-${1000 + state.bills.length + 1}`,
          tableId, lines, subtotal, gst, gstRate: GST_RATE, total: subtotal + gst,
          status: "PENDING", requestedAt: Date.now(),
        };
        set((s) => ({
          bills: [...s.bills, bill],
          payments: [
            ...s.payments,
            { id: uid(), billId: bill.id, tableId, method: "UPI", amount: bill.total, status: "PENDING", at: Date.now() },
          ],
        }));
        const t = state.tableById(tableId);
        if (t && t.status === "OCCUPIED") get().transitionTableStatus(tableId, "PAYMENT_PENDING");
        get().pushActivity({
          kind: "BILL_REQUEST",
          title: "A guest asked for the bill",
          detail: `Table ${tableId} · ₹${bill.total} total`,
        });
      },

      completeDemoPayment: (tableId, method, reference) => {
        const state = get();
        const bill = state.billForTable(tableId);
        if (!bill || bill.status !== "PENDING") return;
        const t = state.tableById(tableId);
        const stamp = Date.now();
        set((s) => {
          const pending = s.payments.find((p) => p.billId === bill.id);
          return {
            bills: s.bills.map((b) =>
              b.id === bill.id
                ? { ...b, status: "PAID", method, paidAt: stamp, paymentReference: reference }
                : b
            ),
            payments: pending
              ? s.payments.map((p) =>
                  p.billId === bill.id
                    ? { ...p, status: "PAID", method, amount: bill.total, at: stamp, reference }
                    : p
                )
              : [
                  ...s.payments,
                  {
                    id: uid(),
                    billId: bill.id,
                    tableId,
                    method,
                    amount: bill.total,
                    status: "PAID",
                    at: stamp,
                    reference,
                  },
                ],
            weeklySales:
              s.weeklySales.slice(0, 6).concat([
                { day: s.weeklySales[6].day, value: s.weeklySales[6].value + bill.total },
              ]),
          };
        });
        if (t && t.status === "PAYMENT_PENDING") {
          get().transitionTableStatus(tableId, "NEEDS_CLEANING");
        } else if (t && t.status === "OCCUPIED") {
          get().transitionTableStatus(tableId, "PAYMENT_PENDING");
          get().transitionTableStatus(tableId, "NEEDS_CLEANING");
        }
        get().pushActivity({
          kind: "PAYMENT",
          title: "Payment received",
          detail: `Table ${tableId} · ${method} · ₹${bill.total}`,
        });
      },

      recordCounterPayment: (billId) => {
        const bill = get().bills.find((b) => b.id === billId);
        if (!bill || bill.status !== "PENDING") return;
        get().completeDemoPayment(bill.tableId, "Cash");
      },

      // ---------- service requests ----------
      createServiceRequest: (tableId, type, message) => {
        const duplicate = get().requests.some(
          (r) =>
            r.tableId === tableId &&
            r.type === type &&
            r.status !== "RESOLVED" &&
            Date.now() - r.at < 90_000
        );
        if (duplicate) return;
        set((s) => ({
          requests: [{ id: uid(), tableId, type, message, at: Date.now(), status: "OPEN" }, ...s.requests],
        }));
        get().pushActivity({ kind: "WAITER_CALL", title: "Waiter needed at a table", detail: `Table ${tableId} · Not yet acknowledged` });
      },

      acknowledgeRequest: (id) =>
        set((s) => ({ requests: s.requests.map((r) => (r.id === id ? { ...r, status: "ACKNOWLEDGED" } : r)) })),

      resolveRequest: (id) =>
        set((s) => ({ requests: s.requests.map((r) => (r.id === id ? { ...r, status: "RESOLVED" } : r)) })),

      // ---------- staff ----------
      approveApplication: (id) => {
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, status: "ACTIVE" } : u)) }));
        const u = get().users.find((x) => x.id === id);
        if (u) get().pushActivity({ kind: "STAFF", title: "Team member approved", detail: `${u.name} joined as waiter` });
      },

      rejectApplication: (id, reason) =>
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, status: "REJECTED", rejectReason: reason } : u)) })),

      suspendStaff: (id) =>
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, status: "SUSPENDED" } : u)) })),

      reactivateStaff: (id) =>
        set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, status: "ACTIVE" } : u)) })),

      submitWaiterApplication: (data) => {
        const app: User = {
          id: uid(), name: data.name, role: "waiter", phone: data.phone, email: data.email,
          status: "PENDING", docName: data.docName, appliedAt: Date.now(),
        };
        set((s) => ({ users: [...s.users, app] }));
      },

      // ---------- menu ----------
      addMenuItem: (item) => set((s) => ({ menu: [...s.menu, { ...item, id: uid() }] })),
      updateMenuItem: (id, patch) =>
        set((s) => ({ menu: s.menu.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
      deleteMenuItem: (id) => set((s) => ({ menu: s.menu.filter((m) => m.id !== id) })),

      // ---------- misc ----------
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),

      pushActivity: (a) =>
        set((s) => ({
          activity: [{ ...a, id: uid(), at: Date.now() }, ...s.activity].slice(0, 30),
        })),

      resetDemo: () => {
        localStorage.removeItem(STORE_KEY);
        set({
          tables: seedTables(),
          users: seedUsers(),
          menu: seedMenu(),
          orders: seedOrders(),
          carts: {},
          bills: seedBills(),
          payments: seedPayments(),
          requests: seedRequests(),
          activity: seedActivity(),
          weeklySales: seedWeeklySales(),
          orderIdCounter: 1047,
          soundOn: true,
        });
      },
    }),
    {
      name: STORE_KEY,
      partialize: (s) => ({
        tables: s.tables, users: s.users, menu: s.menu, orders: s.orders, carts: s.carts,
        bills: s.bills, payments: s.payments, requests: s.requests, activity: s.activity,
        weeklySales: s.weeklySales, orderIdCounter: s.orderIdCounter, soundOn: s.soundOn,
      }),
    }
  )
);

function aggregateLines(items: OrderItem[]): { name: string; qty: number; amount: number }[] {
  const map = new Map<string, { name: string; qty: number; amount: number }>();
  for (const i of items) {
    const addOns = i.addOnLabels.length ? ` + ${i.addOnLabels.join(", ")}` : "";
    const label = `${i.name}${addOns}`;
    const amount = (i.unitPrice + (i.addOnTotal ?? 0)) * i.qty;
    const prev = map.get(label);
    if (prev) {
      prev.qty += i.qty;
      prev.amount += amount;
    } else {
      map.set(label, { name: label, qty: i.qty, amount });
    }
  }
  return Array.from(map.values());
}

export { RESTAURANT };
