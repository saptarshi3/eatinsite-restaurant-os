import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { Route, Routes } from "react-router-dom";

const { mockAuth, mockLiveData } = vi.hoisted(() => {
  const user = {
    userId: "w-1",
    restaurantId: "rest-1",
    role: "WAITER",
    name: "Asha Waiter",
    restaurantName: "Meridian Bistro",
    email: "asha@meridian.local",
    phone: "+919800000001",
    status: "ACTIVE",
  };
  const nowIso = new Date().toISOString();
  const mockAuth = {
    mode: "live" as "live" | "demo",
    token: "tok",
    restoring: false,
    user: user as null | typeof user,
  };
  const mockLiveData = {
    ready: true,
    loading: false,
    busy: 0,
    error: "",
    updatedAt: Date.now(),
    staff: [] as unknown[],
    payments: [] as unknown[],
    carts: {} as Record<string, unknown[]>,
    tables: [
      {
        id: "t-1",
        number: 1,
        capacity: 4,
        section: "Main",
        status: "OCCUPIED",
        sessionId: "s-1",
        sessionStatus: "OCCUPIED",
        partySize: 3,
        waiterId: "w-1",
        waiterName: "Asha Waiter",
        occupiedAt: nowIso,
        nextReservationId: "res-1",
        nextReservationAt: new Date(Date.now() + 3600_000).toISOString(),
        nextReservationPartySize: 4,
        nextReservationStatus: "CONFIRMED",
        nextReservationGuestName: "Priya Sen",
      },
      {
        id: "t-2",
        number: 2,
        capacity: 4,
        section: "Patio",
        status: "OCCUPIED",
        sessionId: "s-2",
        sessionStatus: "OCCUPIED",
        partySize: 2,
        waiterId: "w-2",
        waiterName: "Other Waiter",
        occupiedAt: nowIso,
      },
    ],
    categories: [],
    orders: [
      {
        id: "o-1",
        sessionId: "s-1",
        tableId: "t-1",
        tableNumber: 1,
        batchNo: 1,
        status: "READY",
        placedBy: "WAITER",
        placedAt: nowIso,
        items: [
          {
            id: "oi-1",
            menuItemId: "m-1",
            name: "Paneer Tikka",
            unitPricePaise: 32000,
            taxRateBp: 500,
            qty: 1,
            status: "READY",
            notes: "Less spicy",
          },
        ],
      },
    ],
    bills: [
      {
        id: "b-1",
        sessionId: "s-1",
        tableId: "t-1",
        tableNumber: 1,
        status: "OPEN",
        createdAt: nowIso,
        paidPaise: 0,
        duePaise: 33600,
        totals: { subtotalPaise: 32000, taxPaise: 1600, serviceChargePaise: 0, discountPaise: 0, totalPaise: 33600 },
        lines: [{ name: "Paneer Tikka", qty: 1, unitPricePaise: 32000, taxRateBp: 500, pricesIncludeTax: false }],
      },
    ],
    requests: [
      {
        id: "r-1",
        sessionId: "s-1",
        tableId: "t-1",
        tableNumber: 1,
        type: "CALL_WAITER",
        message: "Extra water please",
        status: "OPEN",
        assignedTo: "w-1",
        createdAt: nowIso,
      },
    ],
  };
  return { mockAuth, mockLiveData };
});

vi.mock("@/api/client", () => {
  const useAuth = Object.assign(
    (selector?: (s: typeof mockAuth) => unknown) => (selector ? selector(mockAuth) : mockAuth),
    { getState: () => mockAuth, setState: vi.fn() }
  );
  return {
    useAuth,
    logout: vi.fn(async () => ({ ok: true })),
    refresh: vi.fn(async () => undefined),
    restore: vi.fn(async () => undefined),
    demoMode: vi.fn(async () => undefined),
    productRequest: vi.fn(),
    api: {
      quoteStaff: vi.fn(),
      assisted: vi.fn(),
      requestBill: vi.fn(),
      summary: vi.fn(),
      status: vi.fn(),
    },
  };
});

