import { outstandingBillPaise } from "@/utils/operationalMetrics";
import { useAuth } from "@/api/client";
import { liveRestaurantIdentity } from "@/utils/liveIdentity";
import { useEffect, useMemo, useState } from "react";
import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type SortingState,
} from "@tanstack/react-table";
import {
  ArrowUpDown,
  Banknote,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Plus,
  Printer,
  ReceiptText,
  Search,
  Smartphone,
  Split,
  X,
} from "lucide-react";
import { LiveCounterPayment } from "@/features/live/LiveTools";
import { EmptyState, PageHeader } from "@/components/common/ui";
import { RESTAURANT } from "@/data/seed";
import { isLive, tableDisplay, useProductStore as useStore } from "@/store/useProductStore";
import { GST_RATE, rupee, rupee2, tableFloor, timeAgo } from "@/utils/format";
import type { Bill, BillStatus, FloorZone, PaymentMethod } from "@/types";

type StatusFilter = "ALL" | "PENDING" | "PAID";
type MethodFilter = "ALL" | PaymentMethod;
type DiscountPct = 0 | 5 | 10;

interface LedgerRow {
  id: string;
  displayId: string;
  tableId: string;
  tableCode: string;
  floor: FloorZone;
  floorShort: string;
  itemCount: number;
  subtotal: number;
  gst: number;
  total: number;
  method: PaymentMethod | "";
  status: BillStatus;
  requestedAt: number;
  paidAt?: number;
  itemNames: string;
  bill: Bill;
}

const METHODS: Array<{ key: PaymentMethod; icon: React.ReactNode; note: string }> = [
  { key: "UPI", icon: <Smartphone className="h-4 w-4" />, note: "Instant transfer" },
  { key: "Cash", icon: <Banknote className="h-4 w-4" />, note: "At counter" },
  { key: "Card", icon: <CreditCard className="h-4 w-4" />, note: "Terminal" },
  { key: "Split", icon: <Split className="h-4 w-4" />, note: "Multi-tender" },
];

const METHOD_FILTERS: MethodFilter[] = ["ALL", "UPI", "Cash", "Card", "Split", "Online", "Unknown"];
const DISCOUNT_OPTIONS: DiscountPct[] = [0, 5, 10];
const QUICK_CASH_NOTES = [500, 1000, 2000];

const STATUS_BADGE: Record<BillStatus, string> = {
  PAID: "chip-green",
  PENDING: "chip bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/80",
  VOID: "chip-neutral",
  WRITTEN_OFF: "chip-neutral",
};

const FLOOR_SHORT: Record<FloorZone, string> = {
  "Main dining area": "Main",
  "First floor": "First",
  "Second floor": "Second",
  "Third floor": "Third",
};

const billFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    text: sortFn_text,
  },
  columnMeta: {} as { align?: "left" | "right" },
});

const columnHelper = createColumnHelper<typeof billFeatures, LedgerRow>();

