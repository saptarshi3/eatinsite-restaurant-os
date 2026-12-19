import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Clock3,
  ConciergeBell,
  ReceiptText,
  UtensilsCrossed,
} from "lucide-react";
import type { QrSession } from "../types";
import { qrPath, formatTableLabel } from "../lib/session";
import { useQrStore } from "../state/qrStore";
import { useQrData } from "../lib/useQrData";
import { money, summarizeOrderItems } from "../lib/pricing";
import { ORDER_LABEL } from "@/utils/format";
import OrderTimeline from "../components/OrderTimeline";
import { EmptyState, buttonClass } from "../components/ui";

export default function QrOrderTrackingPage() {
  const session = useOutletContext<QrSession>();
  const { orderId = "" } = useParams();
  const navigate = useNavigate();
  const notify = useQrStore((s) => s.notify);
  const { orders, createServiceRequest } = useQrData(session);

  const order = orders.find((o) => String(o.id) === orderId);

  if (!order) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 py-14 sm:px-6 lg:px-8">
        <EmptyState
          icon={<ReceiptText className="h-6 w-6" />}
          title="We can't find that order"
          body="It may belong to another table, or this browser's local session has been reset."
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

  const handleCallWaiter = () => {
    if (session.demo) {
      notify("Demo mode — waiter call is simulated locally.", "default");
      return;
    }
    createServiceRequest(
      "WAITER_CALL",
      `Guest called regarding Order #${order.id}`
    );
    notify(
      `${session.waiterName} has been asked to come to your table.`,
      "success"
    );
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-qt-line pb-5">
        <div>
          <Link
            to={qrPath(session, "orders")}
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>All table orders</span>
          </Link>
          <div className="mt-1 flex flex-wrap items-baseline gap-3">
            <h1 className="qt-display text-3xl text-qt-ink sm:text-4xl">
              Order #{order.id}
            </h1>
            <span className="border border-qt-accent/40 bg-qt-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-qt-ink">
              {ORDER_LABEL[order.status]}
            </span>
          </div>
          <p className="mt-1 text-xs text-qt-muted">
            {formatTableLabel(session.tableToken)} · Batch {order.batch} ·
            Placed at {received}
          </p>
        </div>

        <div className="flex items-center gap-2 border border-qt-line bg-qt-surface px-4 py-2.5">
          <Clock3 className="h-4 w-4 text-qt-accent" aria-hidden />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-qt-muted">
              Estimated Kitchen Time
            </p>
            <p className="text-sm font-semibold text-qt-ink">
              {order.status === "SERVED"
                ? "Served to your table"
                : `~${order.estMinutes} mins`}
            </p>
          </div>
        </div>
      </div>

      {/* Batch switcher when multiple orders exist */}
      {orders.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-qt-muted">
            Table batches:
          </span>
          {orders.map((o) => {
            const active = String(o.id) === String(order.id);
            return (
              <button
                key={o.id}
                type="button"
                onClick={() => navigate(qrPath(session, `order/${o.id}`))}
                className={`min-h-[38px] border px-3 text-xs font-semibold transition ${
                  active
                    ? "border-qt-primary bg-qt-primary text-qt-primary-fg"
                    : "border-qt-line bg-qt-surface text-qt-ink hover:border-qt-accent"
                }`}
              >
                Batch {o.batch} · #{o.id}
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Live Kitchen Timeline */}
        <div className="border border-qt-line bg-qt-surface p-5 sm:p-6 lg:col-span-6">
          <p className="qt-eyebrow qt-eyebrow-accent">Kitchen Progress</p>
          <h2 className="mt-1 font-editorial text-2xl text-qt-ink">
            Live order status
          </h2>
          <div className="mt-5">
            <OrderTimeline order={order} />
          </div>

          <div className="mt-6 grid gap-2.5 border-t border-qt-line pt-5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleCallWaiter}
              className={buttonClass("outline", { block: true })}
            >
              <ConciergeBell className="h-4 w-4 text-qt-accent" />
              <span>Call Waiter</span>
            </button>
            <Link
              to={qrPath(session, "bill")}
              className={buttonClass("primary", { block: true })}
            >
              <ReceiptText className="h-4 w-4" />
              <span>View / Request Bill</span>
            </Link>
          </div>
        </div>

        {/* Right: Itemised Order Summary */}
        <aside className="border border-qt-line bg-qt-surface p-5 sm:p-6 lg:col-span-6">
          <div className="flex items-baseline justify-between border-b border-qt-line pb-3">
            <div>
              <p className="qt-eyebrow qt-eyebrow-accent">Order Details</p>
              <h2 className="mt-1 font-editorial text-2xl text-qt-ink">
                {order.items.reduce((s, i) => s + i.qty, 0)} items
              </h2>
            </div>
            <Link
              to={qrPath(session, "menu")}
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-qt-ink underline decoration-qt-accent underline-offset-4 hover:text-qt-accent"
            >
              <UtensilsCrossed className="h-3 w-3" />
              <span>Order more</span>
            </Link>
          </div>

          <ul className="divide-y divide-qt-line">
            {order.items.map((item) => {
              const total = (item.unitPrice + (item.addOnTotal ?? 0)) * item.qty;
              return (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-qt-ink">
                      {item.qty} × {item.name}
                    </p>
                    {(item.variantLabel || item.spice) && (
                      <p className="mt-0.5 text-xs text-qt-muted">
                        {[item.variantLabel, item.spice]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {item.addOnLabels.length > 0 && (
                      <p className="mt-0.5 text-xs text-qt-muted">
                        Add-ons: {item.addOnLabels.join(", ")}
                      </p>
                    )}
                    {item.note && (
                      <p className="mt-0.5 text-xs italic text-qt-muted">
                        Note: “{item.note}”
                      </p>
                    )}
                  </div>
                  <span className="qt-money shrink-0 text-sm font-semibold text-qt-ink">
                    {money(total)}
                  </span>
                </li>
              );
            })}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-qt-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-qt-muted">Subtotal</dt>
              <dd className="qt-money font-medium text-qt-ink">
                {money(totals.subtotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-qt-muted">GST (5%)</dt>
              <dd className="qt-money font-medium text-qt-ink">
                {money(totals.gst)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-qt-line pt-2.5 text-base font-semibold">
              <dt className="text-qt-ink">Order Total</dt>
              <dd className="qt-money text-qt-ink">{money(totals.total)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
