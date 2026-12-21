import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Volume2, VolumeX, ChevronDown, ChefHat, ArrowLeft, Clock3 } from "lucide-react";
import { PageHeader, EmptyState } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import { timeAgo } from "@/utils/format";
import type { CustomerOrder, OrderStatus } from "@/types";

const COLUMNS: Array<{
  key: OrderStatus;
  title: string;
  sub: string;
  btn: string;
  btnCls: string;
  dot: string;
  strip: (o: CustomerOrder) => string;
  stripCls: string;
  next: OrderStatus;
}> = [
  {
    key: "NEW",
    title: "New orders",
    sub: "Accept to start cooking",
    btn: "Accept order",
    btnCls: "bg-brand-600 hover:bg-brand-700",
    dot: "bg-brand-600",
    strip: (o) => `Received ${timeAgo(o.receivedAt)}`,
    stripCls: "bg-brand-50 text-brand-700",
    next: "PREPARING",
  },
  {
    key: "PREPARING",
    title: "Preparing",
    sub: "Cooking in progress",
    btn: "Mark ready",
    btnCls: "bg-amber-700 hover:bg-amber-800",
    dot: "bg-amber-500",
    strip: (o) =>
      `Started ${o.startedAt ? timeAgo(o.startedAt) : "just now"} · Est. ${o.estMinutes} min`,
    stripCls: "bg-amber-50 text-amber-800",
    next: "READY",
  },
  {
    key: "READY",
    title: "Ready to serve",
    sub: "Waiting at the pass",
    btn: "Mark served",
    btnCls: "bg-mint-700 hover:bg-[#0f5c3d]",
    dot: "bg-mint-500",
    strip: (o) => `Ready ${o.readyAt ? timeAgo(o.readyAt) : "just now"}`,
    stripCls: "bg-mint-50 text-mint-700",
    next: "SERVED",
  },
];

function beep() {
  try {
    const Ctx = window.AudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    /* audio unavailable */
  }
}

