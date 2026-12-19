import { create } from "zustand";
import type { GameAction, GameId, GameRoom, RoomEvent, RoomSession } from "../types";
import { localDemoRoomAdapter, deleteRoomViews } from "../services/localDemoRoomAdapter";
import {
  clearTabSession,
  deleteRoom,
  getRoom,
  loadRooms,
  loadTabSession,
  loadViewerId,
  readView,
  resetGameData,
  saveRoom,
  saveTabSession,
} from "../services/gamePersistence";
import {
  addPlayer,
  applyRoomAction,
  createPassGame,
  createRoom,
  maxPlayersFor,
  minPlayersFor,
  removePlayer,
  replayRoom,
  setPlayerReady,
  startRoomGame,
} from "../services/roomService";
import { hashSeed } from "../engine/random";
import { randomId } from "../engine/ids";

export type GameRole = "host" | "guest" | null;

interface PendingJoin {
  code: string;
  playerId: string;
  name: string;
  tableCode: string;
}

export interface GameStoreState {
  initialized: boolean;
  viewerId: string;
  room: GameRoom | null;
  role: GameRole;
  myPlayerId: string | null;
  activeGameId: GameId | null;
  error: string | null;
  busy: boolean;
  pendingJoin: PendingJoin | null;
  hostOnline: boolean;

  init: () => void;
  openGame: (gameId: GameId) => void;
  startPass: (gameId: GameId, tableCode: string, names: string[]) => boolean;
  createDemoRoom: (gameId: GameId, tableCode: string, hostName: string) => string | null;
  addDemoPlayer: () => void;
  setReady: (ready: boolean) => void;
  startGame: () => void;
  joinByCode: (code: string, name: string, tableCode: string) => void;
  cancelJoin: () => void;
  dispatch: (action: GameAction) => void;
  playAgain: () => void;
  leave: () => void;
  closeRoom: () => void;
  resumeRoom: (roomId: string) => void;
  resetGames: () => void;
  clearError: () => void;
}

let joinTimer: ReturnType<typeof setTimeout> | null = null;
let unsubscribeView: (() => void) | null = null;
let globalListenerAttached = false;

function attachView(
  roomId: string,
  playerId: string,
  set: (partial: Partial<GameStoreState>) => void,
  get: () => GameStoreState
) {
  unsubscribeView?.();
  unsubscribeView = localDemoRoomAdapter.subscribe(roomId, playerId, (room) => {
    if (!room) return;
    const current = get().room;
    // Ignore a late, older snapshot; the newest version wins.
    if (current && current.id === room.id && room.version < current.version) return;
    set({ room, hostOnline: true });
  });
}

function detachView() {
  unsubscribeView?.();
  unsubscribeView = null;
}

