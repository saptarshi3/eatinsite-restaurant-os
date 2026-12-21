import { useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Plus,
  Minus,
  Trash2,
  Sparkles,
  X,
  Search,
  CalendarClock,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Receipt,
  BellRing,
  Utensils,
} from "lucide-react";
import { MobileShell, MobileBackLink } from "@/layouts/MobileShell";
import { api, useAuth, type Schema } from "@/api/client";
import { reservationsApi } from "@/features/reservations/api";
import {
  useProductStore as useStore,
  currentStaffId,
  isLive,
  reloadLive,
  runLive,
  useLiveData,
} from "@/store/useProductStore";
import { rupee, minAgo, ORDER_LABEL, ORDER_CHIP, STATUS_CHIP_CLASS } from "@/utils/format";
import type { OrderItem } from "@/types";

type Tab = "Order" | "Service" | "Bill";
type OrderPhase = "browse" | "review";

interface DraftLine {
  key: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  taxRateBp?: number;
  notes: string;
  qty: number;
}

export default function WaiterTableService() {
  const { tableId = "" } = useParams();
  const s = useStore();
  const nav = useNavigate();
  const role = useAuth((v) => v.user?.role);
  const busyGlobal = useLiveData((v) => v.busy);
  const liveBills = useLiveData((v) => v.bills);

  const [tab, setTab] = useState<Tab>("Order");
  const [menuOpen, setMenuOpen] = useState(false);
  const [orderPhase, setOrderPhase] = useState<OrderPhase>("browse");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<DraftLine[]>([]);
  const [quote, setQuote] = useState<Schema<"OrderQuote"> | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [orderError, setOrderError] = useState("");
  const [orderSuccess, setOrderSuccess] = useState("");
  const [cancelOrderId, setCancelOrderId] = useState<number | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [billBusy, setBillBusy] = useState(false);
  const [billError, setBillError] = useState("");
  const [billSuccess, setBillSuccess] = useState("");
  const [resBusy, setResBusy] = useState(false);
  const [resError, setResError] = useState("");
  const [joinCode, setJoinCode] = useState("");

  // Retain one Idempotency-Key per unchanged draft so retries cannot double-submit.
  const idempotencyRef = useRef<{ sig: string; key: string } | null>(null);

  const table = s.tableById(tableId);
  const orders = s.ordersForTable(tableId);
  const requests = s.requestsForTable(tableId).filter((r) => r.status !== "RESOLVED");
  const bill = s.billForTable(tableId);
  const rawBill = bill ? liveBills.find((b) => b.id === bill.id) : undefined;
  const orderingLocked = s.orderingLocked(tableId);
  const canPrep = role === "OWNER" || role === "MANAGER" || role === "KITCHEN";
  const canFree = table?.status === "NEEDS_CLEANING" || table?.status === "BROWSING";

  const categories = useMemo(() => {
    const names = Array.from(new Set(s.menu.filter((m) => m.available).map((m) => m.category)));
    return ["ALL", ...names];
  }, [s.menu]);

  const filteredMenu = useMemo(() => {
    const q = search.trim().toLowerCase();
    return s.menu.filter((m) => {
      if (!m.available) return false;
      if (categoryFilter !== "ALL" && m.category !== categoryFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [s.menu, categoryFilter, search]);

  const draftCount = draft.reduce((sum, l) => sum + l.qty, 0);
  const draftEstimate = draft.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const submittedTotal = orders
    .flatMap((o) => o.items)
    .filter((i) => i.status !== "CANCELLED")
    .reduce((sum, i) => sum + i.unitPrice * i.qty, 0);

  if (!table) {
    return (
      <MobileShell tone="cream">
        <MobileBackLink to="/waiter/home" label="My tables" />
        <div className="mt-10 rounded-2xl border border-line bg-white p-6 text-center text-sm text-ink-500">
          Table not found or not assigned to you.
        </div>
      </MobileShell>
    );
  }

  const draftSignature = (lines: DraftLine[]) =>
    JSON.stringify(lines.map((l) => ({ id: l.menuItemId, q: l.qty, n: l.notes.trim() })));

  const updateDraftQty = (menuItemId: string, name: string, unitPrice: number, delta: number, taxRateBp?: number) => {
    setOrderError("");
    setOrderSuccess("");
    setQuote(null);
    setDraft((prev) => {
      const idx = prev.findIndex((l) => l.menuItemId === menuItemId);
      if (idx === -1) {
        if (delta <= 0) return prev;
        return [
          ...prev,
          { key: `${menuItemId}:${crypto.randomUUID()}`, menuItemId, name, unitPrice, taxRateBp, notes: "", qty: delta },
        ];
      }
      const nextQty = prev[idx].qty + delta;
      if (nextQty <= 0) return prev.filter((_, i) => i !== idx);
      return prev.map((l, i) => (i === idx ? { ...l, qty: Math.min(50, nextQty) } : l));
    });
  };

  const updateDraftNotes = (key: string, notes: string) => {
    setOrderError("");
    setQuote(null);
    setDraft((prev) => prev.map((l) => (l.key === key ? { ...l, notes: notes.slice(0, 200) } : l)));
  };

  const removeDraftLine = (key: string) => {
    setOrderError("");
    setQuote(null);
    setDraft((prev) => prev.filter((l) => l.key !== key));
  };

  const openReview = async () => {
    if (draft.length === 0) return;
    setOrderError("");
    setOrderPhase("review");
    if (!isLive()) return;
    setQuoteLoading(true);
    try {
      const q = await api.quoteStaff(tableId, {
        items: draft.map((l) => ({
          menuItemId: l.menuItemId,
          qty: l.qty,
          notes: l.notes.trim() || undefined,
          expectedUnitPricePaise: Math.round(l.unitPrice * 100),
        })),
      });
      setQuote(q);
    } catch (e) {
      setOrderError(e instanceof Error ? e.message : "Could not calculate server quote");
      setQuote(null);
    } finally {
      setQuoteLoading(false);
    }
  };

  const submitOrder = async () => {
    if (draft.length === 0 || submitBusy) return;
    setSubmitBusy(true);
    setOrderError("");
    setOrderSuccess("");
    try {
      if (!isLive()) {
        draft.forEach((l) =>
          s.addToCart(tableId, {
            menuItemId: l.menuItemId,
            qty: l.qty,
            unitPrice: l.unitPrice,
            note: l.notes.trim() || undefined,
            addOnIds: [],
            addOnLabels: [],
            addOnTotal: 0,
          })
        );
        s.createOrderBatch(tableId, s.waiterName(currentStaffId()));
        setDraft([]);
        setOrderPhase("browse");
        setMenuOpen(false);
        setOrderSuccess("Order added (demo mode).");
        return;
      }

      const sig = draftSignature(draft);
      if (!idempotencyRef.current || idempotencyRef.current.sig !== sig) {
        idempotencyRef.current = { sig, key: crypto.randomUUID() };
      }

      const created = await api.assisted(
        tableId,
        {
          items: draft.map((l) => ({
            menuItemId: l.menuItemId,
            qty: l.qty,
            notes: l.notes.trim() || undefined,
            expectedUnitPricePaise: Math.round(l.unitPrice * 100),
          })),
        },
        idempotencyRef.current.key
      );

      idempotencyRef.current = null;
      setDraft([]);
      setQuote(null);
      setOrderPhase("browse");
      setMenuOpen(false);
      await reloadLive();
      setOrderSuccess(`Batch ${created.batchNo ?? ""} submitted to kitchen (${created.status ?? "PLACED"}).`);
    } catch (e) {
      setOrderError(e instanceof Error ? e.message : "Order submission failed. Your draft is preserved.");
    } finally {
      setSubmitBusy(false);
    }
  };

  const handleRequestBill = async () => {
    if (!bill || billBusy) return;
    setBillBusy(true);
    setBillError("");
    setBillSuccess("");
    try {
      if (!isLive()) {
        await s.requestTableBill(tableId);
      } else {
        await api.requestBill(bill.id);
        await reloadLive();
      }
      setBillSuccess("Bill requested. Awaiting payment at counter.");
    } catch (e) {
      setBillError(e instanceof Error ? e.message : "Could not request bill");
    } finally {
      setBillBusy(false);
    }
  };

  const handleSeatReservation = async () => {
    if (!table.nextReservationId || resBusy) return;
    setResBusy(true);
    setResError("");
    try {
      await reservationsApi.seat(table.nextReservationId);
      await reloadLive();
    } catch (e) {
      setResError(e instanceof Error ? e.message : "Could not seat reservation");
    } finally {
      setResBusy(false);
    }
  };

  const occupancyText =
    table.guests != null
      ? `${table.guests}/${table.seats} guests`
      : table.sessionId
        ? `Guest count unrecorded · ${table.seats} seats`
        : `${table.seats} seats`;

  const billStatusRaw = rawBill?.status ?? bill?.sourceStatus ?? bill?.status;
  const canRequestBill = bill && (billStatusRaw === "OPEN" || (!isLive() && bill.status === "PENDING"));

  return (
    <MobileShell tone="cream">
      <MobileBackLink to="/waiter/home" label="My tables" />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.02em]">
            Table {table.label ?? table.id}
          </h1>
          <p className="mt-1 text-sm text-ink-500">
            {occupancyText}
            {table.section ? ` · ${table.section}` : ""}
            {table.seatedAt ? ` · ${minAgo(table.seatedAt)}` : ""}
          </p>
        </div>
        <span className={`${STATUS_CHIP_CLASS[table.status]} shrink-0`}>
          {table.status === "OCCUPIED" && table.guests ? `SEATED · ${table.guests}` : table.status}
        </span>
      </div>

      {table.nextReservationId && table.nextReservationAt && (
        <div className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/70 p-3.5 text-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-blue-800">
                <CalendarClock className="h-3.5 w-3.5" /> Upcoming reservation · {table.nextReservationStatus}
              </div>
              <p className="mt-1 text-xs text-ink-700">
                {new Date(table.nextReservationAt).toLocaleString([], {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
                {table.nextReservationPartySize ? ` · ${table.nextReservationPartySize} guests` : ""}
                {table.nextReservationGuestName ? ` · ${table.nextReservationGuestName}` : ""}
              </p>
            </div>
            {table.nextReservationStatus === "CONFIRMED" && ["FREE", "BROWSING"].includes(table.status) && (
              <button
                type="button"
                disabled={resBusy}
                onClick={() => void handleSeatReservation()}
                className="btn-primary btn-sm shrink-0"
              >
                {resBusy ? "Seating…" : "Seat"}
              </button>
            )}
          </div>
          {resError && (
            <p role="alert" className="mt-2 text-xs font-semibold text-coral-700">
              {resError}
            </p>
          )}
        </div>
      )}

      {/* tabs */}
      <div className="mt-4 flex rounded-full bg-white p-1.5 ring-1 ring-line">
        {([
          { id: "Order" as Tab, label: "Order", icon: Utensils },
          { id: "Service" as Tab, label: requests.length ? `Service (${requests.length})` : "Service", icon: BellRing },
          { id: "Bill" as Tab, label: "Bill", icon: Receipt },
        ]).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-[13px] font-bold transition ${
              tab === t.id ? "bg-ink-900 text-white shadow-card" : "text-ink-500 hover:text-ink-800"
            }`}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {tab === "Order" && (
        <div className="mt-5">
          {orderSuccess && (
            <div role="status" className="mb-3 flex items-start gap-2 rounded-2xl border border-mint-200 bg-mint-50 p-3 text-sm text-mint-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{orderSuccess}</span>
            </div>
          )}
          {orderError && !menuOpen && (
            <div role="alert" className="mb-3 flex items-start gap-2 rounded-2xl border border-coral-200 bg-coral-50 p-3 text-sm text-coral-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{orderError}</span>
            </div>
          )}

          {/* Unsent draft banner */}
          {draft.length > 0 && (
            <div className="mb-4 rounded-2xl border border-brand-200 bg-brand-50/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-sm font-extrabold text-brand-900">
                  <ShoppingBag className="h-4 w-4" /> Unsent draft ({draftCount} item{draftCount === 1 ? "" : "s"})
                </span>
                <span className="text-sm font-extrabold text-brand-800">{rupee(draftEstimate)}</span>
              </div>
              <p className="mt-1 text-xs text-brand-800/80">Not sent to kitchen yet. Review before submitting.</p>
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOrderPhase("browse");
                    setMenuOpen(true);
                  }}
                  className="btn-outline btn-sm justify-center bg-white"
                >
                  Edit items
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(true);
                    void openReview();
                  }}
                  className="btn-primary btn-sm justify-center"
                >
                  Review & submit
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={orderingLocked}
            className="btn-primary w-full justify-center py-3.5 disabled:opacity-50"
            onClick={() => {
              setOrderError("");
              setOrderPhase("browse");
              setMenuOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            {orderingLocked
              ? "Ordering locked for this table"
              : draft.length > 0
                ? "Add more items to draft"
                : "Take order / Add items"}
          </button>

          {isLive() && (
            <div className="mt-3 flex items-center justify-between rounded-2xl border border-line bg-white px-3.5 py-2.5 text-xs">
              <span className="text-ink-500">
                {joinCode ? (
                  <>
                    Guest join code: <strong className="font-mono tracking-widest text-ink-900">{joinCode}</strong>
                  </>
                ) : (
                  "Table session join code"
                )}
              </span>
              <button
                type="button"
                className="font-bold text-brand-700"
                onClick={() =>
                  void runLive(async () => setJoinCode((await api.summary(tableId)).joinCode ?? "No active session"))
                }
              >
                {joinCode ? "Refresh" : "Show"}
              </button>
            </div>
          )}

          {/* Submitted orders */}
          <div className="mt-5 flex items-center justify-between">
            <h2 className="text-base font-extrabold">Submitted orders</h2>
            <span className="chip-blue">
              {orders.length} batch{orders.length === 1 ? "" : "es"}
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-3">
            {orders.length === 0 && (
              <div className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">
                No orders submitted for this table yet.
              </div>
            )}
            {orders.map((order) => {
              const canServe = order.status === "READY";
              const canCancel = ["NEW", "ACCEPTED"].includes(order.status);
              const nextPrepStatus =
                canPrep && order.status === "NEW"
                  ? "ACCEPTED"
                  : canPrep && order.status === "ACCEPTED"
                    ? "PREPARING"
                    : canPrep && order.status === "PREPARING"
                      ? "READY"
                      : null;

              return (
                <div key={order.id} className="rounded-2xl border border-line bg-white p-4 shadow-card">
                  <div className="flex items-center justify-between gap-2 border-b border-line/60 pb-2.5">
                    <div>
                      <span className="text-sm font-extrabold">Batch {order.batch}</span>
                      <span className="ml-2 text-[11px] text-ink-500">{minAgo(order.receivedAt)}</span>
                    </div>
                    <span className={ORDER_CHIP[order.status]}>{ORDER_LABEL[order.status] ?? order.status}</span>
                  </div>

                  <div className="mt-2 divide-y divide-line/50">
                    {order.items.map((i) => (
                      <div key={i.id} className="py-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-bold">
                              <span className="text-ink-400">{i.qty}×</span> {i.name}
                            </div>
                            {i.note && (
                              <div className="mt-0.5 text-[11px] italic text-amber-700">“{i.note}”</div>
                            )}
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="text-sm font-semibold">{rupee(i.unitPrice * i.qty)}</div>
                            <span className={`mt-1 inline-block ${ORDER_CHIP[i.status]}`}>
                              {ORDER_LABEL[i.status] ?? i.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {(canServe || nextPrepStatus || canCancel) && (
                    <div className="mt-2.5 flex flex-wrap gap-2 border-t border-line/60 pt-2.5">
                      {nextPrepStatus && (
                        <button
                          type="button"
                          disabled={busyGlobal > 0}
                          onClick={() => void s.setOrderStatus(order.id, nextPrepStatus)}
                          className="btn-primary btn-sm"
                        >
                          Mark {nextPrepStatus.toLowerCase()}
                        </button>
                      )}
                      {canServe && (
                        <button
                          type="button"
                          disabled={busyGlobal > 0}
                          onClick={() => void s.setOrderStatus(order.id, "SERVED")}
                          className="btn-primary btn-sm"
                        >
                          Mark served
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          onClick={() => {
                            setCancelOrderId(order.id);
                            setCancelReason("");
                          }}
                          className="btn-outline btn-sm bg-white"
                        >
                          Cancel batch
                        </button>
                      )}
                    </div>
                  )}

                  {cancelOrderId === order.id && (
                    <form
                      className="mt-3 space-y-2 border-t border-line/60 pt-3"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!cancelReason.trim()) return;
                        if (isLive() && order.apiId) {
                          void runLive(() => api.status(order.apiId!, "CANCELLED", cancelReason.trim()));
                        }
                        setCancelOrderId(null);
                        setCancelReason("");
                      }}
                    >
                      <input
                        required
                        maxLength={300}
                        className="input"
                        value={cancelReason}
                        onChange={(e) => setCancelReason(e.target.value)}
                        placeholder="Cancellation reason (required)"
                      />
                      <div className="flex gap-2">
                        <button type="submit" disabled={busyGlobal > 0} className="btn-danger btn-sm">
                          Confirm cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => setCancelOrderId(null)}
                          className="btn-outline btn-sm"
                        >
                          Keep
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })}

            {orders.length > 0 && (
              <div className="flex justify-between rounded-2xl border border-line bg-white px-4 py-3 text-sm font-extrabold">
                <span>Submitted items subtotal</span>
                <span>{rupee(submittedTotal)}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "Service" && (
        <div className="mt-5">
          <h2 className="text-base font-extrabold">Service requests</h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {requests.map((r) => {
              const canAck = r.status === "OPEN" || r.status === "ESCALATED";
              const canResolve = r.status === "ACKNOWLEDGED" || r.status === "ESCALATED";
              return (
                <div key={r.id} className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                  <div className="text-sm font-bold">{r.message}</div>
                  <div className="mt-1 text-[11px] text-ink-500">
                    {r.type === "BILL" ? "Bill request" : "Waiter call"} · {minAgo(r.at)} · {r.status.toLowerCase()}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {canAck && (
                      <button
                        type="button"
                        disabled={busyGlobal > 0}
                        className="btn-outline min-h-[44px] justify-center bg-white text-[13px]"
                        onClick={() => s.acknowledgeRequest(r.id)}
                      >
                        Acknowledge
                      </button>
                    )}
                    <button
                      type="button"
                      className={`${canAck ? "" : "col-span-2"} btn-dark min-h-[44px] justify-center text-[13px]`}
                      disabled={busyGlobal > 0 || !canResolve}
                      onClick={() => s.resolveRequest(r.id)}
                    >
                      Mark resolved
                    </button>
                  </div>
                </div>
              );
            })}
            {requests.length === 0 && (
              <div className="rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">
                No open requests for this table.
              </div>
            )}
          </div>
        </div>
      )}

      {tab === "Bill" && (
        <div className="mt-5">
          <h2 className="text-base font-extrabold">Bill preparation</h2>
          {billError && (
            <p role="alert" className="mt-3 rounded-2xl border border-coral-200 bg-coral-50 p-3 text-sm text-coral-700">
              {billError}
            </p>
          )}
          {billSuccess && (
            <p role="status" className="mt-3 rounded-2xl border border-mint-200 bg-mint-50 p-3 text-sm text-mint-800">
              {billSuccess}
            </p>
          )}
          {bill ? (
            <div className="mt-3 rounded-2xl border border-line bg-white p-4 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-extrabold">{bill.displayId ?? bill.id}</div>
                <span
                  className={
                    bill.status === "PAID"
                      ? "chip-green"
                      : billStatusRaw === "PAYMENT_REQUESTED"
                        ? "chip-amber"
                        : "chip-blue"
                  }
                >
                  {billStatusRaw === "PAYMENT_REQUESTED" ? "BILL REQUESTED" : billStatusRaw ?? bill.status}
                </span>
              </div>

              <div className="mt-3 divide-y divide-line/60 text-sm">
                {bill.lines.map((l, idx) => (
                  <div key={`${l.name}-${idx}`} className="flex justify-between gap-3 py-2">
                    <span className="min-w-0 truncate">
                      {l.qty} × {l.name}
                    </span>
                    <span className="shrink-0">{rupee(l.amount)}</span>
                  </div>
                ))}
                <div className="flex justify-between py-2 text-xs text-ink-500">
                  <span>Subtotal</span>
                  <span>{rupee(bill.subtotal)}</span>
                </div>
                <div className="flex justify-between py-2 text-xs text-ink-500">
                  <span>Tax</span>
                  <span>{rupee(bill.gst)}</span>
                </div>
                {(bill.discount ?? 0) > 0 && (
                  <div className="flex justify-between py-2 text-xs text-mint-700">
                    <span>Discount</span>
                    <span>-{rupee(bill.discount ?? 0)}</span>
                  </div>
                )}
                <div className="flex justify-between py-2.5 text-base font-extrabold">
                  <span>Total</span>
                  <span>{rupee(bill.total)}</span>
                </div>
              </div>

              {canRequestBill && (
                <button
                  type="button"
                  disabled={billBusy || bill.lines.length === 0}
                  onClick={() => void handleRequestBill()}
                  className="btn-primary mt-3 w-full justify-center py-3 disabled:opacity-50"
                >
                  <Receipt className="h-4 w-4" />
                  {billBusy ? "Requesting bill…" : "Request bill"}
                </button>
              )}

              {billStatusRaw === "PAYMENT_REQUESTED" && (
                <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-800">
                  Bill requested — payment has not been collected yet. Direct the guest to pay at the counter or via their table link.
                </p>
              )}

              {bill.status === "PAID" && (
                <p className="mt-3 rounded-xl bg-mint-50 p-3 text-xs font-semibold text-mint-800">
                  Bill paid{bill.method ? ` via ${bill.method}` : ""}. Ready to clean and free the table.
                </p>
              )}
            </div>
          ) : (
            <div className="mt-3 rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">
              No bill yet. Submit an order for this table first before requesting a bill.
            </div>
          )}
        </div>
      )}

      {/* finish this table */}
      <div className="mt-7 pb-6">
        <h2 className="text-base font-extrabold">Finish this table</h2>
        <div className="mt-3 rounded-2xl border border-line bg-white p-4 text-sm text-ink-500">
          Once the bill is settled, clean the table and free it for the next guests.
        </div>
        <button
          type="button"
          className="btn-primary mt-3 w-full justify-center py-3.5 disabled:opacity-50"
          disabled={!canFree}
          onClick={async () => {
            if (table.status === "NEEDS_CLEANING") await s.markTableCleaned(tableId);
            else if (table.status === "BROWSING") await s.freeTable(tableId);
            if (!isLive() || !useLiveData.getState().error) nav("/waiter/home");
          }}
        >
          {table.status === "NEEDS_CLEANING" ? (
            <>
              <Sparkles className="h-4 w-4" /> Mark cleaned & free table
            </>
          ) : table.status === "BROWSING" ? (
            "Free browsing table"
          ) : (
            "Free table after payment + cleaning"
          )}
        </button>
      </div>

      {/* Staff order-taking sheet */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          <div
            className="absolute inset-0 bg-ink-950/45 backdrop-blur-[2px]"
            onClick={() => !submitBusy && setMenuOpen(false)}
          />
          <div className="relative z-10 flex max-h-[88vh] w-full max-w-[430px] flex-col rounded-t-4xl bg-white">
            {/* Sheet Header */}
            <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
              <div>
                <h3 className="text-base font-extrabold">
                  {orderPhase === "browse" ? `Take order — Table ${table.label ?? table.id}` : "Review order"}
                </h3>
                <p className="text-xs text-ink-500">
                  {orderPhase === "browse"
                    ? `${draftCount} item${draftCount === 1 ? "" : "s"} in draft`
                    : "Verified on server before sending to kitchen"}
                </p>
              </div>
              <button
                type="button"
                disabled={submitBusy}
                onClick={() => setMenuOpen(false)}
                aria-label="Close"
                className="rounded-full p-2 text-ink-500 hover:bg-cream-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {orderPhase === "browse" ? (
              <>
                <div className="border-b border-line/60 px-5 py-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                    <input
                      className="input pl-9"
                      placeholder="Search menu items…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                  <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-1">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                          categoryFilter === cat
                            ? "bg-ink-900 text-white"
                            : "bg-cream-100 text-ink-600 hover:bg-cream-200"
                        }`}
                      >
                        {cat === "ALL" ? "All" : cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-3">
                  {filteredMenu.length === 0 && (
                    <p className="py-6 text-center text-sm text-ink-500">No available dishes match your search.</p>
                  )}
                  {filteredMenu.map((m) => {
                    const line = draft.find((d) => d.menuItemId === m.id);
                    return (
                      <div key={m.id} className="rounded-2xl border border-line bg-white p-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`inline-block h-2 w-2 shrink-0 rounded-full ${
                                  m.diet === "VEG" ? "bg-mint-600" : "bg-coral-600"
                                }`}
                                aria-label={m.diet}
                              />
                              <span className="truncate text-sm font-bold">{m.name}</span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-ink-500">
                              {m.category} · {rupee(m.price)}
                              {m.allergens.length > 0 ? ` · Allergens: ${m.allergens.join(", ")}` : ""}
                            </div>
                          </div>

                          {line ? (
                            <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-cream-100 p-1">
                              <button
                                type="button"
                                aria-label={`Decrease ${m.name}`}
                                onClick={() => updateDraftQty(m.id, m.name, m.price, -1, m.taxRateBp)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-ink-800 shadow-sm"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-6 text-center text-sm font-extrabold">{line.qty}</span>
                              <button
                                type="button"
                                aria-label={`Increase ${m.name}`}
                                onClick={() => updateDraftQty(m.id, m.name, m.price, 1, m.taxRateBp)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-900 text-white"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => updateDraftQty(m.id, m.name, m.price, 1, m.taxRateBp)}
                              className="btn-outline btn-sm shrink-0"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add
                            </button>
                          )}
                        </div>

                        {line && (
                          <input
                            className="input mt-2.5 text-xs"
                            maxLength={200}
                            placeholder="Preparation note (e.g. less spicy, no onions)"
                            value={line.notes}
                            onChange={(e) => updateDraftNotes(line.key, e.target.value)}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-line/70 px-5 py-3.5">
                  {orderError && (
                    <p role="alert" className="mb-2 text-xs font-semibold text-coral-700">
                      {orderError}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={draft.length === 0}
                    onClick={() => void openReview()}
                    className="btn-primary w-full justify-between px-4 py-3.5 disabled:opacity-50"
                  >
                    <span>Review order ({draftCount})</span>
                    <span>{rupee(draftEstimate)}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
                  <div className="divide-y divide-line/70 rounded-2xl border border-line bg-cream-50/40 px-3.5">
                    {draft.map((line) => (
                      <div key={line.key} className="flex items-start justify-between gap-3 py-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold">
                            {line.qty}× {line.name}
                          </div>
                          {line.notes.trim() && (
                            <div className="mt-0.5 text-[11px] italic text-amber-700">“{line.notes.trim()}”</div>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-sm font-semibold">{rupee(line.unitPrice * line.qty)}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${line.name}`}
                            disabled={submitBusy}
                            onClick={() => removeDraftLine(line.key)}
                            className="rounded-full p-1 text-ink-400 hover:bg-coral-50 hover:text-coral-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {quoteLoading && (
                    <p className="text-center text-xs text-ink-500">Verifying prices & tax with restaurant…</p>
                  )}

                  {quote && (
                    <div className="space-y-1.5 rounded-2xl border border-line bg-white p-3.5 text-sm">
                      <div className="flex justify-between text-xs text-ink-500">
                        <span>Server subtotal</span>
                        <span>{rupee((quote.subtotalPaise ?? 0) / 100)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-ink-500">
                        <span>Tax</span>
                        <span>{rupee((quote.taxPaise ?? 0) / 100)}</span>
                      </div>
                      <div className="flex justify-between border-t border-line/60 pt-2 text-base font-extrabold">
                        <span>Estimated total</span>
                        <span>{rupee((quote.totalPaise ?? 0) / 100)}</span>
                      </div>
                      {quote.estimateMinutes != null && (
                        <p className="text-[11px] text-ink-500">Est. prep time: ~{quote.estimateMinutes} min</p>
                      )}
                    </div>
                  )}

                  {orderError && (
                    <div role="alert" className="flex items-start gap-2 rounded-2xl border border-coral-200 bg-coral-50 p-3 text-xs font-semibold text-coral-700">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{orderError}</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 border-t border-line/70 px-5 py-3.5">
                  <button
                    type="button"
                    disabled={submitBusy}
                    onClick={() => setOrderPhase("browse")}
                    className="btn-outline justify-center py-3"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={submitBusy || draft.length === 0 || quoteLoading}
                    onClick={() => void submitOrder()}
                    className="btn-primary col-span-2 justify-center py-3 disabled:opacity-50"
                  >
                    {submitBusy ? "Submitting…" : "Submit to kitchen"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </MobileShell>
  );
}

export type { OrderItem };