vi.mock("@/features/phase2/api", () => ({
  get: vi.fn(async () => []),
  send: vi.fn(async () => undefined),
}));

vi.mock("@/features/phase2/realtime", () => {
  const React = require("react");
  return {
    LiveConnectionContext: React.createContext("live"),
    StaffConnectionState: () => null,
    useRealtime: () => "live",
  };
});

vi.mock("@/features/phase2/PushOptIn", () => ({
  PushOptIn: () => null,
}));

vi.mock("@/store/useProductStore", () => {
  const tables = mockLiveData.tables.map((t) => ({
    id: t.id,
    label: `T${String(t.number).padStart(2, "0")}`,
    sessionId: t.sessionId,
    sessionStatus: t.sessionStatus,
    section: t.section,
    seats: t.capacity,
    status: t.status,
    waiterId: t.waiterId,
    guests: t.partySize,
    seatedAt: Date.parse(t.occupiedAt),
    nextReservationId: t.nextReservationId ?? null,
    nextReservationAt: t.nextReservationAt ? Date.parse(t.nextReservationAt) : null,
    nextReservationPartySize: t.nextReservationPartySize ?? null,
    nextReservationStatus: t.nextReservationStatus ?? null,
    nextReservationGuestName: t.nextReservationGuestName ?? null,
  }));
  const orders = [
    {
      id: 1,
      apiId: "o-1",
      sessionId: "s-1",
      tableId: "t-1",
      waiterName: "Asha Waiter",
      status: "READY",
      receivedAt: Date.now() - 60_000,
      estMinutes: 12,
      batch: 1,
      items: [
        {
          id: "oi-1",
          menuItemId: "m-1",
          name: "Paneer Tikka",
          qty: 1,
          unitPrice: 320,
          status: "READY",
          note: "Less spicy",
          addOnLabels: [],
        },
      ],
    },
  ];
  const requests = [
    {
      id: "r-1",
      tableId: "t-1",
      tableLabel: "T01",
      type: "WAITER_CALL",
      message: "Extra water please",
      at: Date.now() - 60_000,
      status: "OPEN",
    },
  ];
  const bills = [
    {
      id: "b-1",
      displayId: "INV-001",
      tableId: "t-1",
      status: "PENDING",
      sourceStatus: "OPEN",
      subtotal: 320,
      gst: 16,
      serviceCharge: 0,
      discount: 0,
      total: 336,
      dueAmount: 336,
      paidAmount: 0,
      lines: [{ name: "Paneer Tikka", qty: 1, amount: 320 }],
    },
  ];
  const store = {
    tables,
    users: [
      {
        id: "w-1",
        name: "Asha Waiter",
        email: "asha@meridian.local",
        phone: "+919800000001",
        role: "waiter",
        status: "ACTIVE",
      },
    ],
    menu: [
      {
        id: "m-1",
        category: "Mains",
        name: "Paneer Tikka",
        description: "Grilled",
        price: 320,
        diet: "VEG",
        available: true,
        spice: 1,
        prepMinutes: 12,
        allergens: ["dairy"],
        variants: [],
        addOns: [],
        hue: "green",
        imageCaption: "Paneer Tikka",
      },
    ],
    orders,
    requests,
    bills,
    tableById: (id: string) => tables.find((t) => t.id === id),
    ordersForTable: (id: string) => orders.filter((o) => o.tableId === id),
    requestsForTable: (id: string) => requests.filter((r) => r.tableId === id),
    openRequests: () => requests.filter((r) => r.status !== "RESOLVED"),
    billForTable: (id: string) => bills.find((b) => b.tableId === id),
    orderingLocked: () => false,
    waiterName: () => "Asha Waiter",
    acknowledgeRequest: vi.fn(),
    resolveRequest: vi.fn(),
    setOrderStatus: vi.fn(),
    addToCart: vi.fn(),
    createOrderBatch: vi.fn(),
    requestTableBill: vi.fn(),
    markTableCleaned: vi.fn(),
    freeTable: vi.fn(),
  };
  const useLiveData = Object.assign(
    (selector?: (s: typeof mockLiveData) => unknown) => (selector ? selector(mockLiveData) : mockLiveData),
    { getState: () => mockLiveData, setState: vi.fn() }
  );
  const useProductStore = Object.assign(
    (selector?: (s: typeof store) => unknown) => (selector ? selector(store) : store),
    { getState: () => store }
  );
  return {
    useLiveData,
    useProductStore,
    currentStaffId: () => "w-1",
    isLive: () => true,
    reloadLive: vi.fn(async () => undefined),
    resetLive: vi.fn(),
    runLive: vi.fn(async (fn: () => Promise<unknown>) => fn()),
    tableDisplay: (id: string) => (id === "t-1" ? "T01" : "T02"),
  };
});

