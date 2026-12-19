import type {
  GameAction,
  GameId,
  GameMode,
  GamePlayer,
  GameRoom,
  GameState,
} from "../types";
import { cleanPlayerName, initialsFor, makeRoomCode, randomId } from "../engine/ids";
import { buildResult } from "../engine/scoring";
import { createGameState, gameStats, isGameComplete, reduceGame } from "../engine";
import { gameById } from "../data/gameRegistry";
import { hashSeed } from "../engine/random";
import { currentDrawer } from "../games/draw-and-guess/engine";

/* -------------------------------------------------------------------------- */
/*  Room creation                                                             */
/* -------------------------------------------------------------------------- */

export function maxPlayersFor(gameId: GameId): number {
  return gameById(gameId)?.players.max ?? 8;
}

export function minPlayersFor(gameId: GameId): number {
  return gameById(gameId)?.players.min ?? 2;
}

export function createPlayer(name: string, opts: { isHost?: boolean; isDemo?: boolean; now: number }): GamePlayer {
  const clean = cleanPlayerName(name) || (opts.isDemo ? "Demo Player" : "Player");
  return {
    id: opts.isDemo ? randomId("demo") : randomId("p"),
    name: clean,
    initials: initialsFor(clean),
    isHost: Boolean(opts.isHost),
    isDemo: Boolean(opts.isDemo),
    ready: Boolean(opts.isHost) || Boolean(opts.isDemo),
    score: 0,
    joinedAt: opts.now,
  };
}

export function createRoom(input: {
  gameId: GameId;
  mode: GameMode;
  tableCode: string;
  hostName: string;
  now: number;
  takenCodes?: string[];
}): { room: GameRoom; hostId: string } {
  const host = createPlayer(input.hostName, { isHost: true, now: input.now });
  const room: GameRoom = {
    id: randomId("room"),
    code: makeRoomCode(input.takenCodes ?? []),
    gameId: input.gameId,
    mode: input.mode,
    tableCode: input.tableCode,
    hostId: host.id,
    phase: "lobby",
    players: [host],
    state: null,
    result: null,
    createdAt: input.now,
    updatedAt: input.now,
    version: 1,
    processed: [],
  };
  return { room, hostId: host.id };
}

export function addPlayer(
  room: GameRoom,
  input: { name: string; isDemo?: boolean; now: number; id?: string }
): { room: GameRoom; player: GamePlayer; error?: string } {
  if (room.phase !== "lobby") {
    return { room, player: null as unknown as GamePlayer, error: "This game has already started." };
  }
  if (room.players.length >= maxPlayersFor(room.gameId)) {
    return {
      room,
      player: null as unknown as GamePlayer,
      error: `This game is full (${maxPlayersFor(room.gameId)} players).`,
    };
  }
  const player = createPlayer(input.name, { isDemo: input.isDemo, now: input.now });
  if (input.id) player.id = input.id;
  return {
    room: {
      ...room,
      players: [...room.players, player],
      updatedAt: input.now,
      version: room.version + 1,
    },
    player,
  };
}

export function removePlayer(room: GameRoom, playerId: string, now: number): GameRoom {
  const players = room.players.filter((p) => p.id !== playerId);
  return { ...room, players, updatedAt: now, version: room.version + 1 };
}

export function setPlayerReady(room: GameRoom, playerId: string, ready: boolean, now: number): GameRoom {
  return {
    ...room,
    players: room.players.map((p) => (p.id === playerId ? { ...p, ready } : p)),
    updatedAt: now,
    version: room.version + 1,
  };
}

export function startRoomGame(room: GameRoom, now: number): { room: GameRoom; error?: string } {
  if (room.phase !== "lobby") return { room, error: "The game is already running." };
  if (room.players.length < minPlayersFor(room.gameId)) {
    return { room, error: `At least ${minPlayersFor(room.gameId)} players are needed to start.` };
  }
  const seed = hashSeed(`${room.id}:${room.gameId}:${room.players.length}`);
  const state = createGameStateForRoom(room, now, seed);
  return {
    room: {
      ...room,
      phase: "playing",
      players: room.players.map((p) => ({ ...p, score: 0 })),
      state,
      result: null,
      updatedAt: now,
      version: room.version + 1,
    },
  };
}

function createGameStateForRoom(room: GameRoom, now: number, seed: number): GameState {
  return createGameState({
    gameId: room.gameId,
    mode: room.mode,
    players: room.players.map((p) => ({ id: p.id, isDemo: p.isDemo })),
    now,
    seed,
  });
}

/** Pass-the-phone games start immediately with a local player list. */
export function createPassGame(input: {
  gameId: GameId;
  tableCode: string;
  names: string[];
  now: number;
}): { room: GameRoom; hostId: string } {
  const { room, hostId } = createRoom({
    gameId: input.gameId,
    mode: "pass",
    tableCode: input.tableCode,
    hostName: input.names[0] ?? "Player 1",
    now: input.now,
  });
  const players: GamePlayer[] = input.names.slice(0, maxPlayersFor(input.gameId)).map((name, index) =>
    index === 0
      ? { ...room.players[0], name: cleanPlayerName(name) || "Player 1", initials: initialsFor(name) }
      : createPlayer(name, { now: input.now })
  );
  const seed = hashSeed(`${room.id}:pass:${players.length}`);
  const state = createGameStateForRoom({ ...room, players }, input.now, seed);
  return {
    room: {
      ...room,
      players,
      phase: "playing",
      state,
      updatedAt: input.now,
      version: room.version + 1,
    },
    hostId,
  };
}

