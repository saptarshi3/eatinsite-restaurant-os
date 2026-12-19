import type { GamePlayer, GameResult, LeaderRow, ResultStat } from "../types";
import { initialsFor } from "./ids";

/**
 * The single place where points become leaderboard positions. UI components
 * never add or compare scores themselves.
 */

export function rankPlayers(players: GamePlayer[]): LeaderRow[] {
  const sorted = players
    .map((p) => ({ ...p }))
    .sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt || a.name.localeCompare(b.name));

  let rank = 0;
  let prevScore: number | null = null;
  return sorted.map((p, index) => {
    if (prevScore === null || p.score !== prevScore) rank = index + 1;
    prevScore = p.score;
    const tied = sorted.filter((x) => x.score === p.score).length > 1;
    return {
      playerId: p.id,
      name: p.name,
      initials: p.initials || initialsFor(p.name),
      score: p.score,
      isDemo: p.isDemo,
      rank,
      tied,
    };
  });
}

export function winnersOf(players: GamePlayer[]): { winnerIds: string[]; tie: boolean } {
  if (!players.length) return { winnerIds: [], tie: false };
  const top = Math.max(...players.map((p) => p.score));
  const winnerIds = players.filter((p) => p.score === top).map((p) => p.id);
  return { winnerIds, tie: winnerIds.length > 1 };
}

export function buildResult(
  gameId: GameResult["gameId"],
  mode: GameResult["mode"],
  players: GamePlayer[],
  stats: ResultStat[],
  rounds: number
): GameResult {
  const { winnerIds, tie } = winnersOf(players);
  return {
    gameId,
    mode,
    players: players.map((p) => ({
      id: p.id,
      name: p.name,
      initials: p.initials || initialsFor(p.name),
      score: p.score,
      isDemo: p.isDemo,
    })),
    winnerIds,
    tie,
    stats,
    rounds,
    completedAt: Date.now(),
  };
}

/** 50 points for voting with the table's most popular answer. */
export const VOTE_MATCH_POINTS = 50;
export const DISH_CORRECT_POINTS = 100;
export const DISH_SPEED_BONUS_MAX = 50;
export const DRAW_GUESS_POINTS = 100;
export const DRAW_SPEED_BONUS_MAX = 25;
export const DRAW_DRAWER_POINTS = 50;
export const WORD_BASE_POINTS = 10;
export const WORD_LONG_BONUS = 5;
export const WORD_LONG_LENGTH = 9;
