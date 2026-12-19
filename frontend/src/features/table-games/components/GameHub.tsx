import { Link } from "react-router-dom";
import { ArrowRight, Gamepad2, KeyRound, Smartphone, TabletSmartphone } from "lucide-react";
import { GAMES, gameById } from "../data/gameRegistry";
import { GameCard } from "./GameCard";
import { savedRooms, useGameStore } from "../state/gameStore";

export function GameHub({ tableCode }: { tableCode: string }) {
  const resumeRoom = useGameStore((s) => s.resumeRoom);
  const rooms = savedRooms();

  return (
    <div className="pb-6">
      <div className="relative overflow-hidden rounded-3xl bg-ink-900 p-5 text-white">
        <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-brand-500/20 blur-2xl" />
        <div className="relative">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/70">
            <Gamepad2 className="h-3 w-3" /> While you wait
          </div>
          <h1 className="mt-3 font-display text-[28px] font-semibold leading-tight">
            Play a little.<br />Then eat a lot.
          </h1>
          <p className="mt-2 max-w-[280px] text-[11px] leading-relaxed text-white/60">
            Four quick games for your table. Play on one phone or invite everyone to join a room.
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2.5">
        {GAMES.map((game) => (
          <GameCard key={game.id} game={game} tableCode={tableCode} />
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5">
        <Link
          to={`/guest/t/${tableCode}/games/join`}
          className="flex items-center gap-3 rounded-2xl border border-line/80 bg-white p-4 text-left shadow-card transition active:scale-[0.995]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-700">
            <KeyRound className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-extrabold">Join with a code</span>
            <span className="block text-[11px] text-ink-500">Someone at your table already made a room.</span>
          </span>
          <ArrowRight className="h-4 w-4 text-ink-300" />
        </Link>
      </div>

      {rooms.length > 0 && (
        <div className="mt-5">
          <h2 className="text-sm font-extrabold">Continue your game</h2>
          <p className="mt-0.5 text-[11px] text-ink-500">Host tabs only. Guest sessions resume automatically.</p>
          <div className="mt-2.5 flex flex-col gap-2">
            {rooms.map((room) => {
              const game = gameById(room.gameId);
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => resumeRoom(room.id)}
                  className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white p-3.5 text-left transition hover:bg-cream-50"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cream-100 text-ink-600">
                    <TabletSmartphone className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold">{game?.shortTitle ?? "Table game"}</span>
                    <span className="block text-[10px] text-ink-400">
                      Code {room.code} · {room.players.length} players · {room.phase}
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 text-ink-300" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-5 rounded-2xl bg-cream-100 p-4">
        <div className="flex items-start gap-2.5">
          <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-ink-500" />
          <p className="text-[11px] leading-relaxed text-ink-600">
            <span className="font-extrabold">Multiplayer preview:</span> separate-phone rooms work between tabs on this
            device using local browser messaging. Real cross-device play will be enabled with the realtime backend.
          </p>
        </div>
      </div>
    </div>
  );
}
