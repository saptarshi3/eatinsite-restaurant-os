import type { GameRoom, RoomEvent, RoomSession } from "../types";

/**
 * Dedicated, versioned namespace. It never touches the restaurant store key
 * (`tableflow-demo-v1`), carts, bills or sessions.
 */
export const GAME_STORAGE_PREFIX = "restaurant-os:table-games:v1";
const ROOMS_KEY = `${GAME_STORAGE_PREFIX}:rooms`;
const SESSION_KEY = `${GAME_STORAGE_PREFIX}:tab`;
const MESSAGE_KEY = `${GAME_STORAGE_PREFIX}:message`;
export const GAME_STORAGE_VERSION = 1;
const MAX_ROOM_AGE_MS = 6 * 60 * 60 * 1000;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function defaultStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined" || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function defaultSessionStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined" || !window.sessionStorage) return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
}

interface RoomsEnvelope {
  version: number;
  savedAt: number;
  rooms: GameRoom[];
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function looksLikeRoom(value: unknown): value is GameRoom {
  if (!value || typeof value !== "object") return false;
  const r = value as Partial<GameRoom>;
  return (
    typeof r.id === "string" &&
    typeof r.code === "string" &&
    typeof r.gameId === "string" &&
    Array.isArray(r.players) &&
    typeof r.version === "number"
  );
}

export function loadRooms(now = Date.now(), storage: StorageLike | null = defaultStorage()): GameRoom[] {
  if (!storage) return [];
  try {
    const envelope = safeParse<RoomsEnvelope>(storage.getItem(ROOMS_KEY));
    if (!envelope || envelope.version !== GAME_STORAGE_VERSION || !Array.isArray(envelope.rooms)) {
      return [];
    }
    return envelope.rooms
      .filter(looksLikeRoom)
      .filter((room) => now - (room.updatedAt || room.createdAt) < MAX_ROOM_AGE_MS)
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function saveRooms(rooms: GameRoom[], storage: StorageLike | null = defaultStorage()): void {
  if (!storage) return;
  try {
    const envelope: RoomsEnvelope = {
      version: GAME_STORAGE_VERSION,
      savedAt: Date.now(),
      rooms: rooms.slice(0, 12),
    };
    storage.setItem(ROOMS_KEY, JSON.stringify(envelope));
  } catch {
    /* storage full or blocked — games keep working in memory */
  }
}

export function getRoom(roomId: string, now = Date.now()): GameRoom | null {
  return loadRooms(now).find((r) => r.id === roomId) ?? null;
}

export function saveRoom(room: GameRoom): GameRoom[] {
  const rooms = loadRooms().filter((r) => r.id !== room.id);
  const next = [room, ...rooms].slice(0, 12);
  saveRooms(next);
  return next;
}

export function deleteRoom(roomId: string): void {
  saveRooms(loadRooms().filter((r) => r.id !== roomId));
}

export function viewKey(roomId: string, playerId: string): string {
  return `${GAME_STORAGE_PREFIX}:view:${roomId}:${playerId}`;
}

export function saveView(room: GameRoom): void {
  const storage = defaultStorage();
  if (!storage) return;
  for (const player of room.players) {
    try {
      storage.setItem(viewKey(room.id, player.id), JSON.stringify(room));
    } catch {
      /* ignore */
    }
  }
}

export function readView(
  roomId: string,
  playerId: string,
  storage: StorageLike | null = defaultStorage()
): GameRoom | null {
  if (!storage) return null;
  const parsed = safeParse<GameRoom>(storage.getItem(viewKey(roomId, playerId)));
  return looksLikeRoom(parsed) ? parsed : null;
}

export function clearViews(roomId: string, playerIds: string[]): void {
  const storage = defaultStorage();
  if (!storage) return;
  for (const id of playerIds) {
    try {
      storage.removeItem(viewKey(roomId, id));
    } catch {
      /* ignore */
    }
  }
}

export function publishEvent(event: RoomEvent): void {
  const storage = defaultStorage();
  if (!storage) return;
  try {
    storage.setItem(MESSAGE_KEY, JSON.stringify(event));
  } catch {
    /* ignore */
  }
}

export function readPublishedEvent(): RoomEvent | null {
  const storage = defaultStorage();
  if (!storage) return null;
  return safeParse<RoomEvent>(storage.getItem(MESSAGE_KEY));
}

export function saveTabSession(session: RoomSession): void {
  const storage = defaultSessionStorage();
  if (!storage) return;
  try {
    storage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    /* ignore */
  }
}

export function loadTabSession(): RoomSession | null {
  const storage = defaultSessionStorage();
  if (!storage) return null;
  const parsed = safeParse<RoomSession>(storage.getItem(SESSION_KEY));
  if (!parsed || typeof parsed.roomId !== "string" || typeof parsed.playerId !== "string") return null;
  return parsed;
}

export function clearTabSession(): void {
  defaultSessionStorage()?.removeItem(SESSION_KEY);
}

const VIEWER_KEY = `${GAME_STORAGE_PREFIX}:viewer`;

/** Per-tab identity so two tabs of the same browser are two different players. */
export function loadViewerId(create: () => string): string {
  const storage = defaultSessionStorage();
  if (!storage) return create();
  try {
    const existing = storage.getItem(VIEWER_KEY);
    if (existing) return existing;
    const next = create();
    storage.setItem(VIEWER_KEY, next);
    return next;
  } catch {
    return create();
  }
}

/** Removes only table-game keys; restaurant orders, bills and carts are untouched. */
export function resetGameData(room?: GameRoom | null): void {
  const storage = defaultStorage();
  try {
    if (room) clearViews(room.id, room.players.map((p) => p.id));
    storage?.removeItem(ROOMS_KEY);
    storage?.removeItem(MESSAGE_KEY);
  } catch {
    /* ignore */
  }
  clearTabSession();
}

export function subscribeToStorage(handler: (key: string | null, newValue: string | null) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(GAME_STORAGE_PREFIX)) {
      handler(event.key, event.newValue);
    }
  };
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}
