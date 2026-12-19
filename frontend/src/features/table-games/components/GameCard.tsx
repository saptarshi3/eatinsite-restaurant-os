import { Link } from "react-router-dom";
import { ArrowRight, Clock3, Users } from "lucide-react";
import type { GameDefinition } from "../types";
import { GAME_ICONS } from "../data/gameRegistry";

const TILE: Record<string, string> = {
  green: "bg-mint-100 text-mint-700",
  blue: "bg-blue-50 text-blue-600",
  amber: "bg-amber-50 text-amber-600",
  purple: "bg-violet-50 text-violet-600",
  red: "bg-coral-100 text-coral-600",
  orange: "bg-brand-100 text-brand-700",
};

export function GameIcon({ game, size = "md" }: { game: GameDefinition; size?: "sm" | "md" | "lg" }) {
  const Icon = GAME_ICONS[game.id];
  const dims = size === "lg" ? "h-14 w-14 rounded-3xl" : size === "sm" ? "h-9 w-9 rounded-xl" : "h-11 w-11 rounded-2xl";
  const icon = size === "lg" ? "h-6 w-6" : size === "sm" ? "h-4 w-4" : "h-5 w-5";
  return (
    <span className={`flex shrink-0 items-center justify-center ${dims} ${TILE[game.tone]}`}>
      <Icon className={icon} strokeWidth={2} />
    </span>
  );
}

export function GameCard({
  game,
  tableCode,
  compact,
}: {
  game: GameDefinition;
  tableCode: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <Link
        to={`/guest/t/${tableCode}/games/${game.id}`}
        className="group flex w-[178px] shrink-0 flex-col rounded-3xl border border-line/80 bg-white p-4 shadow-card transition active:scale-[0.99]"
      >
        <GameIcon game={game} size="sm" />
        <div className="mt-3 text-sm font-extrabold leading-tight">{game.shortTitle}</div>
        <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-500">{game.tagline}</p>
        <div className="mt-auto flex items-center justify-between pt-3 text-[10px] font-bold text-ink-400">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3 w-3" /> {game.players.min}–{game.players.max}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3 w-3" /> {game.minutes}
          </span>
        </div>
        <div className="mt-2 inline-flex items-center gap-1 text-[11px] font-extrabold text-brand-700">
          Play <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/guest/t/${tableCode}/games/${game.id}`}
      className="group flex items-start gap-3.5 rounded-3xl border border-line/80 bg-white p-4 shadow-card transition active:scale-[0.995]"
    >
      <GameIcon game={game} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="text-[15px] font-extrabold leading-tight">{game.title}</div>
          <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-ink-500">{game.description}</p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-ink-400">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3 w-3" /> {game.players.min}–{game.players.max} players
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 className="h-3 w-3" /> {game.minutes}
          </span>
          <span className="rounded-full bg-cream-100 px-1.5 py-0.5">{game.rounds}</span>
        </div>
      </div>
    </Link>
  );
}
