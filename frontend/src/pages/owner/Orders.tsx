import { useState } from "react";

import { Link } from "react-router-dom";

import { ArrowUpRight, Clock3 } from "lucide-react";

import { PageHeader, EmptyState, FilterPills } from "@/components/common/ui";

import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";

import { rupee, timeAgo, ORDER_LABEL, ORDER_CHIP } from "@/utils/format";

import type { OrderStatus } from "@/types";



const FILTERS: Array<{ key: "all" | OrderStatus; label: string }> = [

  { key: "all", label: "All orders" },

  { key: "NEW", label: ORDER_LABEL.NEW },

  { key: "PREPARING", label: ORDER_LABEL.PREPARING },

  { key: "READY", label: ORDER_LABEL.READY },

  { key: "SERVED", label: ORDER_LABEL.SERVED },

];



export default function Orders() {

  const s = useStore();

  const [filter, setFilter] = useState<"all" | OrderStatus>("all");

  const orders = [...s.orders]

    .sort((a, b) => b.receivedAt - a.receivedAt)

    .filter((o) => filter === "all" || o.status === filter);



  return (

    <div className="mx-auto max-w-[1240px]">

      <PageHeader

        eyebrow="Order book"

        title="Orders"

        subtitle="Every order across the floor, newest first."

      />



      <div className="mt-6">

        <FilterPills

          value={filter}

          onChange={setFilter}

          options={FILTERS.map((f) => ({

            ...f,

            count: f.key === "all" ? s.orders.length : s.orders.filter((o) => o.status === f.key).length,

          }))}

        />

      </div>



      <div className="mt-5">

        {orders.length === 0 ? (

          <EmptyState title="No orders here" note="New guest orders appear instantly in this list." />

        ) : (

          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">

            {orders.map((o) => (

              <article key={o.id} className="card flex flex-col p-5">

                <div className="flex items-start justify-between gap-3">

                  <div>

                    <div className="num text-xl leading-none">#{o.id}</div>

                    <div className="mt-1.5 text-xs font-semibold text-ink-500">

                      Table {isLive() ? tableDisplay(o.tableId) : o.tableId} · {o.waiterName} · batch {o.batch}

                    </div>

                  </div>

                  <span className="rounded-xl bg-cream-100 px-2.5 py-1 text-[11px] font-extrabold text-ink-700">

                    {isLive() ? tableDisplay(o.tableId) : o.tableId}

                  </span>

                </div>



                <div className="mt-3 flex items-center justify-between gap-2">

                  <span className={ORDER_CHIP[o.status]}>{ORDER_LABEL[o.status]}</span>

                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-400">

                    <Clock3 className="h-3 w-3" /> {timeAgo(o.receivedAt)}

                  </span>

                </div>



                <div className="mt-3 flex-1 divide-y divide-line/60 text-sm">

                  {o.items.map((i) => (

                    <div key={i.id} className="flex justify-between gap-3 py-2">

                      <span className="min-w-0 truncate">

                        <span className="font-bold">{i.qty}×</span> {i.name}

                      </span>

                      <span className="shrink-0 font-semibold">{rupee(i.unitPrice * i.qty)}</span>

                    </div>

                  ))}

                </div>



                <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-3">

                  <span className="text-xs font-semibold text-ink-500">Total</span>

                  <span className="text-base font-extrabold">{rupee(o.items.reduce((a, i) => a + i.unitPrice * i.qty, 0))}</span>

                </div>



                <Link

                  to={`/waiter/tables/${o.tableId}`}

                  className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-brand-700 hover:underline"

                >

                  Open table <ArrowUpRight className="h-4 w-4" />

                </Link>

              </article>

            ))}

          </div>

        )}

      </div>

    </div>

  );

}

