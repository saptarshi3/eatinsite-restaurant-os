import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Search, Plus, MapPin, Clock3, ShoppingBag } from "lucide-react";
import { MobileShell } from "@/layouts/MobileShell";
import { VegDot, HUE_BG, EmptyState } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import { rupee, timeOfDayGreeting } from "@/utils/format";

const CATS = ["Popular", "Starters", "Main course", "Breads", "Drinks", "Desserts"];

export default function GuestMenu() {
  const { tableCode = "T08" } = useParams();
  const s = useStore();
  const [cat, setCat] = useState("Popular");
  const [q, setQ] = useState("");

  // QR scan creates a browsing session (never auto-occupies)
  useMemo(() => {
    s.createTableSession(tableCode);
  }, [tableCode]);

  const locked = s.orderingLocked(tableCode);
  const cart = s.cartTotals(tableCode);
  const items = s.menu
    .filter((m) => (cat === "Popular" ? m.popular : m.category === cat))
    .filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <MobileShell
      footer={
        cart.count > 0 ? (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-ink-900 p-3 pl-4 text-white shadow-pop">
            <div className="flex items-center gap-3">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
                <ShoppingBag className="h-4 w-4" />
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-500 px-1 text-[9px] font-extrabold">
                  {cart.count}
                </span>
              </span>
              <div className="leading-tight">
                <div className="text-[11px] font-semibold text-white/60">Your table's cart</div>
                <div className="text-sm font-extrabold">{rupee(Math.round(cart.subtotal))}</div>
              </div>
            </div>
            <Link to={`/guest/t/${tableCode}/cart`} className="btn-primary btn-sm px-4 py-2.5">
              View cart
            </Link>
          </div>
        ) : undefined
      }
    >
      {/* restaurant hero */}
      <div className="gradient-ink -mx-5 rounded-b-[2rem] px-5 pb-6 pt-6 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 font-display text-xl font-semibold">
              G
            </div>
            <div>
              <div className="font-display text-xl font-semibold leading-tight tracking-[-0.01em]">The Garden Table</div>
              <div className="mt-0.5 flex items-center gap-2 text-[11px] text-white/60">
                <MapPin className="h-3 w-3" /> Kolkata · Main branch
              </div>
            </div>
          </div>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-extrabold tracking-[0.1em]">
            TABLE {tableCode.replace("T", "0")}
          </span>
        </div>

        <h1 className="mt-5 font-display text-[28px] font-semibold leading-tight tracking-[-0.01em]">
          {timeOfDayGreeting()} — what sounds good?
        </h1>
        <p className="mt-1 text-xs text-white/60">Order from your table. No app, no sign-up, no waiting.</p>

        <div className="mt-4 flex items-center gap-3 text-[11px] font-semibold text-white/70">
          <span className="inline-flex items-center gap-1.5"><Clock3 className="h-3 w-3" /> Kitchen open</span>
          <span className="h-3 w-px bg-white/20" />
          <span>GST 5% added at checkout</span>
        </div>
      </div>

      <div className="relative -mt-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            className="input border-transparent pl-11 shadow-card"
            placeholder="Search the menu"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search dishes"
          />
        </div>
      </div>

      {locked && (
        <div className="mt-4 rounded-2xl bg-violet-50 p-4 text-sm font-semibold text-violet-800">
          Ordering is paused — a bill was requested and is awaiting payment.
          <Link to={`/guest/t/${tableCode}/bill`} className="ml-1 underline">View bill →</Link>
        </div>
      )}

      {/* categories */}
      <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1">
        {CATS.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            className={`shrink-0 rounded-full px-4 py-2 text-[13px] font-bold transition ${
              cat === c ? "bg-ink-900 text-white" : "border border-line bg-white text-ink-600 hover:bg-cream-50"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mb-2 mt-5 flex items-center justify-between">
        <h2 className="text-lg font-extrabold tracking-[-0.01em]">
          {cat === "Popular" ? "Popular at this table" : cat}
        </h2>
        <span className="text-[11px] font-semibold text-ink-400">{items.length} dishes</span>
      </div>

      <div className="pb-6">
        {items.length === 0 && (
          <EmptyState title="No dishes found" note="Try a different category or search term." />
        )}
        {items.map((m) => (
          <Link
            key={m.id}
            to={`/guest/t/${tableCode}/item/${m.id}`}
            className="flex items-center gap-3.5 border-b border-line/70 py-4 last:border-b-0"
          >
            <div className={`relative flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-2xl ${HUE_BG[m.hue]}`}>
              <span className="font-display text-2xl font-semibold opacity-70">{m.name.slice(0, 1)}</span>
              {m.popular && (
                <span className="absolute -top-1 left-2 rounded-full bg-ink-900 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-white">
                  Popular
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <VegDot diet={m.diet} />
                <span className="truncate text-[15px] font-extrabold">{m.name}</span>
              </div>
              <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-ink-500">{m.description}</p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="text-[15px] font-extrabold">{rupee(m.price)}</span>
                {m.available ? (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                    <Plus className="h-4 w-4" />
                  </span>
                ) : (
                  <span className="chip-red">Sold out</span>
                )}
              </div>
            </div>
          </Link>
        ))}

        <div className="mt-6 flex flex-col items-center gap-2 rounded-2xl bg-cream-50 p-4 text-center">
          <p className="text-xs text-ink-500">Planning ahead? Tables are also available for walk-ins.</p>
          <Link to="/guest/book" className="text-xs font-bold text-brand-700">Book a table for next time →</Link>
        </div>
      </div>
    </MobileShell>
  );
}
