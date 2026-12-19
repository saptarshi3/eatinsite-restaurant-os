import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Flame, Timer, AlertCircle } from "lucide-react";
import { MobileShell, MobileBackLink } from "@/layouts/MobileShell";
import { HUE_BG, QtyStepper, VegDot } from "@/components/common/ui";
import { useStore } from "@/store/useStore";
import { rupee } from "@/utils/format";

const SPICES = ["Mild", "Medium", "Hot"];

export default function DishCustomize() {
  const { tableCode = "T08", itemId = "" } = useParams();
  const s = useStore();
  const nav = useNavigate();
  const item = s.menu.find((m) => m.id === itemId);

  const [variantId, setVariantId] = useState(item?.variants[0]?.id);
  const [spice, setSpice] = useState(SPICES[item?.spice ?? 0]);
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");

  if (!item) {
    return (
      <MobileShell>
        <MobileBackLink to={`/guest/t/${tableCode}`} label="Menu" />
        <div className="mt-10 rounded-2xl bg-cream-50 p-6 text-center text-ink-500">Dish not found.</div>
      </MobileShell>
    );
  }

  const variant = item.variants.find((v) => v.id === variantId);
  const basePrice = variant ? variant.priceDelta : item.price;
  const addOnTotal = item.addOns.filter((a) => addOnIds.includes(a.id)).reduce((t, a) => t + a.price, 0);
  const lineTotal = (basePrice + addOnTotal) * qty;

  const add = () => {
    s.addToCart(tableCode, {
      menuItemId: item.id,
      qty,
      variantId,
      variantLabel: variant?.label,
      unitPrice: basePrice,
      spice,
      addOnIds,
      addOnLabels: item.addOns.filter((a) => addOnIds.includes(a.id)).map((a) => a.label),
      addOnTotal,
      note: note || undefined,
    });
    nav(`/guest/t/${tableCode}/cart`);
  };

  return (
    <MobileShell
      footer={
        <div className="flex items-center gap-3">
          <QtyStepper qty={qty} onInc={() => setQty(Math.min(9, qty + 1))} onDec={() => setQty(Math.max(1, qty - 1))} />
          <button className="btn-primary flex-1 py-3.5 text-[15px]" onClick={add} disabled={!item.available}>
            {item.available ? `Add · ${rupee(lineTotal)}` : "Sold out"}
          </button>
        </div>
      }
    >
      <MobileBackLink to={`/guest/t/${tableCode}`} label="Menu" />

      <div className={`flex h-52 items-end rounded-3xl p-5 ${HUE_BG[item.hue]}`}>
        <div>
          <div className="text-[10px] font-extrabold uppercase tracking-[0.16em] opacity-60">{item.category}</div>
          <div className="mt-1 font-display text-xl font-semibold leading-tight">{item.imageCaption}</div>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <VegDot diet={item.diet} />
        <span className="text-[11px] font-bold uppercase tracking-wide text-ink-500">
          {item.diet === "VEG" ? "Vegetarian" : "Non-vegetarian"}
        </span>
      </div>
      <h1 className="mt-1 text-[26px] font-extrabold leading-tight tracking-[-0.02em]">{item.name}</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-500">{item.description}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className="chip-neutral"><Timer className="h-3 w-3" /> {item.prepMinutes} min</span>
        <span className="chip-neutral"><Flame className="h-3 w-3" /> {SPICES[item.spice]} default</span>
        {item.allergens.map((a) => (
          <span key={a} className="chip-amber"><AlertCircle className="h-3 w-3" /> {a}</span>
        ))}
      </div>

      {item.variants.length > 0 && (
        <>
          <h2 className="mt-7 text-base font-extrabold">Choose a portion</h2>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {item.variants.map((v) => (
              <button
                key={v.id}
                onClick={() => setVariantId(v.id)}
                aria-pressed={variantId === v.id}
                className={`rounded-2xl border-2 p-4 text-left transition ${
                  variantId === v.id ? "border-brand-500 bg-brand-50" : "border-line bg-white hover:bg-cream-50"
                }`}
              >
                <div className="text-sm font-bold">{v.label}</div>
                <div className="mt-0.5 text-xs text-ink-500">{rupee(v.priceDelta)}</div>
              </button>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-7 text-base font-extrabold">How spicy do you like it?</h2>
      <div className="mt-2.5 flex gap-2">
        {SPICES.map((sp) => (
          <button
            key={sp}
            onClick={() => setSpice(sp)}
            aria-pressed={spice === sp}
            className={`flex-1 rounded-full px-4 py-2.5 text-[13px] font-bold transition ${
              spice === sp ? "bg-ink-900 text-white" : "border border-line bg-white text-ink-600"
            }`}
          >
            {sp}
          </button>
        ))}
      </div>

      {item.addOns.length > 0 && (
        <>
          <h2 className="mt-7 text-base font-extrabold">Add something extra</h2>
          <div className="mt-2.5 flex flex-col gap-2">
            {item.addOns.map((a) => {
              const on = addOnIds.includes(a.id);
              return (
                <button
                  key={a.id}
                  onClick={() => setAddOnIds(on ? addOnIds.filter((x) => x !== a.id) : [...addOnIds, a.id])}
                  aria-pressed={on}
                  className={`flex items-center justify-between gap-3 rounded-2xl border-2 p-3.5 text-left transition ${
                    on ? "border-brand-500 bg-brand-50" : "border-line bg-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-sm font-semibold">
                    <span className={`flex h-4 w-4 items-center justify-center rounded-md border ${on ? "border-brand-500 bg-brand-500 text-white" : "border-ink-300"}`}>
                      {on && "✓"}
                    </span>
                    {a.label}
                  </span>
                  <span className="text-sm font-bold text-brand-700">+ {rupee(a.price)}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      <h2 className="mt-7 text-base font-extrabold">A note for the kitchen</h2>
      <input
        className="input mt-2.5"
        placeholder="Allergies, preferences, anything else"
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />

      <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
        Prices include the portion selection. GST is calculated at checkout. Sold-out dishes cannot be added.
      </p>
      <Link to={`/guest/t/${tableCode}/cart`} className="mt-2 inline-block pb-6 text-xs font-bold text-brand-700">
        Go to cart →
      </Link>
    </MobileShell>
  );
}
