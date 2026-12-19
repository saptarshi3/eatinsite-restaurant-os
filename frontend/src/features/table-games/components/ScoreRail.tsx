import type { GamePlayer } from "../types";
import { toneForPlayer } from "./PlayerList";

/** Compact live scores. Values come straight from the room's canonical players. */
export function ScoreRail({ players, activeId }: { players: GamePlayer[]; activeId?: string | null }) {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return (
    <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5 py-1">
      {sorted.map((p) => (
        <span
          key={p.id}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pl-1 pr-2.5 text-[11px] font-bold ring-1 ${
            activeId === p.id ? "bg-ink-900 text-white ring-ink-900" : "bg-white text-ink-700 ring-line"
          }`}
        >
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[8px] font-extrabold ${toneForPlayer(
              p.id
            )} ${activeId === p.id ? "ring-1 ring-white/40" : ""}`}
          >
            {p.initials}
          </span>
          <span className="max-w-[74px] truncate">{p.name.split(" ")[0]}</span>
          <span className="tabular-nums">{p.score}</span>
        </span>
      ))}
    </div>
  );
}
