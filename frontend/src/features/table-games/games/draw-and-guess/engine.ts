import type {
  DrawAndGuessState,
  DrawRoundRecord,
  GameAction,
  GameMode,
  ReduceContext,
  ReduceOutcome,
  ResultStat,
  Stroke,
} from "../../types";
import { DRAWING_WORDS, pickDrawingWord } from "../../data/drawingWords";
import { hashSeed, mulberry32, shuffleSeeded } from "../../engine/random";
import { speedBonus, timerToken } from "../../engine/timer";
import {
  DRAW_DRAWER_POINTS,
  DRAW_GUESS_POINTS,
  DRAW_SPEED_BONUS_MAX,
} from "../../engine/scoring";

export const DRAW_TURNS = 3;
export const DRAW_WINDOW_MS = 60_000;
const MAX_STROKES = 300;

export function normalizeGuess(raw: string): string {
  return raw.toLowerCase().replace(/[^a-z0-9]/g, "");
}

interface PlayerRef {
  id: string;
  isDemo?: boolean;
}

function splitPlayers(players: PlayerRef[]) {
  const drawers = players.filter((p) => !p.isDemo).map((p) => p.id);
  return {
    drawers: drawers.length ? drawers : players.map((p) => p.id),
    all: players.map((p) => p.id),
  };
}

export function createDrawAndGuessState(input: {
  players: PlayerRef[];
  mode: GameMode;
  now: number;
  seed: number;
}): DrawAndGuessState {
  const { drawers, all } = splitPlayers(input.players);
  const drawerId = drawers[0];
  const word = pickDrawingWord(input.seed || hashSeed("draw"));
  return {
    kind: "draw-and-guess",
    mode: input.mode,
    roundIndex: 0,
    totalRounds: DRAW_TURNS,
    deadline: input.now + DRAW_WINDOW_MS,
    timerToken: timerToken("draw", 0),
    order: drawers,
    turnIndex: 0,
    word,
    wordLength: word.length,
    strokes: [],
    guesses: [],
    revealed: false,
    phase: "drawing",
    guessOrder: all.filter((id) => id !== drawerId),
    guessTurnIndex: 0,
    turnStartAt: input.now,
    history: [],
  };
}

export function currentDrawer(state: DrawAndGuessState): string | null {
  if (!state.order.length) return null;
  return state.order[state.turnIndex % state.order.length] ?? null;
}

export function solvedIds(state: DrawAndGuessState): string[] {
  return Array.from(new Set(state.guesses.filter((g) => g.correct).map((g) => g.playerId)));
}

function finishTurn(
  state: DrawAndGuessState
): { state: DrawAndGuessState; awards: Record<string, number> } {
  const drawer = currentDrawer(state);
  const correctIds = solvedIds(state);
  const awards: Record<string, number> = {};
  if (drawer && correctIds.length) awards[drawer] = DRAW_DRAWER_POINTS;
  const record: DrawRoundRecord = {
    drawerId: drawer ?? "",
    word: state.word,
    correctIds,
    guesses: state.guesses.length,
  };
  return {
    state: {
      ...state,
      revealed: true,
      phase: "reveal",
      deadline: null,
      history: [...state.history, record],
    },
    awards,
  };
}

function allGuessersSolved(state: DrawAndGuessState, players: PlayerRef[]): boolean {
  const drawer = currentDrawer(state);
  const guessers = players.map((p) => p.id).filter((id) => id !== drawer);
  if (!guessers.length) return true;
  const solved = solvedIds(state);
  return guessers.every((id) => solved.includes(id));
}

function upsertStroke(strokes: Stroke[], stroke: Stroke): Stroke[] {
  const index = strokes.findIndex((s) => s.id === stroke.id);
  const clean: Stroke = {
    ...stroke,
    points: stroke.points.slice(-2000),
  };
  if (index === -1) return [...strokes, clean].slice(-MAX_STROKES);
  const next = strokes.slice();
  next[index] = clean;
  return next;
}

