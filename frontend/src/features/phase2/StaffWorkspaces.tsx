/**
 * Live Cashier billing/payment workspace (`CashierLive`) and staff shift management views.
 *
 * Computes daily KPIs (pending requests, outstanding balance, gross captured, refunds, and
 * retained collections) strictly in integer paise from authoritative backend bills and payments.
 */
import { useEffect, useMemo, useState } from "react";
import { useAuth, type Schema } from "@/api/client";
import { SignOutButton } from "@/components/common/SignOutButton";
import { useLiveData, runLive } from "@/store/useProductStore";
import { LiveStatus } from "@/components/common/LiveSession";
import { LiveCounterPayment } from "@/features/live/LiveTools";
import { collectedPaise, displayPaymentMethod } from "@/utils/operationalMetrics";
import { Banknote, CheckCircle2, Clock, CreditCard, Globe, ReceiptText, Search, Smartphone, Wallet } from "lucide-react";
import { get, send, money, type Shift } from "./api";

type BillFilter = "ALL" | "REQUESTED" | "PARTIAL" | "OPEN" | "PAID" | "CLOSED";

function billFilterCategory(b: Schema<"BillingBill">): BillFilter {
  if (b.status === "PAID") return "PAID";
  if (b.status === "VOID" || b.status === "WRITTEN_OFF") return "CLOSED";
  if (b.status === "PAYMENT_REQUESTED") {
    return (b.paidPaise ?? 0) > 0 && (b.duePaise ?? 0) > 0 ? "PARTIAL" : "REQUESTED";
  }
  return "OPEN";
}

function billBadge(b: Schema<"BillingBill">) {
  const cat = billFilterCategory(b);
  if (cat === "PAID") return { label: "Paid", cls: "chip-green" };
  if (cat === "PARTIAL") return { label: "Partially paid", cls: "chip bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200" };
  if (cat === "REQUESTED") return { label: "Bill requested", cls: "chip bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200" };
  if (cat === "OPEN") return { label: "Open", cls: "chip-neutral" };
  return { label: b.status === "WRITTEN_OFF" ? "Written off" : "Void", cls: "chip-neutral" };
}

