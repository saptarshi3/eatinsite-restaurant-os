import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CalendarClock } from "lucide-react";
import { MobileShell, MobileBackLink } from "@/layouts/MobileShell";
import { EmptyState } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import { GameHub } from "../components/GameHub";
import { useGameStore } from "../state/gameStore";

export default function GamesHubPage() {
  const { tableCode = "T08" } = useParams();
  const nav = useNavigate();
  const orders = useStore((s) => s.orders);
  const init = useGameStore((s) => s.init);
  const room = useGameStore((s) => s.room);

  useEffect(() => {
    init();
  }, [init]);

  const hasOrder = orders.some((o) => o.tableId === tableCode);

  if (!hasOrder) {
    return (
      <MobileShell tone="cream">
        <MobileBackLink to={`/guest/t/${tableCode}`} label="Menu" />
        <div className="mt-6">
          <EmptyState
            icon={<CalendarClock className="h-5 w-5" />}
            title="Table games unlock after your first order"
            note="Place an order and the games appear on your order confirmation screen while the kitchen cooks."
            action={
              <Link to={`/guest/t/${tableCode}`} className="btn-primary">
                Browse the menu
              </Link>
            }
          />
        </div>
      </MobileShell>
    );
  }

  if (room && room.phase !== "results") {
    // A live session already exists in this tab — resume it rather than starting over.
    return (
      <MobileShell tone="cream">
        <MobileBackLink to={`/guest/t/${tableCode}/orders`} label="My order" />
        <div className="mt-6 rounded-3xl border border-line/80 bg-white p-5 shadow-card">
          <div className="eyebrow">Game in progress</div>
          <h1 className="mt-1 text-xl font-extrabold">You already have a game running</h1>
          <p className="mt-1 text-[12px] text-ink-500">
            Finish or leave it before starting another one. Your order is safe either way.
          </p>
          <button
            type="button"
            className="btn-primary mt-4 w-full py-3"
            onClick={() => nav(`/guest/t/${tableCode}/games/${room.gameId}`)}
          >
            Return to the game
          </button>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell tone="cream">
      <MobileBackLink to={`/guest/t/${tableCode}/orders`} label="My order" />
      <GameHub tableCode={tableCode} />
    </MobileShell>
  );
}
