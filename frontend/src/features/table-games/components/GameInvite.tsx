import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { GAMES } from "../data/gameRegistry";
import { GameCard } from "./GameCard";

/**
 * Optional post-order section. It only appears on the confirmation screen,
 * i.e. after an order has actually been placed.
 */
export function GameInvite({ tableCode, orderId }: { tableCode: string; orderId: number }) {
  return (
    <section className="mt-6" aria-labelledby="table-games-heading">
      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow inline-flex items-center gap-1.5">
            <Sparkles className="h-3 w-3" /> While you wait
          </div>
          <h2 id="table-games-heading" className="mt-1 text-[19px] font-extrabold leading-tight tracking-[-0.01em]">
            Play together
          </h2>
        </div>
        <Link
          to={`/guest/t/${tableCode}/games`}
          className="shrink-0 text-[11px] font-extrabold text-brand-700"
        >
          All games →
        </Link>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-ink-500">
        Your food is being prepared. Invite everyone at your table and enjoy a quick game while you wait.
      </p>

      <div className="no-scrollbar -mx-5 mt-3 flex gap-2.5 overflow-x-auto px-5 pb-1">
        {GAMES.map((game) => (
          <GameCard key={game.id} game={game} tableCode={tableCode} compact />
        ))}
      </div>

      <Link
        to={`/guest/t/${tableCode}/games`}
        className="mt-2 flex items-center justify-between rounded-2xl border border-line/70 bg-white px-4 py-3 text-xs font-extrabold text-ink-800 transition hover:bg-cream-50"
      >
        Open the game hub
        <ArrowRight className="h-4 w-4 text-brand-600" />
      </Link>
      <p className="mt-2 text-[10px] text-ink-400">
        Order #{orderId} stays live while you play. You can leave any game and come back to it.
      </p>
    </section>
  );
}
