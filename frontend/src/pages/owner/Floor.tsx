import { LiveTableTools } from "@/features/live/LiveTools";
import { useState } from "react";

import { useNavigate } from "react-router-dom";

import { Plus, IndianRupee, MessageSquare, Sparkles, Grid3X3, Armchair, AlertCircle, ArrowRight } from "lucide-react";

import { PageHeader, StatusChip, Modal } from "@/components/common/ui";

import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";

import { rupee, minAgo, STATUS_TILE, STATUS_DOT } from "@/utils/format";

import type { DiningTable } from "@/types";



const LEGEND: Array<{ label: string; dot: string }> = [

  { label: "Ready", dot: "bg-mint-500" },

  { label: "Browsing", dot: "bg-blue-500" },

  { label: "Seated", dot: "bg-coral-500" },

  { label: "Bill due", dot: "bg-violet-500" },

  { label: "Cleaning", dot: "bg-amber-500" },

  { label: "Reserved", dot: "bg-brand-500" },

];



export default function Floor() {

  const s = useStore();

  const nav = useNavigate();

  const [selectedId, setSelectedId] = useState<string | null>("T08");

  const [seatOpen, setSeatOpen] = useState(false);

  const [seatGuests, setSeatGuests] = useState(2);

  const [seatWaiterId, setSeatWaiterId] = useState<string | null>(null);

  const [assignOpen, setAssignOpen] = useState(false);



  const selected = selectedId ? s.tableById(selectedId) : undefined;

  const ready = s.tables.filter((t) => t.status === "FREE").length;

  const needAttention = s.tables.filter((t) => ["PAYMENT_PENDING", "NEEDS_CLEANING"].includes(t.status)).length;



  const orders = selected ? s.ordersForTable(selected.id) : [];

  const lineItems = orders.flatMap((o) => o.items.map((i) => ({ ...i, orderId: o.id })));

  const total = lineItems.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);

  const bill = selected ? s.billForTable(selected.id) : undefined;



  return (

    <div className="mx-auto max-w-[1240px]">

      <PageHeader

        eyebrow="Floor plan"

        title="Floor & tables"

        subtitle="See which tables are ready, busy, or need attention."

        action={

          <>

            <select className="input w-auto py-2.5 pr-8" aria-label="Shift">

              <option>Dinner shift</option>

              <option>Lunch shift</option>

            </select>

            <button className="btn-primary" onClick={() => s.addTable(4)}>

              <Plus className="h-4 w-4" /> Add table

            </button>

          </>

        }

      />



      {/* summary strip */}

      <div className="card mt-6 grid grid-cols-3 divide-x divide-line/70 p-0">

        <MiniStat icon={<Grid3X3 className="h-4 w-4" />} value={s.tables.length} label="Total tables" tone="bg-cream-100 text-ink-700" />

        <MiniStat icon={<Armchair className="h-4 w-4" />} value={ready} label="Ready to seat" tone="bg-mint-50 text-mint-700" />

        <MiniStat icon={<AlertCircle className="h-4 w-4" />} value={needAttention} label="Need attention" tone="bg-amber-50 text-amber-600" />

      </div>



      <div className="mt-5 grid gap-5 xl:grid-cols-3">

        {/* map */}

        <div className="card p-5 md:p-6 xl:col-span-2">

          <div className="flex flex-wrap items-start justify-between gap-3">

            <div>

              <h2 className="section-title">Main dining area</h2>

              <p className="mt-0.5 text-sm text-ink-500">Select a table to see its details</p>

            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1.5">

              {LEGEND.map((l) => (

                <span key={l.label} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-ink-500">

                  <span className={`h-1.5 w-1.5 rounded-full ${l.dot}`} /> {l.label}

                </span>

              ))}

            </div>

          </div>



          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">

            {s.tables.map((t) => {

              const isSelected = selectedId === t.id;

              return (

                <button

                  key={t.id}

                  onClick={() => setSelectedId(t.id)}

                  aria-pressed={isSelected}

                  className={`rounded-2xl border p-3.5 text-left transition ${STATUS_TILE[t.status]} ${

                    isSelected ? "ring-2 ring-brand-500 ring-offset-2 ring-offset-white" : ""

                  }`}

                >

                  <div className="flex items-start justify-between">

                    <div className="text-base font-extrabold">{t.label ?? t.id}</div>

                    <span className={`mt-1 h-2 w-2 rounded-full ${STATUS_DOT[t.status]}`} />

                  </div>

                  <div className="mt-1 text-[11px] font-bold text-ink-700">{labelFor(t)}</div>

                  <div className="mt-1 text-[10px] font-semibold text-ink-500">

                    {t.status === "OCCUPIED" && t.guests ? `${t.guests} guests` : `${t.seats} seats`}

                  </div>

                </button>

              );

            })}

          </div>

          <p className="mt-4 rounded-2xl bg-cream-100 px-4 py-3 text-xs text-ink-500">

            A QR scan is only a browsing hold. A table becomes occupied when a guest orders or a waiter seats them.

          </p>

        </div>



        {/* selected table panel */}

        <div className="card h-fit p-5 md:p-6 xl:sticky xl:top-24">

          <div className="eyebrow">Selected table</div>

          {selected ? (

            <>

              <div className="mt-1 flex items-end justify-between gap-3">

                <h2 className="text-3xl font-extrabold tracking-[-0.03em]">{selected.label ?? selected.id}</h2>

                <StatusChip status={selected.status} />

              </div>

              <p className="mt-2 text-sm text-ink-500">{statusNote(selected)}</p>



              <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-cream-50 p-3.5 text-sm">

                <div>

                  <div className="text-[11px] font-semibold text-ink-400">Assigned waiter</div>

                  <div className="mt-0.5 font-bold">{selected.waiterId ? s.waiterName(selected.waiterId) : "—"}</div>

                </div>

                <div>

                  <div className="text-[11px] font-semibold text-ink-400">Time at table</div>

                  <div className="mt-0.5 font-bold">{selected.seatedAt ? minAgo(selected.seatedAt) : "—"}</div>

                </div>

              </div>



              <h3 className="mt-5 text-sm font-extrabold">Current order</h3>

              {isLive() && <LiveTableTools tableId={selected.id} />}
              {lineItems.length ? (

                <div className="mt-1 divide-y divide-line/60 text-sm">

                  {lineItems.slice(0, 6).map((i) => (

                    <div key={i.orderId + i.id} className="flex justify-between gap-3 py-2">

                      <span className="min-w-0 truncate">

                        <span className="font-bold">{i.qty}×</span> {i.name}

                      </span>

                      <span className="shrink-0 font-semibold">{rupee(i.unitPrice * i.qty)}</span>

                    </div>

                  ))}

                  <div className="flex justify-between py-2.5 text-sm font-extrabold">

                    <span>Current total</span>

                    <span>{rupee(total)}</span>

                  </div>

                </div>

              ) : (

                <p className="mt-1 rounded-xl bg-cream-50 px-3 py-2.5 text-sm text-ink-500">No orders yet at this table.</p>

              )}



              {bill && (

                <div className="mt-3 rounded-xl bg-violet-50 px-3 py-2.5 text-sm font-semibold text-violet-700">

                  {bill.id} · {bill.status === "PAID" ? `Paid ${rupee(bill.total)}` : `Due ${rupee(bill.total)}`}

                </div>

              )}



              <div className="mt-4 grid grid-cols-2 gap-2.5">

                <button className="btn-dark" onClick={() => nav("/owner/orders")}>

                  View orders

                </button>

                <button className="btn-outline" onClick={() => setAssignOpen(true)}>

                  Assign waiter

                </button>

                <button

                  className="btn-outline col-span-2 justify-center bg-violet-50 text-violet-700 hover:border-violet-200 hover:bg-violet-100"

                  onClick={() => {

                    if (selected.status === "OCCUPIED") s.requestTableBill(selected.id);

                  }}

                  disabled={selected.status !== "OCCUPIED"}

                >

                  <IndianRupee className="h-4 w-4" /> Create bill

                </button>

                <button

                  className="btn-outline col-span-2 justify-center"

                  onClick={() => setSeatOpen(true)}

                  disabled={!["FREE", "BROWSING"].includes(selected.status)}

                >

                  Seat guests

                </button>

              </div>



              <div className="mt-4 rounded-2xl border border-line bg-cream-50 p-4 text-sm">

                <div className="font-bold">When can I free this table?</div>

                <p className="mt-1 text-xs text-ink-500">Only after the bill is paid and the table has been cleaned.</p>

                {selected.status === "NEEDS_CLEANING" && (

                  <button className="btn-primary mt-3 w-full" onClick={() => s.markTableCleaned(selected.id)}>

                    <Sparkles className="h-4 w-4" /> Mark cleaned → free

                  </button>

                )}

              </div>

            </>

          ) : (

            <p className="mt-2 text-sm text-ink-500">Select a table on the map to view details.</p>

          )}

        </div>

      </div>



      {/* seat modal */}

      <Modal open={seatOpen} onClose={() => setSeatOpen(false)} title={`Seat guests at ${selected?.id ?? ""}`}>

        <label className="field-label">Number of guests</label>

        <input

          type="number"

          min={1}

          max={selected?.seats ?? 4}

          value={seatGuests}

          onChange={(e) => setSeatGuests(Number(e.target.value))}

          className="input mt-2"

        />

        <label className="mt-4 block field-label">Assign waiter</label>

        <select

          className="input mt-2"

          onChange={(e) => setSeatWaiterId(e.target.value || null)}

          defaultValue={selected?.waiterId ?? ""}

        >

          <option value="">— Unassigned —</option>

          {s.activeStaff().filter((u) => u.role === "waiter").map((u) => (

            <option key={u.id} value={u.id}>{u.name}</option>

          ))}

        </select>

        <button

          className="btn-primary mt-5 w-full"

          onClick={() => {

            if (selected) s.seatGuests(selected.id, seatGuests, seatWaiterId ?? selected.waiterId);

            setSeatOpen(false);

          }}

        >

          Confirm & seat

        </button>

      </Modal>



      {/* assign modal */}

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title={`Assign waiter to ${selected?.id ?? ""}`}>

        <div className="flex flex-col gap-2">

          {s.activeStaff().filter((u) => u.role === "waiter").map((u) => (

            <button

              key={u.id}

              className="btn-outline justify-start"

              onClick={() => {

                if (selected) s.assignWaiter(selected.id, u.id);

                setAssignOpen(false);

              }}

            >

              <MessageSquare className="h-4 w-4" /> {u.name}

            </button>

          ))}

        </div>

      </Modal>

    </div>

  );

}



