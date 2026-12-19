import { Link, useOutletContext, useParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Clock3,
  ConciergeBell,
  ReceiptText,
  Users,
} from "lucide-react";
import type { QrSession } from "../types";
import { qrPath } from "../lib/session";
import { money, summarizeOrderItems } from "../lib/pricing";
import { useQrData } from "../lib/useQrData";
import { useQrStore } from "../state/qrStore";
import OrderTimeline from "../components/OrderTimeline";
import { DemoNote, EmptyState, buttonClass } from "../components/ui";

export default function OrderConfirmedPage() {
  const session = useOutletContext<QrSession>();
  const { orderId = "" } = useParams();
  const { orders, createServiceRequest } = useQrData(session);
  const order = orders.find((o) => String(o.id) === orderId);
  const notify = useQrStore((s) => s.notify);

  if (!order) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-16 sm:px-6">
        <EmptyState
          icon={<ReceiptText className="h-6 w-6" />}
          title="We can't find that order"
          body="It may belong to another table, or this browser's demo data has been reset."
          action={
            <Link to={qrPath(session, "menu")} className={buttonClass("primary")}>
              Back to the menu
            </Link>
          }
        />
      </div>
    );
  }

  const totals = summarizeOrderItems(order.items);
  const received = new Date(order.receivedAt).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  const callWaiter = () => {
    if (session.demo) {
      notify("Demo mode — waiter call is simulated locally.", "default");
      return;
    }
    createServiceRequest("WAITER_CALL", "Guest called from order confirmation");
    notify(`${session.waiterName} has been asked to come to your table.`, "success");
  };

  return (
    <div className="mx-auto max-w-[920px] px-4 pb-16 pt-8 sm:px-6 lg:px-8 lg:pt-12">
      <div className="qt-rise flex flex-col items-center text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-qt-success/35 bg-qt-success/[0.08] text-qt-success">
          <Check className="h-6 w-6" aria-hidden />
        </div>
        <div className="mt-4 text-[9.5px] font-bold uppercase tracking-[0.2em] text-qt-muted">
          Order #{order.id} · {received}
        </div>
        <h1 className="qt-display mt-3 max-w-xl text-[46px] leading-[0.94] text-qt-ink sm:text-[60px]">
          In the kitchen's <span className="qt-italic text-qt-accent">hands.</span>
        </h1>
        <p className="mt-4 max-w-md text-[12.5px] leading-relaxed text-qt-muted">
          Your order is on the pass at {session.tableToken}. Follow it from received to served — the
          kitchen updates it as each plate moves.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-y border-qt-line py-3 text-[10.5px] text-qt-muted">
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-qt-accent" aria-hidden />
            {session.tableToken} · {session.waiterName}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock3 className="h-3.5 w-3.5 text-qt-accent" aria-hidden />
            Estimated {order.estMinutes}–{order.estMinutes + 5} min
          </span>
          <span className="qt-money inline-flex items-center gap-1.5">
            <ReceiptText className="h-3.5 w-3.5 text-qt-accent" aria-hidden />
            {money(totals.total)} incl. GST
          </span>
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-[1.05fr_0.95fr]">
        <div className="border border-qt-line bg-qt-surface p-5">
          <div className="flex items-center justify-between border-b border-qt-line pb-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-qt-ink">
              Progress
            </span>
            <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.12em] text-qt-success">
              <span className="h-1.5 w-1.5 rounded-full bg-qt-success" aria-hidden />
              Live
            </span>
          </div>
          <div className="mt-4">
            <OrderTimeline order={order} compact />
          </div>
        </div>

        <div className="border border-qt-line bg-qt-surface p-5">
          <div className="flex items-center justify-between border-b border-qt-line pb-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-qt-ink">
              Sent to the kitchen
            </span>
            <span className="qt-money text-[10px] text-qt-muted">{totals.count} items</span>
          </div>
          <div className="mt-2">
            {order.items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-3 border-b border-qt-line py-2.5 last:border-0">
                <div className="min-w-0">
                  <div className="text-[11.5px] text-qt-ink">
                    <span className="qt-money mr-1.5 text-qt-muted">{item.qty}×</span>
                    {item.name}
                  </div>
                  {(item.addOnLabels.length > 0 || item.spice || item.note) && (
                    <div className="mt-0.5 text-[9.5px] leading-relaxed text-qt-muted">
                      {[item.spice, item.addOnLabels.join(" · "), item.note].filter(Boolean).join(" · ")}
                    </div>
                  )}
                </div>
                <span className="qt-money shrink-0 text-[10.5px] text-qt-muted">
                  {money((item.unitPrice + (item.addOnTotal ?? 0)) * item.qty)}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between border-t border-qt-line pt-2.5 text-[12px] font-semibold text-qt-ink">
            <span>Total incl. 5% GST</span>
            <span className="qt-money">{money(totals.total)}</span>
          </div>
        </div>
      </div>

      <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link to={qrPath(session, `order/${order.id}`)} className={buttonClass("primary", { className: "w-full sm:w-auto px-7" })}>
          Track this order
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
        <Link to={qrPath(session, "menu")} className={buttonClass("outline", { className: "w-full sm:w-auto" })}>
          Back to the menu
        </Link>
        <button type="button" onClick={callWaiter} className={buttonClass("ghost", { className: "w-full sm:w-auto" })}>
          <ConciergeBell className="h-3.5 w-3.5" />
          Call a waiter
        </button>
      </div>

      <p className="mt-5 text-center text-[9.5px] leading-relaxed text-qt-muted">
        Nothing has been charged. The table settles the bill at the end of the meal.
      </p>
      <DemoNote compact className="mx-auto mt-4 max-w-lg">
        The kitchen screen in this demo shares the same local data. Change an order's status there to watch
        this progress update.
      </DemoNote>
    </div>
  );
}