/* -------------------------------------------------------------------------- */
/*  Actions (host-authoritative)                                              */
/* -------------------------------------------------------------------------- */

const HOST_ONLY_ACTIONS = new Set([
  "NEXT_VOTES_ROUND",
  "NEXT_DISH_ROUND",
  "NEXT_DRAW_TURN",
  "REVEAL_DRAWING",
  "TIME_UP",
]);

export interface ApplyActionInput {
  action: GameAction;
  actorId: string;
  isHost: boolean;
  eventId: string;
  now: number;
  seed: number;
}

export function applyRoomAction(
  room: GameRoom,
  input: ApplyActionInput
): { room: GameRoom; error?: string } {
  if (room.processed.includes(input.eventId)) return { room };
  if (room.phase !== "playing" || !room.state) return { room, error: "This game is not running." };

  const action = input.action;
  const actor = room.players.find((p) => p.id === input.actorId);
  const target = room.players.find((p) => p.id === action.playerId);

  if (!actor) return { room, error: "You are not part of this room." };

  /* A guest may relay the timeout only once the shared deadline has genuinely
     passed; this keeps rounds moving when the host tab is backgrounded. */
  const deadlinePassed =
    action.type === "TIME_UP" &&
    room.state.deadline != null &&
    input.now >= room.state.deadline &&
    action.token === room.state.timerToken;
  const timeoutRelay = !input.isHost && deadlinePassed;

  if (!input.isHost) {
    if (!timeoutRelay && action.playerId !== input.actorId) {
      return { room, error: "You can only act for yourself." };
    }
    if (actor.isDemo) return { room, error: "Demo players are simulated by the host." };
  } else if (!target) {
    return { room, error: "That player is not in this room." };
  } else if (action.playerId !== input.actorId && !target.isDemo && room.mode !== "pass") {
    // Pass-the-phone is one shared device: the host submits for whoever holds it.
    return { room, error: "You can only act for yourself or a demo player." };
  }
  if (HOST_ONLY_ACTIONS.has(action.type) && !input.isHost && !timeoutRelay) {
    return { room, error: "Only the host can move the game forward." };
  }

  const outcome = reduceGame(room.state, action, {
    players: room.players.map((p) => ({ id: p.id, isDemo: p.isDemo })),
    // When the host submits for a demo participant they act as that player.
    actorId: input.isHost ? action.playerId : timeoutRelay ? room.hostId : input.actorId,
    now: input.now,
    seed: input.seed,
  });

  if (outcome.error) return { room, error: outcome.error };

  let players = room.players;
  if (outcome.awards && Object.keys(outcome.awards).length) {
    players = players.map((p) =>
      outcome.awards && outcome.awards[p.id] ? { ...p, score: p.score + outcome.awards[p.id] } : p
    );
  }

  const complete = isGameComplete(outcome.state);
  const phase = complete ? "results" : room.phase;
  const result = complete
    ? buildResult(
        room.gameId,
        room.mode,
        players,
        gameStats(outcome.state, players),
        outcome.state.totalRounds
      )
    : null;

  return {
    room: {
      ...room,
      players,
      state: outcome.state,
      phase,
      result,
      updatedAt: input.now,
      version: room.version + 1,
      processed: [...room.processed, input.eventId].slice(-80),
    },
  };
}

export function replayRoom(room: GameRoom, now: number): GameRoom {
  const seed = hashSeed(`${room.id}:replay:${room.version}`);
  const state = createGameStateForRoom(room, now, seed);
  return {
    ...room,
    phase: "playing",
    players: room.players.map((p) => ({ ...p, score: 0 })),
    state,
    result: null,
    updatedAt: now,
    version: room.version + 1,
    processed: [],
  };
}

/* -------------------------------------------------------------------------- */
/*  Per-viewer redaction — keeps secrets out of guest UI state                */
/* -------------------------------------------------------------------------- */

export function redactRoomForViewer(room: GameRoom, viewerId: string): GameRoom {
  if (!room.state) return room;
  const state = room.state;

  if (state.kind === "table-votes" && !state.revealed) {
    const own = state.votes[viewerId];
    return {
      ...room,
      state: {
        ...state,
        votes: own ? { [viewerId]: own } : {},
      },
    };
  }

  if (state.kind === "guess-the-dish" && !state.revealed) {
    const own = state.answers[viewerId];
    return {
      ...room,
      state: {
        ...state,
        answers: own ? { [viewerId]: own } : {},
      },
    };
  }

  if (state.kind === "draw-and-guess" && !state.revealed) {
    if (currentDrawer(state) !== viewerId) {
      return { ...room, state: { ...state, word: "" } };
    }
  }

  return room;
}

/** Strips secrets and internal bookkeeping for storage/discovery lists. */
export function summarizeRoom(room: GameRoom): GameRoom {
  return {
    ...room,
    state: room.phase === "playing" ? room.state : null,
  };
}