export default function KitchenOrders() {
  const s = useStore();
  const [filter, setFilter] = useState<"all" | string>("all");
  const [sound, setSoundLocal] = useState(s.soundOn);
  const prevNew = useRef(s.kitchenCounts().newCount);

  useEffect(() => {
    const n = s.kitchenCounts().newCount;
    if (n > prevNew.current && s.soundOn) beep();
    prevNew.current = n;
  });

  const orders = s.orders
    .filter((o) => o.status !== "SERVED")
    .filter((o) => filter === "all" || o.tableId === filter)
    .sort((a, b) => a.receivedAt - b.receivedAt);
  const counts = s.kitchenCounts();
  const tableOptions = Array.from(new Set(s.orders.map((o) => o.tableId)));
  const activeTotal = counts.newCount + counts.preparing + counts.ready;

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-900 text-white">
              <ChefHat className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </div>
            <div className="leading-tight">
              <div className="text-[15px] font-semibold tracking-[-0.01em] text-ink-900">
                Kitchen display
              </div>
              <div className="text-xs text-ink-500">The Garden Table</div>
            </div>
            <img
              src="/images/eatinsite-logo.webp"
              alt="eatinsite"
              className="ml-2 hidden h-5 w-auto shrink-0 border-l border-line pl-3 object-contain mix-blend-multiply sm:block"
            />
          </div>
          <div className="flex items-center gap-2">
            <Link to="/owner/dashboard" className="btn-ghost btn-sm hidden sm:inline-flex">
              <ArrowLeft className="h-3.5 w-3.5" /> Owner overview
            </Link>
            {import.meta.env.DEV && (
              <Link to="/demo" className="btn-outline btn-sm">
                Switch role
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-4 py-5 md:px-6 lg:px-8">
        <PageHeader
          title="Kitchen orders"
          subtitle="Live KOT queue across cooking and pass stations."
          action={
            <>
              <button
                type="button"
                className={sound ? "btn-outline border-brand-200 bg-brand-50/60 text-brand-700 hover:bg-brand-50" : "btn-outline"}
                onClick={() => {
                  setSoundLocal(!sound);
                  s.toggleSound();
                }}
                aria-pressed={sound}
              >
                {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                Sound {sound ? "on" : "off"}
              </button>
              <div className="relative">
                <select
                  className="input w-auto appearance-none py-2 pr-9"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  aria-label="Filter by table"
                >
                  <option value="all">All tables</option>
                  {tableOptions.map((t) => (
                    <option key={t} value={t}>
                      Table {t}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              </div>
            </>
          }
        />

        {/* KDS counters */}
        <div className="mt-5 grid grid-cols-3 gap-3 lg:max-w-xl">
          <Counter value={counts.newCount} label="New" dot="bg-brand-600" />
          <Counter value={counts.preparing} label="Preparing" dot="bg-amber-500" />
          <Counter value={counts.ready} label="Ready" dot="bg-mint-500" />
        </div>

        {orders.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              icon={<Clock3 className="h-5 w-5" />}
              title="The queue is clear"
              note="New guest orders appear here automatically."
            />
          </div>
        ) : (
          <div className="mt-5 grid items-start gap-4 lg:grid-cols-3">
            {COLUMNS.map((col) => {
              const colOrders = orders.filter((o) => o.status === col.key);
              return (
                <section key={col.key} className="card overflow-hidden">
                  <div className="flex items-center justify-between gap-3 border-b border-line bg-white px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${col.dot}`} />
                      <div>
                        <h2 className="text-sm font-semibold text-ink-900">{col.title}</h2>
                        <p className="text-xs text-ink-500">{col.sub}</p>
                      </div>
                    </div>
                    <span className="rounded-md bg-cream-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-ink-700">
                      {colOrders.length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 bg-surface p-3">
                    {colOrders.map((o) => (
                      <article
                        key={o.id}
                        className="overflow-hidden rounded-xl border border-line bg-white"
                      >
                        <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-semibold tabular-nums tracking-[-0.02em] text-ink-900">
                              {o.tableId}
                            </span>
                            <span className="text-xs font-medium tabular-nums text-ink-500">
                              #{o.id}
                            </span>
                          </div>
                          <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${col.stripCls}`}>
                            <Clock3 className="h-3 w-3" />
                            {timeAgo(o.receivedAt)}
                          </span>
                        </div>

                        <div className="px-3.5 pt-2 text-xs text-ink-500">
                          {o.waiterName} · Batch {o.batch}
                        </div>

                        <div className="divide-y divide-line/80 px-3.5 py-1.5">
                          {o.items.map((i) => (
                            <div key={i.id} className="py-2 text-[14px]">
                              <div className="flex items-baseline gap-2">
                                <span className="min-w-[26px] shrink-0 font-semibold tabular-nums text-ink-900">
                                  {i.qty}×
                                </span>
                                <span className="font-medium text-ink-900">{i.name}</span>
                              </div>
                              {i.note && (
                                <div className="ml-[34px] mt-1 rounded-md border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800">
                                  {i.note}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-line bg-cream-50/60 p-3">
                          <div className="mb-2 text-xs tabular-nums text-ink-500">
                            {col.strip(o)}
                          </div>
                          <button
                            type="button"
                            className={`w-full rounded-lg py-2 text-sm font-medium text-white transition-colors ${col.btnCls}`}
                            onClick={() => s.setOrderStatus(o.id, col.next)}
                          >
                            {col.btn}
                          </button>
                        </div>
                      </article>
                    ))}
                    {colOrders.length === 0 && (
                      <div className="rounded-lg border border-dashed border-line bg-white/60 px-4 py-8 text-center text-xs font-medium text-ink-400">
                        Nothing here right now
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        <p className="mt-5 text-xs tabular-nums text-ink-500">
          {activeTotal} active {activeTotal === 1 ? "ticket" : "tickets"} · Orders update automatically.
        </p>
      </main>
    </div>
  );
}

function Counter({ value, label, dot }: { value: number; label: string; dot: string }) {
  return (
    <div className="card flex items-center justify-between gap-3 px-4 py-3">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
        <span className="text-xs font-medium text-ink-600">{label}</span>
      </div>
      <span className="num text-2xl leading-none text-ink-900">{value}</span>
    </div>
  );
}
