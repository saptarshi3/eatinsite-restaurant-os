import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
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
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  ExternalLink,
  Layers,
  ReceiptText,
  Search,
  Smartphone,
  Split,
  Wallet,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { EmptyState, PageHeader } from "@/components/common/ui";
import { isLive, tableDisplay, useProductStore as useStore } from "@/store/useProductStore";
import { FLOOR_ZONES, rupee, rupee2, tableFloor, timeAgo } from "@/utils/format";
import type { Bill, FloorZone, Payment, PaymentMethod } from "@/types";

type PaymentStatus = Payment["status"];
type StatusFilter = "ALL" | PaymentStatus;
type MethodFilter = "ALL" | PaymentMethod;

interface PaymentRow {
  id: string;
  shortId: string;
  billId: string;
  billDisplayId: string;
  tableId: string;
  tableCode: string;
  floor: FloorZone;
  floorShort: string;
  method: PaymentMethod;
  amount: number;
  status: PaymentStatus;
  at: number;
  reference: string;
  itemNames: string;
  bill: Bill | null;
}

interface MethodSlice {
  method: PaymentMethod;
  count: number;
  amount: number;
  share: number;
  color: string;
}

interface FloorDatum {
  floor: FloorZone;
  label: string;
  amount: number;
  count: number;
  share: number;
}

const METHOD_ORDER: PaymentMethod[] = ["UPI", "Cash", "Card", "Split", "Online", "Unknown"];
const METHOD_FILTERS: MethodFilter[] = ["ALL", ...METHOD_ORDER];

const METHOD_COLOR: Record<PaymentMethod, string> = {
  UPI: "#1D4ED8",
  Cash: "#0F766E",
  Card: "#475569",
  Split: "#D97706",
  Online: "#334155",
  Unknown: "#64748B",
};

const METHOD_ICON: Record<PaymentMethod, React.ReactNode> = {
  UPI: <Smartphone className="h-3.5 w-3.5" strokeWidth={1.75} />,
  Cash: <Banknote className="h-3.5 w-3.5" strokeWidth={1.75} />,
  Card: <CreditCard className="h-3.5 w-3.5" strokeWidth={1.75} />,
  Split: <Split className="h-3.5 w-3.5" strokeWidth={1.75} />,
  Online: <Wallet className="h-3.5 w-3.5" strokeWidth={1.75} />,
  Unknown: <ReceiptText className="h-3.5 w-3.5" strokeWidth={1.75} />,
};

const STATUS_LABEL: Record<PaymentStatus, string> = {
  PAID: "Paid",
  PENDING: "Pending",
  REFUNDED: "Refunded",
  FAILED: "Failed",
};

const STATUS_BADGE: Record<PaymentStatus, string> = {
  PAID: "chip-green",
  PENDING: "chip-amber",
  REFUNDED: "chip bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200/80",
  FAILED: "chip-red",
};

const FLOOR_SHORT: Record<FloorZone, string> = {
  "Main dining area": "Main",
  "First floor": "1F",
  "Second floor": "2F",
  "Third floor": "3F",
};

const FLOOR_AXIS_LABEL: Record<FloorZone, string> = {
  "Main dining area": "Main dining",
  "First floor": "First floor",
  "Second floor": "Second floor",
  "Third floor": "Third floor",
};

function shortPaymentId(id: string): string {
  return id.length > 10 ? id.slice(0, 8) : id;
}

