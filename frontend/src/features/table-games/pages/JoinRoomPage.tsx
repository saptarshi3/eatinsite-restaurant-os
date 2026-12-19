import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowRight, KeyRound, Loader2, Users } from "lucide-react";
import { MobileShell, MobileBackLink } from "@/layouts/MobileShell";
import { EmptyState } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import { useGameStore } from "../state/gameStore";
import { gameById } from "../data/gameRegistry";

export default function JoinRoomPage() {
  const { tableCode = "T08" } = useParams();
  const nav = useNavigate();
  const init = useGameStore((s) => s.init);
  const joinByCode = useGameStore((s) => s.joinByCode);
  const cancelJoin = useGameStore((s) => s.cancelJoin);
  const pendingJoin = useGameStore((s) => s.pendingJoin);
  const busy = useGameStore((s) => s.busy);
  const error = useGameStore((s) => s.error);
  const room = useGameStore((s) => s.room);
  const role = useGameStore((s) => s.role);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const orders = useStore((s) => s.orders);

  useEffect(() => {
    init();
  }, [init]);

  useEffect(() => {
    if (role === "guest" && room) {
      nav(`/guest/t/${room.tableCode}/games/${room.gameId}`, { replace: true });
    }
  }, [role, room, nav]);

  const hasOrder = orders.some((o) => o.tableId === tableCode);

  if (!hasOrder) {
    return (
      <MobileShell tone="cream">
        <MobileBackLink to={`/guest/t/${tableCode}`} label="Menu" />
        <div className="mt-6">
          <EmptyState
            title="Join a game after you order"
            note="Table games open once your table has placed an order."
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

  return (
    <MobileShell tone="cream">
      <MobileBackLink to={`/guest/t/${tableCode}/games`} label="Table games" />

      <div className="mt-1">
        <div className="eyebrow">Separate phones</div>
        <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">Join a room</h1>
        <p className="mt-1 text-[12px] leading-relaxed text-ink-500">
          Ask the host for the six-character code, then join from this tab.
        </p>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-violet-50 p-3.5">
        <Users className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" />
        <p className="text-[11px] leading-relaxed text-violet-800">
          <span className="font-extrabold">Multiplayer preview:</span> rooms work between tabs on this device. Keep the
          host tab open. Real cross-device play needs the realtime backend.
        </p>
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-coral-50 p-3.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-coral-600" />
          <p className="text-[11px] font-semibold leading-relaxed text-coral-600">{error}</p>
        </div>
      )}

      {busy && pendingJoin ? (
        <div className="mt-4 rounded-3xl border border-line/80 bg-white p-6 text-center shadow-card">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-brand-600" />
          <h2 className="mt-3 text-base font-extrabold">Knocking on the door…</h2>
          <p className="mt-1 text-[11px] text-ink-500">
            Looking for room {pendingJoin.code} in another tab on this device.
          </p>
          <button type="button" className="btn-outline mt-4 w-full py-2.5 text-[13px]" onClick={cancelJoin}>
            Cancel
          </button>
        </div>
      ) : (
        <div className="mt-4 rounded-3xl border border-line/80 bg-white p-4 shadow-card">
          <label className="field-label" htmlFor="room-code">
            Room code
          </label>
          <div className="relative mt-1.5">
            <KeyRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              id="room-code"
              className="input pl-11 text-center font-display text-xl font-semibold uppercase tracking-[0.32em]"
              placeholder="ABC123"
              value={code}
              maxLength={6}
              autoComplete="off"
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
            />
          </div>

          <label className="mt-4 block field-label" htmlFor="join-name">
            Your name
          </label>
          <input
            id="join-name"
            className="input mt-1.5"
            placeholder="e.g. Aman"
            value={name}
            maxLength={20}
            onChange={(e) => setName(e.target.value)}
          />

          <button
            type="button"
            className="btn-primary mt-4 w-full py-3.5 text-[15px]"
            disabled={code.length !== 6 || !name.trim()}
            onClick={() => joinByCode(code, name, tableCode)}
          >
            Join game <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {room && role === "host" && (
        <div className="mt-4 rounded-2xl bg-cream-100 p-3.5">
          <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-400">Your open room</div>
          <p className="mt-1 text-[12px] font-bold">
            {gameById(room.gameId)?.shortTitle ?? "Table game"} · code {room.code}
          </p>
          <Link
            to={`/guest/t/${room.tableCode}/games/${room.gameId}`}
            className="mt-2 inline-flex text-[11px] font-extrabold text-brand-700"
          >
            Back to my room →
          </Link>
        </div>
      )}

      <p className="mt-4 pb-4 text-center text-[10px] text-ink-400">
        No account needed. Joining a game never changes your order or bill.
      </p>
    </MobileShell>
  );
}
