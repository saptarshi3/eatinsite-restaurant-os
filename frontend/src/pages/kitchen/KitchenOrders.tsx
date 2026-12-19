import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Volume2, VolumeX, ChevronDown, ChefHat, ArrowLeft, Flame, BellRing, Clock3, Check } from "lucide-react";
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
  accent: string;
  strip: (o: CustomerOrder) => string;
  stripCls: string;
  next: OrderStatus;
  icon: React.ReactNode;
}> = [
  {
    key: "NEW",
    title: "New orders",
    sub: "Accept to start cooking",
    btn: "Accept order",
    btnCls: "bg-blue-600 hover:bg-blue-700",
    accent: "bg-blue-500",
    strip: (o) => `Received ${timeAgo(o.receivedAt)}`,
    stripCls: "bg-blue-50 text-blue-700",
    next: "PREPARING",
    icon: <BellRing className="h-4 w-4" />,
  },
  {
    key: "PREPARING",
    title: "Preparing",
    sub: "Cooking in progress",
    btn: "Mark ready",
    btnCls: "bg-brand-600 hover:bg-brand-700",
    accent: "bg-brand-500",
    strip: (o) => `Started ${o.startedAt ? timeAgo(o.startedAt) : "just now"} · Est. ${o.estMinutes} min`,
    stripCls: "bg-amber-50 text-amber-700",
    next: "READY",
    icon: <Flame className="h-4 w-4" />,
  },
  {
    key: "READY",
    title: "Ready to serve",
    sub: "Waiting for the waiter",
    btn: "Mark served",
    btnCls: "bg-mint-700 hover:bg-mint-500",
    accent: "bg-mint-500",
    strip: (o) => `Ready ${o.readyAt ? timeAgo(o.readyAt) : "just now"}`,
    stripCls: "bg-mint-50 text-mint-700",
    next: "SERVED",
    icon: <Check className="h-4 w-4" />,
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

  // sound on new orders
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
      <header className="sticky top-0 z-30 border-b border-line/70 bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 md:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="gradient-ink flex h-10 w-10 items-center justify-center rounded-2xl text-white">
              <ChefHat className="h-[18px] w-[18px]" />
            </div>
            <div className="leading-tight">
              <div className="text-[15px] font-extrabold tracking-[-0.01em]">Kitchen display</div>
              <div className="text-[9px] font-extrabold uppercase tracking-[0.18em] text-ink-400">The Garden Table</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/owner/dashboard" className="btn-ghost btn-sm hidden sm:inline-flex">
              <ArrowLeft className="h-3.5 w-3.5" /> Owner overview
            </Link>
            <Link to="/demo" className="btn-outline btn-sm">Switch role</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] px-4 py-6 md:px-6 lg:px-8">
        <PageHeader
          eyebrow="Live queue"
          title="Kitchen orders"
          subtitle="Know what to cook next and what is ready to serve."
          action={
            <>
              <button
                className="btn-outline"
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
                  className="input w-auto appearance-none py-2.5 pr-10"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                  aria-label="Filter by table"
                >
                  <option value="all">All tables</option>
                  {tableOptions.map((t) => (
                    <option key={t} value={t}>Table {t}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              </div>
            </>
          }
        />

        {/* counters */}
        <div className="mt-6 grid gap-3 sm:grid-cols-3 lg:max-w-3xl">
          <Counter value={counts.newCount} label="New orders" dot="bg-blue-500" />
          <Counter value={counts.preparing} label="Being prepared" dot="bg-brand-500" />
          <Counter value={counts.ready} label="Ready to serve" dot="bg-mint-500" />
        </div>

        {orders.length === 0 ? (
          <div className="mt-6">
            <EmptyState icon={<Clock3 className="h-5 w-5" />} title="The queue is clear" note="New guest orders appear here automatically." />
          </div>
        ) : (
          <div className="mt-6 grid gap-5 lg:grid-cols-3">
            {COLUMNS.map((col) => {
              const colOrders = orders.filter((o) => o.status === col.key);
              return (
                <section key={col.key} className="card overflow-hidden">
                  <div className="flex items-center justify-between gap-3 border-b border-line/70 px-5 py-4">
                    <div className="flex items-center gap-2.5">
                      <span className={`flex h-7 w-7 items-center justify-center rounded-xl text-white ${col.accent}`}>
                        {col.icon}
                      </span>
                      <div>
                        <h2 className="text-sm font-extrabold">{col.title}</h2>
                        <p className="text-[11px] text-ink-500">{col.sub}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-cream-100 px-2.5 py-1 text-[11px] font-extrabold text-ink-600">
                      {colOrders.length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 bg-cream-50/60 p-4">
                    {colOrders.map((o) => (
                      <article key={o.id} className="rounded-2xl border border-line/80 bg-white p-4 shadow-card">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="num text-lg leading-none">#{o.id}</div>
                            <div className="mt-1 text-[11px] font-semibold text-ink-500">
                              Table {o.tableId} · {o.waiterName}
                            </div>
                          </div>
                          <span className="rounded-xl bg-cream-100 px-2.5 py-1 text-[11px] font-extrabold">{o.tableId}</span>
                        </div>

                        <div className="mt-3 divide-y divide-line/60">
                          {o.items.map((i) => (
                            <div key={i.id} className="py-1.5 text-sm">
                              <div className="flex justify-between gap-2">
                                <span className="min-w-0"><span className="font-bold">{i.qty}×</span> {i.name}</span>
                              </div>
                              {i.note && <div className="text-[11px] italic text-amber-700">“{i.note}”</div>}
                            </div>
                          ))}
                        </div>

                        <div className={`mt-3 rounded-xl px-3 py-2 text-[11px] font-bold ${col.stripCls}`}>{col.strip(o)}</div>
                        <button
                          className={`mt-3 w-full rounded-full py-2.5 text-sm font-bold text-white transition ${col.btnCls}`}
                          onClick={() => s.setOrderStatus(o.id, col.next)}
                        >
                          {col.btn}
                        </button>
                      </article>
                    ))}
                    {colOrders.length === 0 && (
                      <div className="rounded-2xl border border-dashed border-line p-6 text-center text-xs font-semibold text-ink-400">
                        Nothing here right now
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        <p className="mt-6 text-xs text-ink-500">
          {activeTotal} active tickets · Orders update automatically. Mark an item out of stock so guests cannot order it.
        </p>
      </main>
    </div>
  );
}

function Counter({ value, label, dot }: { value: number; label: string; dot: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`h-9 w-1.5 rounded-full ${dot}`} />
      <div>
        <div className="num text-2xl leading-none">{value}</div>
        <div className="mt-1 text-[11px] font-semibold text-ink-500">{label}</div>
      </div>
    </div>
  );
}
