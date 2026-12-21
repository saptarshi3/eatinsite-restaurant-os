import { useState } from "react";
import { BellRing, CheckCircle2, Clock } from "lucide-react";
import { MobileShell, MobileBackLink, WaiterBottomNav } from "@/layouts/MobileShell";
import { useProductStore as useStore, currentStaffId, isLive, useLiveData } from "@/store/useProductStore";
import { requestTableLabel } from "@/utils/operationalMetrics";
import { minAgo } from "@/utils/format";

export default function WaiterRequests() {
  const s = useStore();
  const busy = useLiveData((v) => v.busy);
  const [filter, setFilter] = useState<"OPEN" | "ALL">("OPEN");
  const myTableIds = s.tables.filter((t) => t.waiterId === currentStaffId()).map((t) => t.id);

  const mine = s.requests
    .filter((r) => isLive() || myTableIds.includes(r.tableId))
    .filter((r) => (filter === "OPEN" ? r.status !== "RESOLVED" : true))
    .sort((a, b) => b.at - a.at);

  const openCount = s.requests.filter(
    (r) => (isLive() || myTableIds.includes(r.tableId)) && r.status !== "RESOLVED"
  ).length;

  return (
    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">
      <MobileBackLink to="/waiter/home" label="Home" />
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">Requests</h1>
          <p className="mt-1 text-sm text-ink-500">Guest calls and bill requests assigned to you.</p>
        </div>
        {openCount > 0 && <span className="chip-amber shrink-0">{openCount} open</span>}
      </div>

      <div className="mt-4 flex rounded-full bg-white p-1 ring-1 ring-line">
        {(["OPEN", "ALL"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`flex-1 rounded-full py-2 text-xs font-bold transition ${
              filter === tab ? "bg-ink-900 text-white shadow-card" : "text-ink-500 hover:text-ink-800"
            }`}
          >
            {tab === "OPEN" ? `Open (${openCount})` : "All history"}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-2.5 pb-6">
        {mine.map((r) => {
          const tableText = r.tableLabel ?? requestTableLabel(r.tableId, s.tables);
          const typeLabel = r.type === "BILL" ? "Bill request" : "Waiter call";
          const canAck = r.status === "OPEN" || r.status === "ESCALATED";
          const canResolve = r.status === "ACKNOWLEDGED" || r.status === "ESCALATED";
          return (
            <div
              key={r.id}
              className={`rounded-2xl border p-4 ${
                r.status === "RESOLVED"
                  ? "border-line bg-white/60 opacity-75"
                  : r.status === "ACKNOWLEDGED"
                    ? "border-blue-100 bg-blue-50/70"
                    : r.status === "ESCALATED"
                      ? "border-coral-200 bg-coral-50/70"
                      : "border-amber-100 bg-amber-50/70"
              }`}
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-amber-600 shadow-card">
                  {r.status === "RESOLVED" ? (
                    <CheckCircle2 className="h-4 w-4 text-mint-700" />
                  ) : (
                    <BellRing className="h-4 w-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="break-words text-sm font-bold">{r.message}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-500">
                    <span>{typeLabel}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {minAgo(r.at)}
                    </span>
                    <span>·</span>
                    <span className="font-semibold capitalize">{r.status.toLowerCase()}</span>
                  </div>
                </div>
                <span className="chip shrink-0 bg-white text-ink-700">{tableText}</span>
              </div>
              {r.status !== "RESOLVED" && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {canAck && (
                    <button
                      type="button"
                      disabled={busy > 0}
                      className="btn-outline min-h-[44px] justify-center bg-white text-[13px]"
                      onClick={() => s.acknowledgeRequest(r.id)}
                    >
                      Acknowledge
                    </button>
                  )}
                  <button
                    type="button"
                    className={`${canAck ? "" : "col-span-2"} btn-dark min-h-[44px] justify-center text-[13px]`}
                    disabled={busy > 0 || !canResolve}
                    onClick={() => s.resolveRequest(r.id)}
                  >
                    Resolve
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {mine.length === 0 && (
          <div className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">
            {filter === "OPEN" ? "No open requests right now." : "No requests recorded yet."}
          </div>
        )}
      </div>
    </MobileShell>
  );
}
