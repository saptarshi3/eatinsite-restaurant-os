import { ArrowUpRight, X } from "lucide-react";
import type { MenuFilters } from "../types";
import { SPICE_LABEL } from "../data/menu";
import { QButton, Sheet } from "./ui";

export default function MenuFilterSheet({
  open,
  onClose,
  filters,
  onChange,
  allergens,
  resultCount,
  onReset,
}: {
  open: boolean;
  onClose: () => void;
  filters: MenuFilters;
  onChange: (next: MenuFilters) => void;
  allergens: string[];
  resultCount: number;
  onReset: () => void;
}) {
  const toggleAllergen = (allergen: string) => {
    const exists = filters.avoidAllergens.includes(allergen);
    onChange({
      ...filters,
      avoidAllergens: exists
        ? filters.avoidAllergens.filter((a) => a !== allergen)
        : [...filters.avoidAllergens, allergen],
    });
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Refine the menu"
      description="Filters apply instantly to every section. Allergen filters remove dishes that declare that allergen."
      footer={
        <div className="flex items-center gap-3">
          <button type="button" onClick={onReset} className="qt-btn qt-btn-ghost qt-btn-sm shrink-0">
            Reset
          </button>
          <QButton block onClick={onClose}>
            Show {resultCount} dish{resultCount === 1 ? "" : "es"}
          </QButton>
        </div>
      }
    >
      <div className="grid gap-7">
        <fieldset>
          <legend className="qt-label">Dietary</legend>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {(["all", "veg", "non-veg"] as const).map((diet) => (
              <button
                key={diet}
                type="button"
                onClick={() => onChange({ ...filters, diet })}
                data-active={filters.diet === diet}
                className="qt-chip justify-center"
                aria-pressed={filters.diet === diet}
              >
                {diet === "all" ? "Everything" : diet === "veg" ? "Vegetarian" : "Non-veg"}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="qt-label">Spice level</legend>
          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {(["any", "mild", "medium", "hot"] as const).map((spice, index) => (
              <button
                key={spice}
                type="button"
                onClick={() => onChange({ ...filters, spice })}
                data-active={filters.spice === spice}
                className="qt-chip justify-center"
                aria-pressed={filters.spice === spice}
              >
                {spice === "any" ? "Any" : SPICE_LABEL[index - 1]}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="qt-label">Avoid allergens</legend>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-qt-muted">
            We will hide dishes that list the allergen. Dishes may still be prepared in a kitchen that
            handles it.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {allergens.map((allergen) => {
              const active = filters.avoidAllergens.includes(allergen);
              return (
                <button
                  key={allergen}
                  type="button"
                  onClick={() => toggleAllergen(allergen)}
                  aria-pressed={active}
                  className={`flex min-h-[44px] items-center justify-between border px-3 text-left text-[11px] transition ${
                    active
                      ? "border-qt-primary bg-qt-primary/5 font-semibold text-qt-ink"
                      : "border-qt-line text-qt-muted hover:border-qt-accent/50"
                  }`}
                >
                  {allergen}
                  {active ? (
                    <X className="h-3.5 w-3.5 text-qt-primary" />
                  ) : (
                    <span className="h-3.5 w-3.5 border border-qt-line" aria-hidden />
                  )}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="qt-label">Sort</legend>
          <div className="mt-2.5 grid gap-2">
            {(
              [
                ["menu", "Menu order", "As the kitchen lists it"],
                ["price-asc", "Price · low to high", "Start gently"],
                ["price-desc", "Price · high to low", "The full spread"],
                ["quick", "Quickest first", "Shortest preparation"],
              ] as const
            ).map(([value, label, note]) => (
              <label
                key={value}
                className={`flex min-h-[52px] cursor-pointer items-center justify-between gap-3 border px-3 py-2 transition ${
                  filters.sort === value
                    ? "border-qt-primary bg-qt-primary/[0.04]"
                    : "border-qt-line hover:border-qt-accent/50"
                }`}
              >
                <span>
                  <span className="block text-[12px] font-semibold text-qt-ink">{label}</span>
                  <span className="mt-0.5 block text-[10px] text-qt-muted">{note}</span>
                </span>
                <input
                  type="radio"
                  name="menu-sort"
                  value={value}
                  checked={filters.sort === value}
                  onChange={() => onChange({ ...filters, sort: value })}
                  className="h-4 w-4 accent-qt-primary"
                />
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex items-start gap-2 border-t border-qt-line pt-4 text-[9.5px] leading-relaxed text-qt-muted">
          <ArrowUpRight className="mt-0.5 h-3 w-3 shrink-0 text-qt-accent" aria-hidden />
          Filters stay active while you browse. Clear them any time with Reset.
        </div>
      </div>
    </Sheet>
  );
}
