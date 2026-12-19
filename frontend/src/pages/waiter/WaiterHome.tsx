import { useNavigate } from "react-router-dom";

import { ChevronRight, BellRing, Utensils, ClipboardList } from "lucide-react";

import { MobileShell, WaiterBottomNav } from "@/layouts/MobileShell";

import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";

import { timeOfDayGreeting, timeAgo } from "@/utils/format";

import { STATUS_CHIP_CLASS } from "@/utils/format";



export default function WaiterHome() {

  const s = useStore();

  const nav = useNavigate();

  const me = s.users.find((u) => u.id === currentStaffId())!;

  const myTables = s.tables.filter((t) => t.waiterId === me.id);

  const myRequests = s.requests.filter(

    (r) => r.status !== "RESOLVED" && (isLive() || myTables.some((t) => t.id === r.tableId))

  );

  const calls = myRequests.filter((r) => r.type === "WAITER_CALL");

  const attention = myTables.filter((t) => ["PAYMENT_PENDING", "NEEDS_CLEANING"].includes(t.status)).length;



  return (

    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">

      {/* greeting */}

      <div className="flex items-start justify-between gap-3 pt-6">

        <div>

          <div className="eyebrow">{isLive() ? "Live service" : "Dinner shift"}</div>

          <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">

            {timeOfDayGreeting()}, {me.name.split(" ")[0]}

          </h1>

          <p className="mt-1 text-sm text-ink-500">Here are your assigned tables and service tasks.</p>

        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink-900 text-xs font-extrabold text-white">

          {me.name.split(" ").map((p) => p[0]).join("")}

        </div>

      </div>



      {/* shift summary */}

      <div className="gradient-ink relative mt-4 overflow-hidden rounded-3xl p-5 text-white">

        <div className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-brand-500/25 blur-2xl" aria-hidden />

        <div className="relative">

          <div className="flex items-center justify-between">

            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em]">

              On shift

            </span>

            <span className="text-[11px] font-semibold text-white/70">{myRequests.length} open requests</span>

          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">

            <HeroStat value={myTables.length} label="Your tables" />

            <HeroStat value={attention} label="Need attention" />

            <HeroStat value={calls.length} label="New calls" />

          </div>

        </div>

      </div>



      {/* needs attention */}

      <div className="mt-6 flex items-center justify-between">

        <h2 className="text-base font-extrabold">Needs your attention</h2>

        {myRequests.length > 0 && <span className="chip-amber">{myRequests.length} new</span>}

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

              <span className="block text-[11px] text-ink-500">Table {isLive() ? tableDisplay(r.tableId) : r.tableId} · {timeAgo(r.at)}</span>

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

        {myTables.map((t) => (

          <button

            key={t.id}

            onClick={() => nav(`/waiter/tables/${t.id}`)}

            className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-left shadow-card transition active:scale-[0.99]"

          >

            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cream-100 text-sm font-extrabold">

              {t.label ?? t.id}

            </span>

            <span className="min-w-0 flex-1">

              <span className="block text-sm font-bold">

                {t.guests ? `${t.guests} guests` : `${t.seats} seats`} · {orderState(t.id)}

              </span>

              <span className="mt-1.5 block">

                <span className={STATUS_CHIP_CLASS[t.status]}>{waiterLabel(t.status)}</span>

              </span>

            </span>

            <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" />

          </button>

        ))}

        {myTables.length === 0 && (

          <div className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">

            No tables assigned yet. The owner assigns tables from the floor map.

          </div>

        )}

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



function orderState(tableId: string): string {

  const s = useStore.getState();

  const orders = s.ordersForTable(tableId);
  if (s.tableById(tableId)?.status === "FREE") return "Ready for guests";

  if (!orders.length) return "Browsing menu";

  if (orders.some((o) => o.status === "READY")) return "Ready to serve";

  if (orders.some((o) => o.status === "PREPARING" || o.status === "ACCEPTED" || o.status === "NEW")) return "Order preparing";

  return "Served";

}



function waiterLabel(status: string) {

  const label: Record<string, string> = {

    OCCUPIED: "Needs attention",

    PAYMENT_PENDING: "Bill due",

    NEEDS_CLEANING: "Needs cleaning",

    BROWSING: "Browsing",

    FREE: "Ready",

    RESERVED: "Reserved",

    OUT_OF_SERVICE: "Out of service",

  };

  return label[status] ?? status;

}

