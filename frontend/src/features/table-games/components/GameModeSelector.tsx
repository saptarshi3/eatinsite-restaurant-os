import { Smartphone, Users, ArrowRight, Check } from "lucide-react";
import type { GameDefinition, GameMode } from "../types";

export function GameModeSelector({
  game,
  onChoose,
}: {
  game: GameDefinition;
  onChoose: (mode: GameMode) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        onClick={() => onChoose("pass")}
        className="group rounded-3xl border border-line/80 bg-white p-4 text-left shadow-card transition active:scale-[0.995]"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
            <Smartphone className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-extrabold">Pass the phone</span>
              <ArrowRight className="h-4 w-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
              Everyone plays on this device. Add {game.players.min}–{game.players.max} names, then hand the phone round.
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-mint-50 px-2 py-0.5 text-[10px] font-extrabold text-mint-700">
              <Check className="h-3 w-3" /> Works fully offline
            </span>
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onChoose("room")}
        className="group rounded-3xl border border-line/80 bg-white p-4 text-left shadow-card transition active:scale-[0.995]"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <Users className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[15px] font-extrabold">Play on separate phones</span>
              <ArrowRight className="h-4 w-4 text-ink-300 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
              Create a room, share the six-character code, and let each person join from their own browser tab.
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-cream-100 px-2 py-0.5 text-[10px] font-extrabold text-ink-500">
              Local demo — same device, separate tabs
            </span>
          </div>
        </div>
      </button>
    </div>
  );
}
