import type { GameId, GameMode, RoomPhase } from "./game";
import type { GamePlayer } from "./player";
import type { GameState } from "./round";
import type { GameResult } from "./score";

export interface GameRoom {
  id: string;
  code: string;
  gameId: GameId;
  mode: GameMode;
  tableCode: string;
  hostId: string;
  phase: RoomPhase;
  players: GamePlayer[];
  state: GameState | null;
  result: GameResult | null;
  createdAt: number;
  updatedAt: number;
  version: number;
  /** Last processed transport event ids — prevents duplicate scoring. */
  processed: string[];
}

/** Per-tab pointer used to restore a session after a refresh. */
export interface RoomSession {
  roomId: string;
  code: string;
  playerId: string;
  tableCode: string;
  gameId: GameId;
  mode: GameMode;
  role: "host" | "guest";
}

export type RoomEvent =
  | {
      type: "join";
      eventId: string;
      roomId: string;
      code: string;
      playerId: string;
      name: string;
      tableCode: string;
      at: number;
    }
  | {
      type: "action";
      eventId: string;
      roomId: string;
      playerId: string;
      senderId: string;
      action: unknown;
      at: number;
    }
  | {
      type: "ready";
      eventId: string;
      roomId: string;
      playerId: string;
      ready: boolean;
      at: number;
    }
  | {
      type: "leave";
      eventId: string;
      roomId: string;
      playerId: string;
      at: number;
    }
  | {
      type: "hello";
      eventId: string;
      roomId: string;
      playerId: string;
      at: number;
    }
  | {
      type: "snapshot";
      eventId: string;
      roomId: string;
      version: number;
      playerIds: string[];
      at: number;
    }
  | {
      type: "closed";
      eventId: string;
      roomId: string;
      at: number;
    }
  | {
      type: "reject";
      eventId: string;
      roomId: string;
      playerId: string;
      message: string;
      at: number;
    };

export interface JoinResult {
  ok: boolean;
  error?: string;
  pending?: boolean;
}

/**
 * Transport boundary for room communication. The local demo adapter is the only
 * implementation today; a realtime backend can replace it without touching the
 * game components or engines.
 */
export interface GameRoomAdapter {
  readonly kind: "local-demo";
  host(room: GameRoom, viewerId: string): void;
  publish(room: GameRoom): void;
  requestJoin(input: {
    roomId?: string;
    code: string;
    playerId: string;
    name: string;
    tableCode: string;
  }): void;
  sendAction(roomId: string, playerId: string, action: unknown): string;
  setReady(roomId: string, playerId: string, ready: boolean): void;
  reject(roomId: string, playerId: string, message: string): void;
  sendHello(roomId: string, playerId: string): void;
  leave(roomId: string, playerId: string): void;
  close(roomId: string): void;
  subscribe(roomId: string, playerId: string, handler: (room: GameRoom | null) => void): () => void;
  onEvent(handler: (event: RoomEvent) => void): () => void;
  dispose(): void;
}
