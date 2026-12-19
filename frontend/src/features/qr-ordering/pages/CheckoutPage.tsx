import { useMemo, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock3,
  ConciergeBell,
  Loader2,
  ShieldCheck,
  Users,
  Utensils,
} from "lucide-react";
import type { QrSession } from "../types";
import { qrPath } from "../lib/session";
import { lineTotal, money, summarizeCart } from "../lib/pricing";
import { useStore } from "@/store/useStore";
import { useQrStore } from "../state/qrStore";
import { useQrData } from "../lib/useQrData";
import {
  DemoNote,
  EmptyState,
  Notice,
  buttonClass,
} from "../components/ui";

export default function CheckoutPage() {
  const session = useOutletContext<QrSession>();
  const navigate = useNavigate();
  const {
    cart,
    orders,
    pendingBill: bill,
    createOrderBatch: createOrder,
    createServiceRequest,
  } = useQrData(session);
  const menu = useStore((s) => s.menu);
  const notify = useQrStore((s) => s.notify);
  const savedTableNote = useQrStore(
    (s) => s.tableNotes[session.tableToken] ?? ""
  );
  const [note, setNote] = useState(savedTableNote);
  const [cutlery, setCutlery] = useState(true);
  const [water, setWater] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [failed, setFailed] = useState(false);
  const placingRef = useRef(false);
  const summary = useMemo(() => summarizeCart(cart), [cart]);

  const activeQueue = orders.filter((o) => o.status === "NEW" || o.status === "PREPARING").length;
  const maxPrep = cart.reduce((max, line) => {
    const item = menu.find((m) => m.id === line.menuItemId);
    return Math.max(max, item?.prepMinutes ?? 12);
  }, 0);
  const estimate = Math.max(12, maxPrep + Math.min(10, activeQueue * 2));
  const billOpen = bill?.status === "PENDING";
  const canPlace = cart.length > 0 && session.canOrder && !billOpen && !placing;

  const placeOrder = () => {
    if (!canPlace || placingRef.current) return;
    placingRef.current = true;
    setPlacing(true);
    setFailed(false);
    const created = createOrder(session.waiterName, note.trim() || undefined);
    const orderId =
      created && typeof created === "object" ? created.id : created;
    if (orderId === null || orderId === undefined) {
      placingRef.current = false;
      setPlacing(false);
      setFailed(true);
      notify("The order could not be placed. Check the table and try again.", "error");
      return;
    }
    if (cutlery) {
      createServiceRequest("CUTLERY", "Cutlery requested with the order");
    }
    if (water) {
      createServiceRequest("WATER", "Water requested with the order");
    }
    notify(
      session.demo
        ? "Demo order placed locally."
        : "Order sent to the kitchen.",
      "success"
    );
    navigate(qrPath(session, `order/${orderId}/confirmed`));
  };

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-[900px] px-4 py-14 sm:px-6">
        <EmptyState
          icon={<Utensils className="h-6 w-6" />}
          title="There's nothing to send yet"
          body="Your table's order is empty. Add a few dishes and come back — the kitchen will take it from there."
          action={
            <Link to={qrPath(session, "menu")} className={buttonClass("primary")}>
              Browse the menu
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-9">
      <Link
        to={qrPath(session, "cart")}
        className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-accent"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to the order
      </Link>

      <div className="mt-4">
        <div className="flex items-center gap-3">
          <span className="qt-eyebrow qt-eyebrow-accent">Checkout</span>
          <span className="h-px w-10 bg-qt-accent/60" aria-hidden />
        </div>
        <h1 className="qt-display mt-3 text-[44px] leading-[0.95] text-qt-ink sm:text-[56px]">
          Send it to the <span className="qt-italic text-qt-accent">kitchen.</span>
        </h1>
        <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-qt-muted">
          Check the table's order and add anything the kitchen should know. Nothing is charged now;
          you'll settle the bill when you're ready.
        </p>
      </div>

      {(billOpen || !session.canOrder) && (
        <Notice tone="warning" className="mt-6">
          {billOpen
            ? "The bill is open, so a new order cannot be placed. Settle the bill first."
            : "This table is being reset. New orders are paused — please speak to the floor team."}
        </Notice>
      )}
      {failed && (
        <Notice tone="danger" className="mt-4">
          The order could not be placed. The kitchen or table may be unavailable. Try again, or call{" "}
          {session.waiterName}.
        </Notice>
      )}

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start lg:gap-10">
        <div>
          <div className="border border-qt-line bg-qt-surface">
            <div className="flex items-center justify-between gap-3 border-b border-qt-line px-4 py-3.5 sm:px-5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-qt-accent" aria-hidden />
                <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-qt-ink">
                  {session.tableToken} · {summary.count} item{summary.count === 1 ? "" : "s"}
                </span>
              </div>
              <Link to={qrPath(session, "cart")} className="text-[9.5px] font-bold uppercase tracking-[0.1em] text-qt-muted underline underline-offset-2 hover:text-qt-accent">
                Edit
              </Link>
            </div>
            <div className="divide-y divide-qt-line px-4 sm:px-5">
              {cart.map((line) => (
                <div key={line.id} className="flex items-start justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-semibold text-qt-ink">
                      <span className="qt-money mr-1.5 text-qt-muted">{line.qty}×</span>
                      {line.name}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[9.5px] uppercase tracking-[0.08em] text-qt-muted">
                      {line.variantLabel && <span>{line.variantLabel}</span>}
                      {line.spice && <span>· {line.spice}</span>}
                      {line.addOnLabels.length > 0 && <span>· {line.addOnLabels.join(" · ")}</span>}
                    </div>
                    {line.note && (
                      <p className="mt-1 text-[10px] italic text-qt-muted">“{line.note}”</p>
                    )}
                  </div>
                  <span className="qt-money shrink-0 text-[12px] text-qt-ink">
                    {money(lineTotal(line))}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 border border-qt-line bg-qt-surface p-5">
            <label htmlFor="order-note" className="qt-label">
              Anything else for the kitchen?
            </label>
            <textarea
              id="order-note"
              value={note}
              onChange={(event) => setNote(event.target.value.slice(0, 280))}
              rows={3}
              placeholder="Allergies, timing, a birthday to celebrate — tell us here."
              className="qt-field mt-2 resize-none"
            />
            <div className="mt-1 text-right text-[9px] text-qt-muted">{note.length}/280</div>
            <p className="mt-1 text-[9.5px] leading-relaxed text-qt-muted">
              Notes are passed to the kitchen. Requests are honoured where possible, not guaranteed.
            </p>
          </div>

          <div className="mt-6 border border-qt-line bg-qt-surface p-5">
            <div className="flex items-center gap-2">
              <ConciergeBell className="h-4 w-4 text-qt-accent" aria-hidden />
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-qt-ink">
                Send with the order
              </span>
            </div>
            <div className="mt-3 grid gap-2">
              <CheckRow
                checked={cutlery}
                onChange={() => setCutlery((v) => !v)}
                label="Cutlery for the table"
                note="Forks, knives, spoons and napkins."
              />
              <CheckRow
                checked={water}
                onChange={() => setWater((v) => !v)}
                label="Still water"
                note="A jug for the table."
              />
            </div>
            <p className="mt-3 text-[9.5px] leading-relaxed text-qt-muted">
              These go to the floor team as service requests alongside the order.
            </p>
          </div>
        </div>

        <aside className="lg:sticky lg:top-[92px]">
          <div className="border border-qt-line bg-qt-surface p-5">
            <div className="qt-eyebrow">Ready to send</div>
            <div className="qt-money mt-2 text-[32px] font-semibold leading-none text-qt-ink">
              {money(summary.total)}
            </div>
            <div className="mt-1 text-[9.5px] text-qt-muted">
              {summary.count} items · incl. 5% GST ({money(summary.gst)})
            </div>

            <div className="mt-4 space-y-1.5 border-t border-qt-line pt-3 text-[11px]">
              <div className="flex justify-between text-qt-muted">
                <span>Subtotal</span>
                <span className="qt-money">{money(summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-qt-muted">
                <span>GST · 5%</span>
                <span className="qt-money">{money(summary.gst)}</span>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-2.5 border border-qt-success/35 bg-qt-success/[0.07] px-3 py-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-qt-success" aria-hidden />
              <div className="text-[10px] leading-relaxed text-qt-muted">
                <span className="font-semibold text-qt-ink">No payment now.</span> Place the order, enjoy
                the meal, then settle the bill at the table.
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-qt-line pt-3">
              <span className="flex items-center gap-1.5 text-[10px] text-qt-muted">
                <Clock3 className="h-3.5 w-3.5 text-qt-accent" aria-hidden />
                Kitchen estimate
              </span>
              <span className="qt-money text-[12px] font-semibold text-qt-ink">
                {estimate}–{estimate + 4} min
              </span>
            </div>

            <button
              type="button"
              onClick={placeOrder}
              disabled={!canPlace}
              className={buttonClass("primary", { block: true, className: "mt-4" })}
            >
              {placing ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  Place order · {money(summary.total)}
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>

            <p className="mt-3 text-center text-[9px] leading-relaxed text-qt-muted">
              The order goes to the kitchen screen for {session.tableToken}.
            </p>
          </div>

          <DemoNote compact className="mt-3">
            Demo checkout: the order is stored in this browser and shared with the kitchen screen. No
            payment details are collected.
          </DemoNote>
        </aside>
      </div>
    </div>
  );
}

function CheckRow({
  checked,
  onChange,
  label,
  note,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  note: string;
}) {
  return (
    <label
      className={`flex min-h-[52px] cursor-pointer items-center justify-between gap-3 border px-3 py-2 transition ${
        checked ? "border-qt-primary bg-qt-primary/[0.04]" : "border-qt-line hover:border-qt-accent/50"
      }`}
    >
      <span>
        <span className="block text-[12px] font-semibold text-qt-ink">{label}</span>
        <span className="mt-0.5 block text-[10px] text-qt-muted">{note}</span>
      </span>
      <span
        className={`flex h-5 w-5 items-center justify-center border ${
          checked ? "border-qt-primary bg-qt-primary text-qt-primary-fg" : "border-qt-line"
        }`}
        aria-hidden
      >
        {checked && <Check className="h-3.5 w-3.5" />}
      </span>
      <input type="checkbox" checked={checked} onChange={onChange} className="sr-only" />
    </label>
  );
}
