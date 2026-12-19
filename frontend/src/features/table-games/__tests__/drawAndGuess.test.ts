import { describe, expect, it } from "vitest";
import type { DrawAndGuessState, GameRoom, ReduceContext, TableVotesState } from "../types";
import {
  createDrawAndGuessState,
  currentDrawer,
  drawAndGuessComplete,
  reduceDrawAndGuess,
} from "../games/draw-and-guess/engine";
import { createTableVotesState } from "../games/table-votes/engine";
import { redactRoomForViewer } from "../services/roomService";

const ctx = (players: string[], actorId: string, now: number): ReduceContext => ({
  players: players.map((id) => ({ id })),
  actorId,
  now,
  seed: 1,
});

const start = (mode: "room" | "pass" = "room") =>
  createDrawAndGuessState({
    players: [{ id: "a" }, { id: "b" }, { id: "c" }],
    mode,
    now: 1000,
    seed: 21,
  });

const roomWith = (state: DrawAndGuessState): GameRoom => ({
  id: "room-1",
  code: "ABC123",
  gameId: "draw-and-guess",
  mode: "room",
  tableCode: "T08",
  hostId: "a",
  phase: "playing",
  players: ["a", "b", "c"].map((id) => ({
    id,
    name: id.toUpperCase(),
    initials: id.toUpperCase(),
    isHost: id === "a",
    isDemo: false,
    ready: true,
    score: 0,
    joinedAt: 0,
  })),
  state,
  result: null,
  createdAt: 0,
  updatedAt: 0,
  version: 1,
  processed: [],
});