export function reduceDrawAndGuess(
  state: DrawAndGuessState,
  action: GameAction,
  ctx: ReduceContext
): ReduceOutcome {
  const drawer = currentDrawer(state);

  if (action.type === "STROKE") {
    if (state.revealed || state.phase === "reveal") return { state, error: "This turn is over." };
    if (action.playerId !== drawer) return { state, error: "Only the drawer can draw." };
    if (state.mode === "room" && action.playerId !== ctx.actorId) {
      return { state, error: "Only the drawer can draw." };
    }
    return { state: { ...state, strokes: upsertStroke(state.strokes, action.stroke) } };
  }

  if (action.type === "UNDO_STROKE" || action.type === "CLEAR_STROKES") {
    if (state.revealed) return { state, error: "This turn is over." };
    if (action.playerId !== drawer) return { state, error: "Only the drawer can edit the canvas." };
    if (state.mode === "room" && action.playerId !== ctx.actorId) {
      return { state, error: "Only the drawer can edit the canvas." };
    }
    return {
      state: {
        ...state,
        strokes: action.type === "CLEAR_STROKES" ? [] : state.strokes.slice(0, -1),
      },
    };
  }

  if (action.type === "DRAW_DONE") {
    if (state.mode !== "pass") return { state, error: "In a room the timer ends the turn." };
    if (action.playerId !== drawer) return { state, error: "Only the drawer can finish drawing." };
    if (state.revealed) return { state, error: "This turn is already revealed." };
    return {
      state: {
        ...state,
        phase: "guessing",
        guessTurnIndex: 0,
        deadline: null,
        timerToken: timerToken("draw-guess", state.turnIndex),
      },
    };
  }

  if (action.type === "GUESS") {
    if (state.revealed) return { state, error: "This turn is already revealed." };
    if (action.playerId === drawer) return { state, error: "The drawer cannot guess their own word." };
    if (!ctx.players.some((p) => p.id === action.playerId)) {
      return { state, error: "You are not in this game." };
    }
    if (state.mode === "room" && action.playerId !== ctx.actorId) {
      return { state, error: "You can only submit your own guess." };
    }
    if (state.mode === "pass") {
      if (state.phase !== "guessing") return { state, error: "The drawer is still drawing." };
      if (state.guessOrder[state.guessTurnIndex] !== action.playerId) {
        return { state, error: "It is not this player's turn to guess." };
      }
    }
    const text = action.text.trim().slice(0, 40);
    if (!text) return { state, error: "Type a guess first." };
    if (state.guesses.some((g) => g.playerId === action.playerId && g.correct)) {
      return { state, error: "You already guessed this word." };
    }

    const correct = normalizeGuess(text) === normalizeGuess(state.word);
    const guess = {
      id: `${action.playerId}-${ctx.now}-${state.guesses.length}`,
      playerId: action.playerId,
      text,
      at: ctx.now,
      correct,
    };
    let next: DrawAndGuessState = { ...state, guesses: [...state.guesses, guess] };
    const awards: Record<string, number> = {};

    if (correct) {
      const firstSolved = solvedIds(state).length === 0;
      awards[action.playerId] =
        DRAW_GUESS_POINTS +
        (firstSolved ? speedBonus(ctx.now, state.turnStartAt, DRAW_WINDOW_MS, DRAW_SPEED_BONUS_MAX) : 0);
    }

    if (state.mode === "pass") {
      next = { ...next, guessTurnIndex: state.guessTurnIndex + 1 };
      if (correct || next.guessTurnIndex >= state.guessOrder.length) {
        const finished = finishTurn(next);
        return { state: finished.state, awards: { ...awards, ...finished.awards } };
      }
      return { state: next };
    }

    if (allGuessersSolved(next, ctx.players)) {
      const finished = finishTurn(next);
      return { state: finished.state, awards: { ...awards, ...finished.awards } };
    }
    return { state: next, awards: Object.keys(awards).length ? awards : undefined };
  }

  if (action.type === "REVEAL_DRAWING") {
    if (state.revealed) return { state };
    if (state.mode === "room" && action.playerId !== ctx.actorId) {
      return { state, error: "Only the host can reveal the word." };
    }
    const finished = finishTurn(state);
    return { state: finished.state, awards: finished.awards };
  }

  if (action.type === "NEXT_DRAW_TURN") {
    if (!state.revealed) return { state, error: "Reveal this turn first." };
    if (state.mode === "room" && action.playerId !== ctx.actorId) {
      return { state, error: "Only the host can start the next turn." };
    }
    if (state.turnIndex + 1 >= state.totalRounds) {
      return { state: { ...state, turnIndex: state.totalRounds, deadline: null } };
    }
    if (!state.order.length) return { state: { ...state, turnIndex: state.totalRounds, deadline: null } };
    const turn = state.turnIndex + 1;
    const drawerId = state.order[turn % state.order.length];
    const seed = hashSeed(`${drawerId}:${turn}:${state.word}`);
    const used = state.history.map((h) => h.word.toLowerCase());
    const word = pickDrawingWord(seed, used);
    return {
      state: {
        ...state,
        turnIndex: turn,
        word,
        wordLength: word.length,
        strokes: [],
        guesses: [],
        revealed: false,
        phase: "drawing",
        guessOrder: ctx.players.map((p) => p.id).filter((id) => id !== drawerId),
        guessTurnIndex: 0,
        turnStartAt: ctx.now,
        deadline: ctx.now + DRAW_WINDOW_MS,
        timerToken: timerToken("draw", turn),
      },
    };
  }

  if (action.type === "TIME_UP") {
    if (action.token !== state.timerToken || state.revealed) return { state };
    const finished = finishTurn(state);
    return { state: finished.state, awards: finished.awards };
  }

  return { state, error: "That action does not belong to this game." };
}

