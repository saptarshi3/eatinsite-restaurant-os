import { describe, expect, it } from "vitest";
import {
  BILL_STATUS_META,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  REQUEST_STATUS_META,
  STAFF_STATUS_META,
  TABLE_STATUS_META,
} from "./status";
import { ORDER_CHIP, ORDER_LABEL, STATUS_CHIP_CLASS, STATUS_DOT, STATUS_LABEL } from "./format";

describe("unified status presentation map (Task A)", () => {
  it("gives Seated (OCCUPIED) and Bill due (PAYMENT_PENDING) distinct labels, tones, dots, and blueprint colors", () => {
    const seated = TABLE_STATUS_META.OCCUPIED;
    const due = TABLE_STATUS_META.PAYMENT_PENDING;

    expect(seated.label).not.toBe(due.label);
    expect(seated.tone).not.toBe(due.tone);
    expect(seated.dotClass).not.toBe(due.dotClass);
    expect(seated.blueprint.chairFill).not.toBe(due.blueprint.chairFill);
    expect(seated.blueprint.bg).not.toBe(due.blueprint.bg);
  });

  it("keeps format.ts exports strictly synchronized with status.ts", () => {
    for (const [key, meta] of Object.entries(TABLE_STATUS_META)) {
      const k = key as keyof typeof TABLE_STATUS_META;
      expect(STATUS_LABEL[k]).toBe(meta.label);
      expect(STATUS_CHIP_CLASS[k]).toBe(meta.badgeClass);
      expect(STATUS_DOT[k]).toBe(meta.dotClass);
    }

    for (const [key, meta] of Object.entries(ORDER_STATUS_META)) {
      const k = key as keyof typeof ORDER_STATUS_META;
      expect(ORDER_LABEL[k]).toBe(meta.label);
      expect(ORDER_CHIP[k]).toBe(meta.badgeClass);
    }
  });

  it("defines non-empty label, icon, and description for every domain status", () => {
    const maps = [
      TABLE_STATUS_META,
      ORDER_STATUS_META,
      BILL_STATUS_META,
      PAYMENT_STATUS_META,
      REQUEST_STATUS_META,
      STAFF_STATUS_META,
    ];
    for (const map of maps) {
      for (const meta of Object.values(map)) {
        expect(meta.label.trim().length).toBeGreaterThan(0);
        expect(meta.icon.trim().length).toBeGreaterThan(0);
        expect(meta.description.trim().length).toBeGreaterThan(0);
        expect(meta.badgeClass).toContain("chip");
      }
    }
  });
});
