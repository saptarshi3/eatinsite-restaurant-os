import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { dashboardPaymentBuckets } from "@/utils/dashboardPresentation";
import { productRequest, useAuth, type Schema } from "@/api/client";
import { Link, useNavigate } from "react-router-dom";
import {
  Grid3X3,
  ReceiptText,
  Plus,
  Bell,
  CircleCheck,
  CheckCheck,
  UserPlus,
  ArrowUpRight,
  ArrowDownRight,
  BarChart3,
  TrendingUp,
  ChevronRight,
  Wallet,
  UtensilsCrossed,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeader } from "@/components/common/ui";
import { useProductStore as useStore, isLive, useLiveData } from "@/store/useProductStore";
import {
  FLOOR_ZONES,
  tableFloor,
  rupee,
  longDate,
  timeAgo,
  minAgo,
  STATUS_DOT,
  STATUS_LABEL,
} from "@/utils/format";
import type { ActivityKind, FloorZone, PaymentMethod, DiningTable, TableStatus } from "@/types";

type ChartMode = "bar" | "area";

const ACT_ICON: Record<ActivityKind, React.ReactNode> = {
  NEW_ORDER: <Plus className="h-3.5 w-3.5 text-brand-700" strokeWidth={1.75} />,
  BILL_REQUEST: <ReceiptText className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.75} />,
  WAITER_CALL: <Bell className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.75} />,
  PAYMENT: <CircleCheck className="h-3.5 w-3.5 text-mint-700" strokeWidth={1.75} />,
  CLEANED: <CheckCheck className="h-3.5 w-3.5 text-ink-500" strokeWidth={1.75} />,
  STAFF: <UserPlus className="h-3.5 w-3.5 text-ink-500" strokeWidth={1.75} />,
};

const PAYMENT_META: Record<PaymentMethod, { color: string; order: number }> = {
  UPI: { color: "#1D4ED8", order: 0 },
  Cash: { color: "#0F766E", order: 1 },
  Card: { color: "#475569", order: 2 },
  Split: { color: "#D97706", order: 3 },
  Online: { color: "#334155", order: 4 },
  Unknown: { color: "#64748B", order: 5 },
};

const CATEGORY_ORDER = [
  "Starters & Tandoor",
  "Main Course",
  "Breads",
  "Beverages",
  "Desserts",
  "Other",
] as const;

type CategoryBucket = (typeof CATEGORY_ORDER)[number];

const CATEGORY_COLOR: Record<CategoryBucket, string> = {
  "Starters & Tandoor": "#1D4ED8",
  "Main Course": "#0F766E",
  Breads: "#475569",
  Beverages: "#D97706",
  Desserts: "#64748B",
  Other: "#94A3B8",
};

const FLOOR_SHORT: Record<FloorZone, string> = {
  "Main dining area": "Main",
  "First floor": "1F",
  "Second floor": "2F",
  "Third floor": "3F",
};

function formatCompactRupee(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return "₹0";
  if (v >= 100000) {
    const l = Math.round((v / 100000) * 10) / 10;
    return `₹${Number.isInteger(l) ? l : l.toFixed(1)}L`;
  }
  if (v >= 1000) {
    const k = Math.round((v / 1000) * 10) / 10;
    return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `₹${Math.round(v)}`;
}

function normalizeDishKey(name: string): string {
  return name
    .split(" + ")[0]
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .trim()
    .toLowerCase();
}

function toCategoryBucket(rawCategory?: string, dishName?: string): CategoryBucket {
  const cat = (rawCategory ?? "").trim().toLowerCase();
  if (cat) {
    if (cat.includes("starter") || cat.includes("tandoor") || cat.includes("appetiz") || cat.includes("kebab")) {
      return "Starters & Tandoor";
    }
    if (cat.includes("bread") || cat.includes("roti") || cat.includes("naan") || cat.includes("paratha")) {
      return "Breads";
    }
    if (cat.includes("beverage") || cat.includes("drink") || cat.includes("tea") || cat.includes("coffee") || cat.includes("lassi")) {
      return "Beverages";
    }
    if (cat.includes("dessert") || cat.includes("sweet")) {
      return "Desserts";
    }
    if (
      cat.includes("main") ||
      cat.includes("biryani") ||
      cat.includes("rice") ||
      cat.includes("curry") ||
      cat.includes("south") ||
      cat.includes("chinese")
    ) {
      return "Main Course";
    }
  }

  const name = normalizeDishKey(dishName ?? "");
  if (
    /tikka|kebab|chaat|roll|pakora|starter|tandoori|manchurian|fry|wings|cutlet/.test(name) &&
    !/fish curry|butter chicken/.test(name)
  ) {
    return "Starters & Tandoor";
  }
  if (/naan|roti|paratha|kulcha|bhatura|bread|chapati|phulka/.test(name)) {
    return "Breads";
  }
  if (/coffee|chai|tea|lassi|chaas|juice|soda|lemonade|lime|shake|mojito|water|beverage|drink/.test(name)) {
    return "Beverages";
  }
  if (/jamun|kulfi|rasmalai|ice cream|halwa|brownie|cake|dessert|kheer|sweet/.test(name)) {
    return "Desserts";
  }
  if (
    /curry|dal|paneer|rogan|kofta|biryani|rice|dosa|idli|noodle|butter chicken|masala|gravy|thali|pulao|korma/.test(
      name
    )
  ) {
    return "Main Course";
  }
  return "Other";
}

function RevenueTooltip({
  active,
  payload,
  label,
  avg,
}: {
  active?: boolean;
  payload?: Array<{ value?: number }>;
  label?: string;
  avg: number;
}) {
  if (!active || !payload?.length) return null;
  const val = Number(payload[0]?.value ?? 0);
  const diffPct = avg > 0 ? Math.round(((val - avg) / avg) * 1000) / 10 : 0;
  const isAbove = diffPct > 0;
  const isBelow = diffPct < 0;

  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink-900">
      <div className="font-medium text-ink-500">{label}</div>
      <div className="mt-0.5 text-sm font-semibold tabular-nums text-ink-900">
        {rupee(val)}
      </div>
      {avg > 0 && (
        <div
          className={`mt-1 font-medium tabular-nums ${
            isAbove ? "text-mint-700" : isBelow ? "text-coral-600" : "text-ink-500"
          }`}
        >
          {diffPct === 0
            ? "On 7-day average"
            : `${isAbove ? "+" : "−"}${Math.abs(diffPct).toFixed(1)}% vs avg`}
        </div>
      )}
    </div>
  );
}

