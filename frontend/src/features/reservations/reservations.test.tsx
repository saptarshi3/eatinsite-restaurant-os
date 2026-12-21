import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server";
import { describe, expect, it, beforeEach } from "vitest";
import Reservations from "@/pages/owner/Reservations";
import { TableBlueprint } from "@/components/floor/TableBlueprint";
import { useAuth } from "@/api/client";
import type { DiningTable } from "@/types";

describe("O.2 Floor & Reservations components", () => {
  beforeEach(() => {
    useAuth.setState({
      mode: "live",
      token: "test-token",
      restoring: false,
      user: {
        userId: "u-1",
        restaurantId: "r-1",
        role: "OWNER",
        name: "Owner",
        restaurantName: "Test Bistro",
      },
    });
  });

  it("renders Reservations workspace heading and filters in live mode", () => {
    const html = renderToStaticMarkup(
      <StaticRouter location="/owner/reservations">
        <Reservations />
      </StaticRouter>
    );
    expect(html).toContain("Reservations");
    expect(html).toContain("New reservation");
    expect(html).toContain("Today");
    expect(html).toContain("Tomorrow");
    expect(html).toContain("Next 7 days");
    expect(html).toContain("Total for day");
    expect(html).toContain("Expected soon");
  });

  it("renders explicit unavailable notice when not in live mode", () => {
    useAuth.setState({ mode: "demo", user: null, token: null, restoring: false });
    const html = renderToStaticMarkup(
      <StaticRouter location="/owner/reservations">
        <Reservations />
      </StaticRouter>
    );
    expect(html).toContain("Switch to live mode to manage reservations");
  });

  it("never invents 0/N guest count on occupied TableBlueprint when partySize is unrecorded", () => {
    const table: DiningTable = {
      id: "t-1",
      label: "T01",
      sessionId: "s-1",
      seats: 4,
      status: "OCCUPIED",
      waiterId: null,
      guests: null,
      seatedAt: Date.now() - 60000,
    };
    const html = renderToStaticMarkup(
      <TableBlueprint table={table} selected={false} runningTotal={0} onClick={() => undefined} />
    );
    expect(html).toContain("T01");
    expect(html).toContain("?/4");
    expect(html).not.toContain("0/4");
  });

  it("renders exact recorded party size on occupied TableBlueprint", () => {
    const table: DiningTable = {
      id: "t-2",
      label: "T02",
      sessionId: "s-2",
      seats: 6,
      status: "OCCUPIED",
      waiterId: "w-1",
      guests: 4,
      seatedAt: Date.now() - 60000,
    };
    const html = renderToStaticMarkup(
      <TableBlueprint table={table} selected={false} runningTotal={0} onClick={() => undefined} />
    );
    expect(html).toContain("T02");
    expect(html).toContain("4/6");
  });
});
