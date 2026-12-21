import { useNavigate } from "react-router-dom";
import { ChevronRight, CalendarClock } from "lucide-react";
import { MobileShell, MobileBackLink, WaiterBottomNav } from "@/layouts/MobileShell";
import { StatusChip } from "@/components/common/ui";
import { useProductStore as useStore, currentStaffId } from "@/store/useProductStore";
import { waiterOrderLabel } from "@/utils/operationalMetrics";
import { minAgo } from "@/utils/format";

export default function WaiterTables() {
  const s = useStore();
  const nav = useNavigate();
  const myTables = s.tables.filter((t) => t.waiterId === currentStaffId());

  return (
    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">
      <MobileBackLink to="/waiter/home" label="Home" />
      <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">My tables</h1>
      <p className="mt-1 text-sm text-ink-500">
        {myTables.length} {myTables.length === 1 ? "table" : "tables"} assigned to you.
      </p>

      <div className="mt-4 flex flex-col gap-2.5 pb-6">
        {myTables.map((t) => {
          const tableOrders = s.ordersForTable(t.id);
          const readyCount = tableOrders.filter((o) => o.status === "READY").length;
          const openReqs = s.requestsForTable(t.id).filter((r) => r.status !== "RESOLVED").length;
          const occupancy =
            t.guests != null
              ? `${t.guests}/${t.seats} guests`
              : t.sessionId
                ? `Guest count unrecorded · ${t.seats} seats`
                : `${t.seats} seats`;
          return (
            <button
              key={t.id}
              onClick={() => nav(`/waiter/tables/${t.id}`)}
              className="flex flex-col gap-2 rounded-2xl border border-line bg-white p-4 text-left shadow-card transition active:scale-[0.99]"
            >
              <div className="flex w-full items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream-100 text-sm font-extrabold">
                  {t.label ?? t.id}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">
                    {occupancy}
                    {t.section ? ` · ${t.section}` : ""}
                  </span>
                  <span className="mt-0.5 block truncate text-[11px] text-ink-500">
                    {t.sessionId
                      ? `${waiterOrderLabel(tableOrders.map((o) => o.status))}${t.seatedAt ? ` · seated ${minAgo(t.seatedAt)}` : ""}`
                      : "Awaiting guests"}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusChip status={t.status} />
                {readyCount > 0 && <span className="chip-green">{readyCount} ready to serve</span>}
                {openReqs > 0 && <span className="chip-amber">{openReqs} open request{openReqs === 1 ? "" : "s"}</span>}
                {t.nextReservationAt && (
                  <span className="chip-blue inline-flex items-center gap-1">
                    <CalendarClock className="h-3 w-3" />
                    Res {new Date(t.nextReservationAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    {t.nextReservationPartySize ? ` · ${t.nextReservationPartySize}p` : ""}
                  </span>
                )}
              </div>
            </button>
          );
        })}
        {myTables.length === 0 && (
          <div className="rounded-2xl border border-line bg-white p-5 text-sm text-ink-500">
            No tables are currently assigned to you. Ask your manager to assign tables from the floor map.
          </div>
        )}
      </div>
    </MobileShell>
  );
}
