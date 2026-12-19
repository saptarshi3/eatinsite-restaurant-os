import type { GameRoom, GameRoomAdapter, RoomEvent } from "../types";
import {
  clearViews,
  publishEvent,
  readView,
  saveView,
  subscribeToStorage,
  viewKey,
} from "./gamePersistence";
import { redactRoomForViewer } from "./roomService";
import { randomId } from "../engine/ids";

const CHANNEL_NAME = "restaurant-os:table-games";
const MAX_SEEN = 200;

type EventHandler = (event: RoomEvent) => void;
type ViewHandler = (room: GameRoom | null) => void;

const eventHandlers = new Set<EventHandler>();
const viewHandlers = new Map<string, ViewHandler>();
const seen = new Set<string>();

let channel: BroadcastChannel | null | undefined;
let stopStorage: (() => void) | null = null;

function getChannel(): BroadcastChannel | null {
  if (channel !== undefined) return channel;
  try {
    channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;
    if (channel) {
      channel.onmessage = (message: MessageEvent<RoomEvent>) => {
        if (message?.data?.eventId) deliver(message.data);
      };
    }
  } catch {
    channel = null;
  }
  return channel;
}

function remember(eventId: string): boolean {
  if (seen.has(eventId)) return false;
  seen.add(eventId);
  if (seen.size > MAX_SEEN) {
    const first = seen.values().next().value;
    if (first) seen.delete(first);
  }
  return true;
}

function deliver(event: RoomEvent): void {
  if (!event || typeof event.eventId !== "string") return;
  if (!remember(event.eventId)) return;
  for (const handler of Array.from(eventHandlers)) handler(event);
  if (event.type === "snapshot") {
    for (const [key, handler] of Array.from(viewHandlers)) {
      const [roomId, playerId] = key.split("::");
      if (roomId !== event.roomId || !event.playerIds.includes(playerId)) continue;
      handler(readView(event.roomId, playerId));
    }
  }
  if (event.type === "closed") {
    for (const [key, handler] of Array.from(viewHandlers)) {
      if (key.startsWith(`${event.roomId}::`)) handler(null);
    }
  }
}

function ensureStorage(): void {
  if (stopStorage) return;
  stopStorage = subscribeToStorage((key, newValue) => {
    if (!key) return;
    if (key.endsWith(":message") && newValue) {
      try {
        deliver(JSON.parse(newValue) as RoomEvent);
      } catch {
        /* malformed message ignored */
      }
      return;
    }
    for (const [registration, handler] of Array.from(viewHandlers)) {
      const [roomId, playerId] = registration.split("::");
      if (key === viewKey(roomId, playerId)) {
        handler(readView(roomId, playerId));
      }
    }
  });
}

function stamp(): { eventId: string; at: number } {
  return { eventId: randomId("ev"), at: Date.now() };
}

function post(event: RoomEvent): void {
  ensureStorage();
  getChannel()?.postMessage(event);
  publishEvent(event);
}

export const localDemoRoomAdapter: GameRoomAdapter = {
  kind: "local-demo",

  host(room) {
    this.publish(room);
  },

  publish(room) {
    ensureStorage();
    for (const player of room.players) {
      saveView({ ...redactRoomForViewer(room, player.id), players: room.players });
    }
    post({
      ...stamp(),
      type: "snapshot",
      roomId: room.id,
      version: room.version,
      playerIds: room.players.map((p) => p.id),
    });
  },

  requestJoin(input) {
    post({
      ...stamp(),
      type: "join",
      roomId: input.roomId ?? "",
      code: input.code,
      playerId: input.playerId,
      name: input.name,
      tableCode: input.tableCode,
    });
  },

  sendAction(roomId, playerId, action) {
    const eventId = randomId("ev");
    post({ type: "action", eventId, at: Date.now(), roomId, playerId, senderId: playerId, action });
    return eventId;
  },

  setReady(roomId, playerId, ready) {
    post({ ...stamp(), type: "ready", roomId, playerId, ready });
  },

  reject(roomId, playerId, message) {
    post({ ...stamp(), type: "reject", roomId, playerId, message });
  },

  sendHello(roomId, playerId) {
    post({ ...stamp(), type: "hello", roomId, playerId });
  },

  leave(roomId, playerId) {
    post({ ...stamp(), type: "leave", roomId, playerId });
  },

  close(roomId) {
    post({ ...stamp(), type: "closed", roomId });
  },

  subscribe(roomId, playerId, handler) {
    ensureStorage();
    const key = `${roomId}::${playerId}`;
    viewHandlers.set(key, handler);
    handler(readView(roomId, playerId));
    return () => {
      viewHandlers.delete(key);
    };
  },

  onEvent(handler) {
    ensureStorage();
    eventHandlers.add(handler);
    return () => {
      eventHandlers.delete(handler);
    };
  },

  dispose() {
    eventHandlers.clear();
    viewHandlers.clear();
    try {
      channel?.close();
    } catch {
      /* ignore */
    }
    channel = undefined;
    stopStorage?.();
    stopStorage = null;
  },
};

/** Used by "End room" so old views cannot be revived. */
export function deleteRoomViews(room: GameRoom): void {
  clearViews(room.id, room.players.map((p) => p.id));
}
