import { describe, expect, it } from "vitest";
import type { GuessTheDishState, ReduceContext } from "../types";
import { DISH_QUESTIONS } from "../data/dishQuestions";
import {
  createGuessTheDishState,
  guessTheDishComplete,
  reduceGuessTheDish,
} from "../games/guess-the-dish/engine";

const ctx = (players: string[], actorId: string, now: number): ReduceContext => ({
  players: players.map((id) => ({ id })),
  actorId,
  now,
  seed: 1,
});

const start = (mode: "room" | "pass" = "room", ids = ["a", "b"]) =>
  createGuessTheDishState({ playerIds: ids, mode, now: 1000, seed: 5 });

const answerFor = (state: GuessTheDishState) => {
  const q = DISH_QUESTIONS.find((x) => x.id === state.questionIds[state.roundIndex])!;
  return { q, wrong: (q.answer + 1) % 4 };
};

describe("Guess the Dish", () => {
  it("scores a correct answer with a deterministic speed bonus", () => {
    const state = start("room", ["a"]);
    const { q } = answerFor(state);
    const out = reduceGuessTheDish(
      state,
      { type: "DISH_ANSWER", playerId: "a", option: q.answer },
      ctx(["a"], "a", state.windowStart)
    );
    expect(out.awards).toEqual({ a: 150 });
    expect((out.state as GuessTheDishState).revealed).toBe(true);
  });

  it("gives a smaller bonus for a slower correct answer", () => {
    const state = start("room", ["a"]);
    const { q } = answerFor(state);
    const out = reduceGuessTheDish(
      state,
      { type: "DISH_ANSWER", playerId: "a", option: q.answer },
      ctx(["a"], "a", state.windowStart + state.windowMs / 2)
    );
    expect(out.awards?.a).toBe(125);
  });

  it("gives no points for a wrong answer", () => {
    const state = start("room", ["a"]);
    const { wrong } = answerFor(state);
    const out = reduceGuessTheDish(
      state,
      { type: "DISH_ANSWER", playerId: "a", option: wrong },
      ctx(["a"], "a", 1200)
    );
    expect(out.awards ?? {}).toEqual({});
    expect((out.state as GuessTheDishState).revealed).toBe(true);
  });

  it("rejects a duplicate answer in the same round", () => {
    let state = start();
    state = reduceGuessTheDish(state, { type: "DISH_ANSWER", playerId: "a", option: 0 }, ctx(["a", "b"], "a", 1100))
      .state as GuessTheDishState;
    const out = reduceGuessTheDish(state, { type: "DISH_ANSWER", playerId: "a", option: 1 }, ctx(["a", "b"], "a", 1200));
    expect(out.error).toMatch(/already answered/i);
  });

  it("reveals answers together in room mode", () => {
    let state = start();
    state = reduceGuessTheDish(state, { type: "DISH_ANSWER", playerId: "a", option: 0 }, ctx(["a", "b"], "a", 1100))
      .state as GuessTheDishState;
    expect(state.revealed).toBe(false);
    const out = reduceGuessTheDish(state, { type: "DISH_ANSWER", playerId: "b", option: 1 }, ctx(["a", "b"], "b", 1200));
    expect((out.state as GuessTheDishState).revealed).toBe(true);
  });

  it("times out and reveals the answer", () => {
    const state = start();
    const out = reduceGuessTheDish(
      state,
      { type: "TIME_UP", token: state.timerToken, playerId: "a" },
      ctx(["a", "b"], "a", 1000 + state.windowMs + 1)
    );
    expect((out.state as GuessTheDishState).revealed).toBe(true);
  });

  it("answers in sequence in pass-the-phone mode", () => {
    const state = start("pass");
    const outOfTurn = reduceGuessTheDish(state, { type: "DISH_ANSWER", playerId: "b", option: 0 }, ctx(["a", "b"], "a", 1100));
    expect(outOfTurn.error).toMatch(/not this player's turn/i);

    const first = reduceGuessTheDish(state, { type: "DISH_ANSWER", playerId: "a", option: 0 }, ctx(["a", "b"], "a", 1100));
    const next = first.state as GuessTheDishState;
    expect(next.turnIndex).toBe(1);
    expect(next.deadline).toBe(1100 + next.windowMs);

    const second = reduceGuessTheDish(next, { type: "DISH_ANSWER", playerId: "b", option: 1 }, ctx(["a", "b"], "b", 1200));
    expect((second.state as GuessTheDishState).revealed).toBe(true);
  });

  it("completes after the last round is advanced", () => {
    let state = start("room", ["a"]);
    for (let round = 0; round < state.totalRounds; round++) {
      const { q } = answerFor(state);
      state = reduceGuessTheDish(
        state,
        { type: "DISH_ANSWER", playerId: "a", option: q.answer },
        ctx(["a"], "a", 2000 + round)
      ).state as GuessTheDishState;
      state = reduceGuessTheDish(state, { type: "NEXT_DISH_ROUND", playerId: "a" }, ctx(["a"], "a", 3000))
        .state as GuessTheDishState;
    }
    expect(guessTheDishComplete(state)).toBe(true);
  });
});
