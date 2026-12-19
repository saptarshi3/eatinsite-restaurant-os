import { Link, useParams } from "react-router-dom";
import { Check, BellRing, ReceiptText, ChefHat, UtensilsCrossed } from "lucide-react";
import { MobileShell, MobileBackLink } from "@/layouts/MobileShell";
import { EmptyState } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import { rupee } from "@/utils/format";
import type { OrderStatus } from "@/types";
import { GameInvite } from "@/features/table-games/components/GameInvite";

const STEPS: Array<{ key: OrderStatus; title: string; sub: string; icon: React.ReactNode }> = [
  { key: "NEW", title: "Order received", sub: "We've sent your order to the kitchen", icon: <ReceiptText className="h-4 w-4" /> },
  { key: "PREPARING", title: "Being prepared", sub: "The kitchen is preparing your food", icon: <ChefHat className="h-4 w-4" /> },
  { key: "READY", title: "Ready to serve", sub: "We'll let you know when it's ready", icon: <BellRing className="h-4 w-4" /> },
  { key: "SERVED", title: "Served", sub: "Enjoy your meal!", icon: <UtensilsCrossed className="h-4 w-4" /> },
];
const RANK: Record<OrderStatus, number> = { NEW: 1, ACCEPTED: 1, PREPARING: 2, READY: 3, SERVED: 4, CANCELLED: 0 };

export default function GuestOrders() {
  const { tableCode = "T08" } = useParams();
  const s = useStore();
  const orders = s.ordersForTable(tableCode);
  const latest = orders[0];
  const locked = s.orderingLocked(tableCode);

  if (!latest) {
    return (
      <MobileShell>
        <MobileBackLink to={`/guest/t/${tableCode}`} label="Menu" />
        <EmptyState title="No orders yet" note="Your order confirmations and live status appear here." />
        <Link to={`/guest/t/${tableCode}`} className="btn-primary mt-6 w-full">Browse the menu</Link>
      </MobileShell>
    );
  }

  const rank = RANK[latest.status];
  const pendingBill = s.billForTable(tableCode)?.status === "PENDING";

  return (
    <MobileShell tone="cream">
      <MobileBackLink to={`/guest/t/${tableCode}`} label="Menu" />

      <div className="mt-1 flex items-center gap-3.5">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-mint-100 text-mint-700">
          <Check className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em]">
            {rank >= 3 ? (rank === 4 ? "Served!" : "Ready to serve!") : "Order received!"}
          </h1>
          <p className="text-sm text-ink-500">Order #{latest.id} · Table {tableCode.replace("T", "0")}</p>
        </div>
      </div>

      <div className="gradient-warm mt-5 flex items-center justify-between gap-4 rounded-3xl p-5 text-white">
        <div>
          <div className="text-[11px] font-semibold text-white/75">Estimated ready in</div>
          <div className="num mt-1 text-[30px] leading-none">{latest.estMinutes}–{latest.estMinutes + 4} min</div>
        </div>
        <div className="max-w-[130px] text-xs font-medium leading-snug text-white/85">
          We'll update you as the kitchen works.
        </div>
      </div>

      {/* progress */}
      <h2 className="mt-6 text-base font-extrabold">Order progress</h2>
      <div className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-line/70">
        {STEPS.map((st, idx) => {
          const done = RANK[st.key] <= rank;
          const isLast = idx === STEPS.length - 1;
          return (
            <div key={st.key} className="flex gap-3.5">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition ${
                    done ? "bg-ink-900 text-white" : "bg-cream-100 text-ink-400"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : st.icon}
                </div>
                {!isLast && <div className={`w-0.5 flex-1 ${done ? "bg-ink-300" : "bg-cream-200"}`} style={{ minHeight: 28 }} />}
              </div>
              <div className={isLast ? "pb-1" : "pb-5"}>
                <div className={`text-sm font-bold ${done ? "" : "text-ink-400"}`}>{st.title}</div>
                <div className="text-[11px] text-ink-500">{st.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* optional table games, only after a confirmed order */}
      <GameInvite tableCode={tableCode} orderId={latest.id} />

      {/* items */}
      <div className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-line/70">
        {latest.items.map((i) => (
          <div key={i.id} className="flex justify-between gap-3 py-1.5 text-sm">
            <span className="min-w-0 truncate"><span className="font-bold">{i.qty}×</span> {i.name}</span>
            <span className="shrink-0 font-semibold">{rupee(i.unitPrice * i.qty)}</span>
          </div>
        ))}
      </div>

      {/* actions */}
      <div className="mt-4 flex flex-col gap-2.5 pb-6">
        <button
          className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-line/70 transition active:scale-[0.99]"
          onClick={() => s.createServiceRequest(tableCode, "WAITER_CALL", "Guest called for help")}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <BellRing className="h-4 w-4" />
          </span>
          <span className="text-sm font-bold">Call a waiter</span>
        </button>
        <button
          className="flex items-center gap-3 rounded-2xl bg-white p-4 text-left ring-1 ring-line/70 transition disabled:opacity-60"
          onClick={() => s.requestTableBill(tableCode)}
          disabled={pendingBill || locked}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-violet-50 text-violet-600">
            <ReceiptText className="h-4 w-4" />
          </span>
          <span className="text-sm font-bold">
            {pendingBill ? "Bill requested — awaiting payment" : "Request my bill"}
          </span>
        </button>
        <p className="text-center text-[10px] text-ink-400">
          Once you request the bill, new orders are paused until payment.
        </p>
        <Link to={`/guest/t/${tableCode}/bill`} className="btn-primary w-full py-3.5 text-[15px]">
          View bill & pay
        </Link>
        <p className="text-center text-[10px] text-ink-400">UPI · Card · Pay at counter</p>
      </div>
    </MobileShell>
  );
}
