import { Link, useNavigate, useParams } from "react-router-dom";
import { Users, Trash2, ShieldCheck } from "lucide-react";
import { MobileShell, MobileBackLink } from "@/layouts/MobileShell";
import { QtyStepper, EmptyState, HUE_BG, VegDot } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import { rupee, rupee2, GST_RATE } from "@/utils/format";

export default function GuestCart() {
  const { tableCode = "T08" } = useParams();
  const s = useStore();
  const nav = useNavigate();
  const lines = s.cartForTable(tableCode);
  const totals = s.cartTotals(tableCode);
  const locked = s.orderingLocked(tableCode);

  const placeOrder = () => {
    const id = s.createOrderBatch(tableCode, "Riya");
    if (id) nav(`/guest/t/${tableCode}/orders`);
  };

  return (
    <MobileShell
      tone="cream"
      footer={
        lines.length > 0 ? (
          <div>
            <button className="btn-primary w-full py-3.5 text-[15px]" onClick={placeOrder} disabled={locked}>
              {locked ? "Ordering paused — bill requested" : `Place order · ${rupee2(totals.total)}`}
            </button>
            <p className="mt-2 text-center text-[10px] text-ink-400">
              No account required · final availability checked at checkout
            </p>
          </div>
        ) : undefined
      }
    >
      <MobileBackLink to={`/guest/t/${tableCode}`} label="Menu" />

      <div className="flex items-end justify-between gap-3">
        <div>
          <div className="eyebrow">Checkout</div>
          <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">Your table's cart</h1>
        </div>
        <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-extrabold tracking-[0.1em] ring-1 ring-line">
          TABLE {tableCode.replace("T", "0")}
        </span>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-blue-50 p-4">
        <Users className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
        <div>
          <div className="text-xs font-bold text-blue-800">Everyone at this table adds to one shared cart.</div>
          <div className="mt-0.5 text-[11px] text-blue-600">Review everything before placing the order.</div>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-2.5">
        {lines.length === 0 && (
          <EmptyState title="Your cart is empty" note="Add dishes from the menu to get started." />
        )}
        {lines.map((l) => {
          const mi = s.menu.find((m) => m.id === l.menuItemId);
          const variantBits = [l.variantLabel ? `${l.variantLabel} portion` : null, l.spice].filter(Boolean).join(" · ");
          const addOns = l.addOnLabels.length ? `+ ${l.addOnLabels.join(", ")}` : null;
          return (
            <div key={l.id} className="rounded-2xl border border-line/80 bg-white p-3.5 shadow-card">
              <div className="flex items-start gap-3">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-semibold ${HUE_BG[mi?.hue ?? "green"]}`}>
                  {l.name[0]}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <VegDot diet={mi?.diet ?? "VEG"} />
                    <span className="truncate text-sm font-bold">{l.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-ink-500">
                    {variantBits || "No changes"}
                    {addOns && <span className="block text-brand-700">{addOns}</span>}
                    {l.note && <span className="block italic text-amber-700">“{l.note}”</span>}
                  </div>
                </div>
                <div className="shrink-0 text-sm font-extrabold">{rupee(l.unitPrice * l.qty + l.addOnTotal * l.qty)}</div>
              </div>
              <div className="mt-2.5 flex items-center justify-between">
                <QtyStepper
                  small
                  qty={l.qty}
                  onInc={() => s.updateCartQty(tableCode, l.id, 1)}
                  onDec={() => s.updateCartQty(tableCode, l.id, -1)}
                />
                <button
                  className="inline-flex items-center gap-1 text-xs font-bold text-coral-600"
                  onClick={() => s.removeCartLine(tableCode, l.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {lines.length > 0 && (
        <>
          <div className="mt-5 rounded-2xl bg-white p-4 text-sm ring-1 ring-line/70">
            <div className="flex justify-between py-1.5 text-ink-500">
              <span>Subtotal</span>
              <span className="font-semibold text-ink-900">{rupee(totals.subtotal)}</span>
            </div>
            <div className="flex justify-between py-1.5 text-ink-500">
              <span>GST ({Math.round(GST_RATE * 100)}%, estimated)</span>
              <span className="font-semibold text-ink-900">{rupee2(totals.gst)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-line pt-3 text-lg">
              <span className="font-extrabold">Estimated total</span>
              <span className="font-extrabold">{rupee2(totals.total)}</span>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-50 p-3.5 text-[11px] font-semibold text-amber-700">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Final price and availability are checked when you place the order.
          </div>
        </>
      )}

      <p className="mt-4 pb-4 text-center text-[10px] text-ink-400">
        Your table session is tied to this device. Ask a waiter if you need help.
      </p>
      <Link to={`/guest/t/${tableCode}`} className="mb-4 block text-center text-xs font-bold text-brand-700">
        Add more dishes →
      </Link>
    </MobileShell>
  );
}
