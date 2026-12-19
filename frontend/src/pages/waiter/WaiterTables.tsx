import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { MobileShell, MobileBackLink, WaiterBottomNav } from "@/layouts/MobileShell";
import { StatusChip } from "@/components/common/ui";
import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";

export default function WaiterTables() {
  const s = useStore();
  const nav = useNavigate();
  const myTables = s.tables.filter((t) => t.waiterId === currentStaffId());
  const others = s.tables.filter((t) => t.waiterId !== currentStaffId() && t.status !== "FREE");

  return (
    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">
      <MobileBackLink to="/waiter/home" label="Home" />
      <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">My tables</h1>
      <p className="mt-1 text-sm text-ink-500">{myTables.length} tables assigned to you this shift.</p>

      <div className="mt-4 flex flex-col gap-2.5">
        {myTables.map((t) => (
          <button
            key={t.id}
            onClick={() => nav(`/waiter/tables/${t.id}`)}
            className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 text-left shadow-card"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream-100 text-sm font-extrabold">
              {t.label ?? t.id}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">{t.guests ? `${t.guests} guests` : `${t.seats} seats`}</span>
              <span className="mt-1 block text-[11px] text-ink-500">{t.seatedAt ? "Currently active" : "Awaiting guests"}</span>
            </span>
            <StatusChip status={t.status} />
            <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" />
          </button>
        ))}
        {myTables.length === 0 && <p className="rounded-2xl bg-white p-4 text-sm text-ink-500">No tables assigned yet.</p>}
      </div>

      <h2 className="mt-7 text-sm font-extrabold uppercase tracking-[0.12em] text-ink-400">Other active tables</h2>
      <div className="mt-3 flex flex-col gap-2 pb-6">
        {others.map((t) => (
          <div key={t.id} className="flex items-center justify-between gap-3 rounded-2xl bg-white/70 p-4 ring-1 ring-line/70">
            <div>
              <div className="text-sm font-bold">{t.label ?? t.id}</div>
              <div className="text-[11px] text-ink-500">{t.waiterId ? s.waiterName(t.waiterId) : "—"}</div>
            </div>
            <StatusChip status={t.status} />
          </div>
        ))}
        {others.length === 0 && <p className="text-sm text-ink-500">No other active tables.</p>}
      </div>
    </MobileShell>
  );
}
