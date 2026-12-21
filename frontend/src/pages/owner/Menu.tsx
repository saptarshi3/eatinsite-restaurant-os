import { LiveCategoryTools, categoryNames } from "@/features/live/LiveTools";
import { saveLiveItem, useLiveData, useProductStore as useStore, isLive } from "@/store/useProductStore";
import { useMemo, useState } from "react";
import { Plus, Pencil, Trash2, UtensilsCrossed, Timer, Flame } from "lucide-react";
import { PageHeader, Toggle, Modal, VegDot, SearchField, EmptyState } from "@/components/common/ui";
import { rupee } from "@/utils/format";
import { sanitizeImageUrl } from "@/utils/safeUrl";
import type { MenuItem } from "@/types";

const CATEGORIES = ["All dishes", "Starters", "Main course", "Breads", "Drinks", "Desserts"];
const HUES = ["green", "amber", "blue", "red", "purple", "orange"] as const;
const SPICE_LABELS = ["Mild", "Medium", "Hot"] as const;

type DietFilter = "ALL" | "VEG" | "NON_VEG";
type StockFilter = "ALL" | "SOLD_OUT";

const emptyDraft: Omit<MenuItem, "id"> = {
  name: "",
  description: "",
  category: "Starters",
  price: 0,
  diet: "VEG",
  available: true,
  spice: 0,
  prepMinutes: 15,
  allergens: [],
  variants: [],
  addOns: [],
  hue: "green",
  imageCaption: "Freshly prepared",
};

