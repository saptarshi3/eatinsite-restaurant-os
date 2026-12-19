import { describe, expect, it } from "vitest";
import type { ReduceContext, TableVotesState } from "../types";
import {
  createTableVotesState,
  reduceTableVotes,
  tableVotesComplete,
  topVoted,
} from "../games/table-votes/engine";

const ctx = (players: string[], actorId: string, now = 2000): ReduceContext => ({
  players: players.map((id) => ({ id })),
  actorId,
  now,
  seed: 1,
});

const start = (mode: "room" | "pass" = "room", ids = ["a", "b", "c"]) =>
  createTableVotesState({ playerIds: ids, mode, now: 1000, seed: 11 });

function vote(
  state: TableVotesState,
  playerId: string,
  targetId: string,
  ids = ["a", "b", "c"],
  now = 2000
) {
  return reduceTableVotes(state, { type: "VOTE", playerId, targetId }, ctx(ids, playerId, now));
}

describe("Table Votes", () => {
  it("selects 6 questions for a session", () => {
    const state = start();
    expect(state.totalRounds).toBe(6);
    expect(new Set(state.questionIds).size).toBe(6);
  });

  it("rejects a self vote", () => {
    const out = vote(start(), "a", "a");
    expect(out.error).toMatch(/yourself/i);
    expect((out.state as TableVotesState).votes).toEqual({});
  });

  it("rejects a second vote from the same player", () => {
    const first = vote(start(), "a", "b");
    const second = vote(first.state as TableVotesState, "a", "c");
    expect(second.error).toMatch(/already voted/i);
  });

  it("never reveals votes before every ballot is in", () => {
    const first = vote(start(), "a", "b");
    expect((first.state as TableVotesState).revealed).toBe(false);
    expect((first.state as TableVotesState).history).toHaveLength(0);
  });

  it("reveals and awards the majority match exactly once", () => {
    let state = start();
    state = vote(state, "a", "b").state as TableVotesState;
    state = vote(state, "b", "a").state as TableVotesState;
    const out = vote(state, "c", "a");
    const revealed = out.state as TableVotesState;

    expect(revealed.revealed).toBe(true);
    expect(topVoted(revealed)).toEqual({ ids: ["a"], count: 2 });
    expect(out.awards).toEqual({ b: 50, c: 50 });
    expect(revealed.history).toHaveLength(1);
  });

  it("shares the round when the top answer is tied", () => {
    const ids = ["a", "b", "c", "d"];
    let state = start("room", ids);
    for (const [playerId, targetId] of [
      ["a", "b"],
      ["b", "a"],
      ["c", "d"],
    ] as const) {
      state = reduceTableVotes(state, { type: "VOTE", playerId, targetId }, ctx(ids, playerId)).state as TableVotesState;
    }
    const out = reduceTableVotes(state, { type: "VOTE", playerId: "d", targetId: "c" }, ctx(ids, "d"));
    expect(topVoted(out.state as TableVotesState).ids.sort()).toEqual(["a", "b", "c", "d"]);
    expect(out.awards).toEqual({ a: 50, b: 50, c: 50, d: 50 });
  });

  it("enforces the pass-the-phone order", () => {
    const state = start("pass");
    const out = vote(state, "b", "a");
    expect(out.error).toMatch(/not this player's turn/i);
  });

  it("lets the shared device submit for whoever holds it", () => {
    let state = start("pass");
    state = vote(state, "a", "b").state as TableVotesState;
    const out = reduceTableVotes(state, { type: "VOTE", playerId: "b", targetId: "c" }, ctx(["a", "b", "c"], "a"));
    expect(out.error).toBeUndefined();
    expect((out.state as TableVotesState).votedIds).toEqual(["a", "b"]);
  });

  it("reveals partial votes when the timer expires", () => {
    const state = start();
    const first = vote(state, "a", "b").state as TableVotesState;
    const out = reduceTableVotes(first, { type: "TIME_UP", token: first.timerToken, playerId: "a" }, ctx(["a", "b", "c"], "a"));
    expect((out.state as TableVotesState).revealed).toBe(true);
    expect(out.awards).toEqual({ a: 50 });
  });

  it("ignores a stale timer token", () => {
    const state = start();
    const out = reduceTableVotes(state, { type: "TIME_UP", token: "stale", playerId: "a" }, ctx(["a", "b", "c"], "a"));
    expect((out.state as TableVotesState).revealed).toBe(false);
  });

  it("advances through every round and completes", () => {
    let state = start();
    for (let round = 0; round < state.totalRounds; round++) {
      state = vote(state, "a", "b").state as TableVotesState;
      state = vote(state, "b", "c").state as TableVotesState;
      state = vote(state, "c", "b").state as TableVotesState;
      expect(state.revealed).toBe(true);
      state = reduceTableVotes(state, { type: "NEXT_VOTES_ROUND", playerId: "a" }, ctx(["a", "b", "c"], "a"))
        .state as TableVotesState;
    }
    expect(tableVotesComplete(state)).toBe(true);
  });
});
