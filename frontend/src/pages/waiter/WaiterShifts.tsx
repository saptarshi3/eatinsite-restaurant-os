import { useState } from "react";
import { Clock, Play, Square } from "lucide-react";
import { MobileShell, MobileBackLink, WaiterBottomNav } from "@/layouts/MobileShell";
import { useAuth } from "@/api/client";
import { send } from "@/features/phase2/api";
import { reloadLive } from "@/store/useProductStore";
import { useWaiterShift } from "@/features/waiter/useWaiterShift";

export default function WaiterShifts() {
  const user = useAuth((s) => s.user);
  const { shifts, activeShift, loading, error, reload } = useWaiterShift();
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const runAction = async (kind: "start" | "end") => {
    if (!user?.userId) return;
    setBusy(true);
    setActionError("");
    setNotice("");
    try {
      await send(kind === "start" ? "/api/shifts/start" : "/api/shifts/end", { waiterId: user.userId });
      await reload();
      await reloadLive();
      setNotice(kind === "start" ? "Shift started." : "Shift ended.");
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not update shift");
    } finally {
      setBusy(false);
    }
  };

  return (
    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">
      <MobileBackLink to="/waiter/home" label="Home" />
      <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">My shifts</h1>
      <p className="mt-1 text-sm text-ink-500">
        Ending a shift preserves assignment history and reassigns open service requests.
      </p>

      <div className="mt-4 rounded-2xl border border-line bg-white p-4 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold">
            <Clock className="h-4 w-4 text-brand-700" />
            Current status
          </div>
          <span className={activeShift ? "chip-green" : "chip bg-cream-100 text-ink-600"}>
            {loading ? "Checking…" : activeShift ? "On duty" : "Off duty"}
          </span>
        </div>
        {activeShift && (
          <p className="mt-2 text-xs text-ink-500">
            Started {new Date(activeShift.started_at).toLocaleString()}
          </p>
        )}
        {!loading && !activeShift && !error && (
          <p className="mt-2 text-xs text-ink-500">
            No active shift recorded. Start your shift when beginning floor duty.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-2 text-xs font-semibold text-coral-700">
            {error}
          </p>
        )}
        {actionError && (
          <p role="alert" className="mt-2 text-xs font-semibold text-coral-700">
            {actionError}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-2 text-xs font-semibold text-mint-700">
            {notice}
          </p>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={busy || Boolean(activeShift) || !user?.userId}
            onClick={() => void runAction("start")}
            className="btn-primary min-h-[44px] justify-center text-sm"
          >
            <Play className="h-4 w-4" /> Start shift
          </button>
          <button
            type="button"
            disabled={busy || !activeShift || !user?.userId}
            onClick={() => void runAction("end")}
            className="btn-outline min-h-[44px] justify-center bg-white text-sm"
          >
            <Square className="h-4 w-4" /> End shift
          </button>
        </div>
      </div>

      <h2 className="mt-6 text-sm font-extrabold uppercase tracking-[0.12em] text-ink-400">
        Shift history
      </h2>
      <div className="mt-3 flex flex-col gap-2 pb-6">
        {loading && <div className="rounded-2xl bg-white p-4 text-sm text-ink-500">Loading shifts…</div>}
        {!loading && shifts.length === 0 && (
          <div className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">
            No shift records yet.
          </div>
        )}
        {shifts.map((sh) => (
          <div key={sh.id} className="rounded-2xl border border-line bg-white p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <strong className="truncate">{sh.full_name}</strong>
              <span className={sh.ended_at ? "chip bg-cream-100 text-ink-600" : "chip-green"}>
                {sh.ended_at ? "Completed" : "On duty"}
              </span>
            </div>
            <p className="mt-1 text-xs text-ink-500">
              {new Date(sh.started_at).toLocaleString()} —{" "}
              {sh.ended_at ? new Date(sh.ended_at).toLocaleString() : "Present"}
            </p>
          </div>
        ))}
      </div>
    </MobileShell>
  );
}
