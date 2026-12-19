/** Identifiers and shared primitives for the customer-side table games feature. */

export type GameId = "table-votes" | "guess-the-dish" | "draw-and-guess" | "food-word-battle";

export type GameMode = "pass" | "room";

export type RoomPhase = "lobby" | "playing" | "results";

export type GameTone = "green" | "blue" | "amber" | "purple" | "red" | "orange";

export interface GameDefinition {
  id: GameId;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  players: { min: number; max: number };
  minutes: string;
  tone: GameTone;
  modes: GameMode[];
  /** Small, human-readable scoring promise shown before a game starts. */
  scoring: string;
  rounds: string;
  demoNote?: string;
}

export interface BaseGameState {
  kind: GameId;
  mode: GameMode;
  roundIndex: number;
  totalRounds: number;
  /** Absolute epoch ms for the current answering/drawing window (null = untimed). */
  deadline: number | null;
  /** Identifies the current timer window; TIME_UP with an old token is ignored. */
  timerToken: string;
}
