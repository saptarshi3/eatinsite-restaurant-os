import { useMemo } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import {
  ArrowLeft,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import type { QrSession } from "../types";
import { qrPath, formatTableLabel } from "../lib/session";
import { RESTAURANT } from "@/data/seed";
import { useStore } from "@/store/useStore";
import { useQrStore } from "../state/qrStore";
import { useQrData } from "../lib/useQrData";
import { lineTotal, money0, summarizeCart } from "../lib/pricing";
import { DishImage } from "../components/DishCard";
import {
  EmptyState,
  Price,
  Stepper,
  buttonClass,
} from "../components/ui";

export default function QrCartPage() {
  const session = useOutletContext<QrSession>();
  const navigate = useNavigate();
  const menu = useStore((s) => s.menu);
  const notify = useQrStore((s) => s.notify);
  const tableNote = useQrStore(
    (s) => s.tableNotes[session.tableToken] ?? ""
  );
  const setTableNote = useQrStore((s) => s.setTableNote);

  const {
    cart,
    addToCart,
    setCartQty,
    removeCartLine,
    clearCart,
    isOrderingLocked,
  } = useQrData(session);

  const summary = useMemo(() => summarizeCart(cart), [cart]);

  const upsells = useMemo(() => {
    const inCartIds = new Set(cart.map((c) => c.menuItemId));
    return menu
      .filter(
        (m) =>
          m.available &&
          !inCartIds.has(m.id) &&
          (m.category === "Desserts" || m.category === "Beverages")
      )
      .slice(0, 3);
  }, [menu, cart]);

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="Your table's order is empty"
          body="Browse the kitchen menu to add starters, mains, breads, or drinks for your table."
          action={
            <Link
              to={qrPath(session, "menu")}
              className={buttonClass("primary")}
            >
              Browse the menu
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-36 pt-6 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12">
      <div className="flex items-center justify-between gap-4 border-b border-qt-line pb-5">
        <div>
          <Link
            to={qrPath(session, "menu")}
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-ink"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            <span>Add more dishes</span>
          </Link>
          <h1 className="qt-display mt-1 text-3xl text-qt-ink sm:text-4xl">
            Table Order · {formatTableLabel(session.tableToken)}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            clearCart();
            notify("Cleared the table's cart", "default");
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 px-3 text-xs font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-danger"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          <span>Clear</span>
        </button>
      </div>

      {/* Order Type & Table Summary Strip (Ref 4) */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 bg-qt-primary px-4 py-3 text-qt-primary-fg sm:px-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em]">
            Dine-in · {summary.count} item{summary.count === 1 ? "" : "s"}
          </p>
          <p className="mt-0.5 text-xs text-qt-primary-fg/80">
            {formatTableLabel(session.tableToken)} · {RESTAURANT.branch} · Freshly prepared to order
          </p>
        </div>
        <Link
          to={qrPath(session, "menu")}
          className="text-[11px] font-bold uppercase tracking-[0.14em] text-qt-primary-fg underline underline-offset-4 hover:opacity-85"
        >
          Menu
        </Link>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Cart Lines + Table Instructions + Upsells */}
        <div className="space-y-6 lg:col-span-7">
          <div className="divide-y divide-qt-line border border-qt-line bg-qt-surface px-4 sm:px-5">
            {cart.map((line) => {
              const menuItem = menu.find((m) => m.id === line.menuItemId);
              const total = lineTotal(line);
              return (
                <article key={line.id} className="py-5">
                  <div className="flex gap-4">
                    {menuItem && (
                      <Link
                        to={qrPath(
                          session,
                          `menu/${line.menuItemId}?editLine=${line.id}`
                        )}
                        className="h-20 w-20 shrink-0 overflow-hidden border border-qt-line/70"
                      >
                        <DishImage
                          item={menuItem}
                          className="h-full w-full"
                        />
                      </Link>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="font-editorial text-xl leading-tight text-qt-ink">
                          {line.name}
                        </h2>
                        <Price
                          value={total}
                          className="shrink-0 text-sm font-semibold text-qt-ink"
                        />
                      </div>

                      <div className="mt-1 space-y-0.5 text-xs text-qt-muted">
                        {(line.variantLabel || line.spice) && (
                          <p>
                            {[line.variantLabel, line.spice]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                        {line.addOnLabels.length > 0 && (
                          <p>Add-ons: {line.addOnLabels.join(", ")}</p>
                        )}
                        {line.note && (
                          <p className="italic text-qt-ink/80">
                            Note: “{line.note}”
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Link
                            to={qrPath(
                              session,
                              `menu/${line.menuItemId}?editLine=${line.id}`
                            )}
                            className="inline-flex min-h-[44px] items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-qt-ink underline decoration-qt-accent underline-offset-4 hover:text-qt-accent"
                          >
                            <Pencil className="h-3 w-3" aria-hidden />
                            <span>Edit</span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              removeCartLine(line.id);
                              notify(`${line.name} removed`, "default");
                            }}
                            className="inline-flex min-h-[44px] items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-qt-muted hover:text-qt-danger"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden />
                            <span>Remove</span>
                          </button>
                        </div>

                        <Stepper
                          value={line.qty}
                          min={1}
                          onDecrease={() => setCartQty(line.id, line.qty - 1)}
                          onIncrease={() => setCartQty(line.id, line.qty + 1)}
                          label={`Quantity for ${line.name}`}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <Link
            to={qrPath(session, "menu")}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 border border-qt-line bg-qt-surface px-4 text-xs font-bold uppercase tracking-[0.14em] text-qt-ink transition hover:border-qt-primary hover:text-qt-primary"
          >
            <Plus className="h-4 w-4" aria-hidden />
            <span>Add More Dishes</span>
          </Link>

          {/* Persisted Table Instructions */}
          <div className="border border-qt-line bg-qt-surface p-4 sm:p-5">
            <label
              htmlFor="cart-table-note"
              className="block text-xs font-bold uppercase tracking-[0.16em] text-qt-ink"
            >
              Table Instructions for the Kitchen
            </label>
            <textarea
              id="cart-table-note"
              rows={2}
              maxLength={280}
              value={tableNote}
              onChange={(e) => setTableNote(session.tableToken, e.target.value)}
              placeholder="Allergies, pacing preferences, or serving notes…"
              className="qt-field mt-2.5 resize-none"
            />
            <p className="mt-1.5 text-[11px] text-qt-muted">
              Saved automatically and carried into order review.
            </p>
          </div>

          {/* Desserts & Drinks Upsells */}
          {upsells.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-qt-ink">
                Complete the Table
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                {upsells.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-col justify-between border border-qt-line bg-qt-surface p-3.5"
                  >
                    <div>
                      <DishImage
                        item={u}
                        className="aspect-[16/10] w-full border border-qt-line/60"
                      />
                      <p className="mt-2.5 font-editorial text-lg leading-tight text-qt-ink">
                        {u.name}
                      </p>
                      <Price
                        value={u.price}
                        className="mt-0.5 block text-xs font-semibold text-qt-muted"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (u.variants.length > 0 || u.addOns.length > 0) {
                          navigate(qrPath(session, `menu/${u.id}`));
                          return;
                        }
                        addToCart({
                          name: u.name,
                          menuItemId: u.id,
                          qty: 1,
                          unitPrice: u.price,
                          addOnIds: [],
                          addOnLabels: [],
                          addOnTotal: 0,
                        });
                        notify(`${u.name} added`, "success");
                      }}
                      className={buttonClass(
                        "outline",
                        { block: true, className: "mt-3 min-h-[44px]" }
                      )}
                    >
                      + Add · {money0(u.price)}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right: Order Summary (Desktop) */}
        <aside className="hidden border border-qt-line bg-qt-surface p-5 lg:col-span-5 lg:sticky lg:top-24 lg:block">
          <p className="qt-eyebrow qt-eyebrow-accent">Order Summary</p>
          <h2 className="mt-1 font-editorial text-2xl text-qt-ink">
            {summary.count} item{summary.count === 1 ? "" : "s"} for{" "}
            {formatTableLabel(session.tableToken)}
          </h2>

          <dl className="mt-5 space-y-2.5 border-t border-qt-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-qt-muted">Subtotal</dt>
              <dd className="qt-money font-medium text-qt-ink">
                {money0(summary.subtotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-qt-muted">GST (5%)</dt>
              <dd className="qt-money font-medium text-qt-ink">
                {money0(summary.gst)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-qt-line pt-3 text-base font-semibold">
              <dt className="text-qt-ink">Estimated Total</dt>
              <dd className="qt-money text-qt-ink">{money0(summary.total)}</dd>
            </div>
          </dl>

          <button
            type="button"
            disabled={isOrderingLocked}
            onClick={() => navigate(qrPath(session, "checkout"))}
            className={buttonClass("primary", { block: true, className: "mt-6 rounded-full" })}
          >
            {isOrderingLocked
              ? "Bill requested — ordering locked"
              : `Continue · ${money0(summary.total)}`}
          </button>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Continue Bar (Ref 4) */}
      <div className="qt-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-qt-line bg-qt-surface/97 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-4">
          <button
            type="button"
            disabled={isOrderingLocked}
            onClick={() => navigate(qrPath(session, "checkout"))}
            className={buttonClass("primary", { block: true, className: "rounded-full" })}
          >
            {isOrderingLocked
              ? "Bill requested — ordering locked"
              : `Continue · ${money0(summary.total)}`}
          </button>
        </div>
      </div>
    </div>
  );
}