export function drawAndGuessComplete(state: DrawAndGuessState): boolean {
  return state.turnIndex >= state.totalRounds;
}

export function drawAndGuessActors(state: DrawAndGuessState): string[] {
  if (state.revealed) return [];
  const drawer = currentDrawer(state);
  if (state.mode === "pass") {
    if (state.phase === "drawing") return drawer ? [drawer] : [];
    if (state.phase === "guessing") {
      const guesser = state.guessOrder[state.guessTurnIndex];
      return guesser ? [guesser] : [];
    }
    return [];
  }
  const solved = solvedIds(state);
  return [drawer, ...state.guessOrder.filter((id) => !solved.includes(id))].filter(
    (id): id is string => Boolean(id)
  );
}

export function drawAndGuessStats(state: DrawAndGuessState): ResultStat[] {
  const solved = state.history.filter((h) => h.correctIds.length > 0).length;
  const words = state.history.map((h) => h.word);
  return [
    { label: "Turns played", value: String(state.history.length) },
    { label: "Words solved", value: `${solved} / ${state.history.length}` },
    { label: "Total guesses", value: String(state.history.reduce((s, h) => s + h.guesses, 0)) },
    { label: "Last word", value: words.length ? words[words.length - 1] : "—" },
  ];
}

/** Demo participants guess; they never draw (a simulated drawing would be fake art). */
export function simulateDrawAction(
  state: DrawAndGuessState,
  actorId: string,
  now: number
): GameAction | null {
  if (state.revealed) return null;
  const drawer = currentDrawer(state);
  if (!drawer || actorId === drawer) return null;
  if (state.guesses.some((g) => g.playerId === actorId)) return null;
  const seed = hashSeed(`draw-guess:${state.turnIndex}:${actorId}:${state.word.length}`);
  const rand = mulberry32(seed);
  const shouldSolve = rand() < 0.45;
  let text = state.word;
  if (!shouldSolve) {
    const wrong = shuffleSeeded(DRAWING_WORDS, hashSeed(`${state.turnIndex}:${actorId}`)).find(
      (w) => normalizeGuess(w.word) !== normalizeGuess(state.word)
    );
    text = wrong?.word ?? "pizza";
  }
  void now;
  return { type: "GUESS", playerId: actorId, text };
}
