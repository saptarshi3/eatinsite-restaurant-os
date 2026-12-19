import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowRight,
  Clock3,
  ReceiptText,
  UtensilsCrossed,
} from "lucide-react";
import type { QrSession } from "../types";
import { qrPath, formatTableLabel } from "../lib/session";
import { useQrData } from "../lib/useQrData";
import { money, summarizeOrderItems } from "../lib/pricing";
import { ORDER_LABEL } from "@/utils/format";
import { EmptyState, buttonClass } from "../components/ui";

export default function QrOrdersPage() {
  const session = useOutletContext<QrSession>();
  const { orders } = useQrData(session);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-qt-line pb-5">
        <div>
          <p className="qt-eyebrow qt-eyebrow-accent">
            {formatTableLabel(session.tableToken)}
          </p>
          <h1 className="qt-display mt-1 text-3xl text-qt-ink sm:text-4xl">
            Table Orders
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to={qrPath(session, "menu")}
            className={buttonClass("outline")}
          >
            <UtensilsCrossed className="h-4 w-4" />
            <span>Add dishes</span>
          </Link>
          <Link
            to={qrPath(session, "bill")}
            className={buttonClass("primary")}
          >
            <ReceiptText className="h-4 w-4" />
            <span>View Bill</span>
          </Link>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="mt-10">
          <EmptyState
            icon={<UtensilsCrossed className="h-5 w-5" />}
            title="No orders placed yet"
            body="Once you send dishes from your table's cart to the kitchen, every round will appear here with live status."
            action={
              <Link
                to={qrPath(session, "menu")}
                className={buttonClass("primary")}
              >
                Browse the menu
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const totals = summarizeOrderItems(order.items);
            const itemCount = order.items.reduce((s, i) => s + i.qty, 0);
            const placedAt = new Date(order.receivedAt).toLocaleTimeString(
              "en-IN",
              { hour: "2-digit", minute: "2-digit" }
            );
            return (
              <Link
                key={order.id}
                to={qrPath(session, `order/${order.id}`)}
                className="group flex flex-col justify-between border border-qt-line bg-qt-surface p-5 transition hover:border-qt-accent"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-qt-muted">
                        Batch {order.batch} · {placedAt}
                      </p>
                      <h2 className="mt-1 font-editorial text-2xl text-qt-ink group-hover:underline">
                        Order #{order.id}
                      </h2>
                    </div>
                    <span className="border border-qt-accent/40 bg-qt-soft px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-qt-ink">
                      {ORDER_LABEL[order.status]}
                    </span>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-qt-muted">
                    {order.items
                      .map((i) => `${i.qty}× ${i.name}`)
                      .join(" · ")}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-qt-line pt-3.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-qt-muted">
                    <Clock3 className="h-3.5 w-3.5 text-qt-accent" />
                    <span>
                      {itemCount} item{itemCount === 1 ? "" : "s"} ·{" "}
                      {money(totals.total)}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold uppercase tracking-[0.12em] text-qt-ink group-hover:text-qt-accent">
                    <span>Track</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
