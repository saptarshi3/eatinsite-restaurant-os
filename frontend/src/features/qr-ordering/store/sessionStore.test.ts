import { beforeEach, describe, expect, it } from "vitest";

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return [...this.map.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
}

describe("guest QR session token lifecycle (SEC-039)", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "localStorage", {
      value: new MemoryStorage(),
      configurable: true,
    });
    Object.defineProperty(globalThis, "sessionStorage", {
      value: new MemoryStorage(),
      configurable: true,
    });
    Object.defineProperty(globalThis, "window", {
      value: {
        localStorage: globalThis.localStorage,
        sessionStorage: globalThis.sessionStorage,
        matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
      },
      configurable: true,
    });
  });

  it("never stores guest bearer tokens in localStorage and clears cleanly on table change", async () => {
    globalThis.localStorage.setItem("table-qr-session", JSON.stringify({ state: { token: "stale" } }));
    globalThis.sessionStorage.setItem("table-qr-session", JSON.stringify({ state: { token: "stale-tab" } }));
    const { useSessionStore } = await import("./sessionStore");

    useSessionStore.getState().applyEntryData({
      valid: true,
      joinRequired: false,
      tableLabel: "T08",
      token: "test.memory.signature",
      session: {
        sessionId: "sess-1",
        tableId: "table-8",
        tableLabel: "T08",
        restaurantId: "rest-1",
        status: "BROWSING",
        branding: {
          name: "The Garden Table",
          logoUrl: null,
          accentColor: "#0F5C4D",
          currencyCode: "INR",
          currencyLocale: "en-IN",
          tagline: null,
        },
      },
    });

    expect(globalThis.localStorage.getItem("table-qr-session")).toBeNull();
    expect(globalThis.sessionStorage.getItem("table-qr-session")).toBeNull();
    expect(useSessionStore.getState().token).toBe("test.memory.signature");

    useSessionStore.getState().resetForTableChange();
    expect(useSessionStore.getState().token).toBeNull();
    expect(useSessionStore.getState().sessionId).toBeNull();
    const rawAfter = globalThis.sessionStorage.getItem("table-qr-session");
    expect(rawAfter).toBeNull();
    expect(globalThis.localStorage.getItem("table-qr-session")).toBeNull();
  });
});
