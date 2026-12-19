import { useMemo } from "react";
import { Link, useOutletContext } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  CreditCard,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Utensils,
  Wallet,
} from "lucide-react";
import type { QrSession } from "../types";
import { qrPath } from "../lib/session";
import type { QrPath } from "../lib/session";
import { money, summarizeBill, summarizeOrderItems } from "../lib/pricing";
import { useQrData } from "../lib/useQrData";
import { useQrStore } from "../state/qrStore";
import {
  DemoNote,
  EmptyState,
  Notice,
  buttonClass,
} from "../components/ui";
import { RESTAURANT } from "@/data/seed";

export default function BillPage() {
  const session = useOutletContext<QrSession>();
  const {
    orders,
    pendingBill,
    latestPaidBill,
    bills,
    requestBill,
  } = useQrData(session);
  const bill = pendingBill ?? latestPaidBill ?? bills[0];
  const notify = useQrStore((s) => s.notify);
  const lastPaid = latestPaidBill;

  const unbilled = useMemo(() => {
    const since = lastPaid ? lastPaid.paidAt ?? lastPaid.requestedAt : 0;
    return orders
      .filter((o) => o.tableId === session.tableToken && o.receivedAt > since)
      .sort((a, b) => a.receivedAt - b.receivedAt);
  }, [orders, lastPaid, session.tableToken]);

  const previewItems = unbilled.flatMap((o) => o.items);
  const previewTotals = summarizeOrderItems(previewItems);
  const summary = bill ? summarizeBill(bill) : null;

  const askForBill = () => {
    const next = requestBill();
    if (next) {
      notify(session.demo ? "Demo bill prepared locally." : "The bill is ready.", "success");
    } else {
      notify("There is nothing to bill yet. Add a dish first.", "error");
    }
  };

  if (!bill) {
    return (
      <div className="mx-auto max-w-[900px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-9">
        <Link
          to={qrPath(session, "menu")}
          className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to the menu
        </Link>

        <div className="mt-5">
          <div className="flex items-center gap-3">
            <span className="qt-eyebrow qt-eyebrow-accent">The bill</span>
            <span className="h-px w-10 bg-qt-accent/60" aria-hidden />
          </div>
          <h1 className="qt-display mt-3 text-[44px] leading-[0.95] text-qt-ink sm:text-[56px]">
            Nothing to settle <span className="qt-italic text-qt-accent">yet.</span>
          </h1>
        </div>

        {previewItems.length === 0 ? (
          <div className="mt-7">
            <EmptyState
              icon={<ReceiptText className="h-6 w-6" />}
              title="No bill to open"
              body="There are no dishes on this table's account. Order something from the menu and the bill will follow."
              action={
                <Link to={qrPath(session, "menu")} className={buttonClass("primary")}>
                  Explore the menu
                </Link>
              }
            />
          </div>
        ) : (
          <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <div className="border border-qt-line bg-qt-surface p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-qt-line pb-3">
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-qt-ink">
                  Order preview
                </span>
                <span className="qt-money text-[10px] text-qt-muted">
                  {previewTotals.count} items
                </span>
              </div>
              <div>
                {previewItems.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-3 border-b border-qt-line py-2.5 last:border-0">
                    <div>
                      <div className="text-[11.5px] text-qt-ink">
                        <span className="qt-money mr-1.5 text-qt-muted">{item.qty}×</span>
                        {item.name}
                      </div>
                      {item.addOnLabels.length > 0 && (
                        <div className="mt-0.5 text-[9.5px] text-qt-muted">
                          + {item.addOnLabels.join(" · ")}
                        </div>
                      )}
                    </div>
                    <span className="qt-money shrink-0 text-[10.5px] text-qt-muted">
                      {money((item.unitPrice + (item.addOnTotal ?? 0)) * item.qty)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[10px] leading-relaxed text-qt-muted">
                This is a preview. The kitchen's bill will include 5% GST and any updates from the floor
                team.
              </p>
            </div>

            <aside className="lg:sticky lg:top-[92px]">
              <div className="border border-qt-line bg-qt-surface p-5">
                <div className="qt-eyebrow">Estimated total</div>
                <div className="qt-money mt-1 text-[30px] font-semibold leading-none text-qt-ink">
                  {money(previewTotals.total)}
                </div>
                <div className="mt-1 text-[9.5px] text-qt-muted">incl. 5% GST</div>
                <button type="button" onClick={askForBill} className={buttonClass("primary", { block: true, className: "mt-5" })}>
                  Ask for the bill
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <p className="mt-3 text-[9.5px] leading-relaxed text-qt-muted">
                  The table can keep ordering until the bill is opened. Once open, ordering pauses while
                  you settle.
                </p>
              </div>
              <DemoNote compact className="mt-3">
                The preview is calculated from demo orders and the configured 5% GST. The final bill is
                created by the restaurant and shown next.
              </DemoNote>
            </aside>
          </div>
        )}
      </div>
    );
  }

  const paid = bill.status === "PAID";
  const requested = new Date(bill.requestedAt).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const paidAt = bill.paidAt
    ? new Date(bill.paidAt).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-9">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to={qrPath(session, latestOrderPath(orders, session))}
          className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-accent"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to your order
        </Link>
        <span
          className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] ${
            paid
              ? "border-qt-success/40 bg-qt-success/[0.08] text-qt-success"
              : "border-qt-accent/45 bg-qt-accent/[0.08] text-qt-ink"
          }`}
        >
          {paid ? <Check className="h-3 w-3" /> : <Clock3 className="h-3 w-3" />}
          {paid ? "Paid" : "Awaiting payment"}
        </span>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="border border-qt-line bg-qt-surface">
          {/* receipt head */}
          <div className="border-b border-qt-line px-5 py-6 text-center sm:px-8">
            <div className="qt-eyebrow qt-eyebrow-accent">The Garden Table</div>
            <div className="qt-display mt-2 text-[34px] leading-none text-qt-ink">Bill</div>
            <p className="mx-auto mt-2 max-w-xs text-[10px] leading-relaxed text-qt-muted">
              {RESTAURANT.address}
              <br />
              {RESTAURANT.phone}
            </p>
            <div className="mx-auto mt-4 grid max-w-md grid-cols-2 gap-x-6 gap-y-2 border-t border-qt-line pt-3 text-left text-[10px] sm:grid-cols-4">
              <Meta label="Bill" value={bill.id} />
              <Meta label="Table" value={session.tableToken} />
              <Meta label="Requested" value={requested} />
              <Meta label="Server" value={session.waiterName} />
            </div>
          </div>

          {/* lines */}
          <div className="px-5 py-4 sm:px-8">
            <div className="hidden grid-cols-[1fr_44px_90px] gap-3 border-b border-qt-line pb-2 text-[9px] font-bold uppercase tracking-[0.14em] text-qt-muted sm:grid">
              <span>Item</span>
              <span className="text-right">Qty</span>
              <span className="text-right">Amount</span>
            </div>
            {bill.lines.map((line, index) => (
              <div
                key={`${line.name}-${index}`}
                className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-b border-qt-line py-3 sm:grid-cols-[1fr_44px_90px]"
              >
                <span className="text-[11.5px] leading-relaxed text-qt-ink">{line.name}</span>
                <span className="qt-money hidden text-right text-[11px] text-qt-muted sm:block">{line.qty}</span>
                <span className="qt-money text-right text-[11.5px] text-qt-ink">
                  <span className="mr-2 text-qt-muted sm:hidden">{line.qty}×</span>
                  {money(line.amount)}
                </span>
              </div>
            ))}

            <div className="ml-auto mt-4 max-w-sm space-y-1.5 text-[11.5px]">
              <div className="flex justify-between text-qt-muted">
                <span>Subtotal</span>
                <span className="qt-money">{money(summary!.subtotal)}</span>
              </div>
              {summary!.discount > 0 && (
                <div className="flex justify-between text-qt-success">
                  <span>Discount</span>
                  <span className="qt-money">−{money(summary!.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-qt-muted">
                <span>GST · {(summary!.gstRate * 100).toFixed(0)}%</span>
                <span className="qt-money">{money(summary!.gst)}</span>
              </div>
              <div className="flex justify-between border-t border-qt-ink/30 pt-2.5 text-[16px] font-semibold text-qt-ink">
                <span>Total</span>
                <span className="qt-money">{money(summary!.total)}</span>
              </div>
              <div className="text-right text-[9px] text-qt-muted">Prices in INR · incl. GST</div>
            </div>

            <div className="mt-6 border-t border-dashed border-qt-line pt-4 text-center">
              <p className="qt-italic text-[13px] text-qt-accent">Thank you for dining with us.</p>
              <p className="mt-1 text-[9px] text-qt-muted">
                {paid && paidAt
                  ? `Settled ${paidAt}${bill.paymentReference ? ` · ${bill.paymentReference}` : ""}`
                  : "This bill is open. Settle when you're ready."}
              </p>
            </div>
          </div>
        </div>

        {/* actions */}
        <aside className="lg:sticky lg:top-[92px]">
          <div className="border border-qt-line bg-qt-surface p-5">
            {paid ? (
              <>
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full border border-qt-success/40 bg-qt-success/[0.08] text-qt-success">
                    <Check className="h-4 w-4" />
                  </span>
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-qt-muted">Settled</div>
                    <div className="mt-0.5 text-[13px] font-semibold text-qt-ink">
                      {bill.method ?? "Payment recorded"}
                    </div>
                  </div>
                </div>
                <div className="mt-4 space-y-1.5 border-t border-qt-line pt-3 text-[10.5px]">
                  <div className="flex justify-between text-qt-muted">
                    <span>Amount</span>
                    <span className="qt-money text-qt-ink">{money(summary!.total)}</span>
                  </div>
                  {bill.paymentReference && (
                    <div className="flex justify-between text-qt-muted">
                      <span>Reference</span>
                      <span className="qt-money text-qt-ink">{bill.paymentReference}</span>
                    </div>
                  )}
                  {paidAt && (
                    <div className="flex justify-between text-qt-muted">
                      <span>Paid</span>
                      <span className="text-qt-ink">{paidAt}</span>
                    </div>
                  )}
                </div>
                <div className="mt-4 flex items-start gap-2 border border-qt-success/30 bg-qt-success/[0.06] px-3 py-2.5">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-qt-success" aria-hidden />
                  <p className="text-[9.5px] leading-relaxed text-qt-muted">
                    Payment verified by the sandbox provider in this demo. No money has moved.
                  </p>
                </div>
                <Link to={qrPath(session)} className={buttonClass("outline", { block: true, className: "mt-4" })}>
                  Back to the table
                </Link>
              </>
            ) : (
              <>
                <div className="qt-eyebrow">Amount due</div>
                <div className="qt-money mt-1 text-[32px] font-semibold leading-none text-qt-ink">
                  {money(summary!.total)}
                </div>
                <div className="mt-1 text-[9.5px] text-qt-muted">incl. {money(summary!.gst)} GST</div>

                <div className="mt-4 flex items-center gap-2 border-y border-qt-line py-2.5 text-[9.5px] text-qt-muted">
                  <Smartphone className="h-3.5 w-3.5 text-qt-accent" aria-hidden />
                  UPI sandbox
                  <span className="mx-1 h-3 w-px bg-qt-line" aria-hidden />
                  <CreditCard className="h-3.5 w-3.5 text-qt-accent" aria-hidden />
                  Card
                  <span className="mx-1 h-3 w-px bg-qt-line" aria-hidden />
                  <Wallet className="h-3.5 w-3.5 text-qt-accent" aria-hidden />
                  Cash
                </div>

                <Link to={qrPath(session, "pay")} className={buttonClass("primary", { block: true, className: "mt-4" })}>
                  Settle the bill
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <p className="mt-3 text-center text-[9px] leading-relaxed text-qt-muted">
                  Payment is handled by a hosted provider in production. This demo uses a labelled sandbox.
                </p>
              </>
            )}
          </div>

          {!paid && (
            <div className="mt-3 flex items-start gap-2 border border-qt-line bg-qt-soft px-3.5 py-3">
              <Utensils className="mt-0.5 h-4 w-4 shrink-0 text-qt-accent" aria-hidden />
              <p className="text-[10px] leading-relaxed text-qt-muted">
                Ordering pauses while the bill is open. Speak to {session.waiterName} if you'd like to add
                something first.
              </p>
            </div>
          )}

          <DemoNote compact className="mt-3">
            {paid
              ? "Demo receipt. The payment reference is generated by the local sandbox and is not a bank reference."
              : "Demo bill. It is generated from local order data and is not a tax invoice."}
          </DemoNote>
        </aside>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[8px] font-bold uppercase tracking-[0.14em] text-qt-muted">{label}</div>
      <div className="qt-money mt-0.5 truncate text-[10px] text-qt-ink">{value}</div>
    </div>
  );
}

function latestOrderPath(
  orders: { id: number; tableId: string }[],
  session: QrSession
): QrPath {
  const latest = [...orders]
    .filter((o) => o.tableId === session.tableToken)
    .sort((a, b) => b.id - a.id)[0];
  return latest ? (`order/${latest.id}` as const) : "menu";
}