function MiniStat({

  icon,

  value,

  label,

  tone,

}: {

  icon: React.ReactNode;

  value: number;

  label: string;

  tone: string;

}) {

  return (

    <div className="flex items-center gap-3 p-4 sm:p-5">

      <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-2xl sm:flex ${tone}`}>{icon}</span>

      <div>

        <div className="num text-2xl leading-none">{value}</div>

        <div className="mt-1 text-[11px] font-semibold text-ink-500">{label}</div>

      </div>

    </div>

  );

}



function labelFor(t: DiningTable): string {

  if (t.status === "OCCUPIED" && t.guests) return `Seated · ${t.guests} guests`;

  const map: Record<string, string> = {

    FREE: "Ready to seat",

    BROWSING: "Browsing menu",

    PAYMENT_PENDING: "Bill due",

    NEEDS_CLEANING: "Needs cleaning",

    RESERVED: "Reserved",

    OUT_OF_SERVICE: "Out of service",

    OCCUPIED: "Seated",

  };

  return map[t.status];

}



function statusNote(t: DiningTable): string {

  const map: Record<string, string> = {

    OCCUPIED: "Guests have placed an order. This table is being served.",

    FREE: "Table is ready for the next guests.",

    BROWSING: "Guests scanned the QR and are browsing the menu.",

    PAYMENT_PENDING: "The bill was requested. Waiting for payment.",

    NEEDS_CLEANING: "Payment received. This table needs cleaning before the next guests.",

    RESERVED: "Held for a booking or walk-in.",

    OUT_OF_SERVICE: "Disabled by the owner.",

  };

  return map[t.status];

}