import WaiterHome from "@/pages/waiter/WaiterHome";
import WaiterTables from "@/pages/waiter/WaiterTables";
import WaiterTableService from "@/pages/waiter/WaiterTableService";
import WaiterProfile from "@/pages/waiter/WaiterProfile";
import WaiterRequests from "@/pages/waiter/WaiterRequests";
import WaiterShifts from "@/pages/waiter/WaiterShifts";
import { AssignedTableGate } from "@/components/common/LiveSession";

describe("O.4 Waiter Application", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("WaiterHome shows assigned tables only, pending request, and navigation links", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/waiter/home">
        <WaiterHome />
      </StaticRouter>
    );
    expect(html).toContain("T01");
    expect(html).not.toContain("T02");
    expect(html).toContain("Extra water please");
    expect(html).toContain("3/4 guests");
    expect(html).toContain("/waiter/shifts");
  });

  it("WaiterTables hides other waiters' tables and names", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/waiter/tables">
        <WaiterTables />
      </StaticRouter>
    );
    expect(html).toContain("T01");
    expect(html).not.toContain("T02");
    expect(html).not.toContain("Other Waiter");
    expect(html).toContain("Main");
  });

  it("WaiterTableService enforces Kitchen boundary and displays reservation and order controls", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/waiter/tables/t-1">
        <Routes>
          <Route path="/waiter/tables/:tableId" element={<WaiterTableService />} />
        </Routes>
      </StaticRouter>
    );
    expect(html).toContain("Table T01");
    expect(html).toContain("Priya Sen");
    expect(html).toContain("Take order / Add items");
    expect(html).toContain("Paneer Tikka");
    expect(html).toContain("Less spicy");
    expect(html).toContain("Mark served");
    expect(html).not.toContain("Mark accepted");
    expect(html).not.toContain("Mark preparing");
    expect(html).not.toContain("Mark ready");
    expect(html).not.toContain("Record payment");
  });

  it("AssignedTableGate blocks unassigned table access for WAITER", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/waiter/tables/t-2">
        <Routes>
          <Route
            path="/waiter/tables/:tableId"
            element={
              <AssignedTableGate>
                <WaiterTableService />
              </AssignedTableGate>
            }
          />
        </Routes>
      </StaticRouter>
    );
    expect(html).not.toContain("Take order / Add items");
    expect(html).toContain("assigned tables");
  });

  it("WaiterRequests renders request type, table badge, and acknowledge/resolve controls", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/waiter/requests">
        <WaiterRequests />
      </StaticRouter>
    );
    expect(html).toContain("Extra water please");
    expect(html).toContain("Waiter call");
    expect(html).toContain("Acknowledge");
    expect(html).toContain("Resolve");
  });

  it("WaiterProfile and WaiterShifts display real authenticated info and genuine shift controls", () => {
    const profileHtml = renderToStaticMarkup(
      <StaticRouter location="/waiter/profile">
        <WaiterProfile />
      </StaticRouter>
    );
    expect(profileHtml).toContain("asha@meridian.local");
    expect(profileHtml).toContain("+919800000001");
    expect(profileHtml).toContain("Meridian Bistro");

    const shiftsHtml = renderToStaticMarkup(
      <StaticRouter location="/waiter/shifts">
        <WaiterShifts />
      </StaticRouter>
    );
    expect(shiftsHtml).toContain("My shifts");
    expect(shiftsHtml).toContain("Start shift");
    expect(shiftsHtml).toContain("End shift");
  });
});