const BILL_COLUMNS = columnHelper.columns([
  columnHelper.accessor("displayId", {
    id: "bill",
    header: "Bill",
    sortFn: "alphanumeric",
    cell: (info) => {
      const row = info.row.original;
      return (
        <div>
          <div className="font-semibold tabular-nums text-ink-900">{row.displayId}</div>
          <div className="text-[11px] tabular-nums text-ink-400">
            {timeAgo(row.status === "PAID" && row.paidAt ? row.paidAt : row.requestedAt)}
          </div>
        </div>
      );
    },
  }),
  columnHelper.accessor("tableCode", {
    id: "table",
    header: "Table",
    sortFn: "alphanumeric",
    cell: (info) => (
      <span className="font-medium tabular-nums text-ink-800">{info.getValue()}</span>
    ),
  }),
  columnHelper.accessor("floor", {
    id: "floor",
    header: "Floor",
    sortFn: "text",
    cell: (info) => (
      <span className="text-xs text-ink-600">{info.row.original.floorShort}</span>
    ),
  }),
  columnHelper.accessor("itemCount", {
    id: "items",
    header: "Items",
    sortFn: "basic",
    meta: { align: "right" },
    cell: (info) => (
      <span className="tabular-nums text-ink-500">{info.getValue()}</span>
    ),
  }),
  columnHelper.accessor("subtotal", {
    id: "subtotal",
    header: "Subtotal",
    sortFn: "basic",
    meta: { align: "right" },
    cell: (info) => (
      <span className="tabular-nums text-ink-700">{rupee(info.getValue())}</span>
    ),
  }),
  columnHelper.accessor("gst", {
    id: "gst",
    header: "GST",
    sortFn: "basic",
    meta: { align: "right" },
    cell: (info) => (
      <span className="tabular-nums text-ink-500">{rupee2(info.getValue())}</span>
    ),
  }),
  columnHelper.accessor("total", {
    id: "total",
    header: "Total",
    sortFn: "basic",
    meta: { align: "right" },
    cell: (info) => (
      <span className="font-semibold tabular-nums text-ink-900">
        {rupee2(info.getValue())}
      </span>
    ),
  }),
  columnHelper.accessor("method", {
    id: "method",
    header: "Method",
    sortFn: "text",
    cell: (info) => {
      const value = info.getValue();
      return value ? (
        <span className="inline-flex rounded-md border border-line bg-slate-50 px-2 py-0.5 text-xs font-medium text-ink-700">
          {value}
        </span>
      ) : (
        <span className="text-ink-400">—</span>
      );
    },
  }),
  columnHelper.accessor("status", {
    id: "status",
    header: "Status",
    sortFn: "text",
    cell: (info) => {
      const value = info.getValue();
      return <span className={STATUS_BADGE[value]}>{value}</span>;
    },
  }),
]);

