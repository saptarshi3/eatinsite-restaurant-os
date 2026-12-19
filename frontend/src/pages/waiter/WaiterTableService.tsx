import { LiveTableActions, LiveCounterPayment } from "@/features/live/LiveTools";
import { useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { Plus, Banknote, Sparkles, X } from "lucide-react";

import { MobileShell, MobileBackLink } from "@/layouts/MobileShell";

import { useProductStore as useStore, currentStaffId, isLive, tableDisplay, useLiveData } from "@/store/useProductStore";

import { rupee, minAgo, ORDER_LABEL, ORDER_CHIP, STATUS_CHIP_CLASS } from "@/utils/format";

import type { OrderItem } from "@/types";



type Tab = "Order" | "Service" | "Bill";



export default function WaiterTableService() {

  const { tableId = "" } = useParams();

  const s = useStore();

  const nav = useNavigate();

  const [tab, setTab] = useState<Tab>("Order");

  const [addOpen, setAddOpen] = useState(false);

  const table = s.tableById(tableId);

  const orders = s.ordersForTable(tableId);

  const items = orders.flatMap((o) => o.items.map((i) => ({ ...i, orderId: o.id })));

  const batchCount = new Set(orders.map((o) => o.batch)).size;

  const requests = s.requestsForTable(tableId).filter((r) => r.status !== "RESOLVED");

  const bill = s.billForTable(tableId);

  const canFree = table?.status === "NEEDS_CLEANING" || table?.status === "BROWSING";

  const detail = items.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);



  if (!table) {

    return (

      <MobileShell>

        <MobileBackLink to="/waiter/home" label="My tables" />

        <div className="mt-10 rounded-2xl bg-cream-50 p-6 text-center text-ink-500">Table not found.</div>

      </MobileShell>

    );

  }



  const addQuickItem = (menuItemId: string) => {

    const mi = s.menu.find((m) => m.id === menuItemId)!;

    s.addToCart(tableId, {

      menuItemId,

      qty: 1,

      unitPrice: mi.price,

      addOnIds: [],

      addOnLabels: [],

      addOnTotal: 0,

    });

    s.createOrderBatch(tableId, s.waiterName(currentStaffId()));

    setAddOpen(false);

  };



  return (

    <MobileShell tone="cream">

      <MobileBackLink to="/waiter/home" label="My tables" />

      <div className="flex items-start justify-between gap-3">

        <div>

          <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.02em]">Table {table.label ?? table.id}</h1>

          <p className="mt-1 text-sm text-ink-500">Assigned to you · {table.seatedAt ? minAgo(table.seatedAt) : "—"}</p>

        </div>

        <span className={STATUS_CHIP_CLASS[table.status]}>

          {table.status === "OCCUPIED" && table.guests ? `SEATED · ${table.guests}` : table.status}

        </span>

      </div>



      {/* tabs */}

      <div className="mt-5 flex rounded-full bg-white p-1.5 ring-1 ring-line">

        {(["Order", "Service", "Bill"] as Tab[]).map((t) => (

          <button

            key={t}

            onClick={() => setTab(t)}

            className={`flex-1 rounded-full py-2.5 text-[13px] font-bold transition ${

              tab === t ? "bg-ink-900 text-white shadow-card" : "text-ink-500 hover:text-ink-800"

            }`}

          >

            {t}

          </button>

        ))}

      </div>



      {isLive() && <LiveTableActions tableId={tableId} />}
      {tab === "Order" && (

        <div className="mt-5">

          <div className="flex items-center justify-between">

            <h2 className="text-base font-extrabold">Guest's order</h2>

            <span className="chip-blue">{batchCount} batches</span>

          </div>

          <div className="mt-3 divide-y divide-line/70 rounded-2xl bg-white px-4 ring-1 ring-line/70">

            {items.length === 0 && <p className="py-4 text-sm text-ink-500">No orders yet at this table.</p>}

            {items.map((i) => (

              <div key={i.orderId + i.id} className="py-3.5">

                <div className="flex justify-between gap-3">

                  <span className="min-w-0 text-sm font-bold"><span className="text-ink-400">{i.qty}×</span> {i.name}</span>

                  <span className="shrink-0 text-sm font-semibold">{rupee(i.unitPrice * i.qty)}</span>

                </div>

                <div className="mt-2 flex items-center justify-between gap-2">

                  <span className={ORDER_CHIP[i.status]}>{ORDER_LABEL[i.status]}</span>

                </div>

                {i.note && <div className="mt-1 text-[11px] italic text-amber-700">“{i.note}”</div>}

              </div>

            ))}

            {items.length > 0 && (

              <div className="flex justify-between py-3 text-sm font-extrabold">

                <span>Order total</span>

                <span>{rupee(detail)}</span>

              </div>

            )}

          </div>

          <button className="btn-primary mt-4 w-full py-3.5" onClick={() => setAddOpen(true)}>

            <Plus className="h-4 w-4" /> Add items for the guest

          </button>

        </div>

      )}



      {tab === "Service" && (

        <div className="mt-5">

          <h2 className="text-base font-extrabold">Service requests</h2>

          <div className="mt-3 flex flex-col gap-2.5">

            {requests.map((r) => (

              <div key={r.id} className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">

                <div className="text-sm font-bold">{r.message}</div>

                <div className="mt-1 text-[11px] text-ink-500">Table {isLive() ? tableDisplay(r.tableId) : r.tableId} · {minAgo(r.at)}</div>

                <div className="mt-3 grid grid-cols-2 gap-2">

                  {["OPEN", "ESCALATED"].includes(r.status) && (

                    <button className="btn-outline btn-sm justify-center" onClick={() => s.acknowledgeRequest(r.id)}>

                      Acknowledge

                    </button>

                  )}

                  <button

                    className={`${r.status === "OPEN" ? "" : "col-span-2"} btn-dark btn-sm justify-center`}

                    disabled={r.status === "OPEN"} onClick={() => s.resolveRequest(r.id)}

                  >

                    Mark resolved

                  </button>

                </div>

              </div>

            ))}

            {requests.length === 0 && (

              <div className="rounded-2xl bg-white p-4 text-sm text-ink-500 ring-1 ring-line/70">No open requests for this table.</div>

            )}

          </div>

        </div>

      )}



      {tab === "Bill" && (

        <div className="mt-5">

          <h2 className="text-base font-extrabold">Bill</h2>

          {bill ? (

            <div className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-line/70">

              <div className="flex items-center justify-between">

                <div className="text-sm font-extrabold">{bill.id}</div>

                <span className={bill.status === "PAID" ? "chip-green" : "chip-purple"}>{bill.status}</span>

              </div>

              <div className="mt-3 divide-y divide-line/60 text-sm">

                {bill.lines.map((l) => (

                  <div key={l.name} className="flex justify-between gap-3 py-2">

                    <span className="min-w-0 truncate">{l.qty} × {l.name}</span>

                    <span className="shrink-0">{rupee(l.amount)}</span>

                  </div>

                ))}

                <div className="flex justify-between py-2.5 text-base font-extrabold">

                  <span>Total</span>

                  <span>{rupee(bill.total)}</span>

                </div>

              </div>

              {isLive() && <LiveCounterPayment billId={bill.id} />}
              {bill.status === "PAID" && bill.method && (

                <p className="mt-1 text-xs text-ink-500">Paid via {bill.method}</p>

              )}

            </div>

          ) : (

            <div className="mt-3 rounded-2xl bg-white p-4 text-sm text-ink-500 ring-1 ring-line/70">

              The bill hasn't been requested yet. Guests can request it from their order screen, or you can

              create one from the owner floor map.

            </div>

          )}

        </div>

      )}



      {/* finish this table */}

      <div className="mt-7 pb-6">

        <h2 className="text-base font-extrabold">Finish this table</h2>

        <div className="mt-3 rounded-2xl bg-white p-4 text-sm text-ink-500 ring-1 ring-line/70">

          Mark the bill as paid, clean the table, then free it for the next guests.

        </div>

        {table.status === "PAYMENT_PENDING" && !isLive() && (

          <button

            className="btn-outline mt-3 w-full py-3"

            onClick={() => {

              s.completeDemoPayment(tableId, "Cash");

              nav(0);

            }}

          >

            <Banknote className="h-4 w-4" /> Mark bill paid at counter (cash)

          </button>

        )}

        <button

          className="btn-primary mt-3 w-full py-3.5"

          disabled={!canFree}

          onClick={async () => {
            if (table.status === "NEEDS_CLEANING") await s.markTableCleaned(tableId);
            else if (table.status === "BROWSING") await s.freeTable(tableId);
            if (!isLive() || !useLiveData.getState().error) nav("/waiter/home");
          }}

        >

          {table.status === "NEEDS_CLEANING" ? (

            <><Sparkles className="h-4 w-4" /> Mark cleaned & free table</>

          ) : table.status === "BROWSING" ? (

            "Free browsing table"

          ) : (

            "Free table after payment + cleaning"

          )}

        </button>

      </div>



      {/* add items sheet */}

      {addOpen && (

        <div className="fixed inset-0 z-50 flex items-end justify-center">

          <div className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]" onClick={() => setAddOpen(false)} />

          <div className="relative z-10 max-h-[72vh] w-full max-w-[430px] overflow-y-auto rounded-t-4xl bg-white p-5">

            <div className="mb-4 flex items-center justify-between">

              <h3 className="text-base font-extrabold">Add items — Table {tableId}</h3>

              <button onClick={() => setAddOpen(false)} aria-label="Close" className="rounded-full p-1.5 text-ink-500 hover:bg-cream-100">

                <X className="h-4 w-4" />

              </button>

            </div>

            <div className="flex flex-col gap-2">

              {s.menu.filter((m) => m.available).map((m) => (

                <button

                  key={m.id}

                  className="flex items-center justify-between gap-3 rounded-2xl border border-line p-3 text-left transition hover:bg-cream-50"

                  onClick={() => addQuickItem(m.id)}

                >

                  <div className="min-w-0">

                    <div className="truncate text-sm font-bold">{m.name}</div>

                    <div className="text-[11px] text-ink-500">{m.category}</div>

                  </div>

                  <span className="shrink-0 text-sm font-extrabold text-brand-700">{rupee(m.price)}</span>

                </button>

              ))}

            </div>

          </div>

        </div>

      )}

    </MobileShell>

  );

}



export type { OrderItem };

