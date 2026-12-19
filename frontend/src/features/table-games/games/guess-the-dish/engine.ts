import type {
  DishRoundRecord,
  GameAction,
  GameMode,
  GuessTheDishState,
  ReduceContext,
  ReduceOutcome,
  ResultStat,
} from "../../types";
import { DISH_QUESTIONS } from "../../data/dishQuestions";
import { hashSeed, mulberry32, shuffleSeeded } from "../../engine/random";
import { speedBonus, timerToken } from "../../engine/timer";
import { DISH_CORRECT_POINTS, DISH_SPEED_BONUS_MAX } from "../../engine/scoring";

export const DISH_ROUNDS = 6;
export const DISH_WINDOW_MS = 20_000;

export function createGuessTheDishState(input: {
  playerIds: string[];
  mode: GameMode;
  now: number;
  seed: number;
}): GuessTheDishState {
  const picked = shuffleSeeded(DISH_QUESTIONS, input.seed || hashSeed("dish")).slice(0, DISH_ROUNDS);
  return {
    kind: "guess-the-dish",
    mode: input.mode,
    roundIndex: 0,
    totalRounds: picked.length,
    deadline: input.now + DISH_WINDOW_MS,
    timerToken: timerToken("dish", 0),
    questionIds: picked.map((q) => q.id),
    answers: {},
    answeredIds: [],
    revealed: false,
    order: [...input.playerIds],
    turnIndex: 0,
    windowStart: input.now,
    windowMs: DISH_WINDOW_MS,
    history: [],
  };
}

function scoreRound(
  state: GuessTheDishState,
  now: number
): { state: GuessTheDishState; awards: Record<string, number> } {
  const question = DISH_QUESTIONS.find((q) => q.id === state.questionIds[state.roundIndex]);
  const awards: Record<string, number> = {};
  if (question) {
    for (const [playerId, answer] of Object.entries(state.answers)) {
      if (answer.option === question.answer) {
        awards[playerId] =
          DISH_CORRECT_POINTS + speedBonus(answer.at, state.windowStart, state.windowMs, DISH_SPEED_BONUS_MAX);
      }
    }
  }
  const record: DishRoundRecord = {
    questionId: state.questionIds[state.roundIndex],
    answers: { ...state.answers },
  };
  return {
    state: {
      ...state,
      revealed: true,
      deadline: null,
      history: [...state.history, record],
    },
    awards,
  };
}

export function reduceGuessTheDish(
  state: GuessTheDishState,
  action: GameAction,
  ctx: ReduceContext
): ReduceOutcome {
  const players = ctx.players.map((p) => p.id);

  if (action.type === "DISH_ANSWER") {
    if (state.revealed) return { state, error: "This round has already been revealed." };
    if (!players.includes(action.playerId)) return { state, error: "You are not in this game." };
    if (state.mode === "room" && action.playerId !== ctx.actorId) {
      return { state, error: "You can only submit your own answer." };
    }
    if (state.mode === "pass" && state.order[state.turnIndex] !== action.playerId) {
      return { state, error: "It is not this player's turn yet." };
    }
    if (state.answers[action.playerId]) return { state, error: "You already answered this round." };
    if (action.option < 0 || action.option > 3) return { state, error: "Choose one of the four answers." };

    const answers = { ...state.answers, [action.playerId]: { option: action.option, at: ctx.now } };
    const answeredIds = [...state.answeredIds, action.playerId];
    const allAnswered = answeredIds.length >= players.length;

    let next: GuessTheDishState = { ...state, answers, answeredIds };
    if (state.mode === "pass" && !allAnswered) {
      next = {
        ...next,
        turnIndex: state.turnIndex + 1,
        windowStart: ctx.now,
        deadline: ctx.now + DISH_WINDOW_MS,
      };
    }
    if (allAnswered) {
      const scored = scoreRound(next, ctx.now);
      return { state: scored.state, awards: scored.awards };
    }
    return { state: next };
  }

  if (action.type === "NEXT_DISH_ROUND") {
    if (!state.revealed) return { state, error: "Reveal the answer first." };
    if (state.roundIndex + 1 >= state.totalRounds) {
      return { state: { ...state, roundIndex: state.totalRounds, deadline: null } };
    }
    const round = state.roundIndex + 1;
    return {
      state: {
        ...state,
        roundIndex: round,
        answers: {},
        answeredIds: [],
        revealed: false,
        turnIndex: 0,
        windowStart: ctx.now,
        timerToken: timerToken("dish", round),
        deadline: ctx.now + DISH_WINDOW_MS,
      },
    };
  }

  if (action.type === "TIME_UP") {
    if (action.token !== state.timerToken || state.revealed) return { state };
    const scored = scoreRound(state, ctx.now);
    return { state: scored.state, awards: scored.awards };
  }

  return { state, error: "That action does not belong to this game." };
}

export function guessTheDishComplete(state: GuessTheDishState): boolean {
  return state.roundIndex >= state.totalRounds;
}

export function guessTheDishActors(state: GuessTheDishState): string[] {
  if (state.revealed) return [];
  if (state.mode === "pass") {
    const current = state.order[state.turnIndex];
    return current ? [current] : [];
  }
  return state.order.filter((id) => !state.answeredIds.includes(id));
}

export function guessTheDishStats(state: GuessTheDishState): ResultStat[] {
  let correct = 0;
  let answered = 0;
  for (const round of state.history) {
    const q = DISH_QUESTIONS.find((x) => x.id === round.questionId);
    for (const answer of Object.values(round.answers)) {
      answered += 1;
      if (q && answer.option === q.answer) correct += 1;
    }
  }
  return [
    { label: "Rounds played", value: String(state.history.length) },
    { label: "Correct answers", value: `${correct} / ${answered}` },
    { label: "Table accuracy", value: answered ? `${Math.round((correct / answered) * 100)}%` : "—" },
    { label: "Questions in bank", value: String(DISH_QUESTIONS.length) },
  ];
}

/** Demo participant answer — uniformly picks an option; no score is ever faked. */
export function simulateDishAction(state: GuessTheDishState, actorId: string, now: number): GameAction | null {
  if (state.revealed || state.answers[actorId]) return null;
  const seed = hashSeed(`dish:${state.questionIds[state.roundIndex]}:${actorId}`);
  const option = Math.floor(mulberry32(seed)() * 4);
  return { type: "DISH_ANSWER", playerId: actorId, option };
}
