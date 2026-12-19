import { describe, expect, it } from "vitest";
import {
  GAME_STORAGE_VERSION,
  loadRooms,
  readView,
  saveRooms,
  viewKey,
  type StorageLike,
} from "../services/gamePersistence";
import { createRoom } from "../services/roomService";

class MemoryStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.has(key) ? this.map.get(key)! : null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
}

const now = Date.now();

function room() {
  return createRoom({
    gameId: "guess-the-dish",
    mode: "room",
    tableCode: "T08",
    hostName: "Riya",
    now,
  }).room;
}

describe("Game persistence", () => {
  it("round-trips rooms inside the dedicated namespace", () => {
    const storage = new MemoryStorage();
    const r = room();
    saveRooms([r], storage);
    const loaded = loadRooms(now, storage);
    expect(loaded).toHaveLength(1);
    expect(loaded[0].id).toBe(r.id);
    expect(loaded[0].code).toBe(r.code);
  });

  it("ignores an incompatible envelope version", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      "restaurant-os:table-games:v1:rooms",
      JSON.stringify({ version: GAME_STORAGE_VERSION + 1, savedAt: now, rooms: [room()] })
    );
    expect(loadRooms(now, storage)).toEqual([]);
  });

  it("recovers from invalid JSON without throwing", () => {
    const storage = new MemoryStorage();
    storage.setItem("restaurant-os:table-games:v1:rooms", "{not-json");
    expect(loadRooms(now, storage)).toEqual([]);
  });

  it("expires abandoned rooms", () => {
    const storage = new MemoryStorage();
    const old = { ...room(), updatedAt: now - 7 * 60 * 60 * 1000 };
    saveRooms([old], storage);
    expect(loadRooms(now, storage)).toEqual([]);
  });

  it("reads a per-viewer snapshot from its own key", () => {
    const storage = new MemoryStorage();
    const r = room();
    storage.setItem(viewKey(r.id, r.hostId), JSON.stringify(r));
    expect(readView(r.id, r.hostId, storage)?.id).toBe(r.id);
    expect(readView(r.id, "someone-else", storage)).toBeNull();
  });

  it("never reads the restaurant store key", () => {
    const storage = new MemoryStorage();
    storage.setItem("tableflow-demo-v1", JSON.stringify({ orders: [1, 2, 3] }));
    saveRooms([room()], storage);
    expect(loadRooms(now, storage)).toHaveLength(1);
    expect(storage.getItem("tableflow-demo-v1")).toContain("orders");
  });
});
