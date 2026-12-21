import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { PageHeader, EmptyState, FilterPills, SearchField } from "@/components/common/ui";
import { useProductStore as useStore, isLive, tableDisplay } from "@/store/useProductStore";
import { rupee, timeAgo, ORDER_LABEL, ORDER_CHIP } from "@/utils/format";
import type { OrderStatus } from "@/types";

const FILTERS: Array<{ key: "all" | OrderStatus; label: string }> = [
  { key: "all", label: "All" },
  { key: "NEW", label: "New" },
  { key: "PREPARING", label: "Preparing" },
  { key: "READY", label: "Ready" },
  { key: "SERVED", label: "Served" },
];

export default function Orders() {
  const s = useStore();
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const orders = [...s.orders]
    .sort((a, b) => b.receivedAt - a.receivedAt)
    .filter((o) => filter === "all" || o.status === filter)
    .filter((o) => {
      if (!q) return true;
      const tbl = (isLive() ? tableDisplay(o.tableId) : o.tableId).toLowerCase();
      return (
        tbl.includes(q) ||
        o.tableId.toLowerCase().includes(q) ||
        String(o.id).toLowerCase().includes(q) ||
        o.waiterName.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        title="Orders"
        subtitle="Active and completed KOT tickets across the floor, newest first."
      />

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <FilterPills
          value={filter}
          onChange={setFilter}
          options={FILTERS.map((f) => ({
            ...f,
            count: f.key === "all" ? s.orders.length : s.orders.filter((o) => o.status === f.key).length,
          }))}
        />
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search table, KOT, or item"
          className="w-full sm:w-64"
        />
      </div>

      <div className="mt-5">
        {orders.length === 0 ? (
          <EmptyState
            title={q || filter !== "all" ? "No matching orders" : "No orders here"}
            note={
              q || filter !== "all"
                ? "Try clearing the search or switching status filters."
                : "New guest orders appear instantly in this list."
            }
            action={
              (q || filter !== "all") && (
                <button
                  type="button"
                  className="btn-outline btn-sm"
                  onClick={() => {
                    setFilter("all");
                    setQuery("");
                  }}
                >
                  Clear filters
                </button>
              )
            }
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {orders.map((o) => {
              const tableCode = isLive() ? tableDisplay(o.tableId) : o.tableId;
              const orderTotal = o.items.reduce((a, i) => a + i.unitPrice * i.qty, 0);
              const itemCount = o.items.reduce((a, i) => a + i.qty, 0);
              return (
                <article key={o.id} className="card flex flex-col overflow-hidden">
                  <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-md bg-cream-100 px-2 py-0.5 text-xs font-semibold tabular-nums text-ink-900">
                          {tableCode}
                        </span>
                        <span className="text-sm font-semibold tabular-nums text-ink-900">
                          #{o.id}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center gap-1.5 text-xs text-ink-500">
                        <span className="truncate">{o.waiterName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Batch {o.batch}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex shrink-0 items-center gap-1 tabular-nums text-ink-500">
                          <Clock3 className="h-3 w-3" />
                          {timeAgo(o.receivedAt)}
                        </span>
                      </div>
                    </div>
                    <span className={`${ORDER_CHIP[o.status]} shrink-0`}>{ORDER_LABEL[o.status]}</span>
                  </div>

                  <div className="flex-1 divide-y divide-line/80 px-4 text-[13px]">
                    {o.items.map((i) => (
                      <div key={i.id} className="py-2">
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="flex min-w-0 items-baseline gap-1.5">
                            <span className="w-6 shrink-0 font-semibold tabular-nums text-ink-900">
                              {i.qty}×
                            </span>
                            <span className="truncate text-ink-800">{i.name}</span>
                          </div>
                          <span className="shrink-0 font-medium tabular-nums text-ink-900">
                            {rupee(i.unitPrice * i.qty)}
                          </span>
                        </div>
                        {i.note && (
                          <div className="ml-7 mt-0.5 text-xs text-amber-700">{i.note}</div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-dashed border-ink-300/80 bg-cream-50/70 px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-ink-500 tabular-nums">
                        Total · {itemCount} {itemCount === 1 ? "item" : "items"}
                      </span>
                      <span className="text-[15px] font-semibold tabular-nums text-ink-900">
                        {rupee(orderTotal)}
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between border-t border-line/70 pt-2">
                      <span className="text-xs text-ink-400">Table {tableCode}</span>
                      <Link
                        to={`/waiter/tables/${o.tableId}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-brand-700 transition-colors hover:text-brand-800 hover:underline"
                      >
                        Open table <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
