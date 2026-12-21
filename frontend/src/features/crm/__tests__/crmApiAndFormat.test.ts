import { describe, expect, it } from "vitest";
import {
  buildConsentsPath,
  buildCustomersPath,
  buildLoyaltyEnrolPath,
  buildOverviewPath,
  buildSegmentsPath,
  buildTimelinePath,
} from "../api";
import {
  addCalendarDays,
  computeDateRange,
  formatBp,
  formatCompactPaise,
  formatPaise,
  fromLocalDateTimeInputValue,
  makeIdempotencyKey,
  OPT_IN_SOURCES,
  parsePositiveIntStrict,
  toLocalDateTimeInputValue,
} from "../format";
import { money } from "@/features/phase2/api";

describe("CRM API query param construction", () => {
  it("builds overview path with date range and inactiveDays", () => {
    expect(buildOverviewPath()).toBe("/api/admin/crm/overview");
    expect(
      buildOverviewPath({ from: "2026-11-01", to: "2026-11-30", inactiveDays: 45 })
    ).toBe("/api/admin/crm/overview?from=2026-11-01&to=2026-11-30&inactiveDays=45");
  });

  it("builds customers path omitting empty values and ALL segment", () => {
    expect(
      buildCustomersPath({
        q: "  +9198765  ",
        segment: "ALL",
        consentChannel: "",
        consentStatus: "",
        limit: 25,
        offset: 50,
      })
    ).toBe("/api/admin/crm/customers?q=%2B9198765&limit=25&offset=50");

    expect(
      buildCustomersPath({
        segment: "VIP",
        inactiveDays: 60,
        vipSpendPaise: 500000,
        frequentVisits: 4,
        consentChannel: "WHATSAPP",
        consentStatus: "OPTED_IN",
      })
    ).toBe(
      "/api/admin/crm/customers?segment=VIP&inactiveDays=60&vipSpendPaise=500000&frequentVisits=4&consentChannel=WHATSAPP&consentStatus=OPTED_IN"
    );
  });

  it("builds segments, consents, and timeline paths accurately", () => {
    expect(
      buildSegmentsPath({ inactiveDays: 30, vipSpendPaise: 750000, frequentVisits: 5 })
    ).toBe("/api/admin/crm/segments?inactiveDays=30&vipSpendPaise=750000&frequentVisits=5");

    expect(
      buildConsentsPath({ channel: "EMAIL", status: "OPTED_OUT", limit: 25, offset: 0 })
    ).toBe("/api/admin/crm/consents?channel=EMAIL&status=OPTED_OUT&limit=25&offset=0");

    expect(buildTimelinePath("cust/123", 20, 40)).toBe(
      "/api/admin/crm/customers/cust%2F123/timeline?limit=20&offset=40"
    );

    expect(buildLoyaltyEnrolPath("cust/123")).toBe(
      "/api/admin/crm/customers/cust%2F123/loyalty/enrol"
    );
  });
});

describe("CRM Decision 2 consent evidence helpers", () => {
  it("excludes ADMIN_MANUAL from OPT_IN_SOURCES", () => {
    const values = OPT_IN_SOURCES.map((s) => s.value);
    expect(values).not.toContain("ADMIN_MANUAL");
    expect(values).toContain("PAPER_FORM");
    expect(values).toContain("WRITTEN_REQUEST");
    expect(values).toContain("IN_PERSON_SIGNED");
    expect(values).toContain("VERIFIED_WEB_FORM");
    expect(values).toContain("EMAIL_CONFIRMATION");
  });

  it("round-trips datetime-local values to ISO strings", () => {
    const now = new Date("2026-12-20T12:34:00.000Z");
    const localVal = toLocalDateTimeInputValue(now);
    expect(localVal).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(fromLocalDateTimeInputValue(localVal)).toBeTruthy();
    expect(fromLocalDateTimeInputValue("")).toBeNull();
    expect(fromLocalDateTimeInputValue("invalid")).toBeNull();
  });

  it("strictly validates positive integers without silent coercion", () => {
    expect(parsePositiveIntStrict("")).toEqual({ ok: true, value: null });
    expect(parsePositiveIntStrict("100")).toEqual({ ok: true, value: 100 });
    expect(parsePositiveIntStrict("0").ok).toBe(false);
    expect(parsePositiveIntStrict("-5").ok).toBe(false);
    expect(parsePositiveIntStrict("12.5").ok).toBe(false);
    expect(parsePositiveIntStrict("abc").ok).toBe(false);
  });
});

describe("CRM formatting and paise helpers", () => {
  it("formats integer paise strictly using shared money()", () => {
    expect(formatPaise(0)).toBe(money(0));
    expect(formatPaise(123456)).toBe(money(123456));
    expect(formatPaise(500000)).toBe(money(500000));
    expect(formatPaise(null)).toBe("—");
    expect(formatPaise(undefined)).toBe("—");
  });

  it("formats compact paise axis labels and basis points", () => {
    expect(formatCompactPaise(0)).toBe("₹0");
    expect(formatCompactPaise(250000)).toBe("₹2.5k");
    expect(formatCompactPaise(15000000)).toBe("₹1.5L");
    expect(formatBp(0)).toBe("0.0%");
    expect(formatBp(4250)).toBe("42.5%");
    expect(formatBp(null)).toBe("—");
  });

  it("generates bounded idempotency keys with prefix", () => {
    const key = makeIdempotencyKey("crm-adj");
    expect(key.startsWith("crm-adj:")).toBe(true);
    expect(key.length).toBeLessThanOrEqual(100);
    expect(key).toMatch(/^[A-Za-z0-9._:-]+$/);
  });
});

describe("CRM date range preset calculation", () => {
  const fixedNow = new Date("2026-12-20T18:30:00.000Z");

  it("computes inclusive preset ranges in UTC", () => {
    expect(computeDateRange("today", fixedNow, "UTC")).toEqual({
      from: "2026-12-20",
      to: "2026-12-20",
    });
    expect(computeDateRange("7d", fixedNow, "UTC")).toEqual({
      from: "2026-12-14",
      to: "2026-12-20",
    });
    expect(computeDateRange("30d", fixedNow, "UTC")).toEqual({
      from: "2026-11-21",
      to: "2026-12-20",
    });
    expect(computeDateRange("90d", fixedNow, "UTC")).toEqual({
      from: "2026-09-22",
      to: "2026-12-20",
    });
  });

  it("respects restaurant timezone when rolling over midnight", () => {
    // 2026-12-20T18:30Z is 2026-12-21T00:00 in Asia/Kolkata (+05:30)
    expect(computeDateRange("today", fixedNow, "Asia/Kolkata")).toEqual({
      from: "2026-12-21",
      to: "2026-12-21",
    });
  });

  it("shifts calendar days across month/year boundaries cleanly", () => {
    expect(addCalendarDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addCalendarDays("2024-02-28", 1)).toBe("2024-02-29");
  });
});
