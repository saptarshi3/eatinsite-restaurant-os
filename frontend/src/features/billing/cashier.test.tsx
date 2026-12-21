import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const { auth, liveState } = vi.hoisted(() => ({
  auth: {
    mode: "live" as "live" | "demo",
    restoring: false,
    token: "test-token",
    user: null as null | {
      userId: string;
      restaurantId: string;
      restaurantName: string;
      name: string;
      role: string;
    },
  },
  liveState: {
    loading: false,
    ready: true,
    busy: 0,
    error: "",
    updatedAt: 0,
    tables: [] as Record<string, unknown>[],
    bills: [] as Record<string, unknown>[],
    payments: [] as Record<string, unknown>[],
    staff: [] as Record<string, unknown>[],
    orders: [] as Record<string, unknown>[],
    categories: [] as Record<string, unknown>[],
    requests: [] as Record<string, unknown>[],
  },
}));

vi.mock("@/api/client", () => {
  const hook = Object.assign(
    (selector?: (s: typeof auth) => unknown) => (selector ? selector(auth) : auth),
    { getState: () => auth, setState: (patch: Partial<typeof auth>) => Object.assign(auth, patch) }
  );
  return {
    useAuth: hook,
    logout: vi.fn(async () => ({ ok: true })),
    productRequest: vi.fn(),
    guestApi: { receipt: vi.fn(() => new Promise(() => {})) },
    api: {},
    must: <T,>(v: T | undefined | null) => v as T,
    restore: vi.fn(),
    refresh: vi.fn(),
    demoMode: false,
  };
});

vi.mock("@/store/useProductStore", () => {
  const hook = Object.assign(
    (selector?: (s: typeof liveState) => unknown) => (selector ? selector(liveState) : liveState),
    { getState: () => liveState, setState: (patch: Partial<typeof liveState>) => Object.assign(liveState, patch) }
  );
  return {
    useLiveData: hook,
    runLive: vi.fn(async (fn: () => Promise<unknown>) => fn()),
    reloadLive: vi.fn(),
    resetLive: vi.fn(),
    recordLivePayment: vi.fn(),
    currentStaffId: () => auth.user?.userId ?? "",
    isLive: () => true,
    tableUuid: (x: string) => x,
    useProductStore: Object.assign(() => ({}), { getState: () => ({}) }),
  };
});

vi.mock("@/features/phase2/realtime", () => {
  const React = require("react");
  return {
    LiveConnectionContext: React.createContext("live"),
    StaffConnectionState: () => null,
    useRealtime: () => "live",
  };
});

import { CashierLive } from "@/features/phase2/StaffWorkspaces";
import { RefundPanel } from "@/features/phase2/RefundPanel";
import LiveReceipt from "@/features/live/LiveReceipt";

function render(node: React.ReactNode, location = "/cashier") {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderToStaticMarkup(
    <QueryClientProvider client={qc}>
      <StaticRouter location={location}>{node}</StaticRouter>
    </QueryClientProvider>
  );
}

