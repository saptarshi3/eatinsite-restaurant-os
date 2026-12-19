import type { GameId } from "./game";

export interface ScoreAward {
  playerId: string;
  points: number;
  reason: string;
}

export interface ResultStat {
  label: string;
  value: string;
}

export interface ResultPlayer {
  id: string;
  name: string;
  initials: string;
  score: number;
  isDemo: boolean;
}

export interface GameResult {
  gameId: GameId;
  players: ResultPlayer[];
  winnerIds: string[];
  tie: boolean;
  stats: ResultStat[];
  rounds: number;
  completedAt: number;
  mode: "pass" | "room";
}
