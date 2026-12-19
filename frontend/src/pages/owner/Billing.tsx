import { LiveCounterPayment } from "@/features/live/LiveTools";
import { useState } from "react";

import { ReceiptText, Banknote, CreditCard, Smartphone, Split } from "lucide-react";

import { PageHeader, Modal, EmptyState } from "@/components/common/ui";

import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";

import { rupee, rupee2, timeAgo, GST_RATE } from "@/utils/format";

import type { PaymentMethod } from "@/types";



const METHODS: Array<{ key: PaymentMethod; icon: React.ReactNode; note?: string }> = [

  { key: "UPI", icon: <Smartphone className="h-4 w-4" />, note: "Instant transfer" },

  { key: "Cash", icon: <Banknote className="h-4 w-4" />, note: "Collected at counter" },

  { key: "Card", icon: <CreditCard className="h-4 w-4" />, note: "Terminal payment" },

  { key: "Split", icon: <Split className="h-4 w-4" />, note: "Split across methods (simulated)" },

];



export default function Billing() {

  const s = useStore();

  const [paying, setPaying] = useState<string | null>(null);

  const [method, setMethod] = useState<PaymentMethod>("UPI");

  const bills = [...s.bills].sort((a, b) => b.requestedAt - a.requestedAt);

  const outstanding = bills.filter((b) => b.status === "PENDING");

  const pendingTotal = outstanding.reduce((a, b) => a + b.total, 0);



  return (

    <div className="mx-auto max-w-[1240px]">

      <PageHeader

        eyebrow="Payments"

        title="Billing"

        subtitle="Bills for every table — collect pending payments at the counter."

      />



      <div className="mt-6 grid gap-4 sm:grid-cols-3">

        <div className="card p-5">

          <div className="text-[11px] font-semibold text-ink-500">Awaiting collection</div>

          <div className="num mt-1 text-2xl">{rupee(pendingTotal)}</div>

        </div>

        <div className="card p-5">

          <div className="text-[11px] font-semibold text-ink-500">Open bills</div>

          <div className="num mt-1 text-2xl">{outstanding.length}</div>

        </div>

        <div className="card p-5">

          <div className="text-[11px] font-semibold text-ink-500">Collected today</div>

          <div className="num mt-1 text-2xl">{rupee(s.collectedToday())}</div>

        </div>

      </div>



      {outstanding.length > 0 ? (

        <div className="mt-5 grid gap-4 md:grid-cols-2">

          {outstanding.map((b) => (

            <article key={b.id} className="card border-violet-100 bg-violet-50/30 p-5">

              <div className="flex items-start justify-between gap-3">

                <div>

                  <div className="text-sm font-extrabold">{b.id} · Table {isLive() ? tableDisplay(b.tableId) : b.tableId}</div>

                  <div className="mt-0.5 text-[11px] text-ink-500">Requested {timeAgo(b.requestedAt)}</div>

                </div>

                <span className="chip-purple">Pending</span>

              </div>

              <div className="mt-3 divide-y divide-line/60 rounded-2xl bg-white/70 px-4 py-1 text-sm">

                {b.lines.map((l) => (

                  <div key={l.name} className="flex justify-between gap-3 py-2">

                    <span className="min-w-0 truncate">{l.qty} × {l.name}</span>

                    <span className="shrink-0 font-semibold">{rupee(l.amount)}</span>

                  </div>

                ))}

                <div className="flex justify-between py-2 text-xs text-ink-500">

                  <span>GST {isLive() ? "(per item)" : `(${Math.round(GST_RATE * 100)}%)`}</span>

                  <span>{rupee2(b.gst)}</span>

                </div>

                <div className="flex justify-between py-2.5 font-extrabold">

                  <span>Total</span>

                  <span>{rupee2(b.total)}</span>

                </div>

              </div>

              <button className="btn-primary mt-3 w-full" onClick={() => setPaying(b.id)}>

                Collect payment

              </button>

            </article>

          ))}

        </div>

      ) : (

        <div className="mt-5">

          <EmptyState

            icon={<ReceiptText className="h-5 w-5" />}

            title="No pending bills"

            note="When guests request their bill it appears here for collection."

          />

        </div>

      )}



      <div className="mt-7 flex items-end justify-between gap-3">

        <div>

          <h2 className="section-title">Bill ledger</h2>

          <p className="mt-0.5 text-sm text-ink-500">{bills.length} bills in this period</p>

        </div>

      </div>



      <div className="card mt-3 overflow-hidden">

        <div className="overflow-x-auto">

          <table className="w-full min-w-[720px] text-sm">

            <thead>

              <tr className="border-b border-line/70 bg-cream-50 text-left text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink-400">

                <th className="px-5 py-3">Bill</th>

                <th className="px-3 py-3">Table</th>

                <th className="px-3 py-3">Items</th>

                <th className="px-3 py-3">Subtotal</th>

                <th className="px-3 py-3">GST</th>

                <th className="px-3 py-3">Total</th>

                <th className="px-3 py-3">Method</th>

                <th className="px-5 py-3">Status</th>

              </tr>

            </thead>

            <tbody className="divide-y divide-line/60">

              {bills.map((b) => (

                <tr key={b.id} className="transition hover:bg-cream-50/60">

                  <td className="px-5 py-3 font-bold">{b.displayId ?? b.id}{isLive() && b.status === "PAID" && <button className="mt-2 block text-xs font-semibold text-brand-700 underline" onClick={() => setPaying(b.id)}>View receipt &amp; financial history</button>}</td>

                  <td className="px-3 py-3">{isLive() ? tableDisplay(b.tableId) : b.tableId}</td>

                  <td className="px-3 py-3 text-ink-500">{b.lines.reduce((a, l) => a + l.qty, 0)}</td>

                  <td className="px-3 py-3">{rupee(b.subtotal)}</td>

                  <td className="px-3 py-3 text-ink-500">{rupee(b.gst)}</td>

                  <td className="px-3 py-3 font-extrabold">{rupee2(b.total)}</td>

                  <td className="px-3 py-3">{b.method ?? "—"}</td>

                  <td className="px-5 py-3">

                    <span className={b.status === "PAID" ? "chip-green" : "chip-purple"}>{b.status}</span>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

        </div>

      </div>



      <Modal open={!!paying} onClose={() => setPaying(null)} title={paying && bills.find(b => b.id === paying)?.status === "PAID" ? "Paid invoice history" : "Collect payment"}>

        {isLive() && paying ? <LiveCounterPayment billId={paying} /> : <>
        <div className="flex flex-col gap-2">

          {METHODS.map((m) => (

            <button

              key={m.key}

              onClick={() => setMethod(m.key)}

              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${

                method === m.key

                  ? "border-brand-500 bg-brand-50 text-brand-900"

                  : "border-line bg-white hover:bg-cream-50"

              }`}

            >

              <span className={`flex h-8 w-8 items-center justify-center rounded-xl ${method === m.key ? "bg-white text-brand-700" : "bg-cream-100 text-ink-500"}`}>

                {m.icon}

              </span>

              <span>

                <span className="block text-sm font-bold">{m.key}</span>

                {m.note && <span className="block text-[11px] text-ink-500">{m.note}</span>}

              </span>

            </button>

          ))}

        </div>

        <button

          className="btn-primary mt-5 w-full"

          onClick={() => {

            if (paying) s.completeDemoPayment(s.bills.find((b) => b.id === paying)!.tableId, method);

            setPaying(null);

          }}

        >

          Mark paid · simulated

        </button>

        </>}
      </Modal>

    </div>

  );

}