function clockTime(at: number, timezone?: string): string {
  if (!Number.isFinite(at)) return "Time unavailable";
  return new Date(at).toLocaleTimeString("en-IN", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function Billing() {
  const s = useStore();
  const live = isLive();
  const auth = useAuth();
  const identity = liveRestaurantIdentity(auth.user);
  const timezone = auth.user?.restaurantTimezone;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingSelectTableId, setPendingSelectTableId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [methodFilter, setMethodFilter] = useState<MethodFilter>("ALL");
  const [sorting, setSorting] = useState<SortingState>([]);

  const [method, setMethod] = useState<PaymentMethod>("UPI");
  const [discountPct, setDiscountPct] = useState<DiscountPct>(0);
  const [settling, setSettling] = useState(false);
  const [cashTendered, setCashTendered] = useState<string>("");
  const [reference, setReference] = useState<string>("");

  const bills = useMemo(
    () => [...s.bills].sort((a, b) => (Number.isFinite(b.requestedAt) ? b.requestedAt : 0) - (Number.isFinite(a.requestedAt) ? a.requestedAt : 0)),
    [s.bills]
  );

  const outstanding = useMemo(
    () => bills.filter((b) => b.status === "PENDING"),
    [bills]
  );
  const paidBills = useMemo(
    () => bills.filter((b) => b.status === "PAID"),
    [bills]
  );
  const pendingTotal = useMemo(
    () => outstandingBillPaise(outstanding,live),
    [outstanding,live]
  );

  // Build quick-bill chips for currently occupied tables without a pending bill yet.
  const quickBillTables = useMemo(() => {
    const pendingTableIds = new Set(outstanding.map((b) => b.tableId));
    return s.tables
      .filter((t) => t.status === "OCCUPIED" && !pendingTableIds.has(t.id))
      .map((t) => {
        const lastPaid = s.bills
          .filter((b) => b.tableId === t.id && b.status === "PAID")
          .sort((a, b) => (b.paidAt ?? b.requestedAt) - (a.paidAt ?? a.requestedAt))[0];
        const since = live ? 0 : lastPaid ? lastPaid.paidAt ?? lastPaid.requestedAt : 0;
        const activeOrders = s.ordersForTable(t.id).filter((o) => o.receivedAt > since);
        const items = activeOrders.flatMap((o) => o.items);
        const activeTotal = items.reduce(
          (sum, item) => sum + item.qty * item.unitPrice + (item.addOnTotal ?? 0) * item.qty,
          0
        );
        const floor = tableFloor(t);
        const tableCode = live ? tableDisplay(t.id) : t.label ?? t.id;
        return {
          table: t,
          tableCode,
          floor,
          floorShort: live ? floor : FLOOR_SHORT[floor],
          activeTotal,
          itemCount: items.reduce((sum, item) => sum + item.qty, 0),
        };
      })
      .sort((a, b) => b.activeTotal - a.activeTotal);
  }, [s.tables, s.bills, s.orders, outstanding, live]);

  const billableOccupied = useMemo(
    () => quickBillTables.filter((entry) => entry.activeTotal > 0),
    [quickBillTables]
  );
  const emptyOccupiedCount = quickBillTables.length - billableOccupied.length;

  // Map bills into ledger rows enriched with table code & floor.
  const allRows = useMemo<LedgerRow[]>(() => {
    return bills.map((b) => {
      const table = s.tableById(b.tableId);
      const tableCode = live ? tableDisplay(b.tableId) : table?.label ?? b.tableId;
      const floor = tableFloor(table ?? { id: b.tableId, ...(live ? {section:null} : {}) });
      return {
        id: b.id,
        displayId: b.displayId ?? b.id,
        tableId: b.tableId,
        tableCode,
        floor,
        floorShort: live ? floor : FLOOR_SHORT[floor],
        itemCount: b.lines.reduce((sum, l) => sum + l.qty, 0),
        subtotal: b.subtotal,
        gst: b.gst,
        total: b.total,
        method: b.method ?? "",
        status: b.status,
        requestedAt: b.requestedAt,
        paidAt: b.paidAt,
        itemNames: b.lines.map((l) => l.name).join(" "),
        bill: b,
      };
    });
  }, [bills, s.tables, live]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((row) => {
      if (statusFilter !== "ALL" && row.status !== statusFilter) return false;
      if (methodFilter !== "ALL" && row.method !== methodFilter) return false;
      if (q) {
        const hay = `${row.displayId} ${row.id} ${row.tableCode} ${row.floor} ${row.floorShort} ${row.itemNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allRows, statusFilter, methodFilter, search]);

  const table = useTable({
    features: billFeatures,
    columns: BILL_COLUMNS,
    data: filteredRows,
    state: { sorting },
    onSortingChange: setSorting,
  });

  // Auto-select the newly generated bill after clicking a quick-bill chip.
  useEffect(() => {
    if (!pendingSelectTableId) return;
    const match = bills.find(
      (b) => b.tableId === pendingSelectTableId && b.status === "PENDING"
    );
    if (match) {
      setSelectedId(match.id);
      setPendingSelectTableId(null);
    }
  }, [bills, pendingSelectTableId]);

  // Default-select first pending bill, else most recent bill.
  useEffect(() => {
    if (selectedId && bills.some((b) => b.id === selectedId)) return;
    const fallback = outstanding[0] ?? bills[0] ?? null;
    setSelectedId(fallback ? fallback.id : null);
  }, [bills, outstanding, selectedId]);

  const selectedBill = useMemo(
    () => (selectedId ? bills.find((b) => b.id === selectedId) ?? null : null),
    [bills, selectedId]
  );

  const selectedRow = useMemo(
    () => (selectedId ? allRows.find((r) => r.id === selectedId) ?? null : null),
    [allRows, selectedId]
  );

  // Reset per-bill cashier controls whenever selection changes.
  useEffect(() => {
    setDiscountPct(0);
    setReference("");
    if (selectedBill) {
      setCashTendered(selectedBill.total.toFixed(2));
      if (selectedBill.method) setMethod(selectedBill.method);
      else setMethod("UPI");
    } else {
      setCashTendered("");
    }
  }, [selectedBill?.id]);

  // Compute live preview discount & cash change.
  const preview = useMemo(() => {
    if (!selectedBill) {
      return { discountAmount: 0, gstAmount: 0, grandTotal: 0 };
    }
    if (live || discountPct === 0 || selectedBill.status !== "PENDING") {
      return {
        discountAmount: selectedBill.discount ?? 0,
        gstAmount: selectedBill.gst,
        grandTotal: selectedBill.total,
      };
    }
    const discountAmount = Math.round(selectedBill.subtotal * (discountPct / 100) * 100) / 100;
    const taxable = Math.max(0, selectedBill.subtotal - discountAmount);
    const gstAmount = Math.round(taxable * GST_RATE * 100) / 100;
    const grandTotal = Math.round((taxable + gstAmount) * 100) / 100;
    return { discountAmount, gstAmount, grandTotal };
  }, [selectedBill, discountPct, live]);

  const tenderedNum = Number.parseFloat(cashTendered);
  const validTendered = Number.isFinite(tenderedNum) ? tenderedNum : 0;
  const cashDelta = Math.round((validTendered - preview.grandTotal) * 100) / 100;

  const hasFilters = search.trim() !== "" || statusFilter !== "ALL" || methodFilter !== "ALL";

  const handleQuickBill = (tableId: string) => {
    setPendingSelectTableId(tableId);
    if (statusFilter === "PAID") setStatusFilter("ALL");
    if (methodFilter !== "ALL") setMethodFilter("ALL");
    s.requestTableBill(tableId);
  };

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setMethodFilter("ALL");
  };

  const handleSettle = () => {
    if (!selectedBill || selectedBill.status !== "PENDING" || settling) return;
    setSettling(true);
    try {
      s.completeDemoPayment(selectedBill.tableId, method, reference.trim() || undefined);
    } finally {
      window.setTimeout(() => setSettling(false), 300);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px]">
      <div className="print:hidden">
        <PageHeader
          title="Billing"
          subtitle="GST invoices, quick-bill generation, and counter settlement."
          action={
            selectedBill ? (
              <button
                type="button"
                className="btn-outline"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" />
                Print GST receipt
              </button>
            ) : undefined
          }
        />

        {/* Settlement KPI strip */}
        <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line lg:grid-cols-4">
          <div className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-ink-500">Awaiting collection</div>
            <div className="num mt-1 text-2xl text-ink-900">{pendingTotal == null ? "Unavailable" : rupee2(pendingTotal / 100)}</div>
            <div className="mt-0.5 text-xs tabular-nums text-ink-400">
              {outstanding.length === 0
                ? "All bills settled"
                : `${outstanding.length} pending bill${outstanding.length === 1 ? "" : "s"}`}
            </div>
          </div>
          <div className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-ink-500">Open bills</div>
            <div className="num mt-1 text-2xl text-ink-900">{outstanding.length}</div>
            <div className="mt-0.5 text-xs tabular-nums text-ink-400">
              {billableOccupied.length > 0
                ? `${billableOccupied.length} occupied ready to bill`
                : "No unbilled orders"}
            </div>
          </div>
          <div className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-ink-500">Collected today</div>
            <div className="num mt-1 text-2xl text-ink-900">{rupee(s.collectedToday())}</div>
            <div className="mt-0.5 text-xs tabular-nums text-ink-400">
              {paidBills.length} settled invoice{paidBills.length === 1 ? "" : "s"}
            </div>
          </div>
          <div className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-ink-500">Total bills</div>
            <div className="num mt-1 text-2xl text-ink-900">{bills.length}</div>
            <div className="mt-0.5 text-xs tabular-nums text-ink-400">
              Avg bill {rupee(s.avgBill())}
            </div>
          </div>
        </div>

        {/* Quick-Bill Occupied Tables strip */}
        {quickBillTables.length > 0 && (
          <section className="card mt-4 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold text-ink-700">
                Quick-bill occupied tables
              </span>
              {billableOccupied.map((entry) => (
                <button
                  key={entry.table.id}
                  type="button"
                  onClick={() => handleQuickBill(entry.table.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-ink-800 transition-colors hover:border-brand-600 hover:bg-brand-50/70 hover:text-brand-800"
                >
                  <Plus className="h-3.5 w-3.5 text-brand-600" />
                  <span className="font-semibold tabular-nums">{entry.tableCode}</span>
                  <span className="text-ink-400">·</span>
                  <span className="text-ink-600">{entry.floorShort}</span>
                  <span className="text-ink-400">·</span>
                  <span className="font-semibold tabular-nums text-ink-900">
                    {rupee(entry.activeTotal)}
                  </span>
                  <span className="text-ink-400">—</span>
                  <span className="font-medium text-brand-700">Create bill</span>
                </button>
              ))}
              {billableOccupied.length === 0 && (
                <span className="text-xs text-ink-500">
                  No occupied tables with unbilled order items right now.
                </span>
              )}
              {emptyOccupiedCount > 0 && (
                <span className="text-xs tabular-nums text-ink-400">
                  {billableOccupied.length > 0 ? "· " : ""}
                  {emptyOccupiedCount} seated without active orders
                </span>
              )}
            </div>
          </section>
        )}
      </div>

      {/* Split-View Workspace */}
      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[1fr_380px]">
        {/* Left — Dynamic Bill Ledger */}
        <section className="card min-w-0 overflow-hidden print:hidden">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 border-b border-line bg-white p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search bill ID, table, floor, or item..."
                  aria-label="Search bills"
                  className="input h-9 w-full pl-9 pr-8 text-[13px]"
                />
                {search && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-400 hover:bg-slate-100 hover:text-ink-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Status segmented control */}
              <div
                className="inline-flex rounded-lg border border-line bg-slate-50 p-0.5"
                role="tablist"
                aria-label="Filter bills by status"
              >
                {(
                  [
                    { key: "ALL", label: "All", count: bills.length },
                    { key: "PENDING", label: "Pending", count: outstanding.length },
                    { key: "PAID", label: "Paid", count: paidBills.length },
                  ] as const
                ).map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "bg-white text-brand-700 ring-1 ring-inset ring-line"
                          : "text-ink-600 hover:text-ink-900"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`tabular-nums ${
                          active ? "text-brand-600" : "text-ink-400"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Method filter row */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs text-ink-500">Method:</span>
                {METHOD_FILTERS.map((m) => {
                  const active = methodFilter === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setMethodFilter(m)}
                      className={`rounded-md border px-2 py-0.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-line bg-white text-ink-600 hover:bg-slate-50 hover:text-ink-900"
                      }`}
                    >
                      {m === "ALL" ? "All" : m}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 text-xs text-ink-500">
                <span className="tabular-nums">
                  {filteredRows.length} of {bills.length} shown
                </span>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="font-medium text-brand-700 hover:text-brand-800 hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Sortable Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead>
                {table.getHeaderGroups().map((group) => (
                  <tr
                    key={group.id}
                    className="border-b border-line bg-slate-50 text-left text-xs font-medium text-ink-500"
                  >
                    {group.headers.map((header) => {
                      const align = header.column.columnDef.meta?.align;
                      const sorted = header.column.getIsSorted();
                      const canSort = header.column.getCanSort();
                      const isItemsCol = header.column.id === "items";
                      return (
                        <th
                          key={header.id}
                          className={`px-2 py-2.5 font-medium first:pl-3.5 last:pr-3.5 ${
                            align === "right" ? "text-right" : "text-left"
                          } ${isItemsCol ? "hidden 2xl:table-cell" : ""}`}
                        >
                          {header.isPlaceholder ? null : canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              className={`inline-flex items-center gap-1 transition-colors hover:text-ink-900 ${
                                sorted ? "text-ink-900" : "text-ink-500"
                              } ${align === "right" ? "flex-row-reverse" : ""}`}
                            >
                              <span>
                                <table.FlexRender header={header} />
                              </span>
                              {sorted === "asc" ? (
                                <ChevronUp className="h-3.5 w-3.5 text-brand-600" />
                              ) : sorted === "desc" ? (
                                <ChevronDown className="h-3.5 w-3.5 text-brand-600" />
                              ) : (
                                <ArrowUpDown className="h-3 w-3 text-ink-300" />
                              )}
                            </button>
                          ) : (
                            <table.FlexRender header={header} />
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>

              <tbody className="divide-y divide-line/80 bg-white">
                {table.getRowModel().rows.length > 0 ? (
                  table.getRowModel().rows.map((row) => {
                    const isSelected = row.original.id === selectedId;
                    return (
                      <tr
                        key={row.id}
                        tabIndex={0}
                        aria-selected={isSelected}
                        onClick={() => setSelectedId(row.original.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedId(row.original.id);
                          }
                        }}
                        className={`cursor-pointer transition-colors focus:outline-none focus-visible:bg-brand-50/70 ${
                          isSelected
                            ? "bg-brand-50/70"
                            : "hover:bg-slate-50/80"
                        }`}
                      >
                        {row.getAllCells().map((cell, idx) => {
                          const align = cell.column.columnDef.meta?.align;
                          const isItemsCol = cell.column.id === "items";
                          return (
                            <td
                              key={cell.id}
                              className={`px-2 py-2.5 first:pl-3.5 last:pr-3.5 ${
                                align === "right" ? "text-right" : "text-left"
                              } ${isItemsCol ? "hidden 2xl:table-cell" : ""} ${
                                idx === 0 && isSelected
                                  ? "border-l-2 border-l-brand-600 pl-[12px]"
                                  : idx === 0
                                    ? "border-l-2 border-l-transparent pl-[14px]"
                                    : ""
                              }`}
                            >
                              <table.FlexRender cell={cell} />
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={BILL_COLUMNS.length} className="px-4 py-10">
                      <EmptyState
                        icon={<ReceiptText className="h-5 w-5" />}
                        title={bills.length === 0 ? "No bills yet" : "No matching bills"}
                        note={
                          bills.length === 0
                            ? "Bills appear here when guests request their bill or you quick-bill an occupied table."
                            : "Try clearing your search or switching status and payment method filters."
                        }
                        action={
                          hasFilters ? (
                            <button
                              type="button"
                              className="btn-outline"
                              onClick={handleClearFilters}
                            >
                              Clear filters
                            </button>
                          ) : undefined
                        }
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right — Live GST Thermal Receipt & Dynamic Settlement Panel */}
        <aside className="xl:sticky xl:top-20 xl:self-start">
          {selectedBill && selectedRow ? (
            <div className="card flex flex-col overflow-hidden bg-white xl:max-h-[calc(100vh-100px)] print:mx-auto print:max-h-none print:max-w-[380px] print:rounded-none print:border-dashed print:border-ink-400">
              {/* Thermal Receipt Header */}
              <div className="shrink-0 border-b border-dashed border-ink-300/90 px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-ink-900">
                      {live ? identity.name : `${RESTAURANT.name} · ${RESTAURANT.branch}`}
                    </div>
                    <div className="mt-0.5 text-xs text-ink-500">
                      {live ? identity.address : RESTAURANT.address}
                    </div>
                    {live && identity.gstin && <div className="text-xs text-ink-500">GSTIN {identity.gstin}</div>}
                  </div>
                  <span className={STATUS_BADGE[selectedBill.status]}>
                    {selectedBill.status}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold tabular-nums text-ink-900">
                      {selectedRow.displayId}
                    </span>
                    <span className="text-ink-300">·</span>
                    <span className="font-semibold tabular-nums text-ink-800">
                      Table {selectedRow.tableCode}
                    </span>
                    <span className="rounded border border-line bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-ink-600">
                      {selectedRow.floorShort}
                    </span>
                  </div>
                  <span className="tabular-nums text-ink-400">
                    {clockTime(selectedBill.requestedAt, timezone)} · {timeAgo(selectedBill.requestedAt)}
                  </span>
                </div>
              </div>

              {/* Scrollable receipt body so Pay bar never covers line items or totals */}
              <div className="min-h-0 flex-1 overflow-y-auto print:overflow-visible">
              {/* Itemized Lines */}
              <div className="divide-y divide-line/80 px-4 text-[13px]">
                {selectedBill.lines.map((line, idx) => (
                  <div
                    key={`${line.name}-${idx}`}
                    className="flex items-baseline justify-between gap-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span className="w-6 shrink-0 font-semibold tabular-nums text-ink-900">
                        {line.qty}×
                      </span>
                      <span className="truncate text-ink-800">{line.name}</span>
                    </div>
                    <span className="shrink-0 font-medium tabular-nums text-ink-900">
                      {rupee2(line.amount)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Totals & Optional Preview Discount */}
              <div className="border-t border-line bg-slate-50/70 px-4 py-3 text-[13px]">
                <div className="flex justify-between py-0.5 text-ink-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{rupee2(selectedBill.subtotal)}</span>
                </div>

                {live && selectedBill.status === "PENDING" && <p className="text-xs text-ink-500 print:hidden">Discount changes are unavailable in this payment workflow. Saved backend totals are shown.</p>}
                {!live && selectedBill.status === "PENDING" && (
                  <div className="mt-1.5 flex items-center justify-between gap-2 py-0.5 print:hidden">
                    <span className="text-xs text-ink-500">
                      Discount <span className="text-ink-400">(preview)</span>
                    </span>
                    <div className="inline-flex rounded-md border border-line bg-white p-0.5">
                      {DISCOUNT_OPTIONS.map((pct) => {
                        const active = discountPct === pct;
                        return (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => setDiscountPct(pct)}
                            className={`rounded px-2 py-0.5 text-[11px] font-medium tabular-nums transition-colors ${
                              active
                                ? "bg-brand-600 text-white"
                                : "text-ink-600 hover:text-ink-900"
                            }`}
                          >
                            {pct}%
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {preview.discountAmount > 0 && (
                  <div className="flex justify-between py-0.5 text-emerald-700">
                    <span>
                      Discount
                      {!live && selectedBill.status === "PENDING" && discountPct > 0
                        ? ` (${discountPct}% preview)`
                        : ""}
                    </span>
                    <span className="tabular-nums">−{rupee2(preview.discountAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between py-0.5 text-ink-500">
                  <span>GST {live ? "(per item)" : `(${Math.round(GST_RATE * 100)}%)`}</span>
                  <span className="tabular-nums">{rupee2(preview.gstAmount)}</span>
                </div>

                {selectedBill.serviceCharge ? (
                  <div className="flex justify-between py-0.5 text-ink-500">
                    <span>Service charge</span>
                    <span className="tabular-nums">{rupee2(selectedBill.serviceCharge)}</span>
                  </div>
                ) : null}

                <div className="my-2.5 border-t border-dashed border-ink-300/90" />

                <div className="flex items-center justify-between text-[15px] font-semibold text-ink-900">
                  <span>Grand total</span>
                  <span className="tabular-nums">{rupee2(preview.grandTotal)}</span>
                </div>

                {!live && selectedBill.status === "PENDING" && discountPct > 0 && (
                  <p className="mt-1.5 text-[11px] leading-snug text-amber-700 print:hidden">
                    Discount toggle is preview only — settling records the saved bill total (
                    {rupee2(selectedBill.total)}).
                  </p>
                )}
              </div>

              </div>

              {/* Anchored Settlement Footer (never overlaps line items or totals) */}
              <div className="shrink-0 border-t border-line bg-white px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] print:hidden">
                {selectedBill.status === "PENDING" ? (
                  live ? (
                    <LiveCounterPayment billId={selectedBill.id} />
                  ) : (
                    <div className="space-y-2.5">
                      <div>
                        <div className="mb-1.5 text-xs font-medium text-ink-600">
                          Payment method
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {METHODS.map((m) => {
                            const active = method === m.key;
                            return (
                              <button
                                key={m.key}
                                type="button"
                                onClick={() => setMethod(m.key)}
                                aria-pressed={active}
                                className={`flex flex-col items-center justify-center gap-1 rounded-lg border px-1.5 py-2 text-center transition-colors ${
                                  active
                                    ? "border-brand-600 bg-brand-50/70 text-brand-900"
                                    : "border-line bg-white text-ink-800 hover:bg-slate-50"
                                }`}
                              >
                                <span
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                                    active
                                      ? "bg-brand-600 text-white"
                                      : "bg-slate-100 text-ink-500"
                                  }`}
                                >
                                  {m.icon}
                                </span>
                                <span className="text-xs font-semibold leading-none">
                                  {m.key}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {method === "Cash" && (
                        <div className="rounded-lg border border-line bg-slate-50/70 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="cash-tendered-input"
                              className="text-xs font-medium text-ink-600"
                            >
                              Cash tendered (₹)
                            </label>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setCashTendered(preview.grandTotal.toFixed(2))}
                                className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-medium text-ink-700 hover:border-brand-600 hover:text-brand-700"
                              >
                                Exact
                              </button>
                              {QUICK_CASH_NOTES.map((note) => (
                                <button
                                  key={note}
                                  type="button"
                                  onClick={() => setCashTendered(note.toFixed(2))}
                                  className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-medium tabular-nums text-ink-700 hover:border-brand-600 hover:text-brand-700"
                                >
                                  ₹{note.toLocaleString("en-IN")}
                                </button>
                              ))}
                            </div>
                          </div>

                          <input
                            id="cash-tendered-input"
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="0.01"
                            value={cashTendered}
                            onChange={(e) => setCashTendered(e.target.value)}
                            className="input mt-2 h-9 w-full bg-white text-right text-sm font-semibold tabular-nums"
                          />

                          <div className="mt-2.5 flex items-center justify-between text-xs">
                            <span className="text-ink-600">
                              {cashDelta >= 0 ? "Change to return" : "Short by"}
                            </span>
                            <span
                              className={`text-sm font-semibold tabular-nums ${
                                cashDelta >= 0 ? "text-emerald-700" : "text-rose-700"
                              }`}
                            >
                              {rupee2(Math.abs(cashDelta))}
                            </span>
                          </div>
                        </div>
                      )}

                      {method !== "Cash" && (
                        <div>
                          <label
                            htmlFor="payment-ref-input"
                            className="block text-xs font-medium text-ink-600"
                          >
                            Reference <span className="text-ink-400">(optional)</span>
                          </label>
                          <input
                            id="payment-ref-input"
                            type="text"
                            value={reference}
                            onChange={(e) => setReference(e.target.value)}
                            placeholder={
                              method === "UPI"
                                ? "UTR / UPI ref"
                                : method === "Card"
                                  ? "Terminal auth code"
                                  : "Split note"
                            }
                            className="input mt-1 h-9 w-full text-[13px]"
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        disabled={settling}
                        className="btn-primary min-h-[44px] w-full"
                        onClick={handleSettle}
                      >
                        {settling
                          ? "Processing…"
                          : import.meta.env.DEV
                            ? "Mark paid (demo simulation)"
                            : "Confirm payment"}
                      </button>
                    </div>
                  )
                ) : selectedBill.status === "PAID" ? (
                  <div className="space-y-3">
                    <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 p-3">
                      <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                        <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                        Settled
                      </div>
                      <dl className="mt-2 space-y-1.5 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-emerald-900/70">Settled at</dt>
                          <dd className="font-medium tabular-nums text-ink-800">
                            {selectedBill.paidAt
                              ? `${clockTime(selectedBill.paidAt, timezone)} · ${timeAgo(selectedBill.paidAt)}`
                              : "—"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-emerald-900/70">Method</dt>
                          <dd className="font-medium text-ink-800">
                            {selectedBill.method ?? "—"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-emerald-900/70">Receipt ref</dt>
                          <dd className="font-medium tabular-nums text-ink-800">
                            {selectedBill.paymentReference ?? selectedRow.displayId}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    {live && <LiveCounterPayment billId={selectedBill.id} />}
                  </div>
                ) : (
                  <p className="text-xs text-ink-500">
                    This bill is marked <span className="font-medium">{selectedBill.status}</span> and cannot be settled.
                  </p>
                )}

                <button
                  type="button"
                  className="btn-outline mt-3 w-full"
                  onClick={() => window.print()}
                >
                  <Printer className="h-4 w-4" />
                  Print GST receipt
                </button>
              </div>

              {/* Print-only footer */}
              <div className="hidden border-t border-dashed border-ink-300 px-4 py-3 text-center text-[11px] text-ink-500 print:block">
                <div>{!live && RESTAURANT.phone}</div>
                <div className="mt-0.5">Thank you for dining with us.</div>
              </div>
            </div>
          ) : (
            <div className="card p-6">
              <EmptyState
                icon={<ReceiptText className="h-5 w-5" />}
                title="Select a bill"
                note="Pick any invoice from the ledger to inspect its GST receipt and record settlement."
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
