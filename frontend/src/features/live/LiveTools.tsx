import { useQuery } from "@tanstack/react-query";
import { shareWorkflowActive } from "@/features/phase2/staffRefresh";
import { RefundPanel } from "@/features/phase2/RefundPanel";
import { SplitPanel, RevisionPanel } from "@/features/phase2/SplitPanel";
import { get, type Share } from "@/features/phase2/api";
import { useEffect, useState } from "react";
import { api, must, useAuth } from "@/api/client";
import { useLiveData, useProductStore, runLive, recordLivePayment, tableUuid } from "@/store/useProductStore";
export function categoryNames() { return useAuth.getState().mode === "live" ? ["All dishes", ...useLiveData.getState().categories.map(c => c.name ?? "Menu")] : ["All dishes", "Starters", "Main course", "Breads", "Drinks", "Desserts"]; }
export function LiveCategoryTools() {
 const categories = useLiveData(s => s.categories); const busy = useLiveData(s => s.busy); const [name, setName] = useState("");
 return <details className="card mt-5 p-4"><summary className="cursor-pointer font-bold">Manage menu categories</summary><form className="mt-4 flex gap-2" onSubmit={e => { e.preventDefault(); void runLive(async () => { await api.createCategory({ name, sortOrder: categories.length, active: true }); setName(""); }); }}><input aria-label="New category name" className="input" required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="Category name" /><button className="btn-primary" disabled={!!busy}>Create category</button></form><div className="mt-4 space-y-3">{categories.map(c => <CategoryRow key={c.id} category={c} />)}</div></details>;
}
function CategoryRow({ category }: { category: ReturnType<typeof useLiveData.getState>["categories"][number] }) { const [name, setName] = useState(category.name ?? ""); const [sort, setSort] = useState(category.sortOrder ?? 0); return <form className="flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); void runLive(() => api.editCategory(must(category.id), { name, sortOrder: sort, active: !!category.active })); }}><input aria-label="Category name" className="input flex-1" value={name} onChange={e => setName(e.target.value)} required maxLength={80} /><input aria-label="Category sort order" type="number" min={0} className="input w-24" value={sort} onChange={e => setSort(Number(e.target.value))} /><button className="btn-outline">Save</button><button type="button" className="btn-outline" onClick={() => void runLive(() => api.editCategory(must(category.id), { name, sortOrder: sort, active: !category.active }))}>{category.active ? "Deactivate" : "Activate"}</button></form>; }
export function PrivateDocumentButton({ id, label }: { id: string; label?: string }) { const [link, setLink] = useState(""); return <span>{link ? <a className="text-blue-700 underline" href={link} target="_blank" rel="noreferrer">Open private document (expires in 5 min)</a> : <button className="text-blue-700 underline" onClick={() => void runLive(async () => setLink(must((await api.document(id)).url)))}>{label ?? "Review private ID document"}</button>}</span>; }
export function LiveInviteTools() { const [code, setCode] = useState(""); const busy = useLiveData(s => s.busy); return <div><p className="text-sm text-ink-500">Generate a restaurant invitation. Rotating it immediately invalidates the old code and unfinished registration proofs.</p><button className="btn-primary mt-4" disabled={!!busy} onClick={() => void runLive(async () => setCode(must((await api.invite()).inviteCode)))}>Generate / rotate invitation</button>{code && <div className="mt-4 rounded-2xl bg-cream-50 p-4 text-sm"><label className="field-label">Registration link<input readOnly className="input mt-2" value={`${location.origin}/waiter/onboarding#code=${encodeURIComponent(code)}`} onFocus={e => e.target.select()} /></label><p className="mt-3 break-all font-mono">{code}</p></div>}</div>; }
export function LiveTableTools({ tableId }: { tableId: string }) { const source = useLiveData(s => s.tables.find(t => t.id === tableId)); const [number, setNumber] = useState(source?.number ?? 1); const [capacity, setCapacity] = useState(source?.capacity ?? 4); const [section, setSection] = useState(source?.section ?? ""); useEffect(() => { setNumber(source?.number ?? 1); setCapacity(source?.capacity ?? 4); setSection(source?.section ?? ""); }, [tableId]); return <details className="mt-4 rounded-2xl border border-line p-4"><summary className="cursor-pointer text-sm font-bold">Table details & QR</summary><form className="mt-3 space-y-3" onSubmit={e => { e.preventDefault(); void runLive(() => api.editTable(tableUuid(tableId), { number, capacity, section })); }}><label className="field-label">Table number<input className="input mt-1" type="number" min={1} required value={number} onChange={e => setNumber(Number(e.target.value))} /></label><label className="field-label">Capacity<input className="input mt-1" type="number" min={1} max={50} required value={capacity} onChange={e => setCapacity(Number(e.target.value))} /></label><label className="field-label">Section<input className="input mt-1" maxLength={40} value={section} onChange={e => setSection(e.target.value)} /></label><button className="btn-primary w-full">Save table</button></form><button className="btn-outline mt-3 w-full" onClick={() => void runLive(async () => { const image = await api.qr(tableUuid(tableId)); const url = URL.createObjectURL(image); const a = document.createElement("a"); a.href = url; a.download = `table-${number}-qr.png`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); })}>Download QR PNG</button><button className="btn-outline mt-3 w-full" onClick={() => void runLive(() => api.rotateQr(tableUuid(tableId)))}>Rotate QR token</button><p className="mt-2 text-xs text-ink-500">Rotation invalidates previously printed QR links.</p></details>; }
export function LiveTableActions({ tableId }: { tableId: string }) { const store = useProductStore(); const role = useAuth(s => s.user?.role); const canPrep = role === "OWNER" || role === "MANAGER" || role === "KITCHEN"; const [code, setCode] = useState(""); const [cancel, setCancel] = useState<number | null>(null); const [reason, setReason] = useState(""); const orders = store.ordersForTable(tableId); const busy = useLiveData(s => s.busy); return <details className="card mt-4 p-4"><summary className="cursor-pointer font-bold">Order progress & join code</summary><button className="btn-outline btn-sm mt-3" onClick={() => void runLive(async () => setCode((await api.summary(tableUuid(tableId))).joinCode ?? "No active session"))}>Show join code</button>{code && <p className="mt-3 font-mono tracking-widest">{code}</p>}{orders.map(order => { const rawNext = order.status === "NEW" ? "ACCEPTED" : order.status === "ACCEPTED" ? "PREPARING" : order.status === "PREPARING" ? "READY" : order.status === "READY" ? "SERVED" : null; const next = rawNext && (rawNext === "SERVED" || canPrep) ? rawNext : null; return <div className="mt-4 border-t border-line pt-3" key={order.id}><p className="text-sm font-bold">Batch {order.batch} · {order.status}</p>{next && <button className="btn-primary btn-sm mt-2" disabled={!!busy} onClick={() => store.setOrderStatus(order.id, next)}>Mark {next.toLowerCase()}</button>}{["NEW", "ACCEPTED"].includes(order.status) && <button className="btn-outline btn-sm ml-2 mt-2" onClick={() => setCancel(order.id)}>Cancel batch</button>}{cancel === order.id && <form className="mt-3" onSubmit={e => { e.preventDefault(); if (order.apiId) void runLive(() => api.status(order.apiId!, "CANCELLED", reason)); setCancel(null); }}><input required maxLength={300} className="input" value={reason} onChange={e => setReason(e.target.value)} placeholder="Cancellation reason" /><button className="btn-danger mt-2" disabled={!!busy}>Confirm cancellation</button></form>}</div>; })}</details>; }
function formatInr(paise?: number | null) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format((paise ?? 0) / 100);
}

