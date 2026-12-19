import type { GameId, GameMode, BaseGameState } from "./game";

/* -------------------------------------------------------------------------- */
/*  Drawing                                                                   */
/* -------------------------------------------------------------------------- */

export interface Point {
  x: number; // 0..1 relative to canvas width
  y: number; // 0..1 relative to canvas height
}

export interface Stroke {
  id: string;
  color: string;
  size: number;
  eraser?: boolean;
  points: Point[];
}

export interface DrawGuess {
  id: string;
  playerId: string;
  text: string;
  at: number;
  correct: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Round records kept for results and round statistics                       */
/* -------------------------------------------------------------------------- */

export interface VoteRoundRecord {
  questionId: string;
  /** voterId → targetId */
  votes: Record<string, string>;
  /** Targets that tied for most votes. */
  topIds: string[];
  /** Voters whose vote matched a top target (they earned the majority points). */
  matchedIds: string[];
}

export interface DishRoundRecord {
  questionId: string;
  answers: Record<string, { option: number; at: number }>;
}

export interface DrawRoundRecord {
  drawerId: string;
  word: string;
  correctIds: string[];
  guesses: number;
}

export interface WordEntry {
  playerId: string;
  word: string;
  normalized: string;
  at: number;
  points: number;
  valid: boolean;
}

/* -------------------------------------------------------------------------- */
/*  Game states                                                               */
/* -------------------------------------------------------------------------- */

export interface TableVotesState extends BaseGameState {
  kind: "table-votes";
  questionIds: string[];
  /** Current round only — cleared whenever the round advances. */
  votes: Record<string, string>;
  /** Players who already voted this round (safe to show before the reveal). */
  votedIds: string[];
  revealed: boolean;
  /** Pass-the-phone answering order. */
  order: string[];
  turnIndex: number;
  history: VoteRoundRecord[];
}

export interface GuessTheDishState extends BaseGameState {
  kind: "guess-the-dish";
  questionIds: string[];
  answers: Record<string, { option: number; at: number }>;
  answeredIds: string[];
  revealed: boolean;
  order: string[];
  turnIndex: number;
  /** Absolute time the current answering window opened (drives the speed bonus). */
  windowStart: number;
  /** Window length in ms, used for the deterministic speed bonus. */
  windowMs: number;
  history: DishRoundRecord[];
}

export type DrawPhase = "drawing" | "guessing" | "reveal";

export interface DrawAndGuessState extends BaseGameState {
  kind: "draw-and-guess";
  /** Players who take drawing turns, in order. */
  order: string[];
  turnIndex: number;
  word: string;
  wordLength: number;
  strokes: Stroke[];
  guesses: DrawGuess[];
  revealed: boolean;
  phase: DrawPhase;
  /** Pass-the-phone guessing order (non-drawers). */
  guessOrder: string[];
  guessTurnIndex: number;
  turnStartAt: number;
  history: DrawRoundRecord[];
}

export interface FoodWordBattleState extends BaseGameState {
  kind: "food-word-battle";
  order: string[];
  turnIndex: number;
  letter: string;
  used: string[];
  entries: WordEntry[];
  totalTurns: number;
  turnStartAt: number;
  /** Set when the chain was re-seeded because no accepted word matched the letter. */
  letterNotice: string | null;
}

export type GameState =
  | TableVotesState
  | GuessTheDishState
  | DrawAndGuessState
  | FoodWordBattleState;

/* -------------------------------------------------------------------------- */
/*  Actions                                                                   */
/* -------------------------------------------------------------------------- */

export type GameAction =
  | { type: "VOTE"; playerId: string; targetId: string }
  | { type: "NEXT_VOTES_ROUND"; playerId: string }
  | { type: "DISH_ANSWER"; playerId: string; option: number }
  | { type: "NEXT_DISH_ROUND"; playerId: string }
  | { type: "STROKE"; playerId: string; stroke: Stroke }
  | { type: "UNDO_STROKE"; playerId: string }
  | { type: "CLEAR_STROKES"; playerId: string }
  | { type: "DRAW_DONE"; playerId: string }
  | { type: "GUESS"; playerId: string; text: string }
  | { type: "REVEAL_DRAWING"; playerId: string }
  | { type: "NEXT_DRAW_TURN"; playerId: string }
  | { type: "WORD"; playerId: string; text: string }
  | { type: "TIME_UP"; token: string; playerId: string };

export interface ReduceContext {
  players: Array<{ id: string; isDemo?: boolean }>;
  actorId: string;
  now: number;
  seed: number;
}

export interface ReduceOutcome {
  state: GameState;
  /** Points to add exactly once, applied by the room layer. */
  awards?: Record<string, number>;
  error?: string;
}

export interface GameEngineSummary {
  label: string;
  value: string;
}

export interface LeaderRow {
  playerId: string;
  name: string;
  initials: string;
  score: number;
  isDemo: boolean;
  rank: number;
  tied: boolean;
}

export type GameViewState = GameState;
export type GameModeName = GameMode;
export type GameKind = GameId;
