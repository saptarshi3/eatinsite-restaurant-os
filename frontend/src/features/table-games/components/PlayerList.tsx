import { Crown, Bot, Check } from "lucide-react";
import type { GamePlayer } from "../types";

const AVATAR_TONES = [
  "bg-brand-100 text-brand-800",
  "bg-mint-100 text-mint-700",
  "bg-blue-50 text-blue-700",
  "bg-violet-50 text-violet-700",
  "bg-amber-50 text-amber-700",
  "bg-coral-100 text-coral-600",
];

export function toneForPlayer(id: string): string {
  let sum = 0;
  for (let i = 0; i < id.length; i++) sum += id.charCodeAt(i);
  return AVATAR_TONES[sum % AVATAR_TONES.length];
}

export function PlayerAvatar({
  player,
  size = "md",
  active,
}: {
  player: Pick<GamePlayer, "id" | "name" | "initials">;
  size?: "sm" | "md" | "lg";
  active?: boolean;
}) {
  const dims = size === "lg" ? "h-14 w-14 text-lg" : size === "sm" ? "h-8 w-8 text-[10px]" : "h-10 w-10 text-xs";
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-full font-extrabold ${dims} ${toneForPlayer(
        player.id
      )} ${active ? "ring-2 ring-ink-900 ring-offset-2 ring-offset-white" : ""}`}
      aria-hidden
    >
      {player.initials}
    </span>
  );
}

export function DemoChip() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-cream-200 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide text-ink-500">
      <Bot className="h-2.5 w-2.5" /> Demo
    </span>
  );
}

export function PlayerList({
  players,
  currentActorIds = [],
  showReady,
}: {
  players: GamePlayer[];
  currentActorIds?: string[];
  showReady?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-2">
      {players.map((p) => (
        <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line/70">
          <PlayerAvatar player={p} active={currentActorIds.includes(p.id)} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-bold">{p.name}</span>
              {p.isHost && <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Host" />}
              {p.isDemo && <DemoChip />}
            </div>
            <div className="text-[10px] font-semibold text-ink-400">
              {currentActorIds.includes(p.id)
                ? p.isDemo
                  ? "Playing a turn"
                  : "Playing now"
                : p.isHost
                ? "Host"
                : "At the table"}
            </div>
          </div>
          {showReady && (
            <span
              className={`flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-extrabold ${
                p.ready ? "bg-mint-50 text-mint-700" : "bg-cream-100 text-ink-400"
              }`}
            >
              {p.ready && <Check className="h-3 w-3" />}
              {p.ready ? "Ready" : "Waiting"}
            </span>
          )}
          <span className="shrink-0 text-sm font-extrabold tabular-nums">{p.score}</span>
        </li>
      ))}
    </ul>
  );
}
