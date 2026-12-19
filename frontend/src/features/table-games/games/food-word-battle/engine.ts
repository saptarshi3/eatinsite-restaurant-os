import type {
  FoodWordBattleState,
  GameAction,
  GameMode,
  ReduceContext,
  ReduceOutcome,
  ResultStat,
  WordEntry,
} from "../../types";
import {
  chainLetter,
  isKnownFood,
  normalizeFoodTerm,
  pickPlayableLetter,
  termsStartingWith,
  FOOD_DICTIONARY,
} from "../../data/foodDictionary";
import { hashSeed, mulberry32 } from "../../engine/random";
import { timerToken } from "../../engine/timer";
import { WORD_BASE_POINTS, WORD_LONG_BONUS, WORD_LONG_LENGTH } from "../../engine/scoring";

export const WORD_TURN_MS = 30_000;
export const WORD_ROUNDS = 3;

export function createFoodWordBattleState(input: {
  playerIds: string[];
  mode: GameMode;
  now: number;
  seed: number;
}): FoodWordBattleState {
  const letter = pickPlayableLetter([], "B");
  return {
    kind: "food-word-battle",
    mode: input.mode,
    roundIndex: 0,
    totalRounds: WORD_ROUNDS,
    deadline: input.now + WORD_TURN_MS,
    timerToken: timerToken("word", 0),
    order: [...input.playerIds],
    turnIndex: 0,
    letter,
    used: [],
    entries: [],
    totalTurns: input.playerIds.length * WORD_ROUNDS,
    turnStartAt: input.now,
    letterNotice: null,
  };
}

export function currentWordPlayer(state: FoodWordBattleState): string | null {
  if (!state.order.length) return null;
  return state.order[state.turnIndex % state.order.length] ?? null;
}

export function scoreWord(normalized: string): number {
  const compact = normalized.replace(/\s/g, "");
  return WORD_BASE_POINTS + (compact.length >= WORD_LONG_LENGTH ? WORD_LONG_BONUS : 0);
}

function advanceTurn(
  state: FoodWordBattleState,
  nextLetter: string,
  now: number,
  notice: string | null
): FoodWordBattleState {
  const turn = state.turnIndex + 1;
  return {
    ...state,
    turnIndex: turn,
    letter: nextLetter,
    deadline: now + WORD_TURN_MS,
    turnStartAt: now,
    timerToken: timerToken("word", turn),
    letterNotice: notice,
  };
}

export function reduceFoodWordBattle(
  state: FoodWordBattleState,
  action: GameAction,
  ctx: ReduceContext
): ReduceOutcome {
  if (action.type === "WORD") {
    if (state.turnIndex >= state.totalTurns) return { state, error: "This game is finished." };
    const current = currentWordPlayer(state);
    if (action.playerId !== current) return { state, error: "It is not your turn." };
    if (state.mode === "room" && action.playerId !== ctx.actorId) {
      return { state, error: "You can only answer on your own turn." };
    }
    const raw = action.text.trim().slice(0, 40);
    if (!raw) return { state, error: "Type a dish name." };
    const normalized = normalizeFoodTerm(raw);
    if (!normalized) return { state, error: "Letters only, please — type a dish name." };
    if (!normalized.startsWith(state.letter.toLowerCase())) {
      return { state, error: `Start with the letter “${state.letter}”.` };
    }
    if (state.used.includes(normalized)) {
      return { state, error: `“${raw}” has already been used at this table.` };
    }
    if (!isKnownFood(normalized)) {
      return { state, error: `We don't have “${raw}” in the food list. Try another dish.` };
    }

    const points = scoreWord(normalized);
    const entry: WordEntry = {
      playerId: action.playerId,
      word: raw.replace(/\s+/g, " ").trim(),
      normalized,
      at: ctx.now,
      points,
      valid: true,
    };
    const used = [...state.used, normalized];
    const chain = chainLetter(normalized);
    const nextLetter = pickPlayableLetter(used, chain);
    const notice =
      nextLetter === chain ? null : `No dishes left starting with “${chain}” — the chain restarts at “${nextLetter}”.`;

    const next = advanceTurn(
      { ...state, used, entries: [...state.entries, entry] },
      nextLetter,
      ctx.now,
      notice
    );
    return { state: next, awards: { [action.playerId]: points } };
  }

  if (action.type === "TIME_UP") {
    if (action.token !== state.timerToken || state.turnIndex >= state.totalTurns) return { state };
    const current = currentWordPlayer(state);
    const entry: WordEntry = {
      playerId: current ?? "",
      word: "—",
      normalized: "",
      at: ctx.now,
      points: 0,
      valid: false,
    };
    const next = advanceTurn(
      { ...state, entries: [...state.entries, entry] },
      state.letter,
      ctx.now,
      "Time ran out — the turn moved on."
    );
    return { state: next };
  }

  return { state, error: "That action does not belong to this game." };
}

export function foodWordBattleComplete(state: FoodWordBattleState): boolean {
  return state.turnIndex >= state.totalTurns;
}

export function foodWordBattleActors(state: FoodWordBattleState): string[] {
  const current = currentWordPlayer(state);
  return current ? [current] : [];
}

export function foodWordBattleStats(state: FoodWordBattleState): ResultStat[] {
  const valid = state.entries.filter((e) => e.valid);
  const longest = valid.reduce<WordEntry | null>(
    (best, e) => (!best || e.normalized.length > best.normalized.length ? e : best),
    null
  );
  return [
    { label: "Dishes named", value: String(valid.length) },
    { label: "Turns played", value: `${state.entries.length} / ${state.totalTurns}` },
    { label: "Longest dish", value: longest ? longest.word : "—" },
    { label: "Words in dictionary", value: String(FOOD_DICTIONARY.length) },
  ];
}

/** Demo participant answer: the shortest unused dictionary term for the current letter. */
export function simulateWordAction(
  state: FoodWordBattleState,
  actorId: string
): GameAction | null {
  if (currentWordPlayer(state) !== actorId) return null;
  const options = termsStartingWith(state.letter).filter((t) => !state.used.includes(t));
  if (!options.length) return null;
  const seed = hashSeed(`${state.turnIndex}:${actorId}:${state.letter}`);
  const index = Math.floor(mulberry32(seed)() * options.length);
  const word = options[index];
  return { type: "WORD", playerId: actorId, text: word };
}
