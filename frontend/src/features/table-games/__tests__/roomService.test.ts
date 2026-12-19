import { describe, expect, it } from "vitest";
import type { FoodWordBattleState, GameRoom, TableVotesState } from "../types";
import { currentWordPlayer } from "../games/food-word-battle/engine";
import {
  addPlayer,
  applyRoomAction,
  createPassGame,
  createRoom,
  maxPlayersFor,
  startRoomGame,
} from "../services/roomService";

const now = 1_700_000_000_000;

function newRoom(gameId: Parameters<typeof createRoom>[0]["gameId"] = "table-votes"): GameRoom {
  return createRoom({
    gameId,
    mode: "room",
    tableCode: "T08",
    hostName: "Riya",
    now,
  }).room;
}

describe("Room service", () => {
  it("creates a six-character room code", () => {
    const room = newRoom();
    expect(room.code).toMatch(/^[A-Z0-9]{6}$/);
    expect(room.phase).toBe("lobby");
    expect(room.players).toHaveLength(1);
    expect(room.players[0].isHost).toBe(true);
  });

  it("adds players up to the game maximum", () => {
    let room = newRoom();
    for (let i = 1; i < maxPlayersFor("table-votes"); i++) {
      const added = addPlayer(room, { name: `Player ${i}`, now });
      expect(added.error).toBeUndefined();
      room = added.room;
    }
    expect(room.players).toHaveLength(8);
    const overflow = addPlayer(room, { name: "Too many", now });
    expect(overflow.error).toMatch(/full/i);
  });

  it("refuses to start with fewer than the minimum players", () => {
    const room = newRoom();
    const out = startRoomGame(room, now);
    expect(out.error).toMatch(/at least 2/i);
    expect(out.room.phase).toBe("lobby");
  });

  it("starts a game and resets scores", () => {
    let room = newRoom();
    room = addPlayer(room, { name: "Aman", now }).room;
    const started = startRoomGame(room, now);
    expect(started.error).toBeUndefined();
    expect(started.room.phase).toBe("playing");
    expect(started.room.state?.kind).toBe("table-votes");
    expect(started.room.players.every((p) => p.score === 0)).toBe(true);
  });

  it("lets guests act only for themselves", () => {
    let room = newRoom();
    room = addPlayer(room, { name: "Aman", now }).room;
    room = startRoomGame(room, now).room;
    const [host, guest] = room.players;

    const out = applyRoomAction(room, {
      action: { type: "VOTE", playerId: host.id, targetId: guest.id },
      actorId: guest.id,
      isHost: false,
      eventId: "e-bad",
      now,
      seed: 1,
    });
    expect(out.error).toMatch(/only act for yourself/i);
  });

  it("lets the shared pass-the-phone device submit for the current player", () => {
    const { room } = createPassGame({
      gameId: "table-votes",
      tableCode: "T08",
      names: ["Riya", "Aman", "Meera"],
      now,
    });
    const [first, second, third] = room.players;

    const one = applyRoomAction(room, {
      action: { type: "VOTE", playerId: first.id, targetId: second.id },
      actorId: first.id,
      isHost: true,
      eventId: "e1",
      now,
      seed: 1,
    });
    expect(one.error).toBeUndefined();

    const two = applyRoomAction(one.room, {
      action: { type: "VOTE", playerId: second.id, targetId: third.id },
      actorId: first.id,
      isHost: true,
      eventId: "e2",
      now,
      seed: 2,
    });
    expect(two.error).toBeUndefined();
    expect((two.room.state as TableVotesState).votedIds).toEqual([first.id, second.id]);
  });

  it("applies a round exactly once per event id", () => {
    let room = newRoom();
    room = addPlayer(room, { name: "Aman", now }).room;
    room = startRoomGame(room, now).room;
    const [host, guest] = room.players;

    const first = applyRoomAction(room, {
      action: { type: "VOTE", playerId: host.id, targetId: guest.id },
      actorId: host.id,
      isHost: true,
      eventId: "e1",
      now,
      seed: 1,
    });
    const second = applyRoomAction(first.room, {
      action: { type: "VOTE", playerId: guest.id, targetId: host.id },
      actorId: guest.id,
      isHost: false,
      eventId: "e2",
      now,
      seed: 2,
    });

    expect(second.error).toBeUndefined();
    expect(second.room.players.map((p) => p.score)).toEqual([50, 50]);

    const duplicate = applyRoomAction(second.room, {
      action: { type: "VOTE", playerId: guest.id, targetId: host.id },
      actorId: guest.id,
      isHost: false,
      eventId: "e2",
      now,
      seed: 2,
    });
    expect(duplicate.room.version).toBe(second.room.version);
    expect(duplicate.room.players.map((p) => p.score)).toEqual([50, 50]);
  });

  it("lets the host act for a labelled demo player", () => {
    let room = newRoom();
    const demo = addPlayer(room, { name: "Demo Player 2", isDemo: true, now });
    room = startRoomGame(demo.room, now).room;
    const [host] = room.players;
    const demoPlayer = room.players.find((p) => p.isDemo)!;

    const out = applyRoomAction(room, {
      action: { type: "VOTE", playerId: demoPlayer.id, targetId: host.id },
      actorId: host.id,
      isHost: true,
      eventId: "e-demo",
      now,
      seed: 3,
    });
    expect(out.error).toBeUndefined();
    expect((out.room.state as TableVotesState).votedIds).toContain(demoPlayer.id);
  });

  it("blocks non-host control actions", () => {
    let room = newRoom();
    room = addPlayer(room, { name: "Aman", now }).room;
    room = startRoomGame(room, now).room;
    const guest = room.players[1];
    const out = applyRoomAction(room, {
      action: { type: "NEXT_VOTES_ROUND", playerId: guest.id },
      actorId: guest.id,
      isHost: false,
      eventId: "e-next",
      now,
      seed: 4,
    });
    expect(out.error).toMatch(/only the host/i);
  });

  it("finishes the room with a deterministic leaderboard", () => {
    let room = newRoom("food-word-battle");
    room = addPlayer(room, { name: "Aman", now }).room;
    room = startRoomGame(room, now).room;
    const [host, guest] = room.players;

    let settled = room;
    let event = 0;
    // Six turns total (2 players × 3 rounds); answer with dictionary words.
    const answers = ["Biryani", "Idli", "Ice cream", "Masala dosa", "Aloo paratha", "Appam"];
    for (let turn = 0; turn < 6; turn++) {
      const current = settled.state as FoodWordBattleState;
      const playerId = currentWordPlayer(current)!;
      const result = applyRoomAction(settled, {
        action: { type: "WORD", playerId, text: answers[turn] },
        actorId: playerId,
        isHost: false,
        eventId: `e-${event++}`,
        now: now + turn,
        seed: turn,
      });
      settled = result.room;
    }

    expect(settled.phase).toBe("results");
    expect(settled.result).not.toBeNull();
    expect(settled.result?.players).toHaveLength(2);
    expect(settled.result?.winnerIds.length).toBeGreaterThanOrEqual(1);
    expect(settled.result?.players.every((p) => Number.isFinite(p.score))).toBe(true);
    // A deterministic leaderboard: the top score is shared by every winner.
    const top = Math.max(...settled.result!.players.map((p) => p.score));
    for (const id of settled.result!.winnerIds) {
      expect(settled.result!.players.find((p) => p.id === id)?.score).toBe(top);
    }
    expect([host.id, guest.id]).toContain(settled.result!.winnerIds[0]);
  });
});
