import { describe, expect, it } from "vitest";
import type { FoodWordBattleState, ReduceContext } from "../types";
import {
  createFoodWordBattleState,
  foodWordBattleComplete,
  reduceFoodWordBattle,
} from "../games/food-word-battle/engine";
import { FOOD_DICTIONARY, chainLetter, isKnownFood, normalizeFoodTerm } from "../data/foodDictionary";

const ctx = (players: string[], actorId: string, now = 2000): ReduceContext => ({
  players: players.map((id) => ({ id })),
  actorId,
  now,
  seed: 1,
});

const start = (ids = ["a", "b"]) =>
  createFoodWordBattleState({ playerIds: ids, mode: "pass", now: 1000, seed: 1 });

const word = (state: FoodWordBattleState, playerId: string, text: string, ids = ["a", "b"], now = 2000) =>
  reduceFoodWordBattle(state, { type: "WORD", playerId, text }, ctx(ids, playerId, now));

describe("Food Word Battle", () => {
  it("starts on a letter that has accepted words", () => {
    const state = start();
    expect(state.letter).toBe("B");
    expect(state.totalTurns).toBe(6);
    expect(state.used).toEqual([]);
  });

  it("accepts a valid dish and advances the chain letter", () => {
    const out = word(start(), "a", "Biryani");
    const next = out.state as FoodWordBattleState;
    expect(out.error).toBeUndefined();
    expect(out.awards).toEqual({ a: 10 });
    expect(next.letter).toBe("I");
    expect(chainLetter("Biryani")).toBe("I");
    expect(next.turnIndex).toBe(1);
    expect(next.used).toEqual(["biryani"]);
  });

  it("accepts multi-word dishes and long-word bonuses", () => {
    const out = word(start(), "a", "Butter chicken");
    expect(out.error).toBeUndefined();
    expect(out.awards?.a).toBe(15);
    expect((out.state as FoodWordBattleState).letter).toBe("N");
  });

  it("rejects a dish starting with the wrong letter", () => {
    const out = word(start(), "a", "Dosa");
    expect(out.error).toMatch(/Start with the letter/i);
    expect((out.state as FoodWordBattleState).turnIndex).toBe(0);
  });

  it("rejects unknown strings and empty answers", () => {
    expect(word(start(), "a", "Blorp").error).toMatch(/food list/i);
    expect(word(start(), "a", "   ").error).toMatch(/Type a dish/i);
  });

  it("rejects duplicates after normalising case, spacing and punctuation", () => {
    const state: FoodWordBattleState = {
      ...start(),
      used: ["biryani"],
      letter: "B",
    };
    expect(word(state, "a", "  BIRYANI!! ").error).toMatch(/already been used/i);
  });

  it("normalises answers for lookup", () => {
    expect(normalizeFoodTerm("  Butter   Naan! ")).toBe("butter naan");
    expect(isKnownFood("BIRYANI")).toBe(true);
    expect(isKnownFood("not a real dish")).toBe(false);
    expect(FOOD_DICTIONARY.length).toBeGreaterThanOrEqual(100);
  });

  it("rejects an answer from the wrong player", () => {
    const out = word(start(), "b", "Biryani");
    expect(out.error).toMatch(/not your turn/i);
  });

  it("records a missed turn and moves to the next player", () => {
    const state = start();
    const out = reduceFoodWordBattle(
      state,
      { type: "TIME_UP", token: state.timerToken, playerId: "a" },
      ctx(["a", "b"], "a", 31_000)
    );
    const next = out.state as FoodWordBattleState;
    expect(next.turnIndex).toBe(1);
    expect(next.entries.at(-1)?.valid).toBe(false);
    expect(next.letter).toBe("B");
    expect(next.deadline).toBeGreaterThan(31_000);
  });

  it("ignores a stale timer token", () => {
    const out = reduceFoodWordBattle(
      start(),
      { type: "TIME_UP", token: "stale", playerId: "a" },
      ctx(["a", "b"], "a", 31_000)
    );
    expect((out.state as FoodWordBattleState).turnIndex).toBe(0);
  });

  it("completes after the finite round limit", () => {
    const state: FoodWordBattleState = { ...start(), turnIndex: 5, letter: "B", used: [] };
    const out = word(state, "b", "Biryani");
    expect(foodWordBattleComplete(out.state as FoodWordBattleState)).toBe(true);
  });

  it("re-seeds the letter when the chain has no unused words", () => {
    const allB = FOOD_DICTIONARY.filter((t) => t.startsWith("b"));
    const state: FoodWordBattleState = {
      ...start(),
      used: allB.slice(0, -1),
      letter: "B",
    };
    // The one remaining B word still chains onward, so the letter should stay valid.
    const out = word(state, "a", allB[allB.length - 1]);
    expect(out.error).toBeUndefined();
    expect(out.state && "letter" in out.state ? out.state.letter : "").toMatch(/^[A-Z]$/);
  });
});
