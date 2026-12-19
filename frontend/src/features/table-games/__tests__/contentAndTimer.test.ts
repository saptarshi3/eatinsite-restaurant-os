import { describe, expect, it } from "vitest";
import { VOTE_QUESTIONS } from "../data/voteQuestions";
import { DISH_QUESTIONS } from "../data/dishQuestions";
import { DRAWING_WORDS } from "../data/drawingWords";
import { FOOD_DICTIONARY, chainLetter, normalizeFoodTerm, pickPlayableLetter } from "../data/foodDictionary";
import { GAMES } from "../data/gameRegistry";
import { formatCountdown, remainingMs, remainingSeconds, speedBonus, timerToken } from "../engine/timer";

describe("Demo content", () => {
  it("ships the required question and word volumes", () => {
    expect(VOTE_QUESTIONS.length).toBeGreaterThanOrEqual(25);
    expect(DISH_QUESTIONS.length).toBeGreaterThanOrEqual(30);
    expect(DRAWING_WORDS.length).toBeGreaterThanOrEqual(60);
    expect(FOOD_DICTIONARY.length).toBeGreaterThanOrEqual(100);
    expect(GAMES).toHaveLength(4);
  });

  it("keeps every dish question well formed", () => {
    for (const q of DISH_QUESTIONS) {
      expect(q.options).toHaveLength(4);
      expect(q.answer).toBeGreaterThanOrEqual(0);
      expect(q.answer).toBeLessThan(4);
      expect(new Set(q.options).size).toBe(4);
      expect(q.explanation.length).toBeGreaterThan(10);
    }
    expect(new Set(DISH_QUESTIONS.map((q) => q.id)).size).toBe(DISH_QUESTIONS.length);
  });

  it("uses unique vote question ids and lighthearted prompts", () => {
    expect(new Set(VOTE_QUESTIONS.map((q) => q.id)).size).toBe(VOTE_QUESTIONS.length);
    for (const q of VOTE_QUESTIONS) {
      expect(q.text.endsWith("?")).toBe(true);
      expect(q.emoji.length).toBeGreaterThan(0);
    }
  });

  it("always finds a playable letter", () => {
    const letter = pickPlayableLetter([]);
    expect(letter).toMatch(/^[A-Z]$/);
    expect(FOOD_DICTIONARY.some((t) => t.startsWith(letter.toLowerCase()))).toBe(true);
    const used = FOOD_DICTIONARY.filter((t) => t.startsWith("z"));
    const fallback = pickPlayableLetter(used, "Z");
    expect(fallback).not.toBe("Z");
  });

  it("normalises chains consistently", () => {
    expect(normalizeFoodTerm("Masala Dosa")).toBe("masala dosa");
    expect(chainLetter("Masala dosa")).toBe("A");
    expect(chainLetter("Pani Puri!")).toBe("I");
  });
});

describe("Deadline timers", () => {
  it("derives remaining time from an absolute deadline", () => {
    expect(remainingMs(10_000, 4_000)).toBe(6_000);
    expect(remainingMs(10_000, 12_000)).toBe(0);
    expect(remainingSeconds(10_000, 4_000)).toBe(6);
    expect(remainingSeconds(10_000, 10_000)).toBe(0);
    expect(formatCountdown(65)).toBe("1:05");
    expect(formatCountdown(5)).toBe("0:05");
  });

  it("returns zero for an untimed window", () => {
    expect(remainingMs(null)).toBe(0);
    expect(remainingSeconds(undefined)).toBe(0);
  });

  it("computes a deterministic, bounded speed bonus", () => {
    expect(speedBonus(1000, 1000, 20_000, 50)).toBe(50);
    expect(speedBonus(11_000, 1000, 20_000, 50)).toBe(25);
    expect(speedBonus(21_000, 1000, 20_000, 50)).toBe(0);
    expect(speedBonus(99_000, 1000, 20_000, 50)).toBe(0);
  });

  it("builds stable timer tokens per round", () => {
    expect(timerToken("dish", 2)).toBe("dish:2:0");
    expect(timerToken("draw", 1, 3)).toBe("draw:1:3");
  });
});