function methodLabel(method?: string | null) {
  if (method === "UPI_QR") return "UPI";
  if (method === "CASH") return "Cash";
  if (method === "CARD") return "Card";
  if (method === "ONLINE") return "Online";
  return method || "Unknown";
}

function parseRupeeToPaise(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const [whole, fraction = ""] = trimmed.split(".");
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(paise) ? paise : null;
}

function CounterPaymentForm({ billId }: { billId: string }) {
  const bill = useLiveData(s => s.bills.find(b => b.id === billId));
  const payments = useLiveData(s => s.payments.filter(p => p.billId === billId));
  const busy = useLiveData(s => s.busy);
  const role = useAuth(s => s.user?.role);
  const isAdmin = role === "OWNER" || role === "MANAGER";
  const canRecord = role === "OWNER" || role === "MANAGER" || role === "CASHIER";

  const [method, setMethod] = useState("Cash");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [discountInput, setDiscountInput] = useState("");
  const [discountReason, setDiscountReason] = useState("");
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    setAmount(((bill?.duePaise ?? 0) / 100).toFixed(2));
    setLocalError("");
  }, [bill?.id, bill?.duePaise]);

  if (!bill) return <p className="text-sm text-ink-500">Loading bill…</p>;

  const totals = bill.totals;
  const discountReasonPersisted = (bill as typeof bill & { discountReason?: string | null }).discountReason;
  const receiptPdfUrl = bill.receiptUrl
    ? `/api/public/receipts/${encodeURIComponent(bill.receiptUrl.split("/").pop() ?? "")}/pdf`
    : null;
  const isPartiallyPaid =
    bill.status === "PAYMENT_REQUESTED" && (bill.paidPaise ?? 0) > 0 && (bill.duePaise ?? 0) > 0;

  const handleFinalize = () => {
    setLocalError("");
    if (discountInput.trim()) {
      const discountPaise = parseRupeeToPaise(discountInput);
      if (discountPaise === null || discountPaise < 0) {
        setLocalError("Enter a valid non-negative discount amount (up to 2 decimal places).");
        return;
      }
      void runLive(async () => {
        await api.requestBill(billId, {
          discountPaise,
          reason: discountReason.trim() || undefined,
        });
        setDiscountInput("");
        setDiscountReason("");
      });
      return;
    }
    void runLive(() => api.requestBill(billId));
  };

  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError("");
    const paise = parseRupeeToPaise(amount);
    if (paise === null || paise <= 0) {
      setLocalError("Enter a positive payment amount with at most two decimal places.");
      return;
    }
    if ((bill.duePaise ?? 0) > 0 && paise > (bill.duePaise ?? 0)) {
      setLocalError(`Amount exceeds remaining balance of ${formatInr(bill.duePaise)}.`);
      return;
    }
    void recordLivePayment(billId, method, paise, reference.trim() || undefined);
  };

  return (
    <div className="mt-4 space-y-4">
      {/* Persisted Financial Breakdown */}
      <div className="rounded-xl border border-line bg-slate-50/70 p-3 text-xs space-y-1.5">
        <div className="flex justify-between text-ink-600">
          <span>Subtotal</span>
          <span className="tabular-nums font-medium text-ink-900">{formatInr(totals?.subtotalPaise)}</span>
        </div>
        {(totals?.taxes ?? []).map(tax => (
          <div key={tax.rateBp} className="flex justify-between text-ink-500">
            <span>GST {((tax.rateBp ?? 0) / 100).toFixed(2)}% (CGST {formatInr(tax.cgstPaise)} + SGST {formatInr(tax.sgstPaise)})</span>
            <span className="tabular-nums">{formatInr(tax.taxPaise)}</span>
          </div>
        ))}
        <div className="flex justify-between text-ink-600">
          <span>Total GST</span>
          <span className="tabular-nums font-medium text-ink-900">{formatInr(totals?.taxPaise)}</span>
        </div>
        {(totals?.serviceChargePaise ?? 0) > 0 && (
          <div className="flex justify-between text-ink-600">
            <span>Service charge</span>
            <span className="tabular-nums font-medium text-ink-900">{formatInr(totals?.serviceChargePaise)}</span>
          </div>
        )}
        {(totals?.discountPaise ?? 0) > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>Discount{discountReasonPersisted ? ` (${discountReasonPersisted})` : ""}</span>
            <span className="tabular-nums font-medium">−{formatInr(totals?.discountPaise)}</span>
          </div>
        )}
        {(totals?.advanceAdjustmentPaise ?? 0) > 0 && (
          <div className="flex justify-between text-ink-600">
            <span>Advance / loyalty adjustment</span>
            <span className="tabular-nums font-medium">−{formatInr(totals?.advanceAdjustmentPaise)}</span>
          </div>
        )}
        {(totals?.roundOffPaise ?? 0) !== 0 && (
          <div className="flex justify-between text-ink-500">
            <span>Round off</span>
            <span className="tabular-nums">{formatInr(totals?.roundOffPaise)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-line pt-1.5 text-sm font-bold text-ink-900">
          <span>Bill total</span>
          <span className="tabular-nums">{formatInr(totals?.totalPaise)}</span>
        </div>
        <div className="flex justify-between text-ink-600">
          <span>Total paid</span>
          <span className="tabular-nums font-semibold text-emerald-700">{formatInr(bill.paidPaise)}</span>
        </div>
        <div className="flex justify-between text-sm font-semibold text-ink-900">
          <span>Remaining balance</span>
          <span className="tabular-nums">{formatInr(bill.duePaise)}</span>
        </div>
      </div>

      {/* Status-specific Controls */}
      {bill.status === "PAID" && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong>Settled · {bill.invoiceNo ?? "Invoice issued"}</strong>
            {bill.paidAt && <span className="text-xs text-emerald-700">{new Date(bill.paidAt).toLocaleString("en-IN")}</span>}
          </div>
          {bill.receiptUrl && (
            <div className="mt-3 flex flex-wrap gap-2">
              <a className="btn-primary btn-sm inline-flex items-center" href={bill.receiptUrl} target="_blank" rel="noreferrer">
                View / Print Receipt
              </a>
              {receiptPdfUrl && (
                <a className="btn-outline btn-sm inline-flex items-center" href={receiptPdfUrl}>
                  Download PDF
                </a>
              )}
            </div>
          )}
        </div>
      )}

      {!["OPEN", "PAYMENT_REQUESTED", "PAID"].includes(bill.status ?? "") && (
        <p className="rounded-xl border border-line bg-slate-50 p-3 text-sm text-ink-700">
          Bill status: <strong>{bill.status}</strong> (closed — no further payment recording permitted).
        </p>
      )}

      {localError && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-coral-700">
          {localError}
        </p>
      )}

      {bill.status === "OPEN" && canRecord && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-3">
          <p className="text-xs text-amber-900">
            This bill is still <strong>OPEN</strong>. Finalize (request) the bill to freeze totals before recording payments.
          </p>
          {isAdmin && (
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="field-label text-xs">
                Optional discount (₹)
                <input
                  className="input mt-1"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={discountInput}
                  onChange={e => setDiscountInput(e.target.value)}
                />
              </label>
              <label className="field-label text-xs">
                Discount reason (audited)
                <input
                  className="input mt-1"
                  maxLength={300}
                  placeholder="e.g. Service recovery"
                  value={discountReason}
                  onChange={e => setDiscountReason(e.target.value)}
                />
              </label>
            </div>
          )}
          <button
            type="button"
            className="btn-primary w-full"
            disabled={!!busy}
            onClick={handleFinalize}
          >
            Finalize &amp; Request Bill
          </button>
        </div>
      )}

      {bill.status === "PAYMENT_REQUESTED" && canRecord && (
        <form className="space-y-3 rounded-xl border border-line bg-white p-3.5" onSubmit={handleRecordPayment}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-ink-900">Record counter payment</h4>
            {isPartiallyPaid && (
              <span className="chip bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200">
                Partially paid
              </span>
            )}
          </div>
          <p className="text-xs text-ink-500">
            Balance <strong>{formatInr(bill.duePaise)}</strong>. Manual Cash, Card, and UPI entries record funds confirmed at the counter (not online gateway confirmations).
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="field-label">
              Payment method
              <select className="input mt-1" value={method} onChange={e => setMethod(e.target.value)}>
                <option value="Cash">Cash</option>
                <option value="UPI">UPI (manual counter)</option>
                <option value="Card">Card (terminal)</option>
              </select>
            </label>
            <label className="field-label">
              Amount received (₹)
              <input
                className="input mt-1"
                inputMode="decimal"
                value={amount}
                onChange={e => setAmount(e.target.value)}
                required
              />
            </label>
          </div>
          <label className="field-label block">
            Manual counter reference (no card PAN/CVV/UPI PIN)
            <input
              className="input mt-1"
              maxLength={120}
              placeholder={method === "UPI" ? "e.g. UTR / last 4 digits" : method === "Card" ? "e.g. terminal slip ref" : "Optional receipt note"}
              value={reference}
              onChange={e => setReference(e.target.value)}
            />
          </label>
          <button className="btn-primary w-full" disabled={!!busy}>
            {busy ? "Recording…" : `Record ${method} payment`}
          </button>
        </form>
      )}

      {/* Payment History for this Bill */}
      {payments.length > 0 && (
        <div className="rounded-xl border border-line bg-white p-3.5">
          <h4 className="text-xs font-semibold uppercase tracking-wide text-ink-500">
            Payment history ({payments.length})
          </h4>
          <div className="mt-2 divide-y divide-line">
            {payments.map(p => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
                <div>
                  <span className="font-semibold text-ink-900">{methodLabel(p.method)}</span>
                  <span className="ml-2 text-ink-500">{p.status}</span>
                  {p.reference && <span className="ml-2 text-ink-400">Ref: {p.reference}</span>}
                  {(p.refundedPaise ?? 0) > 0 && (
                    <span className="ml-2 font-medium text-amber-700">
                      Refunded {formatInr(p.refundedPaise)}
                    </span>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-semibold tabular-nums text-ink-900">{formatInr(p.amountPaise)}</div>
                  {(p.paidAt ?? p.createdAt) && (
                    <div className="text-[11px] text-ink-400">
                      {new Date(p.paidAt ?? p.createdAt ?? "").toLocaleString("en-IN")}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function LiveCounterPayment({billId}:{billId:string}) {
 const bill=useLiveData(s=>s.bills.find(b=>b.id===billId));
 const updatedAt=useLiveData(s=>s.updatedAt);
 const auth=useAuth();
 const active=shareWorkflowActive(bill?.status);
 const viewPaid=bill?.status==="PAID";
 const enabled=!!auth.user && (active || viewPaid);
 const query=useQuery({queryKey:["staff-bill-shares",auth.user?.restaurantId,auth.user?.userId,billId],queryFn:()=>get<Share[]>("/api/bills/"+billId+"/shares"),enabled,staleTime:0,refetchOnWindowFocus:active,retry:1});
 const {refetch}=query;
 // The shared provider refreshes on realtime events, reconnects and its visible fallback interval.
 useEffect(()=>{if(active && updatedAt && !document.hidden)void refetch({cancelRefetch:false});},[active,updatedAt,refetch]);
 if(!bill)return <p>Loading bill…</p>;
 if(!enabled)return <CounterPaymentForm key={billId} billId={billId}/>;
 const load=async()=>{const result=await refetch({cancelRefetch:false});if(result.error)throw result.error;};
 return <>{query.isError&&<p role="alert" className="text-sm text-coral-700">Unable to verify bill shares. <button className="underline" onClick={()=>void refetch()}>Retry</button></p>}{query.isPending&&<p className="text-sm">Checking bill shares…</p>}{query.isSuccess&&<>{(query.data.length===0||viewPaid)&&<CounterPaymentForm key={`pay-${billId}`} billId={billId}/>}<SplitPanel key={`split-${billId}`} billId={billId} shares={query.data} load={load}/></>}{viewPaid&&<><RevisionPanel billId={billId}/><RefundPanel billId={billId}/></>}</>;
}