describe("O.5 CashierLive and billing operations", () => {
  beforeEach(() => {
    auth.mode = "live";
    auth.restoring = false;
    auth.user = {
      userId: "u-cashier",
      restaurantId: "r-1",
      restaurantName: "Meridian Bistro",
      name: "Priya Cashier",
      role: "CASHIER",
    };
    Object.assign(liveState, {
      loading: false,
      ready: true,
      busy: 0,
      error: "",
      updatedAt: Date.now(),
      tables: [
        { id: "t-1", number: 1, capacity: 4, section: "Main Hall", status: "PAYMENT_PENDING" },
        { id: "t-2", number: 2, capacity: 2, section: "Patio", status: "NEEDS_CLEANING" },
      ],
      bills: [
        {
          id: "b-1",
          sessionId: "s-1",
          tableId: "t-1",
          tableNumber: 1,
          status: "PAYMENT_REQUESTED",
          createdAt: "2026-12-21T06:00:00Z",
          paidPaise: 10000,
          duePaise: 11000,
          totals: {
            subtotalPaise: 20000,
            taxPaise: 1000,
            serviceChargePaise: 0,
            discountPaise: 0,
            advanceAdjustmentPaise: 0,
            roundOffPaise: 0,
            totalPaise: 21000,
            taxes: [{ rateBp: 500, taxPaise: 1000, cgstPaise: 500, sgstPaise: 500 }],
          },
          lines: [{ id: "l-1", name: "Paneer Tikka", unitPricePaise: 20000, qty: 1, taxRateBp: 500, pricesIncludeTax: false }],
        },
        {
          id: "b-2",
          sessionId: "s-2",
          tableId: "t-2",
          tableNumber: 2,
          status: "PAID",
          invoiceNo: "INV/2026-27/000001",
          createdAt: "2026-12-21T05:00:00Z",
          paidAt: "2026-12-21T05:45:00Z",
          paidPaise: 10500,
          duePaise: 0,
          receiptUrl: "http://localhost:5173/receipt/tok-123",
          totals: {
            subtotalPaise: 10000,
            taxPaise: 500,
            serviceChargePaise: 0,
            discountPaise: 0,
            advanceAdjustmentPaise: 0,
            roundOffPaise: 0,
            totalPaise: 10500,
            taxes: [{ rateBp: 500, taxPaise: 500, cgstPaise: 250, sgstPaise: 250 }],
          },
          lines: [{ id: "l-2", name: "Masala Chai", unitPricePaise: 10000, qty: 1, taxRateBp: 500, pricesIncludeTax: false }],
        },
      ],
      payments: [
        {
          id: "p-1",
          billId: "b-1",
          method: "CASH",
          amountPaise: 10000,
          status: "SUCCEEDED",
          createdAt: "2026-12-21T06:05:00Z",
          paidAt: "2026-12-21T06:05:00Z",
          refundedPaise: 0,
          capturedUnallocated: false,
        },
        {
          id: "p-2",
          billId: "b-2",
          method: "UPI_QR",
          amountPaise: 10500,
          status: "SUCCEEDED",
          createdAt: "2026-12-21T05:45:00Z",
          paidAt: "2026-12-21T05:45:00Z",
          refundedPaise: 500,
          capturedUnallocated: false,
        },
        {
          id: "p-3",
          billId: "b-1",
          method: "CARD",
          amountPaise: 99999,
          status: "FAILED",
          createdAt: "2026-12-21T06:04:00Z",
          refundedPaise: 0,
          capturedUnallocated: false,
        },
      ],
    });
  });

  it("renders partially paid and settled bills with reconciled retained collections", () => {
    const html = render(<CashierLive />);
    expect(html).toContain("Cashier workspace");
    expect(html).toContain("Partially paid");
    expect(html).toContain("INV/2026-27/000001");
    // Retained = (10000 - 0) + (10500 - 500) = 20000 -> ₹200.00; FAILED 99999 excluded
    expect(html).toContain("₹200.00");
    expect(html).toContain("Gross ₹205.00");
    expect(html).toContain("Refunds −₹5.00");
    expect(html).toContain("Bill requests");
  });

  it("blocks Waiter and Kitchen roles from Cashier workspace", () => {
    auth.user = { ...auth.user!, role: "WAITER" };
    expect(render(<CashierLive />)).toContain("Cashier or administrator access required.");

    auth.user = { ...auth.user!, role: "KITCHEN" };
    expect(render(<CashierLive />)).toContain("Cashier or administrator access required.");
  });

  it("hides RefundPanel from Cashier and Waiter, shows it for Owner and Manager", () => {
    expect(render(<RefundPanel billId="b-2" />)).toBe("");

    auth.user = { ...auth.user!, role: "WAITER" };
    expect(render(<RefundPanel billId="b-2" />)).toBe("");

    auth.user = { ...auth.user!, role: "OWNER" };
    expect(render(<RefundPanel billId="b-2" />)).toContain("Refunds &amp; reversal history");

    auth.user = { ...auth.user!, role: "MANAGER" };
    expect(render(<RefundPanel billId="b-2" />)).toContain("Refunds &amp; reversal history");
  });

  it("renders LiveReceipt loading shell cleanly", () => {
    const html = render(<LiveReceipt />, "/receipt/tok-123");
    expect(html).toContain("Digital Receipt");
    expect(html).toContain("Loading receipt…");
  });

  it("QA-004: omits Online tender chip when no Online collections exist", () => {
    const html = render(<CashierLive />);
    expect(html).not.toContain("Online ₹");
    // Cash: 10000 -> ₹100.00, UPI: 10500 - 500 -> ₹100.00, Card: FAILED excluded -> ₹0.00
    expect(html).toContain("₹100.00");
    expect(html).toContain("₹0.00");
  });

  it("QA-004: displays Online tender chip alongside Cash, UPI, and Card when Online collections > 0", () => {
    liveState.payments = [
      ...liveState.payments,
      {
        id: "p-4",
        billId: "b-2",
        method: "ONLINE",
        amountPaise: 10500,
        status: "SUCCEEDED",
        createdAt: "2026-12-21T06:10:00Z",
        paidAt: "2026-12-21T06:10:00Z",
        refundedPaise: 0,
        capturedUnallocated: false,
      },
    ];
    const html = render(<CashierLive />);
    expect(html).toContain("Online ₹105.00");
    // Retained = 10000 (Cash) + 10000 (UPI net) + 10500 (Online) = 30500 -> ₹305.00
    expect(html).toContain("₹305.00");
  });
});
