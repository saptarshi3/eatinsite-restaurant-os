import { ArrowRight, Home, RotateCcw, Trophy, Users } from "lucide-react";
import type { GameDefinition, GameRoom } from "../types";
import { rankPlayers } from "../engine/scoring";
import { Leaderboard } from "./Leaderboard";
import { PlayerAvatar } from "./PlayerList";

export function GameResults({
  room,
  game,
  isHost,
  onPlayAgain,
  onChooseGame,
  onReturnToOrder,
}: {
  room: GameRoom;
  game: GameDefinition;
  isHost: boolean;
  onPlayAgain: () => void;
  onChooseGame: () => void;
  onReturnToOrder: () => void;
}) {
  const result = room.result;
  const rows = rankPlayers(room.players);
  const winners = rows.filter((r) => result?.winnerIds.includes(r.playerId));
  const winnerPlayers = winners
    .map((w) => room.players.find((p) => p.id === w.playerId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const heading = !winners.length
    ? "That's a wrap"
    : result?.tie
    ? "It's a tie!"
    : `${winners[0].name} wins!`;

  return (
    <div className="flex flex-col gap-3.5 pb-6">
      <div className="gradient-warm relative overflow-hidden rounded-3xl p-5 text-white">
        <div className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/10" />
        <div className="absolute -bottom-10 right-8 h-24 w-24 rounded-full bg-white/[0.07]" />
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em]">
            <Trophy className="h-3 w-3" /> Final result
          </div>
          <h2 className="mt-3 font-display text-[27px] font-semibold leading-tight">{heading}</h2>
          {winnerPlayers.length > 0 ? (
            <div className="mt-3 flex items-center gap-2">
              {winnerPlayers.map((p) => (
                <PlayerAvatar key={p.id} player={p} size="sm" />
              ))}
              <span className="text-[11px] font-semibold text-white/80">
                {winners[0].score} points{result?.tie ? " each" : ""}
              </span>
            </div>
          ) : (
            <p className="mt-1 text-xs text-white/80">A short, chaotic game. Everyone survived.</p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3 text-[10px] font-bold text-white/70">
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3" /> {room.players.length} players
            </span>
            <span>{game.shortTitle}</span>
            <span>{room.mode === "pass" ? "Pass the phone" : "Separate phones"}</span>
          </div>
        </div>
      </div>

      {result && result.stats.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5">
          {result.stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-line/70 bg-white p-3.5">
              <div className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink-400">{stat.label}</div>
              <div className="mt-1 text-sm font-extrabold leading-tight">{stat.value}</div>
            </div>
          ))}
        </div>
      )}

      <div className="rounded-3xl border border-line/80 bg-white p-4 shadow-card">
        <h3 className="text-sm font-extrabold">Final leaderboard</h3>
        <div className="mt-3">
          <Leaderboard players={room.players} highlightWinners />
        </div>
        {room.players.some((p) => p.isDemo) && (
          <p className="mt-2 text-[10px] leading-relaxed text-ink-400">
            Demo players are simulated locally, follow the same rules and are labelled as demo.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        {isHost && (
          <button type="button" className="btn-primary w-full py-3.5 text-[15px]" onClick={onPlayAgain}>
            <RotateCcw className="h-4 w-4" /> Play again
          </button>
        )}
        <button type="button" className="btn-outline w-full py-3" onClick={onChooseGame}>
          <ArrowRight className="h-4 w-4" /> Choose another game
        </button>
        <button type="button" className="btn-ghost w-full py-2.5 text-xs" onClick={onReturnToOrder}>
          <Home className="h-3.5 w-3.5" /> Return to my order
        </button>
      </div>
    </div>
  );
}
