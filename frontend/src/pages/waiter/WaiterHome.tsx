/**
 * Mobile-first Waiter home screen summarizing the waiter's active shift, assigned tables,
 * ready-to-serve orders, and open guest service/bill requests.
 */
import { requestTableLabel, waiterAttention, waiterOrderLabel } from "@/utils/operationalMetrics";
import { useNavigate, Link } from "react-router-dom";
import { ChevronRight, BellRing, Clock, Utensils } from "lucide-react";
import { MobileShell, WaiterBottomNav } from "@/layouts/MobileShell";
import { useProductStore as useStore, currentStaffId, isLive } from "@/store/useProductStore";
import { useWaiterShift } from "@/features/waiter/useWaiterShift";
import { timeOfDayGreeting, timeAgo, STATUS_CHIP_CLASS } from "@/utils/format";

export default function WaiterHome() {
  const s = useStore();
  const nav = useNavigate();
  const { activeShift, loading: shiftLoading, error: shiftError } = useWaiterShift();
  const me = s.users.find((u) => u.id === currentStaffId());
  const myTables = s.tables.filter((t) => t.waiterId === currentStaffId());
  const myRequests = s.requests.filter(
    (r) => r.status !== "RESOLVED" && (isLive() || myTables.some((t) => t.id === r.tableId))
  );
  const calls = myRequests.filter((r) => r.type === "WAITER_CALL");
  const activeOrders = myTables.flatMap((t) =>
    s.ordersForTable(t.id).filter((o) => !["SERVED", "CANCELLED"].includes(o.status))
  );
  const readyOrders = activeOrders.filter((o) => o.status === "READY").length;

  const needsAttention = (t: (typeof myTables)[number]) =>
    waiterAttention(
      t.status,
      s.ordersForTable(t.id).map((o) => o.status),
      myRequests.some((r) => r.tableId === t.id)
    );
  const attention = myTables.filter(needsAttention).length;

  const shiftBadge = !isLive()
    ? "Demo shift"
    : shiftLoading
      ? "Checking shift…"
      : shiftError
        ? "Shift unavailable"
        : activeShift
          ? `On shift · ${new Date(activeShift.started_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
          : "No active shift";

  const firstName = me?.name?.split(" ")[0] ?? "Waiter";
  const initials = (me?.name ?? "W")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  return (
    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">
      {/* greeting */}
      <div className="flex items-start justify-between gap-3 pt-4">
        <div className="min-w-0">
          <div className="eyebrow">{isLive() ? "Waiter floor" : "Dinner shift"}</div>
          <h1 className="mt-1 truncate text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
            {timeOfDayGreeting()}, {firstName}
          </h1>
          <p className="mt-1 text-sm text-ink-500">Assigned tables, live orders, and guest requests.</p>
        </div>
        <Link
          to="/waiter/profile"
          aria-label="Open profile"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink-900 text-xs font-extrabold text-white"
        >
          {initials}
        </Link>
      </div>

      {/* shift summary */}
      <div className="gradient-ink relative mt-4 overflow-hidden rounded-3xl p-5 text-white">
        <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-brand-500/25 blur-2xl" aria-hidden />
        <div className="relative">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to="/waiter/shifts"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.12em] text-white transition hover:bg-white/25"
            >
              <Clock className="h-3 w-3" /> {shiftBadge}
            </Link>
            <Link to="/waiter/requests" className="text-[11px] font-semibold text-white/80 underline-offset-2 hover:underline">
              {myRequests.length} open request{myRequests.length === 1 ? "" : "s"}
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <HeroStat value={myTables.length} label="Your tables" />
            <HeroStat value={attention} label="Need attention" />
            <HeroStat value={readyOrders > 0 ? readyOrders : calls.length} label={readyOrders > 0 ? "Ready to serve" : "Open calls"} />
          </div>
        </div>
      </div>

      {/* quick actions */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        <button
          onClick={() => nav("/waiter/tables")}
          className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-white px-2 py-3 text-[11px] font-bold text-ink-800 shadow-card transition active:scale-[0.98]"
        >
          <Utensils className="h-4 w-4 text-brand-700" />
          My tables
        </button>
        <button
          onClick={() => nav("/waiter/requests")}
          className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-white px-2 py-3 text-[11px] font-bold text-ink-800 shadow-card transition active:scale-[0.98]"
        >
          <BellRing className="h-4 w-4 text-amber-600" />
          Requests{myRequests.length > 0 ? ` (${myRequests.length})` : ""}
        </button>
        <button
          onClick={() => nav("/waiter/shifts")}
          className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-white px-2 py-3 text-[11px] font-bold text-ink-800 shadow-card transition active:scale-[0.98]"
        >
          <Clock className="h-4 w-4 text-ink-600" />
          Shifts
        </button>
      </div>

      {/* needs attention */}
      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-base font-extrabold">Needs your attention</h2>
        {myRequests.length > 0 && <span className="chip-amber">{myRequests.length} open</span>}
      </div>
      <div className="mt-3 flex flex-col gap-2.5">
        {myRequests.slice(0, 3).map((r) => (
          <button
            key={r.id}
            onClick={() => nav(`/waiter/tables/${r.tableId}`)}
            className="flex items-center gap-3 rounded-2xl border border-amber-100 bg-amber-50/70 p-3.5 text-left transition active:scale-[0.99]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-amber-600 shadow-card">
              <BellRing className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold">{r.message}</span>
              <span className="block text-[11px] text-ink-500">
                {r.tableLabel ?? requestTableLabel(r.tableId, s.tables)} · {timeAgo(r.at)} · {r.type === "BILL" ? "Bill request" : "Waiter call"}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-amber-600" />
          </button>
        ))}
        {myRequests.length === 0 && (
          <div className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">
            All caught up — no open requests at your tables.
          </div>
        )}
      </div>

      {/* tables */}
      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-base font-extrabold">Your tables</h2>
        <button onClick={() => nav("/waiter/tables")} className="text-xs font-bold text-brand-700">
          See all
        </button>
      </div>
      <div className="mt-3 flex flex-col gap-2.5 pb-6">
        {myTables.map((t) => {
          const tableOrders = s.ordersForTable(t.id);
          const readyCount = tableOrders.filter((o) => o.status === "READY").length;
          const reqCount = myRequests.filter((r) => r.tableId === t.id).length;
          const occupancy = t.guests != null ? `${t.guests}/${t.seats} guests` : t.sessionId ? `Guest count not set · ${t.seats} seats` : `${t.seats} seats`;
          return (
            <button
              key={t.id}
              onClick={() => nav(`/waiter/tables/${t.id}`)}
              className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-left shadow-card transition active:scale-[0.99]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream-100 text-sm font-extrabold">
                {t.label ?? t.id}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold">
                  {occupancy} · {t.status === "FREE" ? "Ready" : waiterOrderLabel(tableOrders.map((o) => o.status))}
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span className={STATUS_CHIP_CLASS[t.status]}>
                    {needsAttention(t) && t.status === "OCCUPIED" ? "Needs attention" : waiterLabel(t.status)}
                  </span>
                  {readyCount > 0 && <span className="chip-green">{readyCount} ready</span>}
                  {reqCount > 0 && <span className="chip-amber">{reqCount} req</span>}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" />
            </button>
          );
        })}
        {myTables.length === 0 && (
          <div className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">
            No tables assigned yet. Ask your manager to assign tables from the floor map.
          </div>
        )}
      </div>
      <div className="mt-6 flex items-center justify-center gap-1.5 pb-1 text-[11px] text-ink-400">
        <span>Powered by</span>
        <img
          src="/images/eatinsite-logo.webp"
          alt="eatinsite"
          className="h-4 w-auto object-contain mix-blend-multiply opacity-80"
        />
      </div>
    </MobileShell>
  );
}

function HeroStat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <div className="num text-[26px] leading-none">{value}</div>
      <div className="mt-1 text-[10px] font-semibold text-white/65">{label}</div>
    </div>
  );
}

function waiterLabel(status: string) {
  const label: Record<string, string> = {
    OCCUPIED: "Occupied",
    PAYMENT_PENDING: "Bill requested",
    NEEDS_CLEANING: "Needs cleaning",
    BROWSING: "Browsing",
    FREE: "Ready",
    RESERVED: "Reserved",
    OUT_OF_SERVICE: "Out of service",
  };
  return label[status] ?? "Status unavailable";
}
