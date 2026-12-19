import { Trophy } from "lucide-react";
import type { GamePlayer, LeaderRow } from "../types";
import { rankPlayers } from "../engine/scoring";
import { DemoChip, PlayerAvatar } from "./PlayerList";

export function leaderboardRows(players: GamePlayer[]): LeaderRow[] {
  return rankPlayers(players);
}

export function Leaderboard({
  players,
  highlightWinners,
}: {
  players: GamePlayer[];
  highlightWinners?: boolean;
}) {
  const rows = rankPlayers(players);
  const top = rows[0]?.score ?? 0;

  return (
    <ol className="flex flex-col gap-2" aria-label="Leaderboard">
      {rows.map((row) => {
        const player = players.find((p) => p.id === row.playerId);
        const isWinner = highlightWinners && row.score === top;
        return (
          <li
            key={row.playerId}
            className={`flex items-center gap-3 rounded-2xl p-3 ring-1 transition ${
              isWinner ? "bg-brand-50 ring-brand-200" : "bg-white ring-line/70"
            }`}
          >
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                isWinner ? "bg-brand-500 text-white" : "bg-cream-100 text-ink-500"
              }`}
            >
              {isWinner ? <Trophy className="h-3.5 w-3.5" /> : row.rank}
            </span>
            {player && <PlayerAvatar player={player} size="sm" />}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-bold">{row.name}</span>
                {row.isDemo && <DemoChip />}
                {row.tied && <span className="text-[10px] font-bold text-ink-400">tied</span>}
              </div>
            </div>
            <span className="shrink-0 text-sm font-extrabold tabular-nums">{row.score}</span>
          </li>
        );
      })}
    </ol>
  );
}
