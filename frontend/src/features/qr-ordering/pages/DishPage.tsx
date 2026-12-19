import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
  useSearchParams,
} from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Clock3,
  Info,
} from "lucide-react";
import type { QrSession } from "../types";
import { qrPath } from "../lib/session";
import { useStore } from "@/store/useStore";
import { useQrStore } from "../state/qrStore";
import { useQrData } from "../lib/useQrData";
import {
  addOnTotalFor,
  money0,
  variantPriceFor,
} from "../lib/pricing";
import { pairingsFor, SPICE_LABEL } from "../data/menu";
import { DishImage, PairingCard } from "../components/DishCard";
import {
  DishBadge,
  EmptyState,
  Notice,
  Price,
  QuantityPicker,
  SpiceMeter,
  VegMark,
  buttonClass,
} from "../components/ui";

export default function QrDishPage() {
  const session = useOutletContext<QrSession>();
  const { itemId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const editLineId = searchParams.get("editLine");
  const navigate = useNavigate();

  const menu = useStore((s) => s.menu);
  const notify = useQrStore((s) => s.notify);
  const { cart, addToCart, removeCartLine, isOrderingLocked } =
    useQrData(session);

  const item = useMemo(
    () => menu.find((m) => m.id === itemId),
    [menu, itemId]
  );

  const editingLine = useMemo(
    () => (editLineId ? cart.find((c) => c.id === editLineId) : undefined),
    [cart, editLineId]
  );

  const [variantId, setVariantId] = useState<string | undefined>(undefined);
  const [spice, setSpice] = useState<0 | 1 | 2>(1);
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [validationMsg, setValidationMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!item) return;
    if (editingLine) {
      setVariantId(editingLine.variantId ?? item.variants[0]?.id);
      const matchedSpice = (
        Object.entries(SPICE_LABEL) as Array<[string, string]>
      ).find(([, label]) => label === editingLine.spice)?.[0];
      setSpice(
        matchedSpice !== undefined
          ? (Number(matchedSpice) as 0 | 1 | 2)
          : item.spice
      );
      setAddOnIds(editingLine.addOnIds);
      setQty(editingLine.qty);
      setNote(editingLine.note ?? "");
    } else {
      setVariantId(item.variants[0]?.id);
      setSpice(item.spice);
      setAddOnIds([]);
      setQty(1);
      setNote("");
    }
    setValidationMsg(null);
  }, [item, editingLine]);

  if (!item) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 py-12 sm:px-6 lg:px-8">
        <EmptyState
          icon={<Info className="h-5 w-5" />}
          title="That dish has left the menu"
          body="It may have been renamed or taken off for the season."
          action={
            <Link to={qrPath(session, "menu")} className={buttonClass("primary")}>
              Back to the menu
            </Link>
          }
        />
      </div>
    );
  }

  const selectedVariant = item.variants.find((v) => v.id === variantId);
  const unitPrice = variantPriceFor(item, selectedVariant?.id);
  const addOnTotal = addOnTotalFor(item, addOnIds);
  const total = (unitPrice + addOnTotal) * qty;
  const maxAddOns = item.addOnRule?.max;
  const minAddOns = item.addOnRule?.min ?? 0;
  const pairings = pairingsFor(menu, item);

  const toggleAddOn = (id: string) => {
    setValidationMsg(null);
    setAddOnIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (maxAddOns && prev.length >= maxAddOns) {
        setValidationMsg(`You can choose up to ${maxAddOns} add-ons.`);
        return prev;
      }
      return [...prev, id];
    });
  };

  const handleSubmit = () => {
    if (!item.available || !session.canOrder || isOrderingLocked) return;
    if (minAddOns > 0 && addOnIds.length < minAddOns) {
      setValidationMsg(
        `Please select at least ${minAddOns} add-on${minAddOns === 1 ? "" : "s"}.`
      );
      return;
    }

    const addOnLabels = item.addOns
      .filter((a) => addOnIds.includes(a.id))
      .map((a) => a.label);

    if (editingLine) {
      removeCartLine(editingLine.id);
    }

    addToCart({
      name: item.name,
      menuItemId: item.id,
      qty,
      variantId: selectedVariant?.id,
      variantLabel: selectedVariant?.label,
      unitPrice,
      spice: SPICE_LABEL[spice],
      addOnIds,
      addOnLabels,
      addOnTotal,
      note: note.trim() || undefined,
    });

    notify(
      editingLine
        ? `${item.name} updated in the table's order`
        : `${item.name} added to the table's order`,
      "success"
    );
    navigate(qrPath(session, editingLine ? "cart" : "menu"));
  };

  const disabledReason = !item.available
    ? "Sold out for this service"
    : !session.canOrder
      ? "Ordering paused"
      : isOrderingLocked
        ? "Bill requested — ordering locked"
        : null;

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-36 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <Link
        to={qrPath(session, editingLine ? "cart" : "menu")}
        className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-qt-muted transition hover:text-qt-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        <span>{editingLine ? "Back to order" : "Back to menu"}</span>
      </Link>

      {!item.available && (
        <div className="mt-4">
          <Notice tone="danger">
            <strong>Currently sold out:</strong> This dish is unavailable for the current kitchen service. Browse the menu for other dishes.
          </Notice>
        </div>
      )}

      {isOrderingLocked && item.available && (
        <div className="mt-4">
          <Notice tone="warning">
            <strong>Bill requested for this table:</strong> Ordering is paused while your table bill is awaiting settlement.
          </Notice>
        </div>
      )}

      <div className="mt-5 grid gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
        {/* Left: Large Dish Photography */}
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="border border-qt-line bg-qt-surface p-2">
            <DishImage item={item} eager className="aspect-[4/3] w-full" />
          </div>
          {item.imageCaption && (
            <p className="mt-2 text-xs italic text-qt-muted">
              {item.imageCaption}
            </p>
          )}
        </div>

        {/* Right: Dish Info & Customisation */}
        <div className="space-y-6 lg:col-span-7">
          <div className="border-b border-qt-line pb-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <VegMark diet={item.diet} />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-qt-muted">
                {item.category}
              </span>
              {item.badge && <DishBadge badge={item.badge} />}
            </div>

            <div className="mt-2.5 flex items-start justify-between gap-4">
              <h1 className="qt-display text-3xl leading-[1.08] text-qt-ink sm:text-4xl">
                {item.name}
              </h1>
              <Price
                value={unitPrice}
                className="shrink-0 text-xl font-semibold text-qt-ink sm:text-2xl"
              />
            </div>

            <p className="mt-3 text-sm leading-relaxed text-qt-muted sm:text-base">
              {item.longDescription || item.description}
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-qt-muted">
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="h-3.5 w-3.5 text-qt-accent" aria-hidden />
                <span>{item.prepMinutes} mins prep</span>
              </span>
              <SpiceMeter level={item.spice} />
            </div>

            {item.allergens.length > 0 && (
              <div className="mt-4 flex items-start gap-2.5 border border-qt-line bg-qt-soft p-3 text-xs text-qt-ink">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-qt-accent"
                  aria-hidden
                />
                <div>
                  <span className="font-bold uppercase tracking-[0.12em]">
                    Allergens:{" "}
                  </span>
                  <span>{item.allergens.join(", ")}</span>
                  {item.mayContain && item.mayContain.length > 0 && (
                    <span className="text-qt-muted">
                      {" "}
                      · May contain {item.mayContain.join(", ")}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Portion Variants */}
          {item.variants.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-qt-ink">
                  Portion Size
                </h2>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-qt-primary">
                  Required
                </span>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {item.variants.map((v) => {
                  const selected = v.id === selectedVariant?.id;
                  const vPrice = variantPriceFor(item, v.id);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setVariantId(v.id)}
                      aria-pressed={selected}
                      className={`flex min-h-[52px] items-center justify-between gap-3 border px-4 py-3 text-left transition ${
                        selected
                          ? "border-qt-primary bg-qt-primary/5 ring-1 ring-qt-primary"
                          : "border-qt-line bg-qt-surface hover:border-qt-accent/60"
                      }`}
                    >
                      <span className="text-sm font-medium text-qt-ink">
                        {v.label}
                      </span>
                      <Price
                        value={vPrice}
                        className="shrink-0 text-sm font-semibold text-qt-ink"
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Spice Level */}
          <section className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-qt-ink">
              Spice Preference
            </h2>
            <div className="grid grid-cols-3 gap-2.5">
              {([0, 1, 2] as const).map((lvl) => {
                const active = spice === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSpice(lvl)}
                    aria-pressed={active}
                    className={`min-h-[44px] border px-3 py-2 text-xs font-bold uppercase tracking-[0.12em] transition ${
                      active
                        ? "border-qt-primary bg-qt-primary text-qt-primary-fg"
                        : "border-qt-line bg-qt-surface text-qt-ink hover:border-qt-accent/60"
                    }`}
                  >
                    {SPICE_LABEL[lvl]}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Add-ons */}
          {item.addOns.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-qt-ink">
                  Add-ons & Extras
                </h2>
                <span className="text-[11px] text-qt-muted">
                  {maxAddOns ? `Up to ${maxAddOns}` : "Optional"}
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {item.addOns.map((a) => {
                  const checked = addOnIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleAddOn(a.id)}
                      aria-pressed={checked}
                      className={`flex min-h-[48px] items-center justify-between gap-3 border px-3.5 py-2.5 text-left transition ${
                        checked
                          ? "border-qt-primary bg-qt-primary/5"
                          : "border-qt-line bg-qt-surface hover:border-qt-accent/60"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm text-qt-ink">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center border ${
                            checked
                              ? "border-qt-primary bg-qt-primary text-qt-primary-fg"
                              : "border-qt-line bg-qt-surface"
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        <span>{a.label}</span>
                      </span>
                      <span className="qt-money shrink-0 text-xs font-semibold text-qt-muted">
                        +{money0(a.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
              {validationMsg && (
                <p className="text-xs font-medium text-qt-danger">
                  {validationMsg}
                </p>
              )}
            </section>
          )}

          {/* Special Kitchen Instructions */}
          <section className="space-y-2">
            <label
              htmlFor="dish-note"
              className="block text-xs font-bold uppercase tracking-[0.16em] text-qt-ink"
            >
              Special Instructions
            </label>
            <textarea
              id="dish-note"
              rows={2}
              maxLength={180}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Less oil, extra lemon, serve starters together…"
              className="qt-field resize-none"
            />
          </section>

          {/* Pairings */}
          {pairings.length > 0 && (
            <section className="space-y-3 border-t border-qt-line pt-6">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-qt-ink">
                Pairs Well With
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {pairings.map((p) => (
                  <PairingCard key={p.id} item={p} session={session} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Fixed Sticky Bottom Add-to-Cart Bar */}
      <div className="qt-safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-qt-line bg-qt-surface/97 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between gap-3 sm:px-2 lg:px-4">
          <QuantityPicker
            value={qty}
            max={20}
            onChange={setQty}
          />
          <button
            type="button"
            disabled={Boolean(disabledReason)}
            onClick={handleSubmit}
            className={buttonClass(
              "primary",
              { className: "flex-1 sm:flex-none sm:min-w-[260px]" }
            )}
          >
            {disabledReason ? (
              <span>{disabledReason}</span>
            ) : (
              <span>
                {editingLine ? "Update Order" : "Add to Order"} ·{" "}
                {money0(total)}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
