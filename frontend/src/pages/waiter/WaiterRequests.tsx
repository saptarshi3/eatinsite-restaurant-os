import { BellRing } from "lucide-react";

import { MobileShell, MobileBackLink, WaiterBottomNav } from "@/layouts/MobileShell";

import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";

import { minAgo } from "@/utils/format";



export default function WaiterRequests() {

  const s = useStore();

  const myTableIds = s.tables.filter((t) => t.waiterId === currentStaffId()).map((t) => t.id);

  const mine = s.requests

    .filter((r) => isLive() || myTableIds.includes(r.tableId))

    .sort((a, b) => b.at - a.at);



  return (

    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">

      <MobileBackLink to="/waiter/home" label="Home" />

      <h1 className="text-[26px] font-extrabold tracking-[-0.02em]">Requests</h1>

      <p className="mt-1 text-sm text-ink-500">Guest calls and service requests from your tables.</p>



      <div className="mt-4 flex flex-col gap-2.5 pb-6">

        {mine.map((r) => (

          <div

            key={r.id}

            className={`rounded-2xl border p-4 ${

              r.status === "RESOLVED"

                ? "border-line bg-white/50 opacity-60"

                : r.status === "ACKNOWLEDGED"

                  ? "border-blue-100 bg-blue-50/70"

                  : "border-amber-100 bg-amber-50/70"

            }`}

          >

            <div className="flex items-start gap-3">

              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-amber-600 shadow-card">

                <BellRing className="h-4 w-4" />

              </span>

              <div className="min-w-0 flex-1">

                <div className="text-sm font-bold">{r.message}</div>

                <div className="mt-0.5 text-[11px] text-ink-500">

                  Table {isLive() ? tableDisplay(r.tableId) : r.tableId} · {minAgo(r.at)} · {r.status.toLowerCase()}

                </div>

              </div>

              <span className="chip bg-white text-ink-700">T{r.tableId.replace("T", "")}</span>

            </div>

            {r.status !== "RESOLVED" && (

              <div className="mt-3 grid grid-cols-2 gap-2">

                {["OPEN", "ESCALATED"].includes(r.status) && (

                  <button className="btn-outline btn-sm justify-center bg-white" onClick={() => s.acknowledgeRequest(r.id)}>

                    Acknowledge

                  </button>

                )}

                <button

                  className={`${r.status === "OPEN" ? "" : "col-span-2"} btn-dark btn-sm justify-center`}

                  disabled={r.status === "OPEN"} onClick={() => s.resolveRequest(r.id)}

                >

                  Resolve

                </button>

              </div>

            )}

          </div>

        ))}

        {mine.length === 0 && (

          <div className="rounded-2xl bg-white p-4 text-sm text-ink-500 ring-1 ring-line/70">

            No requests at your tables right now.

          </div>

        )}

      </div>

    </MobileShell>

  );

}