function DonutTooltip({
  active,
  payload,
  total,
}: {
  active?: boolean;
  payload?: Array<{ name?: string; value?: number; payload?: { count?: number; share?: number } }>;
  total: number;
}) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  const val = Number(entry.value ?? 0);
  const pct = total > 0 ? Math.round((val / total) * 1000) / 10 : 0;
  const count = entry.payload?.count;

  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs text-ink-900">
      <div className="font-medium text-ink-600">{entry.name}</div>
      <div className="mt-0.5 flex items-baseline gap-2 tabular-nums">
        <span className="text-sm font-semibold text-ink-900">{rupee(val)}</span>
        <span className="text-ink-500">{pct.toFixed(1)}%</span>
      </div>
      {typeof count === "number" && (
        <div className="mt-0.5 text-[11px] text-ink-400 tabular-nums">
          {count} {count === 1 ? "payment" : "payments"}
        </div>
      )}
    </div>
  );
}

type DashboardSummary = Schema<"DashboardSummary">;

export default function OwnerDashboard() {
  const mode=useAuth(s=>s.mode);
  return mode === "live" ? <LiveDashboard/> : <DashboardContent/>;
}

function LiveDashboard() {
  const user=useAuth(s=>s.user);
  const updatedAt=useLiveData(s=>s.updatedAt);
  const [range,setRange]=useState<{from?:string;to?:string}>({});
  const [draft,setDraft]=useState<{from?:string;to?:string}>({});
  const query=useQuery({queryKey:["owner-dashboard",user?.restaurantId,user?.userId,range],enabled:!!user,queryFn:()=>{
    const params=new URLSearchParams();if(range.from)params.set("from",range.from);if(range.to)params.set("to",range.to);
    return productRequest<DashboardSummary>(`/api/admin/dashboard/summary${params.size?`?${params}`:""}`);
  },refetchOnWindowFocus:true,retry:1});
  const {refetch}=query;
  useEffect(()=>{if(updatedAt&&!document.hidden)void refetch({cancelRefetch:false});},[updatedAt,refetch]);
  const from=draft.from??query.data?.from??"",to=draft.to??query.data?.to??"";
  return <div className="mx-auto max-w-[1440px] space-y-4">
    <form className="card flex flex-wrap items-end gap-3 p-3" onSubmit={event=>{event.preventDefault();setRange({from:from||undefined,to:to||undefined});}}>
      <label className="text-xs font-medium text-ink-600">From<input className="input mt-1 block" type="date" value={from} onChange={event=>setDraft(value=>({...value,from:event.target.value}))}/></label>
      <label className="text-xs font-medium text-ink-600">To<input className="input mt-1 block" type="date" value={to} onChange={event=>setDraft(value=>({...value,to:event.target.value}))}/></label>
      <button type="submit" className="btn-primary" disabled={!from||!to||from>to}>Apply dates</button>
      <button type="button" className="btn-outline" onClick={()=>{setDraft({});setRange({});}}>Last 7 days</button>
      {query.isFetching&&<span className="text-xs text-ink-500">Updating dashboard…</span>}
    </form>
    {query.isError?<div className="card p-5" role="alert">Unable to load the restaurant dashboard. <button className="btn-outline ml-2" onClick={()=>void refetch()}>Retry</button></div>:query.data?<DashboardContent summary={query.data}/>:<p className="card p-5" role="status">Loading restaurant dashboard…</p>}
  </div>;
}

