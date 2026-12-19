import { Clock3 } from "lucide-react";
import { formatCountdown, remainingMs, remainingSeconds } from "../engine/timer";

/**
 * Reads one authoritative deadline. The `now` value is supplied by the game
 * screen's single ticker — no component runs its own interval.
 */
export function GameTimer({
  deadline,
  now,
  totalMs,
  label,
}: {
  deadline: number | null;
  now: number;
  totalMs?: number;
  label?: string;
}) {
  if (!deadline) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-ink-500 ring-1 ring-line">
        <Clock3 className="h-3.5 w-3.5" /> {label ?? "No timer"}
      </span>
    );
  }

  const seconds = remainingSeconds(deadline, now);
  const ratio = totalMs ? Math.max(0, Math.min(1, remainingMs(deadline, now) / totalMs)) : 1;
  const urgent = seconds <= 5;

  return (
    <div className="min-w-[104px]">
      <div
        className={`flex items-center justify-between gap-2 rounded-full px-3 py-1.5 text-[11px] font-extrabold tabular-nums ring-1 ${
          urgent ? "bg-coral-50 text-coral-600 ring-coral-100" : "bg-white text-ink-700 ring-line"
        }`}
        role="timer"
        aria-live="off"
      >
        <span className="inline-flex items-center gap-1.5">
          <Clock3 className="h-3.5 w-3.5" />
          {label ?? "Time"}
        </span>
        <span>{formatCountdown(seconds)}</span>
      </div>
      {typeof totalMs === "number" && (
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-cream-200">
          <div
            className={`h-full rounded-full transition-[width] duration-500 ease-linear ${
              urgent ? "bg-coral-500" : "bg-brand-500"
            }`}
            style={{ width: `${Math.round(ratio * 100)}%` }}
          />
        </div>
      )}
    </div>
  );
}