function clockTime(at: number): string {
  if (!Number.isFinite(at)) return "—";
  return new Date(at).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function fullTimestamp(at: number): string {
  if (!Number.isFinite(at)) return "—";
  return new Date(at).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function csvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function downloadPaymentsCsv(rows: PaymentRow[]) {
  const header = [
    "Payment ID",
    "Bill ID",
    "Timestamp",
    "Table",
    "Floor",
    "Method",
    "Amount (INR)",
    "Status",
    "Reference",
    "Items",
  ];
  const body = rows.map((row) => [
    row.id,
    row.billDisplayId,
    Number.isFinite(row.at) ? new Date(row.at).toISOString() : "",
    row.tableCode,
    row.floor,
    row.method,
    row.amount.toFixed(2),
    STATUS_LABEL[row.status],
    row.reference,
    row.itemNames,
  ]);
  const csv = [header, ...body].map((line) => line.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const dateTag = new Date().toISOString().slice(0, 10);
  const link = document.createElement("a");
  link.href = url;
  link.download = `tableflow-payments-${dateTag}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const paymentFeatures = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    text: sortFn_text,
  },
  columnMeta: {} as { align?: "left" | "right" },
});

const columnHelper = createColumnHelper<typeof paymentFeatures, PaymentRow>();

const PAYMENT_COLUMNS = columnHelper.columns([
  columnHelper.accessor("at", {
    id: "time",
    header: "Time",
    sortFn: "basic",
    cell: (info) => {
      const at = info.getValue();
      return (
        <div className="whitespace-nowrap">
          <div className="font-medium tabular-nums text-ink-900">{clockTime(at)}</div>
          <div className="text-[11px] tabular-nums text-ink-400">
            {Number.isFinite(at) ? timeAgo(at) : "—"}
          </div>
        </div>
      );
    },
  }),
  columnHelper.accessor("shortId", {
    id: "payment",
    header: "Payment",
    sortFn: "alphanumeric",
    cell: (info) => (
      <span
        className="font-medium tabular-nums text-ink-800"
        title={info.row.original.id}
      >
        {info.getValue()}
      </span>
    ),
  }),
  columnHelper.accessor("billDisplayId", {
    id: "bill",
    header: "Bill",
    sortFn: "alphanumeric",
    cell: (info) => (
      <span
        className="whitespace-nowrap tabular-nums text-ink-700"
        title={info.row.original.billId}
      >
        {info.getValue()}
      </span>
    ),
  }),
  columnHelper.accessor("tableCode", {
    id: "table",
    header: "Table",
    sortFn: "alphanumeric",
    cell: (info) => (
      <span className="whitespace-nowrap font-medium tabular-nums text-ink-800">
        {info.getValue()}
      </span>
    ),
  }),
  columnHelper.accessor("floor", {
    id: "floor",
    header: "Floor",
    sortFn: "text",
    cell: (info) => (
      <span
        className="whitespace-nowrap text-xs text-ink-600"
        title={info.getValue()}
      >
        {info.row.original.floorShort}
      </span>
    ),
  }),
  columnHelper.accessor("method", {
    id: "method",
    header: "Method",
    sortFn: "text",
    cell: (info) => {
      const value = info.getValue();
      return (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-line bg-slate-50 px-2 py-0.5 text-xs font-medium text-ink-700">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: METHOD_COLOR[value] }}
          />
          {value}
        </span>
      );
    },
  }),
  columnHelper.accessor("amount", {
    id: "amount",
    header: "Amount",
    sortFn: "basic",
    meta: { align: "right" },
    cell: (info) => (
      <span className="whitespace-nowrap font-semibold tabular-nums text-ink-900">
        {rupee2(info.getValue())}
      </span>
    ),
  }),
  columnHelper.accessor("status", {
    id: "status",
    header: "Status",
    sortFn: "text",
    cell: (info) => {
      const value = info.getValue();
      return <span className={STATUS_BADGE[value]}>{STATUS_LABEL[value]}</span>;
    },
  }),
]);

export default function Payments() {
  const s = useStore();
  const live = isLive();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [methodFilter, setMethodFilter] = useState<MethodFilter>("ALL");
  const [sorting, setSorting] = useState<SortingState>([{ id: "time", desc: true }]);
  const [hoveredMethod, setHoveredMethod] = useState<PaymentMethod | null>(null);

  // Build bill lookup map for fast itemized linkage.
  const billMap = useMemo(() => {
    const map = new Map<string, Bill>();
    for (const b of s.bills) map.set(b.id, b);
    return map;
  }, [s.bills]);

  // Enrich payments with table code, floor zone, and linked bill details.
  const allRows = useMemo<PaymentRow[]>(() => {
    return [...s.payments]
      .sort((a, b) => b.at - a.at)
      .map((p) => {
        const bill = billMap.get(p.billId) ?? null;
        const table = s.tableById(p.tableId);
        const tableCode = live ? tableDisplay(p.tableId) : table?.label ?? p.tableId;
        const floor = tableFloor(table ?? { id: p.tableId, ...(live ? {section:null} : {}) });
        return {
          id: p.id,
          shortId: shortPaymentId(p.id),
          billId: p.billId,
          billDisplayId: bill?.displayId ?? p.billId,
          tableId: p.tableId,
          tableCode,
          floor,
          floorShort: isLive() ? floor : FLOOR_SHORT[floor],
          method: p.method,
          amount: p.amount,
          status: p.status,
          at: p.at,
          reference: p.reference ?? "",
          itemNames: bill ? bill.lines.map((l) => l.name).join(", ") : "",
          bill,
        };
      });
  }, [s.payments, s.tables, billMap, live]);

  // Status counts for segmented control & KPI strip.
  const statusCounts = useMemo(() => {
    const counts: Record<PaymentStatus, number> = {
      PAID: 0,
      PENDING: 0,
      REFUNDED: 0,
      FAILED: 0,
    };
    for (const row of allRows) counts[row.status] += 1;
    return counts;
  }, [allRows]);

  const paidRows = useMemo(() => allRows.filter((r) => r.status === "PAID"), [allRows]);
  const paidTotal = useMemo(() => paidRows.reduce((sum, r) => sum + r.amount, 0), [paidRows]);
  const avgPaid = paidRows.length > 0 ? paidTotal / paidRows.length : 0;
  const successRate =
    allRows.length > 0 ? Math.round((paidRows.length / allRows.length) * 100) : 0;

  const attentionRows = useMemo(
    () => allRows.filter((r) => r.status === "PENDING" || r.status === "FAILED"),
    [allRows]
  );
  const attentionTotal = useMemo(
    () => attentionRows.reduce((sum, r) => sum + r.amount, 0),
    [attentionRows]
  );

  // Payment method mix (paid transactions).
  const methodSlices = useMemo<MethodSlice[]>(() => {
    return METHOD_ORDER.map((method) => {
      const matches = paidRows.filter((r) => r.method === method);
      const amount = matches.reduce((sum, r) => sum + r.amount, 0);
      return {
        method,
        count: matches.length,
        amount,
        share: paidTotal > 0 ? (amount / paidTotal) * 100 : 0,
        color: METHOD_COLOR[method],
      };
    });
  }, [paidRows, paidTotal]);

  const activeSlices = useMemo(
    () => methodSlices.filter((slice) => slice.amount > 0),
    [methodSlices]
  );

  const hoveredSlice = useMemo(
    () => (hoveredMethod ? methodSlices.find((m) => m.method === hoveredMethod) ?? null : null),
    [hoveredMethod, methodSlices]
  );

  // Collections by floor (paid transactions across all 4 FLOOR_ZONES).
  const floorData = useMemo<FloorDatum[]>(() => {
    return (isLive() ? [...new Set(allRows.map(row => row.floor))] : FLOOR_ZONES).map((floor) => {
      const matches = paidRows.filter((r) => r.floor === floor);
      const amount = matches.reduce((sum, r) => sum + r.amount, 0);
      return {
        floor,
        label: live ? floor : FLOOR_AXIS_LABEL[floor],
        amount,
        count: matches.length,
        share: paidTotal > 0 ? (amount / paidTotal) * 100 : 0,
      };
    });
  }, [paidRows, paidTotal, allRows, live]);

  const maxFloorAmount = useMemo(
    () => Math.max(...floorData.map((d) => d.amount), 0),
    [floorData]
  );

  // Filtered ledger rows.
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((row) => {
      if (statusFilter !== "ALL" && row.status !== statusFilter) return false;
      if (methodFilter !== "ALL" && row.method !== methodFilter) return false;
      if (q) {
        const hay = `${row.id} ${row.billId} ${row.billDisplayId} ${row.tableCode} ${row.floor} ${row.floorShort} ${row.reference} ${row.itemNames}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allRows, statusFilter, methodFilter, search]);

  const hasFilters = search.trim() !== "" || statusFilter !== "ALL" || methodFilter !== "ALL";

  const table = useTable({
    features: paymentFeatures,
    columns: PAYMENT_COLUMNS,
    data: filteredRows,
    state: { sorting },
    onSortingChange: setSorting,
  });

  // Maintain valid selection within the available payments (prefer visible filtered row).
  useEffect(() => {
    if (selectedId && filteredRows.some((r) => r.id === selectedId)) return;
    if (filteredRows.length > 0) {
      setSelectedId(filteredRows[0].id);
      return;
    }
    if (selectedId && allRows.some((r) => r.id === selectedId)) return;
    setSelectedId(allRows[0]?.id ?? null);
  }, [filteredRows, allRows, selectedId]);

  const selectedRow = useMemo(
    () => (selectedId ? allRows.find((r) => r.id === selectedId) ?? null : null),
    [allRows, selectedId]
  );

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setMethodFilter("ALL");
  };

  const handleExportCsv = () => {
    if (filteredRows.length === 0) return;
    downloadPaymentsCsv(filteredRows);
  };

  const handleRecordCash = (row: PaymentRow) => {
    if (row.status !== "PENDING" || !row.billId) return;
    s.recordCounterPayment(row.billId);
  };

  const statusTabs: Array<{ key: StatusFilter; label: string; count: number }> = [
    { key: "ALL", label: "All", count: allRows.length },
    { key: "PAID", label: "Paid", count: statusCounts.PAID },
    { key: "PENDING", label: "Pending", count: statusCounts.PENDING },
    { key: "REFUNDED", label: "Refunded", count: statusCounts.REFUNDED },
    { key: "FAILED", label: "Failed", count: statusCounts.FAILED },
  ];

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        title="Payments"
        subtitle="Transaction analytics, method breakdown, and settlement ledger."
        action={
          <>
            <Link to="/owner/billing" className="btn-outline">
              <ReceiptText className="h-4 w-4" strokeWidth={1.75} />
              Billing console
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredRows.length === 0}
              className="btn-primary disabled:cursor-not-allowed disabled:opacity-50"
              title={
                filteredRows.length === 0
                  ? "No transactions to export"
                  : `Export ${filteredRows.length} filtered transaction${filteredRows.length === 1 ? "" : "s"}`
              }
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              Export CSV
            </button>
          </>
        }
      />

      {/* 4-column flat hairline KPI strip */}
      <div className="mt-5 overflow-hidden rounded-xl border border-line bg-line">
        <div className="grid grid-cols-2 gap-px lg:grid-cols-4">
          <div className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-ink-500">Total collected</div>
            <div className="mt-1.5 text-[22px] font-semibold leading-tight tracking-[-0.02em] tabular-nums text-ink-900">
              {rupee(paidTotal)}
            </div>
            <div className="mt-1 text-xs tabular-nums text-ink-500">
              {paidRows.length} paid transaction{paidRows.length === 1 ? "" : "s"}
            </div>
          </div>

          <div className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-ink-500">Avg transaction</div>
            <div className="mt-1.5 text-[22px] font-semibold leading-tight tracking-[-0.02em] tabular-nums text-ink-900">
              {rupee(avgPaid)}
            </div>
            <div className="mt-1 text-xs text-ink-500">
              {paidRows.length > 0 ? "Across paid settlements" : "No paid transactions yet"}
            </div>
          </div>

          <div className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-ink-500">Success rate</div>
            <div className="mt-1.5 text-[22px] font-semibold leading-tight tracking-[-0.02em] tabular-nums text-ink-900">
              {successRate}%
            </div>
            <div className="mt-1 text-xs tabular-nums text-ink-500">
              {allRows.length > 0
                ? `${paidRows.length} of ${allRows.length} settled`
                : "No recorded attempts"}
            </div>
          </div>

          <div className="bg-white px-5 py-4">
            <div className="text-xs font-medium text-ink-500">Pending / failed</div>
            <div className="mt-1.5 text-[22px] font-semibold leading-tight tracking-[-0.02em] tabular-nums text-ink-900">
              {attentionRows.length} · {rupee(attentionTotal)}
            </div>
            <div className="mt-1 text-xs tabular-nums text-ink-500">
              {attentionRows.length > 0
                ? `${statusCounts.PENDING} pending · ${statusCounts.FAILED} failed`
                : "All settlements clear"}
            </div>
          </div>
        </div>
      </div>

      {/* Analytics row */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        {/* Payment method mix donut */}
        <section className="card flex flex-col p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="section-title">Payment method mix</h2>
              <p className="mt-0.5 text-sm text-ink-500">
                Share of settled collections by tender type.
              </p>
            </div>
            <span className="text-xs tabular-nums text-ink-500">
              {paidRows.length} paid
            </span>
          </div>

          {paidTotal > 0 ? (
            <div className="mt-4 flex flex-1 flex-col items-center gap-5 sm:flex-row sm:items-center">
              <div className="relative h-[200px] w-[200px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={activeSlices}
                      dataKey="amount"
                      nameKey="method"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={80}
                      paddingAngle={activeSlices.length > 1 ? 2 : 0}
                      stroke="none"
                      onMouseEnter={(_, idx) => {
                        const slice = activeSlices[idx];
                        if (slice) setHoveredMethod(slice.method);
                      }}
                      onMouseLeave={() => setHoveredMethod(null)}
                    >
                      {activeSlices.map((slice) => {
                        const dimmed =
                          hoveredMethod !== null && hoveredMethod !== slice.method;
                        return (
                          <Cell
                            key={slice.method}
                            fill={slice.color}
                            fillOpacity={dimmed ? 0.32 : 1}
                            style={{ cursor: "pointer", transition: "fill-opacity 140ms ease" }}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const slice = payload[0].payload as MethodSlice;
                        return (
                          <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink-700">
                            <div className="flex items-center gap-1.5 font-semibold text-ink-900">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: slice.color }}
                              />
                              {slice.method}
                            </div>
                            <div className="mt-1 tabular-nums text-ink-900">
                              {rupee(slice.amount)}
                            </div>
                            <div className="tabular-nums text-ink-500">
                              {slice.count} txn{slice.count === 1 ? "" : "s"} ·{" "}
                              {slice.share.toFixed(1)}%
                            </div>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                  <span className="text-[11px] font-medium text-ink-500">
                    {hoveredSlice ? hoveredSlice.method : "Total paid"}
                  </span>
                  <span className="mt-0.5 text-[15px] font-semibold leading-tight tabular-nums text-ink-900">
                    {rupee(hoveredSlice ? hoveredSlice.amount : paidTotal)}
                  </span>
                  <span className="mt-0.5 text-[11px] tabular-nums text-ink-400">
                    {hoveredSlice
                      ? `${hoveredSlice.share.toFixed(1)}%`
                      : `${paidRows.length} txn${paidRows.length === 1 ? "" : "s"}`}
                  </span>
                </div>
              </div>

              <div className="w-full min-w-0 flex-1">
                <div className="divide-y divide-line/80">
                  {methodSlices.map((slice) => {
                    const isHovered = hoveredMethod === slice.method;
                    return (
                      <div
                        key={slice.method}
                        onMouseEnter={() => {
                          if (slice.amount > 0) setHoveredMethod(slice.method);
                        }}
                        onMouseLeave={() => setHoveredMethod(null)}
                        className={`flex items-center justify-between gap-3 rounded-md px-2 py-2 text-[13px] transition-colors ${
                          isHovered ? "bg-slate-50" : ""
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-sm"
                            style={{
                              backgroundColor: slice.amount > 0 ? slice.color : "#E2E5EB",
                            }}
                          />
                          <span
                            className={`truncate font-medium ${
                              slice.amount > 0 ? "text-ink-900" : "text-ink-400"
                            }`}
                          >
                            {slice.method}
                          </span>
                          <span className="shrink-0 text-xs tabular-nums text-ink-400">
                            {slice.count}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-3 tabular-nums">
                          <span className="w-11 text-right text-xs text-ink-500">
                            {slice.amount > 0 ? `${Math.round(slice.share)}%` : "0%"}
                          </span>
                          <span
                            className={`w-[78px] text-right font-medium ${
                              slice.amount > 0 ? "text-ink-900" : "text-ink-400"
                            }`}
                          >
                            {rupee(slice.amount)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 items-center justify-center rounded-lg border border-dashed border-line py-10">
              <EmptyState
                icon={<Wallet className="h-5 w-5" />}
                title="No paid collections yet"
                note="Method shares appear here once transactions settle."
              />
            </div>
          )}
        </section>

        {/* Collections by floor bar chart */}
        <section className="card flex flex-col p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="section-title">Collections by floor</h2>
              <p className="mt-0.5 text-sm text-ink-500">
                Settled payment volume grouped across dining floors.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-xs text-ink-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-brand-600" />
                Highest
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#CBD5E1]" />
                Others
              </span>
            </div>
          </div>

          {paidTotal > 0 ? (
            <div className="mt-4 h-[212px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={floorData}
                  margin={{ top: 10, right: 12, left: 4, bottom: 2 }}
                >
                  <CartesianGrid
                    stroke="#E2E5EB"
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={{ stroke: "#E2E5EB" }}
                    tickLine={false}
                    tick={{ fill: "#656B7A", fontSize: 12 }}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={68}
                    tick={{ fill: "#656B7A", fontSize: 11 }}
                    tickFormatter={(v: number) => `₹${v.toLocaleString("en-IN")}`}
                  />
                  <Tooltip
                    cursor={{ fill: "#F5F6F8" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const datum = payload[0].payload as FloorDatum;
                      return (
                        <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink-700">
                          <div className="font-semibold text-ink-900">{datum.floor}</div>
                          <div className="mt-1 font-medium tabular-nums text-ink-900">
                            {rupee(datum.amount)}
                          </div>
                          <div className="tabular-nums text-ink-500">
                            {datum.count} txn{datum.count === 1 ? "" : "s"} ·{" "}
                            {datum.share.toFixed(1)}% of paid
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]} maxBarSize={52}>
                    {floorData.map((entry) => {
                      const isTop = maxFloorAmount > 0 && entry.amount === maxFloorAmount;
                      return (
                        <Cell
                          key={entry.floor}
                          fill={isTop ? "#1D4ED8" : "#CBD5E1"}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 items-center justify-center rounded-lg border border-dashed border-line py-10">
              <EmptyState
                icon={<Layers className="h-5 w-5" />}
                title="No floor collections yet"
                note="Paid transactions will break down across the four floors."
              />
            </div>
          )}
        </section>
      </div>

      {/* Ledger + sticky transaction inspector */}
      <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Dynamic Payments Ledger */}
        <section className="card min-w-0 overflow-hidden">
          <div className="space-y-3 border-b border-line p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[210px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search payment ID, bill, table, floor, ref, or item..."
                  aria-label="Search payments"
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
                className="flex flex-wrap rounded-lg border border-line bg-slate-50 p-0.5"
                role="tablist"
                aria-label="Filter payments by status"
              >
                {statusTabs.map((tab) => {
                  const active = statusFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(tab.key)}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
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

            {/* Method filter pills */}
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
                  {filteredRows.length} of {allRows.length} shown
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

          <div className="overflow-x-auto">
            <table className="w-full min-w-[660px] text-[13px]">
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
                      return (
                        <th
                          key={header.id}
                          className={`px-2 py-2.5 font-medium first:pl-3.5 last:pr-3.5 ${
                            align === "right" ? "text-right" : "text-left"
                          }`}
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
                          isSelected ? "bg-brand-50/70" : "hover:bg-slate-50/80"
                        }`}
                      >
                        {row.getAllCells().map((cell, idx) => {
                          const align = cell.column.columnDef.meta?.align;
                          return (
                            <td
                              key={cell.id}
                              className={`px-2 py-2.5 first:pl-3.5 last:pr-3.5 ${
                                align === "right" ? "text-right" : "text-left"
                              } ${
                                idx === 0
                                  ? isSelected
                                    ? "border-l-2 border-l-brand-600 pl-[12px]"
                                    : "border-l-2 border-l-transparent pl-[14px]"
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
                    <td colSpan={PAYMENT_COLUMNS.length} className="px-4 py-10">
                      <EmptyState
                        icon={<Wallet className="h-5 w-5" />}
                        title={
                          allRows.length === 0
                            ? "No payments recorded yet"
                            : "No matching payments"
                        }
                        note={
                          allRows.length === 0
                            ? "Completed and pending transactions will appear here."
                            : "Adjust search, status, or method filters to see transactions."
                        }
                        action={
                          hasFilters ? (
                            <button
                              type="button"
                              onClick={handleClearFilters}
                              className="btn-outline"
                            >
                              Reset filters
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

        {/* Sticky Transaction Inspector */}
        <aside className="card overflow-hidden xl:sticky xl:top-20">
          {selectedRow ? (
            <>
              <div className="border-b border-line p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-ink-500">Transaction</div>
                    <h2
                      className="mt-0.5 truncate text-[15px] font-semibold tabular-nums text-ink-900"
                      title={selectedRow.id}
                    >
                      {selectedRow.id}
                    </h2>
                  </div>
                  <span className={STATUS_BADGE[selectedRow.status]}>
                    {STATUS_LABEL[selectedRow.status]}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-3">
                  <div className="text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
                    {rupee2(selectedRow.amount)}
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-md border border-line bg-slate-50 px-2 py-1 text-xs font-medium text-ink-700">
                    {METHOD_ICON[selectedRow.method]}
                    {selectedRow.method}
                  </span>
                </div>

                <div className="mt-2 text-xs tabular-nums text-ink-500">
                  {fullTimestamp(selectedRow.at)}
                  {Number.isFinite(selectedRow.at) ? ` · ${timeAgo(selectedRow.at)}` : ""}
                </div>
              </div>

              {/* Metadata */}
              <div className="divide-y divide-line/80 border-b border-line px-4 text-[13px]">
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-ink-500">Table & floor</span>
                  <span className="flex items-center gap-1.5 font-medium text-ink-900">
                    <span className="tabular-nums">{selectedRow.tableCode}</span>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-ink-600">
                      {selectedRow.floor}
                    </span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-ink-500">Linked bill</span>
                  <span
                    className="truncate font-medium tabular-nums text-ink-900"
                    title={selectedRow.billId}
                  >
                    {selectedRow.billDisplayId}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-ink-500">Reference</span>
                  <span className="truncate tabular-nums text-ink-700">
                    {selectedRow.reference || "—"}
                  </span>
                </div>
              </div>

              {/* Linked Bill Summary & Itemized Lines */}
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-ink-900">Linked bill summary</h3>
                  {selectedRow.bill && (
                    <span className="text-[11px] tabular-nums text-ink-400">
                      {selectedRow.bill.lines.reduce((sum, l) => sum + l.qty, 0)} items
                    </span>
                  )}
                </div>

                {selectedRow.bill ? (
                  <>
                    <div className="mt-2.5 max-h-[220px] divide-y divide-line/70 overflow-y-auto rounded-lg border border-line bg-slate-50/50">
                      {selectedRow.bill.lines.length > 0 ? (
                        selectedRow.bill.lines.map((line, i) => (
                          <div
                            key={`${line.name}-${i}`}
                            className="flex items-start justify-between gap-3 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 text-ink-800">
                              <span className="font-medium tabular-nums text-ink-500">
                                {line.qty}×
                              </span>{" "}
                              {line.name}
                            </div>
                            <span className="shrink-0 font-medium tabular-nums text-ink-900">
                              {rupee2(line.amount)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="px-3 py-3 text-xs text-ink-500">
                          No itemized lines on this bill.
                        </div>
                      )}
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-ink-600">
                        <span>Subtotal</span>
                        <span className="tabular-nums text-ink-800">
                          {rupee2(selectedRow.bill.subtotal)}
                        </span>
                      </div>

                      {typeof selectedRow.bill.discount === "number" &&
                        selectedRow.bill.discount > 0 && (
                          <div className="flex items-center justify-between text-ink-600">
                            <span>Discount</span>
                            <span className="tabular-nums text-mint-700">
                              −{rupee2(selectedRow.bill.discount)}
                            </span>
                          </div>
                        )}

                      <div className="flex items-center justify-between text-ink-600">
                        <span>GST</span>
                        <span className="tabular-nums text-ink-800">
                          {rupee2(selectedRow.bill.gst)}
                        </span>
                      </div>

                      {typeof selectedRow.bill.serviceCharge === "number" &&
                        selectedRow.bill.serviceCharge > 0 && (
                          <div className="flex items-center justify-between text-ink-600">
                            <span>Service charge</span>
                            <span className="tabular-nums text-ink-800">
                              {rupee2(selectedRow.bill.serviceCharge)}
                            </span>
                          </div>
                        )}

                      <div className="flex items-center justify-between border-t border-line pt-2 text-[13px] font-semibold text-ink-900">
                        <span>Bill total</span>
                        <span className="tabular-nums">
                          {rupee2(selectedRow.bill.total)}
                        </span>
                      </div>

                      <div className="pt-1 text-[11px] tabular-nums text-ink-400">
                        Requested {clockTime(selectedRow.bill.requestedAt)}
                        {selectedRow.bill.paidAt
                          ? ` · Paid ${clockTime(selectedRow.bill.paidAt)}`
                          : ""}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="mt-2 rounded-lg border border-dashed border-line bg-slate-50/60 px-3 py-3 text-xs text-ink-500">
                    No matching bill found for {selectedRow.billDisplayId}.
                  </p>
                )}

                <div className="mt-4 flex flex-col gap-2">
                  {selectedRow.status === "PENDING" && (
                    <button
                      type="button"
                      onClick={() => handleRecordCash(selectedRow)}
                      className="btn-primary w-full justify-center"
                    >
                      <Banknote className="h-4 w-4" strokeWidth={1.75} />
                      Record cash
                    </button>
                  )}

                  <Link
                    to="/owner/billing"
                    className="btn-outline w-full justify-center"
                  >
                    Open billing console
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <div className="p-6">
              <EmptyState
                icon={<ReceiptText className="h-5 w-5" />}
                title="Select a transaction"
                note="Click any row in the ledger to inspect method details and linked bill items."
              />
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