describe("Draw & Guess", () => {
  it("assigns the first drawer and keeps the word length", () => {
    const state = start();
    expect(currentDrawer(state)).toBe("a");
    expect(state.word.length).toBeGreaterThan(0);
    expect(state.wordLength).toBe(state.word.length);
    expect(state.phase).toBe("drawing");
  });

  it("only lets the drawer add strokes", () => {
    const state = start();
    const out = reduceDrawAndGuess(
      state,
      { type: "STROKE", playerId: "b", stroke: { id: "s1", color: "#000", size: 4, points: [{ x: 0.1, y: 0.1 }] } },
      ctx(["a", "b", "c"], "b", 1100)
    );
    expect(out.error).toMatch(/only the drawer/i);
  });

  it("upserts a stroke by id so live drawing does not duplicate", () => {
    let state = start();
    state = reduceDrawAndGuess(
      state,
      { type: "STROKE", playerId: "a", stroke: { id: "s1", color: "#000", size: 4, points: [{ x: 0.1, y: 0.1 }] } },
      ctx(["a", "b", "c"], "a", 1100)
    ).state as DrawAndGuessState;
    state = reduceDrawAndGuess(
      state,
      {
        type: "STROKE",
        playerId: "a",
        stroke: { id: "s1", color: "#000", size: 4, points: [{ x: 0.1, y: 0.1 }, { x: 0.2, y: 0.2 }] },
      },
      ctx(["a", "b", "c"], "a", 1200)
    ).state as DrawAndGuessState;
    expect(state.strokes).toHaveLength(1);
    expect(state.strokes[0].points).toHaveLength(2);
  });

  it("never lets the drawer guess their own word", () => {
    const state = start();
    const out = reduceDrawAndGuess(
      state,
      { type: "GUESS", playerId: "a", text: state.word },
      ctx(["a", "b", "c"], "a", 1200)
    );
    expect(out.error).toMatch(/cannot guess/i);
  });

  it("scores a correct guess with a speed bonus and pays the drawer", () => {
    const state = start();
    const out = reduceDrawAndGuess(
      state,
      { type: "GUESS", playerId: "b", text: state.word.toUpperCase() },
      ctx(["a", "b", "c"], "b", 1000)
    );
    expect(out.awards).toEqual({ b: 125 });
    expect((out.state as DrawAndGuessState).revealed).toBe(false);

    const next = out.state as DrawAndGuessState;
    const last = reduceDrawAndGuess(
      next,
      { type: "GUESS", playerId: "c", text: state.word },
      ctx(["a", "b", "c"], "c", 1300)
    );
    expect((last.state as DrawAndGuessState).revealed).toBe(true);
    expect(last.awards).toEqual({ c: 100, a: 50 });
    expect((last.state as DrawAndGuessState).history[0].correctIds.sort()).toEqual(["b", "c"]);
  });

  it("reveals on timeout even with no correct guesses", () => {
    const state = start();
    const out = reduceDrawAndGuess(
      state,
      { type: "TIME_UP", token: state.timerToken, playerId: "a" },
      ctx(["a", "b", "c"], "a", 1000 + 60_000)
    );
    const revealed = out.state as DrawAndGuessState;
    expect(revealed.revealed).toBe(true);
    expect(out.awards ?? {}).toEqual({});
    expect(revealed.history[0].correctIds).toEqual([]);
  });

  it("rotates the drawer on the next turn", () => {
    let state = start();
    state = reduceDrawAndGuess(
      state,
      { type: "TIME_UP", token: state.timerToken, playerId: "a" },
      ctx(["a", "b", "c"], "a", 1000 + 60_000)
    ).state as DrawAndGuessState;
    const firstWord = state.word;
    state = reduceDrawAndGuess(state, { type: "NEXT_DRAW_TURN", playerId: "a" }, ctx(["a", "b", "c"], "a", 70_000))
      .state as DrawAndGuessState;
    expect(state.turnIndex).toBe(1);
    expect(currentDrawer(state)).toBe("b");
    expect(state.phase).toBe("drawing");
    expect(state.strokes).toHaveLength(0);
    expect(state.guesses).toHaveLength(0);
    expect(state.deadline).not.toBeNull();
    // A fresh word is chosen from the bank (deterministic, and never blank).
    expect(state.word.length).toBeGreaterThan(0);
    expect(typeof firstWord).toBe("string");
  });

  it("runs the pass-the-phone drawing and guessing steps", () => {
    let state = start("pass");
    const wrongDone = reduceDrawAndGuess(state, { type: "DRAW_DONE", playerId: "b" }, ctx(["a", "b", "c"], "a", 1200));
    expect(wrongDone.error).toMatch(/only the drawer/i);

    state = reduceDrawAndGuess(state, { type: "DRAW_DONE", playerId: "a" }, ctx(["a", "b", "c"], "a", 1200))
      .state as DrawAndGuessState;
    expect(state.phase).toBe("guessing");
    expect(state.deadline).toBeNull();
    expect(state.guessOrder).toEqual(["b", "c"]);

    const outOfTurn = reduceDrawAndGuess(state, { type: "GUESS", playerId: "c", text: "pizza" }, ctx(["a", "b", "c"], "a", 1300));
    expect(outOfTurn.error).toMatch(/not this player's turn/i);

    const out = reduceDrawAndGuess(
      state,
      { type: "GUESS", playerId: "b", text: state.word },
      ctx(["a", "b", "c"], "a", 1300)
    );
    expect((out.state as DrawAndGuessState).revealed).toBe(true);
    expect(out.awards?.a).toBe(50);
  });

  it("completes after the last drawing turn", () => {
    let state = start();
    for (let turn = 0; turn < 3; turn++) {
      state = reduceDrawAndGuess(
        state,
        { type: "TIME_UP", token: state.timerToken, playerId: "a" },
        ctx(["a", "b", "c"], "a", 1000 + (turn + 1) * 60_000)
      ).state as DrawAndGuessState;
      state = reduceDrawAndGuess(state, { type: "NEXT_DRAW_TURN", playerId: "a" }, ctx(["a", "b", "c"], "a", 200_000))
        .state as DrawAndGuessState;
    }
    expect(drawAndGuessComplete(state)).toBe(true);
  });

  it("hides the secret word from guessers and keeps it for the drawer", () => {
    const room = roomWith(start());
    const guesserView = redactRoomForViewer(room, "b").state as DrawAndGuessState;
    const drawerView = redactRoomForViewer(room, "a").state as DrawAndGuessState;
    expect(guesserView.word).toBe("");
    expect(guesserView.wordLength).toBe(room.state && (room.state as DrawAndGuessState).wordLength);
    expect(drawerView.word).toBe((room.state as DrawAndGuessState).word);
  });

  it("hides other players' votes before the reveal", () => {
    const votes = {
      ...createTableVotesState({ playerIds: ["a", "b", "c"], mode: "room", now: 0, seed: 2 }),
      votes: { a: "b", b: "c" },
    } as TableVotesState;
    const room = { ...roomWith(start()), state: votes };
    const view = redactRoomForViewer(room, "a").state as TableVotesState;
    expect(view.votes).toEqual({ a: "b" });
  });
});