function DashboardContent({summary}:{summary?:DashboardSummary}) {
  const nav = useNavigate();
  const s = useStore();
  const identity = useAuth((state) => state.user);
  const liveMode = isLive();

  const [chartMode, setChartMode] = useState<ChartMode>("bar");
  const [activePaymentIdx, setActivePaymentIdx] = useState<number | null>(null);
  const [activeCategoryIdx, setActiveCategoryIdx] = useState<number | null>(null);

  const dailyPoints = summary?.daily ?? [];
  const sales = summary ? dailyPoints.map(point=>({day:new Date(`${point.day}T12:00:00Z`).toLocaleDateString("en",{timeZone:"UTC",...(dailyPoints.length<=7?{weekday:"short"}:{month:"short",day:"numeric"})}),value:(point.collectedPaise??0)/100})) : s.weeklySales;
  const last = sales[sales.length - 1]?.value ?? 0;
  const prev = sales[sales.length - 2]?.value ?? 0;
  const deltaPct = prev > 0 ? Math.round(((last - prev) / prev) * 100) : 0;
  const deltaDown = deltaPct < 0;
  const weekTotal = sales.reduce((a, b) => a + b.value, 0);
  const weekAvg = sales.length ? Math.round(weekTotal / sales.length) : 0;
  const busiest = sales.length
    ? [...sales].sort((a, b) => b.value - a.value)[0]
    : undefined;
  const peakShare =
    weekTotal > 0 && busiest ? Math.round((busiest.value / weekTotal) * 1000) / 10 : 0;

  const yAxisMax = useMemo(() => {
    const peak = Math.max(...sales.map((d) => d.value), weekAvg, 0);
    if (peak <= 0) return 1000;
    const step = peak > 50000 ? 10000 : peak > 10000 ? 5000 : 1000;
    return Math.ceil((peak * 1.12) / step) * step;
  }, [sales, weekAvg]);

  const inUse = summary?.activeTables ?? s.tablesInUse();
  const totalTables = summary?.totalTables ?? s.tables.length;
  const freeTables = summary?.freeTables ?? s.tables.filter((t) => t.status === "FREE").length;
  const activeOrders = s.orders.filter(o => !["SERVED", "CANCELLED"].includes(o.status) && (!liveMode || s.tables.some(t => t.id === o.tableId && t.sessionId && t.sessionId === o.sessionId)));
  const pendingBills = s.bills.filter((b) => b.status === "PENDING");
  const pendingBillsAmount = summary ? (summary.runningOutstandingPaise??0)/100 : pendingBills.reduce((sum, b) => sum + b.total, 0);
  const pendingCount=summary?.pendingBills ?? pendingBills.length;
  const activeOrderCount=summary?.activeKitchenOrders ?? activeOrders.length;
  const openRequests = s.openRequests();
  const collectedToday = summary ? (summary.collectedPaise??0)/100 : s.collectedToday();
  const openRequestCount=summary?.openRequests ?? openRequests.length;
  const activity=summary ? (summary.activity??[]).map(a=>({...a,kind:a.kind as ActivityKind,at:Date.parse(a.at??"")})) : s.activity;

  const restaurantName = liveMode
    ? identity?.restaurantName ?? "Your restaurant"
    : "The Garden Table";

  const deltaText = liveMode
    ? prev > 0
      ? `${Math.abs(deltaPct)}% vs previous day`
      : "No prior day data"
    : `${Math.abs(deltaPct)}% vs last week`;

  const tableRunningTotal = useMemo(() => {
    if(summary) return new Map((summary.runningTables??[]).map(table=>[table.id,(table.outstandingPaise??0)/100]));
    const totals = new Map<string, number>();
    for (const o of s.orders) {
      if (o.status === "CANCELLED") continue;
      if (liveMode && !s.tables.some(t => t.id === o.tableId && t.sessionId && t.sessionId === o.sessionId)) continue;
      const bill = s.billForTable(o.tableId);
      if (bill && ["PAID", "VOID", "WRITTEN_OFF"].includes(bill.status)) continue;
      const orderSum = o.items.reduce(
        (sum, i) => sum + (i.status === "CANCELLED" ? 0 : (i.unitPrice + (i.addOnTotal ?? 0)) * i.qty),
        0
      );
      totals.set(o.tableId, (totals.get(o.tableId) ?? 0) + orderSum);
    }
    return totals;
  }, [s.orders, s.tables, s.bills, liveMode, summary]);

  // Payment Mix (live from paid s.payments)
  const paymentMix = useMemo(() => {
    if(summary){const items=dashboardPaymentBuckets((summary.methods??[]).map(m=>({method:m.method??"",count:m.count??0,collectedPaise:m.collectedPaise??0}))),total=(summary.collectedPaise??0)/100,count=items.reduce((n,i)=>n+i.count,0);return {total,count,items:items.map(i=>({...i,color:PAYMENT_META[i.method].color,share:total>0?i.amount/total*100:0}))};}
    const buckets = new Map<PaymentMethod, { method: PaymentMethod; amount: number; count: number }>();
    for (const p of s.payments) {
      if (p.status !== "PAID" || p.amount <= 0) continue;
      const cur = buckets.get(p.method) ?? { method: p.method, amount: 0, count: 0 };
      cur.amount += p.amount;
      cur.count += 1;
      buckets.set(p.method, cur);
    }
    const items = Array.from(buckets.values()).sort(
      (a, b) => (PAYMENT_META[a.method]?.order ?? 99) - (PAYMENT_META[b.method]?.order ?? 99)
    );
    const total = items.reduce((sum, i) => sum + i.amount, 0);
    const count = items.reduce((sum, i) => sum + i.count, 0);
    return {
      total,
      count,
      items: items.map((i) => ({
        ...i,
        color: PAYMENT_META[i.method]?.color ?? "#475569",
        share: total > 0 ? Math.round((i.amount / total) * 1000) / 10 : 0,
      })),
    };
  }, [s.payments, summary]);

  // Category Revenue (live from s.orders + s.menu, fallback to s.bills for tables without orders)
  const categoryMix = useMemo(() => {
    if(summary){const collectedPaise=summary.collectedPaise??0;const total=collectedPaise/100;const colors=Object.values(CATEGORY_COLOR);return {total,sourceLabel:"Allocated retained receipts",items:(summary.categories??[]).filter(c=>(c.collectedPaise??0)>0).map((c,index)=>({key:c.categoryId??String(index),name:c.name??"",amount:(c.collectedPaise??0)/100,qty:c.qty??0,color:colors[index%colors.length],share:total>0?(c.collectedPaise??0)/collectedPaise*100:0}))};}
    const menuById = new Map(s.menu.map((m) => [m.id, m]));
    const menuByName = new Map(s.menu.map((m) => [normalizeDishKey(m.name), m]));
    const totals = new Map<CategoryBucket, { amount: number; qty: number }>();
    const tablesWithOrders = new Set<string>();
    let usedOrders = false;
    let usedBills = false;

    const addBucket = (bucket: CategoryBucket, amount: number, qty: number) => {
      if (amount <= 0) return;
      const cur = totals.get(bucket) ?? { amount: 0, qty: 0 };
      cur.amount += amount;
      cur.qty += qty;
      totals.set(bucket, cur);
    };

    for (const o of s.orders) {
      if (o.status === "CANCELLED") continue;
      tablesWithOrders.add(o.tableId);
      for (const item of o.items) {
        if (item.status === "CANCELLED") continue;
        const menuItem =
          menuById.get(item.menuItemId) ?? menuByName.get(normalizeDishKey(item.name));
        const bucket = toCategoryBucket(menuItem?.category, item.name);
        const amount = (item.unitPrice + (item.addOnTotal ?? 0)) * item.qty;
        if (amount > 0) {
          usedOrders = true;
          addBucket(bucket, amount, item.qty);
        }
      }
    }

    for (const bill of s.bills) {
      if (bill.status === "VOID" || bill.status === "WRITTEN_OFF") continue;
      if (tablesWithOrders.has(bill.tableId)) continue;
      for (const line of bill.lines) {
        const menuItem = menuByName.get(normalizeDishKey(line.name));
        const bucket = toCategoryBucket(menuItem?.category, line.name);
        if (line.amount > 0) {
          usedBills = true;
          addBucket(bucket, line.amount, line.qty);
        }
      }
    }

    const items = CATEGORY_ORDER.map((name) => {
      const entry = totals.get(name);
      return {
        key:name,
        name,
        amount: entry?.amount ?? 0,
        qty: entry?.qty ?? 0,
        color: CATEGORY_COLOR[name],
      };
    }).filter((x) => x.amount > 0);

    items.sort((a, b) => b.amount - a.amount);
    const total = items.reduce((sum, i) => sum + i.amount, 0);
    const sourceLabel =
      usedOrders && usedBills
        ? "Orders & bills"
        : usedOrders
          ? "Active orders"
          : usedBills
            ? "From bills"
            : "No items";

    return {
      total,
      sourceLabel,
      items: items.map((i) => ({
        ...i,
        share: total > 0 ? Math.round((i.amount / total) * 1000) / 10 : 0,
      })),
    };
  }, [s.orders, s.bills, s.menu, summary]);

  // Floor Occupancy & Running Revenue across all 4 FLOOR_ZONES
  const floorStats = useMemo(() => {
    if(summary) return (summary.sections??[]).map(section=>({zone:section.section??"",total:section.total??0,occupied:section.active??0,guests:0,running:(section.runningOutstandingPaise??0)/100}));
    const map = new Map<
      FloorZone,
      { zone: FloorZone; total: number; occupied: number; guests: number; running: number }
    >();
    for (const zone of FLOOR_ZONES) {
      map.set(zone, { zone, total: 0, occupied: 0, guests: 0, running: 0 });
    }
    for (const t of s.tables) {
      const zone = tableFloor(t);
      const stat = map.get(zone)!;
      stat.total += 1;
      const isOccupied = !["FREE", "OUT_OF_SERVICE"].includes(t.status);
      if (isOccupied) stat.occupied += 1;
      if (t.guests && t.guests > 0) stat.guests += t.guests;
      stat.running += tableRunningTotal.get(t.id) ?? 0;
    }
    return FLOOR_ZONES.map((z) => map.get(z)!);
  }, [s.tables, tableRunningTotal, liveMode, summary]);

  const totalFloorRunning = floorStats.reduce((sum, f) => sum + f.running, 0);

  // Prioritise running/occupied tables for preview while keeping list concise
  const previewTables = useMemo<DiningTable[]>(() => {
    if(summary) return (summary.runningTables??[]).map(t=>({id:t.id??"",label:`T${String(t.number??0).padStart(2,"0")}`,seats:t.capacity??0,section:t.section??"",status:t.status as TableStatus,waiterId:null,guests:null,seatedAt:Date.parse(t.startedAt??"")}));
    const rank: Record<string, number> = {
      PAYMENT_PENDING: 0,
      OCCUPIED: 1,
      BROWSING: 2,
      RESERVED: 3,
      NEEDS_CLEANING: 4,
      FREE: 5,
      OUT_OF_SERVICE: 6,
    };
    return s.tables.filter(t => !liveMode || !!t.sessionId)
      .sort((a, b) => {
        const ra = tableRunningTotal.get(a.id) ?? 0;
        const rb = tableRunningTotal.get(b.id) ?? 0;
        if (rb !== ra) return rb - ra;
        return (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
      })
      .slice(0, 12);
  }, [s.tables, tableRunningTotal, liveMode, summary]);

  const focusedPayment =
    activePaymentIdx !== null ? paymentMix.items[activePaymentIdx] : undefined;
  const focusedCategory =
    activeCategoryIdx !== null ? categoryMix.items[activeCategoryIdx] : undefined;

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <PageHeader
        title="Overview"
        subtitle={`${restaurantName} · ${longDate()} · ${activeOrderCount} active kitchen orders`}
        action={
          <>
            <Link to="/owner/floor" className="btn-outline">
              <Grid3X3 className="h-4 w-4" strokeWidth={1.75} /> Live floor
            </Link>
            <button className="btn-primary" onClick={() => nav("/owner/orders")}>
              <ReceiptText className="h-4 w-4" strokeWidth={1.75} /> View orders
            </button>
          </>
        }
      />

      {/* Horizontal 4-column KPI strip */}
      <div className="card grid grid-cols-2 overflow-hidden lg:grid-cols-4">
        <div className="border-b border-r border-line p-4 lg:border-b-0">
          <div className="text-xs font-medium text-ink-500">{summary ? "Paid invoice gross" : "Today’s sales"}</div>
          <div className="mt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em] text-ink-900 tabular-nums">
            {rupee(summary ? (summary.paidInvoiceGrossPaise??0)/100 : s.todaySales())}
          </div>
          {summary ? <div className="mt-2 text-xs text-ink-500">Paid invoices in selected period</div> : (<div
            className={`mt-2 inline-flex items-center gap-1 text-xs font-medium ${
              deltaDown ? "text-coral-600" : "text-mint-700"
            }`}
          >
            {deltaDown ? (
              <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            )}
            <span className="tabular-nums">{deltaText}</span>
          </div>)}
        </div>

        <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="text-xs font-medium text-ink-500">{summary ? "Retained collections" : "Collected today"}</div>
          <div className="mt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em] text-ink-900 tabular-nums">
            {rupee(collectedToday)}
          </div>
          <div className="mt-2 text-xs text-ink-500 tabular-nums">
            {pendingCount > 0
              ? `${pendingCount} bills pending (${rupee(pendingBillsAmount)})`
              : "All bills settled"}
          </div>
        </div>

        <div className="border-r border-line p-4">
          <div className="text-xs font-medium text-ink-500">{summary ? "Orders in period" : "Orders today"}</div>
          <div className="mt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em] text-ink-900 tabular-nums">
            {summary?.orderCount ?? s.ordersToday()}
          </div>
          <div className="mt-2 text-xs text-ink-500 tabular-nums">
            {activeOrderCount} active in kitchen
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs font-medium text-ink-500">Tables in use</div>
          <div className="mt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em] text-ink-900 tabular-nums">
            {inUse} / {totalTables}
          </div>
          <div className="mt-2 text-xs text-ink-500 tabular-nums">
            Avg bill {rupee(summary ? (summary.averagePaidInvoicePaise??0)/100 : s.avgBill())} · {freeTables} ready
          </div>
        </div>
      </div>

      {/* Row 1: Deep Revenue Overview + Floor Occupancy & Revenue */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card flex flex-col justify-between p-5 lg:col-span-2">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="section-title">Revenue overview</h2>
                <p className="mt-0.5 text-xs text-ink-500">
                  {summary ? "Daily retained receipts in the selected period" : "Daily sales across the last 7 days with average benchmark"}
                </p>
              </div>
              <div
                className="inline-flex rounded-lg border border-line bg-surface p-0.5"
                role="tablist"
                aria-label="Chart view"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === "bar"}
                  onClick={() => setChartMode("bar")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    chartMode === "bar"
                      ? "bg-white text-ink-900 shadow-card"
                      : "text-ink-500 hover:text-ink-800"
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Bar
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartMode === "area"}
                  onClick={() => setChartMode("area")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    chartMode === "area"
                      ? "bg-white text-ink-900 shadow-card"
                      : "text-ink-500 hover:text-ink-800"
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Area
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-baseline gap-2.5">
              <div className="text-[28px] font-semibold leading-none tracking-[-0.02em] text-ink-900 tabular-nums">
                {rupee(weekTotal)}
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${
                  deltaDown
                    ? "bg-coral-50 text-coral-600"
                    : "bg-mint-50 text-mint-700"
                }`}
              >
                {deltaDown ? (
                  <ArrowDownRight className="h-3 w-3" strokeWidth={1.75} />
                ) : (
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                )}
                {deltaText}
              </span>
              <span className="text-xs text-ink-400">{summary ? "Period total" : "7-day total"}</span>
            </div>

            <div className="mt-5 h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === "bar" ? (
                  <BarChart
                    data={sales}
                    margin={{ top: 18, right: 8, bottom: 0, left: -8 }}
                    barCategoryGap="34%"
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="#E2E5EB"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      dataKey="day"
                      tickLine={false}
                      axisLine={{ stroke: "#E2E5EB" }}
                      tick={{ fill: "#656B7A", fontSize: 12, fontWeight: 500 }}
                    />
                    <YAxis
                      domain={[0, yAxisMax]}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#737A89", fontSize: 11 }}
                      tickFormatter={formatCompactRupee}
                    />
                    {weekAvg > 0 && (
                      <ReferenceLine
                        y={weekAvg}
                        stroke="#64748B"
                        strokeDasharray="4 4"
                        strokeWidth={1.25}
                        label={{
                          value: `Avg ${formatCompactRupee(weekAvg)}`,
                          position: "insideTopRight",
                          dy: -16,
                          fill: "#525866",
                          fontSize: 11,
                          fontWeight: 500,
                        }}
                      />
                    )}
                    <Tooltip
                      cursor={{ fill: "rgba(29,78,216,0.05)" }}
                      content={<RevenueTooltip avg={weekAvg} />}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                      {sales.map((point, i) => (
                        <Cell
                          key={point.day}
                          fill={i === sales.length - 1 ? "#1D4ED8" : "#CBD5E1"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                ) : (
                  <AreaChart
                    data={sales}
                    margin={{ top: 18, right: 8, bottom: 0, left: -8 }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="#E2E5EB"
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      dataKey="day"
                      tickLine={false}
                      axisLine={{ stroke: "#E2E5EB" }}
                      tick={{ fill: "#656B7A", fontSize: 12, fontWeight: 500 }}
                    />
                    <YAxis
                      domain={[0, yAxisMax]}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#737A89", fontSize: 11 }}
                      tickFormatter={formatCompactRupee}
                    />
                    {weekAvg > 0 && (
                      <ReferenceLine
                        y={weekAvg}
                        stroke="#64748B"
                        strokeDasharray="4 4"
                        strokeWidth={1.25}
                        label={{
                          value: `Avg ${formatCompactRupee(weekAvg)}`,
                          position: "insideTopRight",
                          dy: -16,
                          fill: "#525866",
                          fontSize: 11,
                          fontWeight: 500,
                        }}
                      />
                    )}
                    <Tooltip
                      cursor={{ stroke: "#94A3B8", strokeDasharray: "3 3" }}
                      content={<RevenueTooltip avg={weekAvg} />}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#1D4ED8"
                      strokeWidth={2}
                      fill="#1D4ED8"
                      fillOpacity={0.08}
                      activeDot={{ r: 4, fill: "#1D4ED8", stroke: "#FFFFFF", strokeWidth: 2 }}
                      dot={{ r: 3, fill: "#FFFFFF", stroke: "#1D4ED8", strokeWidth: 1.75 }}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>

          {/* Compact 4-stat revenue strip */}
          <dl className="mt-5 grid grid-cols-2 divide-y divide-line border-t border-line pt-4 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <div className="pb-3 pr-3 sm:pb-0">
              <dt className="text-xs text-ink-500">{summary ? "Daily avg" : "7-day avg"}</dt>
              <dd className="mt-1 text-base font-semibold text-ink-900 tabular-nums">
                {rupee(weekAvg)}
              </dd>
            </div>
            <div className="pb-3 pl-3 sm:px-4 sm:pb-0">
              <dt className="text-xs text-ink-500">Best day</dt>
              <dd className="mt-1 text-base font-semibold text-ink-900 tabular-nums">
                {busiest ? `${busiest.day} · ${formatCompactRupee(busiest.value)}` : "—"}
              </dd>
            </div>
            <div className="pr-3 pt-3 sm:px-4 sm:pt-0">
              <dt className="text-xs text-ink-500">Peak share</dt>
              <dd className="mt-1 text-base font-semibold text-ink-900 tabular-nums">
                {peakShare > 0 ? `${peakShare.toFixed(1)}%` : "—"}
              </dd>
            </div>
            <div className="pl-3 pt-3 sm:pl-4 sm:pt-0">
              <dt className="text-xs text-ink-500">{summary ? "Collected in period" : "Collected today"}</dt>
              <dd className="mt-1 text-base font-semibold text-ink-900 tabular-nums">
                {rupee(collectedToday)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Right: Floor Occupancy & Revenue Breakdown */}
        <section className="card flex flex-col justify-between p-5 lg:col-span-1">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="section-title">Floor occupancy</h2>
                <p className="mt-0.5 text-xs text-ink-500">
                  Live seating and open order value
                </p>
              </div>
              <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink-700 tabular-nums">
                {inUse} / {totalTables}
              </span>
            </div>

            <div className="mt-4 divide-y divide-line">
              {floorStats.map((floor) => {
                const occPct =
                  floor.total > 0 ? Math.round((floor.occupied / floor.total) * 100) : 0;
                return (
                  <Link
                    key={floor.zone}
                    to="/owner/floor"
                    className="group block py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-900 group-hover:text-brand-700">
                        {floor.zone}
                        <ChevronRight
                          className="h-3.5 w-3.5 text-ink-300 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                          strokeWidth={1.75}
                        />
                      </span>
                      <span
                        className={`text-[13px] tabular-nums ${
                          floor.running > 0
                            ? "font-semibold text-ink-900"
                            : "font-normal text-ink-400"
                        }`}
                      >
                        {floor.running > 0 ? rupee(floor.running) : "₹0"}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className="h-full rounded-full bg-brand-600 transition-all duration-300"
                        style={{ width: `${occPct}%` }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-ink-500 tabular-nums">
                      <span>
                        {floor.occupied} / {floor.total} tables · {occPct}% full
                      </span>
                      {!summary&&<span>{floor.guests > 0 ? `${floor.guests} guests` : "No guests"}</span>}
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <dl className="mt-4 grid grid-cols-3 divide-x divide-line border-t border-line pt-3.5 text-xs">
            <div className="pr-2.5">
              <dt className="text-ink-500">Running</dt>
              <dd className="mt-0.5 font-semibold text-ink-900 tabular-nums">
                {rupee(totalFloorRunning)}
              </dd>
            </div>
            <div className="px-2.5">
              <dt className="text-ink-500">Pending bills</dt>
              <dd className="mt-0.5 font-semibold text-ink-900 tabular-nums">
                {pendingCount}
              </dd>
            </div>
            <div className="pl-2.5">
              <dt className="text-ink-500">Requests</dt>
              <dd className="mt-0.5 font-semibold text-ink-900 tabular-nums">
                {openRequestCount}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Row 2: Two Interactive Donut Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Payment Mix Donut */}
        <section className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="section-title">Payment mix</h2>
              <p className="mt-0.5 text-xs text-ink-500">
                Settled collections by tender method
              </p>
            </div>
            <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink-600 tabular-nums">
              {paymentMix.count} {paymentMix.count === 1 ? "payment" : "payments"}
            </span>
          </div>

          {paymentMix.items.length === 0 ? (
            <div className="mt-5 flex h-[196px] flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface/50 px-6 text-center">
              <Wallet className="h-5 w-5 text-ink-400" strokeWidth={1.75} />
              <div className="mt-2 text-sm font-medium text-ink-900">
                No settled payments yet
              </div>
              <p className="mt-0.5 text-xs text-ink-500">
                Completed UPI, cash, card, and split bills will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <div className="relative h-[190px] w-[190px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={paymentMix.items}
                      dataKey="amount"
                      nameKey="method"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={82}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                      onMouseEnter={(_, idx) => setActivePaymentIdx(idx)}
                      onMouseLeave={() => setActivePaymentIdx(null)}
                    >
                      {paymentMix.items.map((entry, idx) => (
                        <Cell
                          key={entry.method}
                          fill={entry.color}
                          fillOpacity={
                            activePaymentIdx === null || activePaymentIdx === idx ? 1 : 0.35
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<DonutTooltip total={paymentMix.total} />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] font-medium text-ink-500">
                    {focusedPayment ? focusedPayment.method : "Collected"}
                  </span>
                  <span className="mt-0.5 text-base font-semibold leading-tight text-ink-900 tabular-nums">
                    {rupee(focusedPayment ? focusedPayment.amount : paymentMix.total)}
                  </span>
                  {focusedPayment && (
                    <span className="text-[11px] text-ink-400 tabular-nums">
                      {focusedPayment.share.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>

              <div className="w-full min-w-0 flex-1 divide-y divide-line">
                {paymentMix.items.map((item, idx) => {
                  const isActive = activePaymentIdx === idx;
                  return (
                    <div
                      key={item.method}
                      onMouseEnter={() => setActivePaymentIdx(idx)}
                      onMouseLeave={() => setActivePaymentIdx(null)}
                      className={`flex items-center justify-between gap-3 rounded px-1.5 py-2.5 text-xs transition-colors ${
                        isActive ? "bg-surface" : ""
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: item.color }}
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-ink-900">
                            {item.method}
                          </div>
                          <div className="text-[11px] text-ink-400 tabular-nums">
                            {item.count} {item.count === 1 ? "txn" : "txns"}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="w-12 text-right whitespace-nowrap text-ink-500">
                          {item.share.toFixed(1)}%
                        </span>
                        <span className="min-w-[72px] text-right whitespace-nowrap font-semibold text-ink-900">
                          {rupee(item.amount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Category Revenue Donut */}
        <section className="card p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="section-title">Category revenue</h2>
              <p className="mt-0.5 text-xs text-ink-500">
                {summary ? "Retained receipt allocation by menu category" : "Dish value grouped by menu section"}
              </p>
            </div>
            <span className="rounded-md border border-line bg-surface px-2 py-0.5 text-xs font-medium text-ink-600">
              {categoryMix.sourceLabel}
            </span>
          </div>

          {categoryMix.items.length === 0 ? (
            <div className="mt-5 flex h-[196px] flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface/50 px-6 text-center">
              <UtensilsCrossed className="h-5 w-5 text-ink-400" strokeWidth={1.75} />
              <div className="mt-2 text-sm font-medium text-ink-900">
                No dish revenue recorded yet
              </div>
              <p className="mt-0.5 text-xs text-ink-500">
                Ordered and billed dishes will automatically map to menu categories.
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <div className="relative h-[190px] w-[190px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryMix.items}
                      dataKey="amount"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={82}
                      paddingAngle={2}
                      stroke="none"
                      isAnimationActive={false}
                      onMouseEnter={(_, idx) => setActiveCategoryIdx(idx)}
                      onMouseLeave={() => setActiveCategoryIdx(null)}
                    >
                      {categoryMix.items.map((entry, idx) => (
                        <Cell
                          key={entry.key}
                          fill={entry.color}
                          fillOpacity={
                            activeCategoryIdx === null || activeCategoryIdx === idx
                              ? 1
                              : 0.35
                          }
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<DonutTooltip total={categoryMix.total} />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                  <span className="max-w-[92px] truncate text-[11px] font-medium text-ink-500">
                    {focusedCategory
                      ? focusedCategory.name === "Starters & Tandoor"
                        ? "Starters"
                        : focusedCategory.name
                      : summary ? "Allocated total" : "Item total"}
                  </span>
                  <span className="mt-0.5 text-base font-semibold leading-tight text-ink-900 tabular-nums">
                    {rupee(focusedCategory ? focusedCategory.amount : categoryMix.total)}
                  </span>
                  {focusedCategory && (
                    <span className="text-[11px] text-ink-400 tabular-nums">
                      {focusedCategory.share.toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>

              <div className="w-full min-w-0 flex-1 divide-y divide-line">
                {categoryMix.items.map((item, idx) => {
                  const isActive = activeCategoryIdx === idx;
                  return (
                    <div
                      key={item.key}
                      onMouseEnter={() => setActiveCategoryIdx(idx)}
                      onMouseLeave={() => setActiveCategoryIdx(null)}
                      className={`flex items-center justify-between gap-3 rounded px-1.5 py-2 text-xs transition-colors ${
                        isActive ? "bg-surface" : ""
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-sm"
                          style={{ backgroundColor: item.color }}
                        />
                        <div className="min-w-0">
                          <div className="truncate font-medium text-ink-900">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-ink-400 tabular-nums">
                            {item.qty} {item.qty === 1 ? "item" : "items"}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="w-12 text-right whitespace-nowrap text-ink-500">
                          {item.share.toFixed(1)}%
                        </span>
                        <span className="min-w-[72px] text-right whitespace-nowrap font-semibold text-ink-900">
                          {rupee(item.amount)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Row 3: Running Tables preview + Live Activity */}
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="section-title">Running tables</h2>
              <p className="mt-0.5 text-xs text-ink-500">
                Top {previewTables.length} tables prioritised by open order value and activity
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="chip-green tabular-nums">{inUse} active</span>
              <Link
                to="/owner/floor"
                className="text-xs font-medium text-brand-700 hover:underline"
              >
                All {totalTables} tables
              </Link>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {previewTables.map((t) => {
              const running = tableRunningTotal.get(t.id) ?? 0;
              const occupied =
                t.status === "OCCUPIED" || t.status === "PAYMENT_PENDING";
              const floorShort = summary ? tableFloor(t) : FLOOR_SHORT[tableFloor(t)];
              return (
                <Link
                  key={t.id}
                  to={`/owner/floor?table=${encodeURIComponent(t.id)}`}
                  className="flex flex-col justify-between rounded-lg border border-line bg-surface/60 p-3 transition-colors hover:border-brand-600 hover:bg-white"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-sm font-semibold text-ink-900 tabular-nums">
                        {t.label ?? t.id}
                      </span>
                      <span className="text-[11px] font-medium text-ink-400">
                        {floorShort}
                      </span>
                    </div>
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[t.status]}`}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-ink-500">
                    <span className="truncate">{STATUS_LABEL[t.status]}</span>
                    <span className="tabular-nums">
                      {t.guests ? `${t.guests}p` : `${t.seats}s`}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center justify-between border-t border-line/70 pt-1.5 text-xs">
                    <span
                      className={`tabular-nums ${
                        running > 0
                          ? "font-semibold text-ink-900"
                          : "font-normal text-ink-400"
                      }`}
                    >
                      {running > 0 ? rupee(running) : "—"}
                    </span>
                    {occupied && t.seatedAt && (
                      <span className="text-[11px] text-ink-400 tabular-nums">
                        {minAgo(t.seatedAt)}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="card p-5 lg:col-span-1">
          <div className="flex items-center justify-between">
            <h2 className="section-title">Live activity</h2>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500">
              <span className="h-1.5 w-1.5 rounded-full bg-mint-500" />
              {summary ? "Recent persisted events" : "Live"}
            </span>
          </div>
          {activity.length === 0 ? (
            <div className="mt-4 flex h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-line bg-surface/50 px-4 text-center">
              <Bell className="h-5 w-5 text-ink-400" strokeWidth={1.75} />
              <div className="mt-2 text-sm font-medium text-ink-900">
                No recent events
              </div>
              <p className="mt-0.5 text-xs text-ink-500">
                Orders, bill requests, and payments appear here when recorded.
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-line">
              {activity.slice(0, 6).map((a) => (
                <div key={a.id} className="flex items-start gap-2.5 py-2.5">
                  <span className="mt-0.5 shrink-0">{ACT_ICON[a.kind]}</span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium leading-snug text-ink-900">
                      {a.title}
                    </div>
                    <div className="truncate text-xs text-ink-500">{a.detail}</div>
                  </div>
                  <div className="whitespace-nowrap pt-0.5 text-[11px] text-ink-400 tabular-nums">
                    {timeAgo(a.at)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Honest data-source footnote */}
      <p className="px-1 text-xs text-ink-400">
        {liveMode
          ? `Server totals for ${summary?.from} to ${summary?.to}. Gross captured ${rupee((summary?.grossCapturedPaise??0)/100)}, refunds ${rupee((summary?.refundedPaise??0)/100)}. Running totals are current outstanding balances; category amounts are proportionally allocated retained receipts.`
          : "Demo mode: 7-day trend starts from sample restaurant baselines and updates live as bills settle in this session. Payment mix, category revenue, and floor occupancy reflect current store data."}
      </p>
    </div>
  );
}