export default function Menu() {
  const categories = categoryNames();
  const s = useStore();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All dishes");
  const [dietFilter, setDietFilter] = useState<DietFilter>("ALL");
  const [stockFilter, setStockFilter] = useState<StockFilter>("ALL");
  const [editing, setEditing] = useState<MenuItem | "new" | null>(null);
  const [deleting, setDeleting] = useState<MenuItem | null>(null);

  const soldOut = useMemo(() => s.menu.filter((m) => !m.available).length, [s.menu]);

  const filtered = useMemo(
    () =>
      s.menu.filter((m) => {
        if (cat !== "All dishes" && m.category !== cat) return false;
        if (dietFilter !== "ALL" && m.diet !== dietFilter) return false;
        if (stockFilter === "SOLD_OUT" && m.available) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return (
            m.name.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q) ||
            m.category.toLowerCase().includes(q)
          );
        }
        return true;
      }),
    [s.menu, query, cat, dietFilter, stockFilter]
  );

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        title="Menu"
        subtitle="Manage dishes, pricing, and live stock availability."
        action={
          <button className="btn-primary" onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" strokeWidth={1.75} /> Add dish
          </button>
        }
      />

      {isLive() && <LiveCategoryTools />}

      {/* Compact POS filter toolbar */}
      <div className="mt-5 flex flex-col gap-3">
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchField
              value={query}
              onChange={setQuery}
              placeholder="Search dishes..."
              className="w-full sm:w-64"
            />
            <div
              className="inline-flex items-center rounded-lg border border-line bg-white p-0.5"
              role="group"
              aria-label="Filter by diet"
            >
              {(
                [
                  { key: "ALL", label: "All" },
                  { key: "VEG", label: "Veg" },
                  { key: "NON_VEG", label: "Non-veg" },
                ] as const
              ).map((opt) => {
                const active = dietFilter === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setDietFilter(opt.key)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? "bg-ink-900 text-white"
                        : "text-ink-600 hover:bg-cream-50 hover:text-ink-900"
                    }`}
                  >
                    {opt.key !== "ALL" && <VegDot diet={opt.key} />}
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-500">
            <span className="tabular-nums">
              {filtered.length} of {s.menu.length} items
            </span>
            <span className="text-line">|</span>
            <button
              type="button"
              onClick={() => setStockFilter((prev) => (prev === "SOLD_OUT" ? "ALL" : "SOLD_OUT"))}
              aria-pressed={stockFilter === "SOLD_OUT"}
              className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-medium tabular-nums transition-colors ${
                stockFilter === "SOLD_OUT"
                  ? "bg-coral-50 text-coral-600 ring-1 ring-coral-200"
                  : soldOut > 0
                    ? "text-coral-600 hover:bg-coral-50"
                    : "text-ink-500 hover:bg-cream-100"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  soldOut > 0 ? "bg-coral-500" : "bg-mint-500"
                }`}
              />
              {soldOut} sold out
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {categories.map((c) => {
            const active = cat === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                aria-pressed={active}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-brand-600 text-white"
                    : "border border-line bg-white text-ink-700 hover:bg-cream-50 hover:text-ink-900"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* Item & stock manager table */}
      <div className="card mt-4 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<UtensilsCrossed className="h-5 w-5" strokeWidth={1.75} />}
              title="No dishes match"
              note="Try clearing a filter or searching for another dish name."
              action={
                (query || cat !== "All dishes" || dietFilter !== "ALL" || stockFilter !== "ALL") && (
                  <button
                    type="button"
                    className="btn-outline btn-sm"
                    onClick={() => {
                      setQuery("");
                      setCat("All dishes");
                      setDietFilter("ALL");
                      setStockFilter("ALL");
                    }}
                  >
                    Reset filters
                  </button>
                )
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-line bg-cream-50 text-left text-xs font-medium text-ink-500">
                  <th className="py-2.5 pl-4 pr-3 font-medium md:pl-5">Dish</th>
                  <th className="px-3 py-2.5 font-medium">Category</th>
                  <th className="px-3 py-2.5 font-medium">Prep & spice</th>
                  <th className="px-3 py-2.5 text-right font-medium">Price</th>
                  <th className="px-3 py-2.5 font-medium">Stock</th>
                  <th className="py-2.5 pl-3 pr-4 text-right font-medium md:pr-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((m) => (
                  <tr
                    key={m.id}
                    className={`transition-colors hover:bg-cream-50 ${
                      !m.available ? "bg-cream-50/50" : "bg-white"
                    }`}
                  >
                    <td className="py-3 pl-4 pr-3 md:pl-5">
                      <div className="flex items-start gap-3">
                        <div className="mt-1 shrink-0">
                          <VegDot diet={m.diet} />
                        </div>
                        {(() => {
                          const safeImg = sanitizeImageUrl(m.image);
                          return safeImg ? (
                            <img
                              src={safeImg}
                              alt={m.name}
                              className="h-9 w-9 shrink-0 rounded-lg border border-line object-cover"
                            />
                          ) : null;
                        })()}
                        <div className="min-w-0 max-w-md">
                          <div className="flex items-center gap-2">
                            <span
                              className={`truncate text-[14px] font-medium ${
                                m.available ? "text-ink-900" : "text-ink-500"
                              }`}
                            >
                              {m.name}
                            </span>
                            {m.tags?.includes("EGG") && (
                              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700">
                                Egg
                              </span>
                            )}
                          </div>
                          {m.description && (
                            <p className="mt-0.5 truncate text-xs text-ink-500">{m.description}</p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 text-[13px] text-ink-600">
                      {m.category}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 text-xs text-ink-500">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Timer className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} />
                          {m.prepMinutes} min
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} />
                          {SPICE_LABELS[m.spice] ?? "Mild"}
                        </span>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-3 text-right text-[14px] font-medium tabular-nums text-ink-900">
                      {rupee(m.price)}
                    </td>

                    <td className="whitespace-nowrap px-3 py-3">
                      <Toggle
                        checked={m.available}
                        onChange={(v) => s.updateMenuItem(m.id, { available: v })}
                        label={m.available ? "In stock" : "Sold out"}
                      />
                    </td>

                    <td className="whitespace-nowrap py-3 pl-3 pr-4 text-right md:pr-5">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          className="rounded-lg p-1.5 text-ink-500 transition-colors hover:bg-cream-100 hover:text-ink-900"
                          onClick={() => setEditing(m)}
                          aria-label={`Edit ${m.name}`}
                          title="Edit dish"
                        >
                          <Pencil className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg p-1.5 text-ink-400 transition-colors hover:bg-coral-50 hover:text-coral-600"
                          onClick={() => setDeleting(m)}
                          aria-label={`Delete ${m.name}`}
                          title="Delete dish"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream-50 px-4 py-2.5 text-xs text-ink-500 md:px-5">
          <span>Stock changes reflect immediately on the guest QR menu.</span>
          <span className="inline-flex items-center gap-1.5 font-medium text-mint-700">
            <span className="h-1.5 w-1.5 rounded-full bg-mint-500" />
            Live guest menu
          </span>
        </div>
      </div>

      {/* Add / Edit modal */}
      <MenuEditor
        draft={editing}
        onClose={() => setEditing(null)}
        onSave={(data, photo) => {
          if (isLive()) {
            void saveLiveItem(data, editing === "new" ? undefined : editing?.id, photo);
          } else if (editing === "new") {
            s.addMenuItem(data);
          } else if (editing) {
            s.updateMenuItem(editing.id, data);
          }
          setEditing(null);
        }}
      />

      {/* Delete confirmation modal */}
      <Modal open={!!deleting} onClose={() => setDeleting(null)} title="Delete dish?">
        <p className="text-sm text-ink-600">
          “{deleting?.name}” will be removed from the menu. Existing orders are not affected.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button type="button" className="btn-outline" onClick={() => setDeleting(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              if (deleting) s.deleteMenuItem(deleting.id);
              setDeleting(null);
            }}
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}

function MenuEditor({
  draft,
  onClose,
  onSave,
}: {
  draft: MenuItem | "new" | null;
  onClose: () => void;
  onSave: (data: Omit<MenuItem, "id">, photo?: File) => void;
}) {
  const [form, setForm] = useState<Omit<MenuItem, "id">>(emptyDraft);
  const [key, setKey] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const liveCategories = useLiveData((s) => s.categories);

  const draftKey = draft === "new" ? "new" : (draft?.id ?? "");
  if (draft && draftKey !== key) {
    setKey(draftKey);
    setForm(
      draft === "new"
        ? {
            ...emptyDraft,
            category: isLive() ? (liveCategories[0]?.name ?? "Menu") : emptyDraft.category,
            categoryId: isLive() ? liveCategories[0]?.id : undefined,
          }
        : { ...draft }
    );
    setPhoto(null);
  }
  if (!draft) return null;

  const set = (patch: Partial<Omit<MenuItem, "id">>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <Modal open onClose={onClose} title={draft === "new" ? "Add dish" : `Edit ${draft.name}`} wide>
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="field-label">Name</label>
          <input
            className="input mt-1.5"
            value={form.name}
            onChange={(e) => set({ name: e.target.value })}
            placeholder="e.g. Paneer Butter Masala"
          />
        </div>
        <div>
          <label className="field-label">Category</label>
          <select
            className="input mt-1.5"
            value={isLive() ? (form.categoryId ?? "") : form.category}
            onChange={(e) => {
              const category = liveCategories.find((c) => c.id === e.target.value);
              set(
                isLive()
                  ? { category: category?.name ?? "Menu", categoryId: e.target.value }
                  : { category: e.target.value }
              );
            }}
          >
            {isLive()
              ? liveCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              : CATEGORIES.slice(1).map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="field-label">Description</label>
          <textarea
            className="input mt-1.5"
            rows={2}
            value={form.description}
            onChange={(e) => set({ description: e.target.value })}
          />
        </div>
        <div>
          <label className="field-label">Price (₹)</label>
          <input
            type="number"
            className="input mt-1.5 tabular-nums"
            value={form.price || ""}
            onChange={(e) => set({ price: Number(e.target.value) })}
          />
        </div>
        {isLive() && (
          <>
            <label className="field-label">
              Sort order
              <input
                className="input mt-1.5 tabular-nums"
                type="number"
                min={0}
                value={form.sortOrder ?? 0}
                onChange={(e) => set({ sortOrder: Number(e.target.value) })}
              />
            </label>
            <label className="field-label">
              GST rate (basis points)
              <input
                className="input mt-1.5 tabular-nums"
                type="number"
                min={0}
                max={4000}
                value={form.taxRateBp ?? 500}
                onChange={(e) => set({ taxRateBp: Number(e.target.value) })}
              />
            </label>
            <label className="field-label">
              Nutrition
              <select
                className="input mt-1.5"
                value={form.mainNutrient ?? "NONE"}
                onChange={(e) => set({ mainNutrient: e.target.value as MenuItem["mainNutrient"] })}
              >
                <option>NONE</option>
                <option>PROTEIN</option>
                <option>CARBS</option>
                <option>BOTH</option>
              </select>
            </label>
            <label className="field-label md:col-span-2">
              Dish photograph (JPEG, PNG or WebP, up to 3 MB)
              <input
                className="mt-1.5 block w-full text-xs text-ink-600 file:mr-3 file:rounded-lg file:border file:border-line file:bg-cream-50 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-ink-800 hover:file:bg-cream-100"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
              />
            </label>
          </>
        )}
        <div>
          <label className="field-label">Prep time (min)</label>
          <input
            type="number"
            className="input mt-1.5 tabular-nums"
            value={form.prepMinutes || ""}
            onChange={(e) => set({ prepMinutes: Number(e.target.value) })}
          />
        </div>
        <div>
          <label className="field-label">Diet</label>
          <select
            className="input mt-1.5"
            value={form.tags?.includes("EGG") ? "EGG" : form.diet}
            onChange={(e) =>
              set({
                diet: e.target.value === "VEG" ? "VEG" : "NON_VEG",
                tags: e.target.value === "EGG" ? ["EGG"] : [],
              })
            }
          >
            <option value="VEG">Vegetarian</option>
            <option value="NON_VEG">Non-vegetarian</option>
            {isLive() && <option value="EGG">Egg</option>}
          </select>
        </div>
        <div>
          <label className="field-label">Default spice</label>
          <select
            className="input mt-1.5"
            value={isLive() ? (form.backendSpiceLevel ?? form.spice) : form.spice}
            onChange={(e) =>
              set({
                spice: Math.min(2, Number(e.target.value)) as 0 | 1 | 2,
                backendSpiceLevel: Number(e.target.value),
              })
            }
          >
            <option value={0}>Mild</option>
            <option value={1}>Medium</option>
            <option value={2}>Hot</option>
            {isLive() && <option value={3}>Extra hot</option>}
          </select>
        </div>
        <div>
          <label className="field-label">Allergens (comma separated)</label>
          <input
            className="input mt-1.5"
            value={form.allergens.join(", ")}
            onChange={(e) =>
              set({
                allergens: e.target.value
                  .split(",")
                  .map((x) => x.trim())
                  .filter(Boolean),
              })
            }
          />
        </div>
        {!isLive() && (
          <>
            <div>
              <label className="field-label">Card colour (demo presentation)</label>
              <select
                className="input mt-1.5"
                value={form.hue}
                onChange={(e) => set({ hue: e.target.value as typeof form.hue })}
              >
                {HUES.map((h) => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="field-label">Image caption (demo presentation)</label>
              <input
                className="input mt-1.5"
                value={form.imageCaption}
                onChange={(e) => set({ imageCaption: e.target.value })}
              />
            </div>
          </>
        )}
        <div className="rounded-lg border border-line bg-cream-50 px-3.5 py-2.5 md:col-span-2">
          <Toggle
            checked={form.available}
            onChange={(v) => set({ available: v })}
            label={form.available ? "In stock" : "Sold out"}
          />
        </div>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <button type="button" className="btn-outline" onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={() => onSave(form, photo ?? undefined)}
          disabled={!form.name || !form.price}
        >
          Save dish
        </button>
      </div>
    </Modal>
  );
}