export const useGameStore = create<GameStoreState>((set, get) => {
  /** Host-only write path: persist canonical room, update UI, broadcast views. */
  const commitHost = (room: GameRoom) => {
    saveRoom(room);
    set({ room, role: "host", myPlayerId: room.hostId, activeGameId: room.gameId, error: null });
    saveTabSession({
      roomId: room.id,
      code: room.code,
      playerId: room.hostId,
      tableCode: room.tableCode,
      gameId: room.gameId,
      mode: room.mode,
      role: "host",
    });
    if (room.mode === "room") localDemoRoomAdapter.publish(room);
  };

  /**
   * A BroadcastChannel snapshot can beat localStorage propagation to this tab,
   * so read the per-viewer snapshot again with a short bounded backoff.
   */
  const resolvePendingJoin = (roomId: string, playerId: string, attempt = 0) => {
    const state = get();
    if (state.pendingJoin?.playerId !== playerId) return;
    const view = readView(roomId, playerId);
    if (!view) {
      if (attempt < 10) {
        window.setTimeout(() => resolvePendingJoin(roomId, playerId, attempt + 1), 40 + attempt * 30);
      }
      return;
    }
    if (joinTimer) {
      clearTimeout(joinTimer);
      joinTimer = null;
    }
    set({
      room: view,
      role: "guest",
      myPlayerId: playerId,
      activeGameId: view.gameId,
      pendingJoin: null,
      busy: false,
      error: null,
      hostOnline: true,
    });
    saveTabSession({
      roomId: view.id,
      code: view.code,
      playerId,
      tableCode: view.tableCode,
      gameId: view.gameId,
      mode: view.mode,
      role: "guest",
    });
    attachView(view.id, playerId, set, get);
  };

  const handleEvent = (event: RoomEvent) => {
    const state = get();

    if (event.type === "snapshot") {
      if (state.pendingJoin && event.playerIds.includes(state.pendingJoin.playerId)) {
        resolvePendingJoin(event.roomId, state.pendingJoin.playerId);
        return;
      }
      if (state.role === "guest" && state.room && state.room.id === event.roomId && state.myPlayerId) {
        if (!event.playerIds.includes(state.myPlayerId)) {
          detachView();
          clearTabSession();
          set({
            room: null,
            role: null,
            myPlayerId: null,
            error: "The host removed you from this room.",
          });
          return;
        }
        const view = readView(event.roomId, state.myPlayerId);
        if (view && view.version >= state.room.version) set({ room: view, hostOnline: true });
      }
      return;
    }

    if (state.role !== "host" || !state.room) {
      if (event.type === "reject" && state.myPlayerId === event.playerId) {
        set({ error: event.message });
      }
      if (event.type === "closed" && state.room?.id === event.roomId) {
        detachView();
        clearTabSession();
        set({ room: null, role: null, myPlayerId: null, error: "The host ended this game room." });
      }
      return;
    }

    const room = state.room;
    if (event.roomId && event.roomId !== room.id) return;

    switch (event.type) {
      case "join": {
        if (event.code !== room.code) return;
        if (room.phase !== "lobby") {
          localDemoRoomAdapter.reject(room.id, event.playerId, "This room has already started a game.");
          return;
        }
        const existing = room.players.find((p) => p.id === event.playerId);
        if (existing) {
          localDemoRoomAdapter.publish(room);
          return;
        }
        if (room.players.length >= maxPlayersFor(room.gameId)) {
          localDemoRoomAdapter.reject(room.id, event.playerId, "This room is full.");
          return;
        }
        const added = addPlayer(room, { name: event.name, now: Date.now(), id: event.playerId });
        if (added.error) {
          localDemoRoomAdapter.reject(room.id, event.playerId, added.error);
          return;
        }
        commitHost(added.room);
        return;
      }
      case "action": {
        const action = event.action as GameAction;
        if (!action || typeof action !== "object" || typeof action.type !== "string") return;
        const outcome = applyRoomAction(room, {
          action,
          actorId: event.playerId,
          isHost: false,
          eventId: event.eventId,
          now: Date.now(),
          seed: hashSeed(`${room.id}:${event.eventId}`),
        });
        if (outcome.error) {
          localDemoRoomAdapter.reject(room.id, event.playerId, outcome.error);
          return;
        }
        if (outcome.room !== room) commitHost(outcome.room);
        return;
      }
      case "ready": {
        const updated = setPlayerReady(room, event.playerId, event.ready, Date.now());
        commitHost(updated);
        return;
      }
      case "hello": {
        if (room.players.some((p) => p.id === event.playerId)) localDemoRoomAdapter.publish(room);
        return;
      }
      case "leave": {
        if (!room.players.some((p) => p.id === event.playerId)) return;
        const updated = removePlayer(room, event.playerId, Date.now());
        if (!updated.players.length) {
          localDemoRoomAdapter.close(room.id);
          deleteRoomViews(room);
          deleteRoom(room.id);
          detachView();
          set({ room: null, role: null, myPlayerId: null, activeGameId: null });
          return;
        }
        commitHost(updated);
        return;
      }
      default:
        return;
    }
  };

  const ensureGlobalListener = () => {
    if (globalListenerAttached) return;
    globalListenerAttached = true;
    localDemoRoomAdapter.onEvent(handleEvent);
  };

  return {
    initialized: false,
    viewerId: loadViewerId(() => randomId("viewer")),
    room: null,
    role: null,
    myPlayerId: null,
    activeGameId: null,
    error: null,
    busy: false,
    pendingJoin: null,
    hostOnline: true,

    init: () => {
      if (get().initialized) return;
      set({ initialized: true });
      ensureGlobalListener();

      const session = loadTabSession();
      if (!session) return;

      if (session.role === "host") {
        const room = getRoom(session.roomId);
        if (!room) {
          clearTabSession();
          return;
        }
        set({
          room,
          role: "host",
          myPlayerId: room.hostId,
          activeGameId: room.gameId,
          hostOnline: true,
        });
        if (room.mode === "room") localDemoRoomAdapter.publish(room);
        return;
      }

      const view = readView(session.roomId, session.playerId);
      if (view) {
        set({
          room: view,
          role: "guest",
          myPlayerId: session.playerId,
          activeGameId: view.gameId,
          hostOnline: true,
        });
        attachView(view.id, session.playerId, set, get);
        localDemoRoomAdapter.sendHello(view.id, session.playerId);
      } else {
        clearTabSession();
      }
    },

    openGame: (gameId) => set({ activeGameId: gameId, error: null }),

    startPass: (gameId, tableCode, names) => {
      const cleaned = names.map((n) => n.trim()).filter(Boolean);
      if (cleaned.length < minPlayersFor(gameId)) {
        set({ error: `Add at least ${minPlayersFor(gameId)} players to start.` });
        return false;
      }
      const { room, hostId } = createPassGame({
        gameId,
        tableCode,
        names: cleaned.slice(0, maxPlayersFor(gameId)),
        now: Date.now(),
      });
      saveRoom(room);
      saveTabSession({
        roomId: room.id,
        code: room.code,
        playerId: hostId,
        tableCode: room.tableCode,
        gameId,
        mode: "pass",
        role: "host",
      });
      set({
        room,
        role: "host",
        myPlayerId: hostId,
        activeGameId: gameId,
        error: null,
        pendingJoin: null,
      });
      return true;
    },

    createDemoRoom: (gameId, tableCode, hostName) => {
      const taken = loadRooms().map((r) => r.code);
      const { room } = createRoom({
        gameId,
        mode: "room",
        tableCode,
        hostName,
        now: Date.now(),
        takenCodes: taken,
      });
      saveRoom(room);
      saveTabSession({
        roomId: room.id,
        code: room.code,
        playerId: room.hostId,
        tableCode,
        gameId,
        mode: "room",
        role: "host",
      });
      set({
        room,
        role: "host",
        myPlayerId: room.hostId,
        activeGameId: gameId,
        error: null,
        pendingJoin: null,
      });
      localDemoRoomAdapter.host(room, room.hostId);
      return room.id;
    },

    addDemoPlayer: () => {
      const { room, role } = get();
      if (!room || role !== "host") return;
      if (room.mode !== "room") {
        set({ error: "Demo participants are for separate-phone rooms." });
        return;
      }
      if (room.phase !== "lobby") {
        set({ error: "Players can only join before the game starts." });
        return;
      }
      const count = room.players.filter((p) => p.isDemo).length + 2;
      const added = addPlayer(room, { name: `Demo Player ${count}`, isDemo: true, now: Date.now() });
      if (added.error) {
        set({ error: added.error });
        return;
      }
      commitHost(added.room);
    },

    setReady: (ready) => {
      const { room, role, myPlayerId } = get();
      if (!room || !myPlayerId) return;
      if (role === "host") {
        commitHost(setPlayerReady(room, myPlayerId, ready, Date.now()));
        return;
      }
      set({
        room: {
          ...room,
          players: room.players.map((p) => (p.id === myPlayerId ? { ...p, ready } : p)),
        },
      });
      localDemoRoomAdapter.setReady(room.id, myPlayerId, ready);
    },

    startGame: () => {
      const { room, role } = get();
      if (!room || role !== "host") {
        set({ error: "Only the host can start the game." });
        return;
      }
      const started = startRoomGame(room, Date.now());
      if (started.error) {
        set({ error: started.error });
        return;
      }
      commitHost(started.room);
    },

    joinByCode: (code, name, tableCode) => {
      const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, "");
      const cleanName = name.trim();
      if (cleanCode.length !== 6) {
        set({ error: "Enter the six-character room code." });
        return;
      }
      if (!cleanName) {
        set({ error: "Add your name so the table knows who joined." });
        return;
      }
      const playerId = randomId("p");
      set({
        error: null,
        busy: true,
        pendingJoin: { code: cleanCode, playerId, name: cleanName, tableCode },
      });
      localDemoRoomAdapter.requestJoin({ code: cleanCode, playerId, name: cleanName, tableCode });
      if (joinTimer) clearTimeout(joinTimer);
      joinTimer = setTimeout(() => {
        const state = get();
        if (state.pendingJoin?.playerId !== playerId) return;
        set({
          busy: false,
          pendingJoin: null,
          error:
            "No open room answered. Keep the host tab open on this device, then try the code again.",
        });
        joinTimer = null;
      }, 4000);
    },

    cancelJoin: () => {
      if (joinTimer) {
        clearTimeout(joinTimer);
        joinTimer = null;
      }
      set({ pendingJoin: null, busy: false, error: null });
    },

    dispatch: (action) => {
      const { room, role, myPlayerId } = get();
      if (!room) return;
      set({ error: null });

      if (role === "host") {
        const now = Date.now();
        const eventId = randomId("ev");
        const outcome = applyRoomAction(room, {
          action,
          actorId: myPlayerId ?? room.hostId,
          isHost: true,
          eventId,
          now,
          seed: hashSeed(`${room.id}:${eventId}`),
        });
        if (outcome.error) {
          set({ error: outcome.error });
          return;
        }
        if (outcome.room !== room) commitHost(outcome.room);
        return;
      }

      if (!myPlayerId || action.playerId !== myPlayerId) {
        set({ error: "You can only play your own turn." });
        return;
      }
      if (room.phase !== "playing") {
        set({ error: "The host has not started the game yet." });
        return;
      }
      localDemoRoomAdapter.sendAction(room.id, myPlayerId, action);
    },

    playAgain: () => {
      const { room, role } = get();
      if (!room || role !== "host") {
        set({ error: "Only the host can restart the game." });
        return;
      }
      commitHost(replayRoom(room, Date.now()));
    },

    leave: () => {
      const { room, role, myPlayerId } = get();
      if (!room) return;
      if (role === "host") {
        get().closeRoom();
        return;
      }
      if (myPlayerId) localDemoRoomAdapter.leave(room.id, myPlayerId);
      detachView();
      clearTabSession();
      set({ room: null, role: null, myPlayerId: null, error: null, hostOnline: true });
    },

    closeRoom: () => {
      const { room } = get();
      if (room) {
        if (room.mode === "room") {
          localDemoRoomAdapter.close(room.id);
          deleteRoomViews(room);
        }
        deleteRoom(room.id);
      }
      detachView();
      clearTabSession();
      set({ room: null, role: null, myPlayerId: null, error: null, activeGameId: null });
    },

    resumeRoom: (roomId) => {
      const room = getRoom(roomId);
      if (!room) {
        set({ error: "That room is no longer available." });
        return;
      }
      set({
        room,
        role: "host",
        myPlayerId: room.hostId,
        activeGameId: room.gameId,
        error: null,
      });
      saveTabSession({
        roomId: room.id,
        code: room.code,
        playerId: room.hostId,
        tableCode: room.tableCode,
        gameId: room.gameId,
        mode: room.mode,
        role: "host",
      });
      if (room.mode === "room") localDemoRoomAdapter.publish(room);
    },

    resetGames: () => {
      const { room } = get();
      if (room?.mode === "room") localDemoRoomAdapter.close(room.id);
      detachView();
      resetGameData(room);
      set({
        room: null,
        role: null,
        myPlayerId: null,
        activeGameId: null,
        error: null,
        busy: false,
        pendingJoin: null,
      });
    },

    clearError: () => set({ error: null }),
  };
});

export function savedRooms(): GameRoom[] {
  const session = loadTabSession();
  if (!session || session.role !== "host") return [];
  const room = getRoom(session.roomId);
  if (!room) return [];
  return room.phase === "results" && room.mode === "pass" ? [] : [room];
}

export type { RoomSession };
