import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Smartphone, CreditCard, Banknote, Split, CheckCircle2, Lock } from "lucide-react";
import { MobileShell, MobileBackLink } from "@/layouts/MobileShell";
import { useStore } from "@/store/useStore";
import { rupee, rupee2, GST_RATE } from "@/utils/format";
import type { PaymentMethod } from "@/types";

const METHODS: Array<{ key: PaymentMethod; icon: React.ReactNode; note?: string }> = [
  { key: "UPI", icon: <Smartphone className="h-4 w-4" />, note: "GPay, PhonePe, Paytm" },
  { key: "Card", icon: <CreditCard className="h-4 w-4" />, note: "Credit or debit" },
  { key: "Cash", icon: <Banknote className="h-4 w-4" />, note: "Pay at the counter" },
];

export default function GuestBill() {
  const { tableCode = "T08" } = useParams();
  const s = useStore();
  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [splitMode, setSplitMode] = useState(false);
  const bill = s.billForTable(tableCode);
  const paid = bill?.status === "PAID";

  const pay = () => {
    s.completeDemoPayment(tableCode, splitMode ? "Split" : method);
  };

  return (
    <MobileShell tone="cream">
      <MobileBackLink to={`/guest/t/${tableCode}/orders`} label="Orders" />

      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Payment</div>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">Your bill</h1>
        </div>
        <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold tracking-[0.1em] ring-1 ring-line">
          TABLE {tableCode.replace("T", "0")}
        </span>
      </div>

      {!bill ? (
        <div className="mt-6 rounded-2xl bg-white p-6 text-center text-sm text-ink-500 ring-1 ring-line/70">
          No bill yet. Request it from the order screen.
          <Link to={`/guest/t/${tableCode}/orders`} className="btn-primary mt-4 w-full">Go to my order</Link>
        </div>
      ) : (
        <>
          <div className="mt-5 overflow-hidden rounded-3xl bg-white ring-1 ring-line/70">
            <div className="gradient-ink px-5 py-4 text-white">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/50">{bill.id}</div>
                  <div className="mt-1 font-display text-lg font-semibold">The Garden Table</div>
                </div>
                <span className={paid ? "chip-green" : "chip bg-white/15 text-white"}>{paid ? "PAID" : "PENDING"}</span>
              </div>
              <div className="num mt-4 text-[30px] leading-none">{rupee2(bill.total)}</div>
              <div className="mt-1 text-[11px] text-white/60">{bill.lines.reduce((a, l) => a + l.qty, 0)} items · table {tableCode.replace("T", "0")}</div>
            </div>

            <div className="px-5 py-3">
              <div className="divide-y divide-line/60 text-sm">
                {bill.lines.map((l) => (
                  <div key={l.name} className="flex justify-between gap-3 py-2">
                    <span className="min-w-0 truncate"><span className="font-bold">{l.qty}×</span> {l.name}</span>
                    <span className="shrink-0 font-semibold">{rupee(l.amount)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 border-t border-line pt-3 text-sm">
                <div className="flex justify-between py-1 text-ink-500">
                  <span>Subtotal</span><span>{rupee(bill.subtotal)}</span>
                </div>
                <div className="flex justify-between py-1 text-ink-500">
                  <span>GST ({Math.round(GST_RATE * 100)}%)</span><span>{rupee2(bill.gst)}</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-line pt-2.5 text-lg">
                  <span className="font-extrabold">Total</span>
                  <span className="font-extrabold">{rupee2(bill.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {!paid ? (
            <>
              <h2 className="mt-6 text-base font-extrabold">Choose a payment method</h2>
              <div className="mt-2.5 flex flex-col gap-2">
                {METHODS.map((m) => {
                  const active = !splitMode && method === m.key;
                  return (
                    <button
                      key={m.key}
                      onClick={() => { setMethod(m.key); setSplitMode(false); }}
                      aria-pressed={active}
                      className={`flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                        active ? "border-brand-500 bg-brand-50" : "border-line bg-white"
                      }`}
                    >
                      <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${active ? "bg-white text-brand-700" : "bg-cream-100 text-ink-500"}`}>
                        {m.icon}
                      </span>
                      <span>
                        <span className="block text-sm font-bold">{m.key}</span>
                        {m.note && <span className="block text-[11px] text-ink-500">{m.note}</span>}
                      </span>
                    </button>
                  );
                })}
                <button
                  onClick={() => setSplitMode(true)}
                  aria-pressed={splitMode}
                  className={`flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                    splitMode ? "border-brand-500 bg-brand-50" : "border-line bg-white"
                  }`}
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${splitMode ? "bg-white text-brand-700" : "bg-cream-100 text-ink-500"}`}>
                    <Split className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">Split payment</span>
                    <span className="block text-[11px] text-ink-500">Divide the bill across methods (simulated)</span>
                  </span>
                </button>
              </div>

              <button className="btn-primary mt-5 w-full py-3.5 text-[15px]" onClick={pay}>
                <Lock className="h-4 w-4" /> Pay {rupee2(bill.total)} · simulated
              </button>
              <p className="mt-2 pb-6 text-center text-[10px] text-ink-400">
                Demo checkout — no real payment is processed.
              </p>
            </>
          ) : (
            <div className="mt-5 rounded-3xl bg-mint-50 p-6 text-center">
              <CheckCircle2 className="mx-auto h-9 w-9 text-mint-700" />
              <div className="mt-3 text-lg font-extrabold text-mint-700">Payment confirmed</div>
              <p className="mt-1 text-sm text-ink-700">
                {rupee2(bill.total)} paid via {bill.method}. A waiter will clean the table next — you can
                still relax for a moment.
              </p>
              <div className="mt-4 rounded-2xl bg-white p-4 text-left text-sm">
                <div className="flex justify-between py-1"><span className="text-ink-500">Receipt</span><span className="font-semibold">{bill.id}</span></div>
                <div className="flex justify-between py-1"><span className="text-ink-500">Method</span><span className="font-semibold">{bill.method}</span></div>
                <div className="flex justify-between py-1"><span className="text-ink-500">Amount</span><span className="font-semibold">{rupee2(bill.total)}</span></div>
                <div className="flex items-center justify-between py-1"><span className="text-ink-500">Status</span><span className="chip-green">PAID</span></div>
              </div>
              <Link to={`/guest/t/${tableCode}`} className="btn-outline mt-4 w-full">Back to menu</Link>
            </div>
          )}
        </>
      )}

      <p className="mt-4 pb-6 text-center text-[10px] text-ink-400">UPI · Card · Pay at counter</p>
    </MobileShell>
  );
}
