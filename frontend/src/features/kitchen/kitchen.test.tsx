import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";

const { auth } = vi.hoisted(() => ({
  auth: {
    mode: "live" as "live" | "demo",
    restoring: false,
    token: "test-token",
    user: null as null | {
      userId: string;
      restaurantId: string;
      role: string;
      name: string;
      restaurantName: string;
    },
  },
}));

vi.mock("@/api/client", () => ({
  useAuth: (selector?: (s: typeof auth) => unknown) => (selector ? selector(auth) : auth),
  logout: vi.fn(async () => ({ ok: true })),
  productRequest: vi.fn(),
  api: {},
}));
vi.mock("@/features/phase2/realtime", () => {
  const React = require("react");
  return {
    LiveConnectionContext: React.createContext("live"),
    StaffConnectionState: () => null,
    useRealtime: () => "live",
  };
});

import { StaffGate } from "@/components/common/LiveSession";
import KitchenLive from "@/features/phase2/KitchenLive";

describe("O.3 Kitchen role routing & KDS UI", () => {
  beforeEach(() => {
    auth.mode = "live";
    auth.restoring = false;
    auth.user = {
      userId: "u-kit-1",
      restaurantId: "r-1",
      role: "KITCHEN",
      name: "Chef Mira",
      restaurantName: "Meridian Bistro",
    };
  });

  it("allows KITCHEN role inside StaffGate kitchen route and denies WAITER/CASHIER", () => {
    const kitHtml = renderToStaticMarkup(
      <StaticRouter location="/kitchen/orders">
        <StaffGate kitchen>
          <div>Kitchen Allowed</div>
        </StaffGate>
      </StaticRouter>
    );
    expect(kitHtml).toContain("Kitchen Allowed");

    auth.user = { ...auth.user!, role: "WAITER" };
    const waiterHtml = renderToStaticMarkup(
      <StaticRouter location="/kitchen/orders">
        <StaffGate kitchen>
          <div>Kitchen Allowed</div>
        </StaffGate>
      </StaticRouter>
    );
    expect(waiterHtml).not.toContain("Kitchen Allowed");

    auth.user = { ...auth.user!, role: "CASHIER" };
    const cashierHtml = renderToStaticMarkup(
      <StaticRouter location="/kitchen/orders">
        <StaffGate kitchen>
          <div>Kitchen Allowed</div>
        </StaffGate>
      </StaticRouter>
    );
    expect(cashierHtml).not.toContain("Kitchen Allowed");
  });

  it("denies KITCHEN role inside StaffGate admin routes", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/owner/dashboard">
        <StaffGate admin>
          <div>Owner Secret</div>
        </StaffGate>
      </StaticRouter>
    );
    expect(html).not.toContain("Owner Secret");
  });

  it("renders KitchenLive header with restaurant and identity and without Owner overview link for KITCHEN role", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/kitchen/orders">
        <KitchenLive />
      </StaticRouter>
    );
    expect(html).toContain("Kitchen display");
    expect(html).toContain("Meridian Bistro");
    expect(html).toContain("Chef Mira");
    expect(html).not.toContain("/owner/dashboard");
    expect(html).toContain("Avg prep time");
    expect(html).toContain("Unavailable");
  });

  it("shows Overview link for OWNER on KitchenLive", () => {
    auth.user = { ...auth.user!, role: "OWNER", name: "Aditi Sharma" };
    const html = renderToStaticMarkup(
      <StaticRouter location="/kitchen/orders">
        <KitchenLive />
      </StaticRouter>
    );
    expect(html).toContain("/owner/dashboard");
    expect(html).toContain("Overview");
  });
});