export function CashierLive() {
  const bills = useLiveData(s => s.bills);
  const payments = useLiveData(s => s.payments);
  const tables = useLiveData(s => s.tables);
  const user = useAuth(s => s.user);
  const [filter, setFilter] = useState<BillFilter>("ALL");
  const [search, setSearch] = useState("");
  const [activeBill, setActiveBill] = useState<string | null>(null);

  const allowed = ["OWNER", "MANAGER", "CASHIER"].includes(user?.role ?? "");

  const summary = useMemo(() => {
    let requested = 0;
    let partial = 0;
    let open = 0;
    let paid = 0;
    let outstandingPaise = 0;

    for (const b of bills) {
      const cat = billFilterCategory(b);
      if (cat === "REQUESTED") requested += 1;
      else if (cat === "PARTIAL") partial += 1;
      else if (cat === "OPEN") open += 1;
      else if (cat === "PAID") paid += 1;
      if (b.status === "OPEN" || b.status === "PAYMENT_REQUESTED") {
        outstandingPaise += Math.max(0, b.duePaise ?? 0);
      }
    }

    // Preserve O.1 financial definitions strictly in integer paise.
    const eligible = payments.filter(
      p => !p.capturedUnallocated && ["SUCCEEDED", "REFUNDED"].includes(p.status ?? "")
    );
    const grossCapturedPaise = eligible.reduce((s, p) => s + (p.amountPaise ?? 0), 0);
    const refundedPaise = eligible.reduce((s, p) => s + Math.min(p.amountPaise ?? 0, p.refundedPaise ?? 0), 0);
    const retainedPaise = eligible.reduce((s, p) => s + collectedPaise(p), 0);

    const byMethod = { Cash: 0, UPI: 0, Card: 0, Online: 0 };
    for (const p of eligible) {
      const m = displayPaymentMethod(p.method);
      if (m in byMethod) byMethod[m as keyof typeof byMethod] += collectedPaise(p);
    }

    return { requested, partial, open, paid, outstandingPaise, grossCapturedPaise, refundedPaise, retainedPaise, byMethod };
  }, [bills, payments]);

  const filteredBills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bills
      .filter(b => {
        if (filter !== "ALL") {
          const cat = billFilterCategory(b);
          if (filter === "REQUESTED" && cat !== "REQUESTED" && cat !== "PARTIAL") return false;
          if (filter !== "REQUESTED" && cat !== filter) return false;
        }
        if (q) {
          const hay = `table ${b.tableNumber ?? ""} t${String(b.tableNumber ?? 0).padStart(2, "0")} ${b.invoiceNo ?? ""} ${b.status ?? ""} ${(b.lines ?? []).map(l => l.name ?? "").join(" ")}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const rank = (x: Schema<"BillingBill">) => {
          const c = billFilterCategory(x);
          if (c === "PARTIAL") return 0;
          if (c === "REQUESTED") return 1;
          if (c === "OPEN") return 2;
          if (c === "PAID") return 3;
          return 4;
        };
        const r = rank(a) - rank(b);
        if (r !== 0) return r;
        return Date.parse(b.createdAt ?? "") - Date.parse(a.createdAt ?? "");
      });
  }, [bills, filter, search]);

  useEffect(() => {
    if (activeBill && bills.some(b => b.id === activeBill)) return;
    setActiveBill(filteredBills[0]?.id ?? bills[0]?.id ?? null);
  }, [bills, filteredBills, activeBill]);

  const selected = useMemo(
    () => bills.find(b => b.id === activeBill) ?? null,
    [bills, activeBill]
  );

  const selectedTable = useMemo(
    () => (selected ? tables.find(t => t.id === selected.tableId) : undefined),
    [tables, selected]
  );

  if (!allowed) {
    return <p className="card m-8 p-6">Cashier or administrator access required.</p>;
  }

  const tabs: Array<{ key: BillFilter; label: string; count: number }> = [
    { key: "ALL", label: "All", count: bills.length },
    { key: "REQUESTED", label: "Bill requests", count: summary.requested + summary.partial },
    { key: "PARTIAL", label: "Partially paid", count: summary.partial },
    { key: "OPEN", label: "Open", count: summary.open },
    { key: "PAID", label: "Paid", count: summary.paid },
    { key: "CLOSED", label: "Closed / Void", count: bills.filter(b => billFilterCategory(b) === "CLOSED").length },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-5 p-4 sm:p-6">
      {/* Header */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-500">
            {user?.restaurantName ?? "Restaurant"} · {user?.role}
          </p>
          <h1 className="text-2xl font-bold text-ink-900 sm:text-3xl">Cashier workspace</h1>
        </div>
        <div className="flex items-center gap-3">
          <img
            src="/images/eatinsite-logo.webp"
            alt="eatinsite"
            className="hidden h-5 w-auto shrink-0 object-contain mix-blend-multiply sm:block"
          />
          <SignOutButton />
        </div>
      </header>

      <LiveStatus />

      {/* Daily Summary KPIs */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Billing summary">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <Clock className="h-4 w-4 text-amber-600" />
            Pending requests
          </div>
          <p className="mt-1 text-2xl font-bold tabular-nums text-ink-900">
            {summary.requested + summary.partial}
          </p>
          <p className="text-[11px] text-ink-500">
            {summary.partial > 0 ? `${summary.partial} partially paid · ` : ""}{summary.open} open
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <Wallet className="h-4 w-4 text-coral-600" />
            Outstanding balance
          </div>
          <p className="mt-1 text-2xl font-bold tabular-nums text-ink-900">
            {money(summary.outstandingPaise)}
          </p>
          <p className="text-[11px] text-ink-500">Open &amp; requested bills</p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <ReceiptText className="h-4 w-4 text-emerald-600" />
            Retained collections
          </div>
          <p className="mt-1 text-2xl font-bold tabular-nums text-ink-900">
            {money(summary.retainedPaise)}
          </p>
          <p className="text-[11px] text-ink-500">
            Gross {money(summary.grossCapturedPaise)}
            {summary.refundedPaise > 0 ? ` · Refunds −${money(summary.refundedPaise)}` : ""}
          </p>
        </div>

        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-ink-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Settled bills
          </div>
          <p className="mt-1 text-2xl font-bold tabular-nums text-ink-900">{summary.paid}</p>
          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-ink-500">
            <span className="inline-flex items-center gap-1"><Banknote className="h-3 w-3" />{money(summary.byMethod.Cash)}</span>
            <span className="inline-flex items-center gap-1"><Smartphone className="h-3 w-3" />{money(summary.byMethod.UPI)}</span>
            <span className="inline-flex items-center gap-1"><CreditCard className="h-3 w-3" />{money(summary.byMethod.Card)}</span>
            {summary.byMethod.Online > 0 && (
              <span className="inline-flex items-center gap-1"><Globe className="h-3 w-3" />Online {money(summary.byMethod.Online)}</span>
            )}
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter bills">
          {tabs.map(t => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={filter === t.key}
              onClick={() => setFilter(t.key)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                filter === t.key
                  ? "bg-ink-900 text-white"
                  : "border border-line bg-white text-ink-700 hover:bg-slate-50"
              }`}
            >
              {t.label} <span className="opacity-75">({t.count})</span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            className="input pl-9"
            aria-label="Search bills"
            placeholder="Search table, invoice, dish…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </section>

      {/* Main Split Workspace */}
      <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        {/* Left: Bill Queue */}
        <div className="space-y-3">
          {filteredBills.length === 0 && (
            <p className="card p-6 text-center text-sm text-ink-500">
              No bills match the current filter.
            </p>
          )}
          {filteredBills.map(b => {
            const badge = billBadge(b);
            const isSelected = activeBill === b.id;
            const tableInfo = tables.find(t => t.id === b.tableId);
            const itemCount = (b.lines ?? []).reduce((s, l) => s + (l.qty ?? 0), 0);
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => setActiveBill(b.id ?? null)}
                className={`card block w-full p-4 text-left transition ${
                  isSelected
                    ? "ring-2 ring-brand-600 border-brand-600"
                    : "hover:border-ink-300"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-base font-bold text-ink-900">
                      Table {b.tableNumber}
                    </span>
                    {tableInfo?.section && (
                      <span className="ml-2 text-xs text-ink-500">{tableInfo.section}</span>
                    )}
                  </div>
                  <span className={badge.cls}>{badge.label}</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-600">
                  <span>
                    {b.invoiceNo ?? `Bill ${b.id?.slice(0, 8)}`} · {itemCount} item{itemCount === 1 ? "" : "s"}
                  </span>
                  <span className="font-semibold tabular-nums text-ink-900">
                    Total {money(b.totals?.totalPaise ?? 0)}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-500">
                  <span>
                    {b.createdAt ? `Opened ${new Date(b.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}` : "Time unavailable"}
                  </span>
                  <span className="tabular-nums">
                    Paid {money(b.paidPaise ?? 0)} · Due <strong>{money(b.duePaise ?? 0)}</strong>
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Selected Bill Detail & Payment Controls */}
        <div>
          {!selected ? (
            <p className="card p-8 text-center text-sm text-ink-500">
              Select a bill to review items, totals, payments, and receipt.
            </p>
          ) : (
            <article className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                <div>
                  <h2 className="text-xl font-bold text-ink-900">
                    Table {selected.tableNumber}
                    {selectedTable?.section ? ` · ${selectedTable.section}` : ""}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {selected.invoiceNo ?? `Bill ${selected.id?.slice(0, 8)}`}
                    {selected.sessionId ? ` · Session ${selected.sessionId.slice(0, 8)}` : ""}
                  </p>
                </div>
                <span className={billBadge(selected).cls}>{billBadge(selected).label}</span>
              </div>

              {/* Ordered Items */}
              <div className="mt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500">
                  Ordered items ({(selected.lines ?? []).length})
                </h3>
                {(selected.lines ?? []).length === 0 ? (
                  <p className="mt-2 text-xs text-ink-500">No active billable lines.</p>
                ) : (
                  <div className="mt-2 divide-y divide-line rounded-xl border border-line px-3">
                    {(selected.lines ?? []).map((line, idx) => (
                      <div key={line.id ?? idx} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink-900">
                            {line.qty} × {line.name}
                          </p>
                          <p className="text-[11px] text-ink-500">
                            {money(line.unitPricePaise ?? 0)} each · GST {((line.taxRateBp ?? 0) / 100).toFixed(2)}%
                            {line.pricesIncludeTax ? " (incl.)" : " (excl.)"}
                          </p>
                        </div>
                        <span className="shrink-0 font-semibold tabular-nums text-ink-900">
                          {money((line.unitPricePaise ?? 0) * (line.qty ?? 0))}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Totals, Finalize, Payment Recording, Split, History, Receipt & Refunds */}
              <LiveCounterPayment key={selected.id} billId={selected.id!} />
            </article>
          )}
        </div>
      </section>
    </main>
  );
}

export function ShiftManagement() {
  const user = useAuth(s => s.user), staff = useLiveData(s => s.staff), [shifts, setShifts] = useState<Shift[]>([]), [selected, setSelected] = useState(user?.role === "WAITER" ? user.userId ?? "" : ""), [invite, setInvite] = useState({ fullName: "", email: "", phone: "", role: "CASHIER" }), [selectedTables, setSelectedTables] = useState<string[]>([]); const tables = useLiveData(s => s.tables);
  const load = async () => setShifts(await get<Shift[]>("/api/shifts"));
  useEffect(() => { void load().catch(() => { }); }, []);
  return <div className="mx-auto max-w-4xl p-5"><h1 className="text-2xl font-bold">Shifts & staff roles</h1><p className="mt-3 text-sm">Ending a shift preserves assignment history and reassigns outstanding service requests. Existing staff remain on the legacy duty policy until their first managed shift.</p><select className="input mt-4" aria-label="Waiter for shift" value={selected} onChange={e => setSelected(e.target.value)}>{user?.role === "WAITER" ? <option value={user.userId}>{user.name}</option> : <><option value="">Select waiter</option>{staff.filter(s => s.role === "WAITER" && s.status === "ACTIVE").map(s => <option value={s.id} key={s.id}>{s.fullName}</option>)}</>}</select><div className="mt-3 flex gap-3"><button className="btn-primary" disabled={!selected} onClick={() => void runLive(async () => { await send("/api/shifts/start", { waiterId: selected }); await load(); })}>Start shift</button><button className="btn-outline" disabled={!selected} onClick={() => void runLive(async () => { await send("/api/shifts/end", { waiterId: selected }); await load(); })}>End shift</button></div>{["OWNER", "MANAGER"].includes(user?.role ?? "") && <details className="card mt-4 p-4"><summary className="font-bold">Bulk table assignment / reassignment</summary><p className="mt-2 text-sm">Select tables and the target waiter above. Existing assignment history is preserved.</p>{tables.map(t => <label className="mt-2 flex gap-2" key={t.id}><input type="checkbox" checked={selectedTables.includes(t.id!)} onChange={e => setSelectedTables(v => e.target.checked ? [...v, t.id!] : v.filter(id => id !== t.id))} />Table {t.number}</label>)}<button className="btn-primary mt-3" disabled={!selected || !selectedTables.length} onClick={() => void runLive(async () => { await send("/api/admin/tables/assign-bulk", { tableIds: selectedTables, waiterId: selected }); setSelectedTables([]); })}>Assign selected tables</button></details>}{shifts.map(s => <div className="card mt-3 p-4 text-sm" key={s.id}><strong>{s.full_name}</strong><p>{new Date(s.started_at).toLocaleString()} — {s.ended_at ? new Date(s.ended_at).toLocaleString() : "On duty"}</p></div>)}{["OWNER", "MANAGER"].includes(user?.role ?? "") && <form className="card mt-6 space-y-3 p-5" onSubmit={e => { e.preventDefault(); void runLive(async () => { await send("/api/admin/staff/invite", invite); setInvite({ fullName: "", email: "", phone: "", role: user?.role === "MANAGER" ? "KITCHEN" : "CASHIER" }); }); }}><h2 className="text-xl font-bold">{user?.role === "OWNER" ? "Invite manager, cashier, or kitchen staff" : "Invite kitchen staff"}</h2><input className="input" aria-label="Staff full name" required maxLength={120} placeholder="Full name" value={invite.fullName} onChange={e => setInvite(v => ({ ...v, fullName: e.target.value }))} /><input className="input" aria-label="Staff email" required type="email" placeholder="Email" value={invite.email} onChange={e => setInvite(v => ({ ...v, email: e.target.value }))} /><input className="input" aria-label="Staff phone" required placeholder="+91 phone" value={invite.phone} onChange={e => setInvite(v => ({ ...v, phone: e.target.value }))} /><select className="input" aria-label="Staff role" value={user?.role === "MANAGER" ? "KITCHEN" : invite.role} onChange={e => setInvite(v => ({ ...v, role: e.target.value }))}><option value="KITCHEN">KITCHEN</option>{user?.role === "OWNER" && <><option value="CASHIER">CASHIER</option><option value="MANAGER">MANAGER</option></>}</select><button className="btn-primary">Send invitation</button><p className="text-xs">Invite link uses the configured private delivery channel. No password is assigned here.</p></form>}</div>;
}
