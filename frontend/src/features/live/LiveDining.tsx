import "./recipely.css";
import { rememberGuest, readGuest, currentGuest, clearGuest } from "@/utils/guestCredential";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BellRing,
  Check,
  Clock3,
  ConciergeBell,
  Droplets,
  Flame,
  Heart,
  Leaf,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
  Sparkles,
  Sun,
  UserRound,
  Utensils,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useRealtime, ConnectionState } from "@/features/phase2/realtime";
import { GuestPayment } from "@/features/phase2/GuestPayment";
import { guestApi, must, ApiError, type Schema } from "@/api/client";
import {
  RecipelyArrowButton,
  RecipelyBottomNav,
  RecipelyBottomSheet,
  RecipelyCategoryChips,
  RecipelyMobileFrame,
  RecipelyOrderTimeline,
  RecipelyQuantityControl,
  RecipelySectionHeader,
} from "./RecipelyUI";

const money = (value?: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(
    (value ?? 0) / 100
  );

type Tab = "welcome" | "menu" | "search" | "orders" | "bill" | "circle";

function VegDot({ vegType }: { vegType?: string }) {
  const isVeg = vegType === "VEG";
  return (
    <span
      role="img"
      aria-label={isVeg ? "Vegetarian" : "Non-vegetarian"}
      className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] border"
      style={{ borderColor: isVeg ? "#2F7D4F" : "#C4454D" }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ background: isVeg ? "#2F7D4F" : "#C4454D" }}
      />
    </span>
  );
}

export default function LiveDining() {
  const { token = "" } = useParams();
  const [credential, setCredential] = useState("");
  const [outcome, setOutcome] = useState("");
  const [session, setSession] = useState<Schema<"SessionState"> | null>(null);
  const [menu, setMenu] = useState<Schema<"MenuCategory">[]>([]);
  const [cart, setCart] = useState<Schema<"OrderLine">[]>([]);
  const [orders, setOrders] = useState<Schema<"Order">[]>([]);
  const [requests, setRequests] = useState<Schema<"ServiceView">[]>([]);
  const [bill, setBill] = useState<Schema<"BillingBill"> | null>(null);
  const [quote, setQuote] = useState<Schema<"OrderQuote"> | null>(null);
  const [code, setCode] = useState("");
  const [join, setJoin] = useState("");
  const [tab, setTab] = useState<Tab>("welcome");
  const [detail, setDetail] = useState<Schema<"MenuItem"> | null>(null);
  const [detailTab, setDetailTab] = useState<"customise" | "info">("customise");
  const [detailQty, setDetailQty] = useState(1);
  const [detailNote, setDetailNote] = useState("");
  const [detailExpanded, setDetailExpanded] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Schema<"Order"> | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [initial, setInitial] = useState(true);
  const [menuSearch, setMenuSearch] = useState("");
  const [menuDiet, setMenuDiet] = useState("ALL");
  const [menuCategory, setMenuCategory] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [helpKind, setHelpKind] = useState("Assistance");
  const [helpMessage, setHelpMessage] = useState("");
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  const cartFingerprint = useRef("");
  const submission = useRef<{
    key: string;
    items: Schema<"OrderRequest">["items"];
  }>();

  const load = useCallback(async (g: string) => {
    const [state, categories, lines, batches, help, joining] = await Promise.all([
      guestApi.current(g),
      guestApi.menu(g),
      guestApi.cart(g),
      guestApi.orders(g),
      guestApi.requests(g),
      guestApi.code(g),
    ]);
    if (currentGuest() !== g) return;
    const signature = JSON.stringify(lines);
    if (signature !== cartFingerprint.current) {
      cartFingerprint.current = signature;
      setQuote(null);
    }
    setSession(state);
    setMenu(categories);
    setCart(lines);
    setOrders(batches);
    setRequests(help);
    setCode(joining.code ?? "");
    if (state.paymentEnabled) { const nextBill = await guestApi.bill(g); if (currentGuest() === g) setBill(nextBill); }
    else setBill(null);
  }, []);

  useEffect(() => {
    const ended = () => { setCredential(""); setSession(null); setOrders([]); setBill(null); setCart([]); setRequests([]); setMenu([]); setQuote(null); setConfirmedOrder(null); setCode(""); setError("Your table session ended. Scan the table code again to continue."); };
    window.addEventListener("restaurant-guest-ended", ended);
    return () => window.removeEventListener("restaurant-guest-ended", ended);
  }, []);

  const connection = useRealtime({
    enabled: !!credential,
    guest: credential || undefined,
    sessionId: session?.id,
    restaurantId: session?.restaurantId,
    onChange: () => {
      if (credential) void load(credential).catch((e) => setError(e.message));
    },
  });

  const accept = async (scan: Schema<"SessionScan">) => {
    setOutcome(scan.outcome ?? "");
    if (scan.guestToken) {
      rememberGuest(token, scan.guestToken, scan.session?.id ?? "");
      setCredential(scan.guestToken);
      setSession(scan.session ?? null);
      await load(scan.guestToken);
    }
  };

  useEffect(() => {
    let live = true;
    clearGuest(); setCredential(""); setSession(null); setOrders([]); setBill(null); setCart([]); setRequests([]); setMenu([]); setQuote(null); setConfirmedOrder(null); setCode(""); setError("");
    setInitial(true);
    guestApi
      .scan(token, readGuest(token))
      .then((value) => {
        if (live) return accept(value);
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setInitial(false);
      });
    return () => {
      live = false; clearGuest();
    };
  }, [token]);

  useEffect(() => {
    if (!credential) return;
    const poll = setInterval(() => {
      if (!document.hidden) void load(credential).catch((e) => setError(e.message));
    }, 10000);
    const heartbeat = setInterval(() => {
      if (!document.hidden) void guestApi.heartbeat(credential).catch((e) => setError(e.message));
    }, 75000);
    return () => {
      clearInterval(poll);
      clearInterval(heartbeat);
    };
  }, [credential, load]);

  const action = async (work: () => Promise<void>) => {
    if (busy) return false;
    setBusy(true);
    setError("");
    try {
      await work();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const change = (dish: Schema<"MenuItem">, qty: number, notes?: string) =>
    action(async () => {
      await guestApi.cartItem(credential, must(dish.id), {
        qty,
        notes,
        expectedUnitPricePaise: dish.pricePaise,
      });
      await load(credential);
    });

  const submit = () =>
    action(async () => {
      if (!submission.current) {
        const confirmed = must(quote, "server quote");
        submission.current = {
          key: crypto.randomUUID(),
          items: (confirmed.lines ?? []).map((l) => ({
            menuItemId: must(l.menuItemId),
            qty: l.qty ?? 1,
            notes: l.notes,
            expectedUnitPricePaise: l.unitPricePaise,
            expectedTaxRateBp: l.taxRateBp,
            expectedPricesIncludeTax: l.pricesIncludeTax,
          })),
        };
      }
      let order: Schema<"Order">;
      try {
        order = await guestApi.order(
          credential,
          submission.current.items,
          submission.current.key
        );
      } catch (e) {
        if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
          submission.current = undefined;
          setQuote(null);
        }
        throw e;
      }
      submission.current = undefined;
      setQuote(null);
      setReviewOpen(false);
      setCartOpen(false);
      setConfirmedOrder(order);
      setMessage(`Order confirmed · Batch ${order.batchNo}`);
      setTab("orders");
      await load(credential);
    });

  const openDetail = (dish: Schema<"MenuItem">) => {
    const existing = cart.find((l) => l.menuItemId === dish.id);
    setDetail(dish);
    setDetailTab("customise");
    setDetailQty(existing?.qty && existing.qty > 0 ? existing.qty : 1);
    setDetailNote(existing?.notes ?? "");
    setDetailExpanded(false);
  };

  const toggleFavorite = (id?: string) => {
    if (!id) return;
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const dishes = useMemo(() => menu.flatMap((c) => c.items ?? []), [menu]);
  const availableDishes = useMemo(() => dishes.filter((d) => d.available), [dishes]);
  const featuredDishes = useMemo(() => availableDishes.slice(0, 5), [availableDishes]);
  const popularDishes = useMemo(() => availableDishes.slice(0, 8), [availableDishes]);
  const cartCount = useMemo(
    () => cart.reduce((n, l) => n + (l.qty ?? 0), 0),
    [cart]
  );
  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, line) => {
        const dish = dishes.find((d) => d.id === line.menuItemId);
        return sum + (dish?.pricePaise ?? line.expectedUnitPricePaise ?? 0) * (line.qty ?? 0);
      }, 0),
    [cart, dishes]
  );

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  const categoryChips = useMemo(
    () => [
      { key: "", label: "All" },
      ...menu.map((c) => ({ key: c.id ?? c.name ?? "", label: c.name ?? "Menu" })),
    ],
    [menu]
  );

  const searchResults = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return dishes.filter((d) => {
      const matchesCat =
        !menuCategory ||
        menu.find((c) => (c.id ?? c.name) === menuCategory)?.items?.some((i) => i.id === d.id);
      const matchesDiet = menuDiet === "ALL" || d.vegType === menuDiet;
      const matchesQuery =
        !q ||
        `${d.name ?? ""} ${d.description ?? ""} ${d.allergens ?? ""}`
          .toLowerCase()
          .includes(q);
      return matchesCat && matchesDiet && matchesQuery;
    });
  }, [dishes, menu, menuCategory, menuDiet, menuSearch]);

  const requestQuoteAndReview = () =>
    action(async () => {
      const q = await guestApi.quote(
        credential,
        cart.map((l) => ({
          menuItemId: must(l.menuItemId),
          qty: l.qty ?? 1,
          notes: l.notes,
          expectedUnitPricePaise: l.expectedUnitPricePaise,
        }))
      );
      setQuote(q);
      setCartOpen(false);
      setReviewOpen(true);
    });

  // Dish Detail Screen (Full Recipely Floating Sheet Layout)
  if (detail && credential && session) {
    const existingLine = cart.find((l) => l.menuItemId === detail.id);
    const unitPrice = detail.pricePaise ?? 0;
    const related = availableDishes.filter((d) => d.id !== detail.id).slice(0, 4);

    return (
      <RecipelyMobileFrame>
        <div className="relative flex-1 bg-white pb-28">
          <div className="relative h-[300px] w-full overflow-hidden bg-[#E6EFF0]">
            {detail.imageUrl ? (
              <img
                src={detail.imageUrl}
                alt={detail.name ?? "Dish"}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#70B9BE] px-6 text-center">
                <span className="text-2xl font-extrabold text-white">{detail.name}</span>
              </div>
            )}
            <div className="absolute inset-x-0 top-0 flex items-center justify-between px-6 pt-5">
              <button
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Close dish details"
                className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white text-[#0A2533] shadow-[0_2px_16px_rgba(6,51,54,0.16)] transition hover:bg-[#F1F5F5]"
              >
                <X className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(detail.id)}
                aria-label="Save favourite dish"
                className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-white text-[#0A2533] shadow-[0_2px_16px_rgba(6,51,54,0.16)] transition hover:bg-[#F1F5F5]"
              >
                <Heart
                  className="h-5 w-5"
                  fill={detail.id && favorites[detail.id] ? "#70B9BE" : "none"}
                  stroke={detail.id && favorites[detail.id] ? "#70B9BE" : "#0A2533"}
                />
              </button>
            </div>
          </div>

          <div className="relative -mt-7 rounded-t-[28px] bg-white px-6 pt-3">
            <div className="mx-auto mb-5 h-[5px] w-[50px] rounded-full bg-[#E6EBF2]" aria-hidden />

            <div className="flex items-start justify-between gap-3">
              <h1 className="text-[22px] font-extrabold leading-snug tracking-[-0.02em] text-[#0A2533]">
                {detail.name}
              </h1>
              <span className="mt-1 inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-[#748189]">
                <Clock3 className="h-4 w-4 text-[#97A2B0]" />
                {detail.prepMinutes ?? 15} Min
              </span>
            </div>

            {detail.description && (
              <p className="mt-2.5 text-[14px] leading-relaxed text-[#748189]">
                {detailExpanded || detail.description.length <= 100
                  ? detail.description
                  : `${detail.description.slice(0, 100)}… `}
                {detail.description.length > 100 && (
                  <button
                    type="button"
                    onClick={() => setDetailExpanded((v) => !v)}
                    className="font-bold text-[#0A2533]"
                  >
                    {detailExpanded ? " Show Less" : " View More"}
                  </button>
                )}
              </p>
            )}

            {/* 2x2 Info Tiles matching Recipely nutrition grid */}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E6EBF2] text-[#0A2533]">
                  <ReceiptText className="h-5 w-5" />
                </div>
                <span className="text-[14px] font-semibold text-[#0A2533]">
                  {money(unitPrice)}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E6EBF2] text-[#0A2533]">
                  <Leaf className="h-5 w-5" />
                </div>
                <span className="text-[14px] font-semibold text-[#0A2533]">
                  {detail.vegType === "VEG" ? "Vegetarian" : "Non-Veg"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E6EBF2] text-[#0A2533]">
                  <Flame className="h-5 w-5" />
                </div>
                <span className="text-[14px] font-semibold text-[#0A2533]">
                  Spice: {detail.spiceLevel ?? "Medium"}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#E6EBF2] text-[#0A2533]">
                  <Clock3 className="h-5 w-5" />
                </div>
                <span className="text-[14px] font-semibold text-[#0A2533]">
                  {detail.prepMinutes ?? 15} mins prep
                </span>
              </div>
            </div>

            {/* Segmented Tabs matching Recipely Ingredients / Instructions */}
            <div className="mt-6 grid grid-cols-2 rounded-[16px] bg-[#E6EBF2] p-1">
              <button
                type="button"
                onClick={() => setDetailTab("customise")}
                className={`min-h-[44px] rounded-[13px] text-[14px] font-bold transition ${
                  detailTab === "customise"
                    ? "bg-[#042628] text-white shadow-sm"
                    : "text-[#0A2533]"
                }`}
              >
                Customise
              </button>
              <button
                type="button"
                onClick={() => setDetailTab("info")}
                className={`min-h-[44px] rounded-[13px] text-[14px] font-bold transition ${
                  detailTab === "info"
                    ? "bg-[#042628] text-white shadow-sm"
                    : "text-[#0A2533]"
                }`}
              >
                Dish Info
              </button>
            </div>

            {detailTab === "customise" ? (
              <div className="mt-5 space-y-3">
                <div className="recipely-card flex items-center justify-between p-4">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-[12px] bg-[#F1F5F5] text-[#042628]">
                      <UtensilsCrossed className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-[15px] font-bold text-[#0A2533]">Quantity</p>
                      <p className="text-[12px] text-[#97A2B0]">
                        {existingLine ? `${existingLine.qty} currently in cart` : "For your table"}
                      </p>
                    </div>
                  </div>
                  <RecipelyQuantityControl
                    qty={detailQty}
                    label={detail.name ?? "dish"}
                    disabled={busy}
                    onDecrease={() => setDetailQty((q) => Math.max(1, q - 1))}
                    onIncrease={() => setDetailQty((q) => q + 1)}
                  />
                </div>

                <div className="recipely-card p-4">
                  <label className="block text-[14px] font-bold text-[#0A2533]">
                    Kitchen Instructions
                    <textarea
                      className="recipely-input mt-2 min-h-[84px] resize-none"
                      maxLength={200}
                      placeholder="E.g. less spicy, no onions, extra crispy…"
                      value={detailNote}
                      onChange={(e) => setDetailNote(e.target.value)}
                    />
                  </label>
                </div>

                {error && (
                  <p role="alert" className="rounded-[14px] bg-[#FDECEC] p-3 text-[13px] font-medium text-[#C4454D]">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={busy || !detail.available || !session.canOrder || !!submission.current}
                  onClick={() => {
                    void change(detail, detailQty, detailNote.trim() || undefined).then(
                      (ok) => {
                        if (ok) {
                          setDetail(null);
                          setMessage(`${detail.name} updated in your table cart.`);
                        }
                      }
                    );
                  }}
                  className="mt-2 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#70B9BE] px-6 text-[16px] font-bold text-white shadow-[0_8px_20px_rgba(112,185,190,0.3)] transition hover:bg-[#5CA8AD] disabled:opacity-50"
                >
                  {detail.available
                    ? `${existingLine ? "Update Cart" : "Add To Cart"} · ${money(unitPrice * detailQty)}`
                    : "Sold Out"}
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-3">
                <div className="recipely-card p-4 text-[14px]">
                  <p className="font-bold text-[#0A2533]">Allergens & Dietary</p>
                  <p className="mt-1 text-[#748189]">
                    {detail.allergens || "No specific allergens listed. Ask your waiter if needed."}
                  </p>
                  {detail.mainNutrient && (
                    <p className="mt-3 text-[13px] text-[#748189]">
                      Key highlight: <strong className="text-[#0A2533]">{detail.mainNutrient}</strong>
                    </p>
                  )}
                </div>

                {related.length > 0 && (
                  <div className="pt-2">
                    <RecipelySectionHeader title="Pairs Well With" />
                    <div className="recipely-rail mt-2">
                      {related.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openDetail(item)}
                          className="recipely-card w-[112px] shrink-0 p-2 text-left transition active:scale-95"
                        >
                          <div className="h-[88px] w-full overflow-hidden rounded-[12px] bg-[#F1F5F5]">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name ?? ""}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center bg-[#70B9BE] text-xs font-bold text-white">
                                {item.name?.slice(0, 2)}
                              </div>
                            )}
                          </div>
                          <p className="mt-2 truncate text-[13px] font-bold text-[#0A2533]">
                            {item.name}
                          </p>
                          <p className="text-[12px] font-semibold text-[#70B9BE]">
                            {money(item.pricePaise)}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </RecipelyMobileFrame>
    );
  }

  return (
    <div className="customer-live">
      <RecipelyMobileFrame className={credential && session ? "pb-28" : "pb-10"}>
        {/* Top Greeting / Header */}
        <header className="px-6 pt-5 pb-2">
          {tab === "search" ? (
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setTab("menu")}
                aria-label="Back to menu"
                className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F1F5F5] text-[#0A2533]"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <h1 className="text-[20px] font-extrabold tracking-[-0.02em] text-[#0A2533]">
                Search
              </h1>
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                aria-label="Open cart"
                className="relative flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F1F5F5] text-[#0A2533]"
              >
                <ShoppingBag className="h-5 w-5" />
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#70B9BE] px-1 text-[9px] font-bold text-white">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[#748189]">
                  <Sun className="h-4 w-4 text-[#70B9BE]" />
                  {greeting}
                </p>
                <h1 className="mt-0.5 truncate text-[22px] font-extrabold tracking-[-0.025em] text-[#0A2533]">
                  {session
                    ? `${session.restaurantName} · Table ${session.tableNumber}`
                    : "Welcome to your table"}
                </h1>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {credential && (
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    aria-label="Call waiter"
                    className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F1F5F5] text-[#0A2533] transition hover:bg-[#E6EBF2]"
                  >
                    <ConciergeBell className="h-5 w-5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setCartOpen(true)}
                  aria-label="Open table cart"
                  className="relative flex h-10 w-10 items-center justify-center rounded-[12px] bg-[#F1F5F5] text-[#0A2533] transition hover:bg-[#E6EBF2]"
                >
                  <ShoppingBag className="h-5 w-5" />
                  {cartCount > 0 && (
                    <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#042628] px-1 text-[9px] font-bold text-white">
                      {cartCount}
                    </span>
                  )}
                </button>
              </div>
            </div>
          )}

          {credential && (
            <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[#97A2B0]">
              <ConnectionState status={connection} />
              {code && (
                <span>
                  Table code{" "}
                  <strong className="tracking-widest text-[#0A2533]">{code}</strong>
                </span>
              )}
            </div>
          )}
        </header>

        <div className="flex-1 px-6">
          {initial && (
            <div className="recipely-card mt-6 p-6 text-center" role="status">
              <div className="mx-auto h-10 w-10 animate-pulse rounded-full bg-[#70B9BE]/25" />
              <p className="mt-3 text-[15px] font-bold text-[#0A2533]">
                Opening your table session…
              </p>
            </div>
          )}

          {error && (
            <div
              className="mt-4 rounded-[16px] bg-[#FDECEC] p-4 text-[13px] font-medium text-[#C4454D]"
              role="alert"
            >
              <p>{error}</p>
              <button
                type="button"
                className="mt-2 font-bold underline"
                onClick={() =>
                  credential ? void action(() => load(credential)) : location.reload()
                }
              >
                Refresh session
              </button>
            </div>
          )}

          {message && (
            <div
              className="mt-3 flex items-center justify-between gap-2 rounded-[14px] bg-[#EAF6F6] px-4 py-3 text-[13px] font-semibold text-[#042628]"
              role="status"
            >
              <span>{message}</span>
              <button
                type="button"
                onClick={() => setMessage("")}
                aria-label="Dismiss message"
                className="text-[#748189]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Join Code / Table Busy States */}
          {outcome === "JOIN_CODE_REQUIRED" && !credential && (
            <form
              className="recipely-card mt-6 p-6"
              onSubmit={(e) => {
                e.preventDefault();
                void action(async () => accept(await guestApi.join(token, join)));
              }}
            >
              <h2 className="text-[20px] font-extrabold text-[#0A2533]">
                Join your table
              </h2>
              <p className="mt-2 text-[14px] text-[#748189]">
                Ask someone at your table or your waiter for the 6-character join code.
              </p>
              <input
                aria-label="Join code"
                className="recipely-input mt-4 text-center text-lg font-extrabold uppercase tracking-[0.25em]"
                maxLength={6}
                placeholder="ABC123"
                value={join}
                onChange={(e) => setJoin(e.target.value.toUpperCase())}
              />
              <button
                disabled={busy || join.length !== 6}
                className="mt-4 flex min-h-[52px] w-full items-center justify-center rounded-[16px] bg-[#042628] text-[15px] font-bold text-white disabled:opacity-45"
              >
                Join Table
              </button>
            </form>
          )}

          {outcome === "TABLE_BUSY" && !credential && (
            <div className="recipely-card mt-6 p-6 text-center">
              <p className="text-[16px] font-bold text-[#0A2533]">Table unavailable</p>
              <p className="mt-2 text-[14px] text-[#748189]">
                This table is reserved, being cleaned, or awaiting payment. Please ask a waiter.
              </p>
            </div>
          )}

          {/* Authenticated Guest Experience */}
          {credential && session && (
            <>
              {/* 1 & 2: QR Entry / Menu Home */}
              {tab === "welcome" && (
                <div className="mt-4 space-y-6">
                  <div className="rounded-[20px] bg-[#F3F8F8] p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#70B9BE]/20 px-3 py-1 text-[11px] font-bold text-[#2F7D82]">
                          <Sparkles className="h-3.5 w-3.5" />
                          Table {session.tableNumber} Ready
                        </span>
                        <h2 className="mt-2.5 text-[20px] font-extrabold leading-snug text-[#0A2533]">
                          Freshly prepared for your table
                        </h2>
                        <p className="mt-1 text-[13px] text-[#748189]">
                          Browse the menu, customise dishes, and track live kitchen updates.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab("menu")}
                      className="mt-4 flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#042628] px-5 text-[15px] font-bold text-white shadow-[0_8px_20px_rgba(4,38,40,0.18)] transition hover:bg-[#0D3D40]"
                    >
                      Start Ordering
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  {featuredDishes.length > 0 && (
                    <section>
                      <RecipelySectionHeader
                        title="Featured"
                        actionLabel="See All"
                        onAction={() => setTab("menu")}
                      />
                      <div className="recipely-rail mt-1">
                        {featuredDishes.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => openDetail(d)}
                            className="recipely-feature text-left"
                          >
                            {d.imageUrl && (
                              <img src={d.imageUrl} alt={d.name ?? ""} loading="lazy" />
                            )}
                            <div className="relative z-10 flex h-full flex-col justify-end p-4 text-white">
                              <p className="line-clamp-2 text-[18px] font-extrabold leading-tight">
                                {d.name}
                              </p>
                              <div className="mt-2 flex items-center justify-between text-[13px] font-semibold text-white/90">
                                <span>{money(d.pricePaise)}</span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock3 className="h-3.5 w-3.5" />
                                  {d.prepMinutes ?? 15} Min
                                </span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {menu.length > 0 && (
                    <section>
                      <RecipelySectionHeader
                        title="Category"
                        actionLabel="See All"
                        onAction={() => setTab("menu")}
                      />
                      <div className="mt-3">
                        <RecipelyCategoryChips
                          items={categoryChips}
                          activeKey={menuCategory}
                          onSelect={(k) => {
                            setMenuCategory(k);
                            setTab("menu");
                          }}
                        />
                      </div>
                    </section>
                  )}

                  {popularDishes.length > 0 && (
                    <section>
                      <RecipelySectionHeader
                        title="Popular Dishes"
                        actionLabel="See All"
                        onAction={() => setTab("menu")}
                      />
                      <div className="recipely-rail mt-1">
                        {popularDishes.map((dish) => {
                          const qty =
                            cart.find((l) => l.menuItemId === dish.id)?.qty ?? 0;
                          return (
                            <div
                              key={dish.id}
                              className="recipely-card w-[196px] shrink-0 p-3"
                            >
                              <div className="relative h-[126px] w-full overflow-hidden rounded-[12px] bg-[#F1F5F5]">
                                <button
                                  type="button"
                                  onClick={() => openDetail(dish)}
                                  className="h-full w-full text-left"
                                >
                                  {dish.imageUrl ? (
                                    <img
                                      src={dish.imageUrl}
                                      alt={dish.name ?? ""}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <div className="flex h-full items-center justify-center bg-[#70B9BE] text-sm font-bold text-white">
                                      {dish.name}
                                    </div>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleFavorite(dish.id)}
                                  aria-label={`Favorite ${dish.name}`}
                                  className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-[10px] bg-white shadow-sm"
                                >
                                  <Heart
                                    className="h-4 w-4"
                                    fill={dish.id && favorites[dish.id] ? "#70B9BE" : "none"}
                                    stroke={dish.id && favorites[dish.id] ? "#70B9BE" : "#0A2533"}
                                  />
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() => openDetail(dish)}
                                className="mt-2.5 block w-full text-left"
                              >
                                <p className="line-clamp-2 min-h-[40px] text-[15px] font-extrabold leading-snug text-[#0A2533]">
                                  {dish.name}
                                </p>
                              </button>
                              <div className="mt-2 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-[13px] font-bold text-[#0A2533]">
                                  <VegDot vegType={dish.vegType} />
                                  <span>{money(dish.pricePaise)}</span>
                                </div>
                                <button
                                  type="button"
                                  disabled={busy || !dish.available || !session.canOrder || !!submission.current}
                                  onClick={() => void change(dish, qty + 1)}
                                  aria-label={`Add ${dish.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#042628] text-white transition hover:bg-[#0D3D40] disabled:opacity-40"
                                >
                                  {qty > 0 ? (
                                    <span className="text-[12px] font-extrabold">{qty}</span>
                                  ) : (
                                    <Plus className="h-4 w-4" />
                                  )}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* 3: Category Listing & Menu */}
              {tab === "menu" && (
                <div className="mt-3 space-y-5">
                  <button
                    type="button"
                    onClick={() => setTab("search")}
                    className="flex w-full items-center gap-3 rounded-[16px] border border-[#E6EBF2] bg-white px-4 py-3 text-left text-[15px] text-[#97A2B0]"
                  >
                    <Search className="h-5 w-5 text-[#0A2533]" />
                    <span>Search dishes or ingredients…</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {(
                      [
                        { key: "ALL", label: "All" },
                        { key: "VEG", label: "Veg" },
                        { key: "NON_VEG", label: "Non-Veg" },
                      ] as const
                    ).map((d) => (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => setMenuDiet(d.key)}
                        className={`rounded-full px-4 py-1.5 text-[12px] font-bold transition ${
                          menuDiet === d.key
                            ? "bg-[#042628] text-white"
                            : "bg-[#F1F5F5] text-[#748189]"
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>

                  <RecipelyCategoryChips
                    items={categoryChips}
                    activeKey={menuCategory}
                    onSelect={setMenuCategory}
                  />

                  {menu.length === 0 && (
                    <div className="recipely-card p-6 text-center text-[14px] text-[#748189]">
                      The restaurant has not published its menu yet.
                    </div>
                  )}

                  {menu
                    .filter((c) => !menuCategory || (c.id ?? c.name) === menuCategory)
                    .map((category) => {
                      const items = (category.items ?? []).filter(
                        (d) => menuDiet === "ALL" || d.vegType === menuDiet
                      );
                      if (items.length === 0) return null;
                      return (
                        <section key={category.id ?? category.name} className="space-y-3">
                          <h2 className="text-[18px] font-extrabold text-[#0A2533]">
                            {category.name}
                          </h2>
                          <div className="space-y-3">
                            {items.map((dish) => {
                              const line = cart.find((l) => l.menuItemId === dish.id);
                              const qty = line?.qty ?? 0;
                              return (
                                <article
                                  key={dish.id}
                                  className="recipely-card flex items-center gap-3.5 p-3"
                                >
                                  <button
                                    type="button"
                                    onClick={() => openDetail(dish)}
                                    className="h-[88px] w-[88px] shrink-0 overflow-hidden rounded-[14px] bg-[#F1F5F5]"
                                  >
                                    {dish.imageUrl ? (
                                      <img
                                        src={dish.imageUrl}
                                        alt={dish.name ?? ""}
                                        className="h-full w-full object-cover"
                                        loading="lazy"
                                      />
                                    ) : (
                                      <div className="flex h-full items-center justify-center bg-[#70B9BE] text-xs font-bold text-white">
                                        {dish.name?.slice(0, 2)}
                                      </div>
                                    )}
                                  </button>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <VegDot vegType={dish.vegType} />
                                      <span className="text-[11px] font-semibold text-[#97A2B0]">
                                        {dish.prepMinutes ?? 15} min
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => openDetail(dish)}
                                      className="mt-1 block w-full text-left"
                                    >
                                      <h3 className="line-clamp-1 text-[15px] font-extrabold text-[#0A2533]">
                                        {dish.name}
                                      </h3>
                                      {dish.description && (
                                        <p className="mt-0.5 line-clamp-1 text-[12px] text-[#748189]">
                                          {dish.description}
                                        </p>
                                      )}
                                    </button>
                                    <div className="mt-2 flex items-center justify-between gap-2">
                                      <span className="text-[14px] font-extrabold text-[#0A2533]">
                                        {money(dish.pricePaise)}
                                      </span>
                                      {qty > 0 ? (
                                        <RecipelyQuantityControl
                                          qty={qty}
                                          label={dish.name ?? "dish"}
                                          disabled={busy || !session.canOrder || !!submission.current}
                                          onDecrease={() =>
                                            void change(dish, Math.max(0, qty - 1), line?.notes)
                                          }
                                          onIncrease={() =>
                                            void change(dish, qty + 1, line?.notes)
                                          }
                                        />
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={
                                            busy ||
                                            !dish.available ||
                                            !session.canOrder ||
                                            !!submission.current
                                          }
                                          onClick={() => void change(dish, 1)}
                                          className="rounded-[12px] bg-[#042628] px-3.5 py-2 text-[12px] font-bold text-white transition hover:bg-[#0D3D40] disabled:opacity-40"
                                        >
                                          {dish.available ? "Add" : "Sold out"}
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        </section>
                      );
                    })}
                </div>
              )}

              {/* 4: Search Screen */}
              {tab === "search" && (
                <div className="mt-3 space-y-5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#0A2533]" />
                    <input
                      type="search"
                      aria-label="Search menu"
                      placeholder="Search dishes or ingredients"
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      className="recipely-input pl-12"
                      autoFocus
                    />
                  </div>

                  <RecipelyCategoryChips
                    items={categoryChips}
                    activeKey={menuCategory}
                    onSelect={setMenuCategory}
                  />

                  {popularDishes.length > 0 && !menuSearch.trim() && (
                    <section>
                      <RecipelySectionHeader
                        title="Popular Dishes"
                        actionLabel="View All"
                        onAction={() => setTab("menu")}
                      />
                      <div className="recipely-rail mt-1">
                        {popularDishes.slice(0, 6).map((dish) => (
                          <button
                            key={dish.id}
                            type="button"
                            onClick={() => openDetail(dish)}
                            className="recipely-card w-[104px] shrink-0 p-2 text-left"
                          >
                            <div className="h-[84px] w-full overflow-hidden rounded-[12px] bg-[#F1F5F5]">
                              {dish.imageUrl ? (
                                <img
                                  src={dish.imageUrl}
                                  alt={dish.name ?? ""}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center bg-[#70B9BE] text-xs font-bold text-white">
                                  {dish.name?.slice(0, 2)}
                                </div>
                              )}
                            </div>
                            <p className="mt-2 truncate text-[13px] font-bold text-[#0A2533]">
                              {dish.name}
                            </p>
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="space-y-3">
                    <RecipelySectionHeader
                      title={menuSearch.trim() ? "Search Results" : "Chef's Recommendations"}
                    />
                    {searchResults.length === 0 ? (
                      <div className="recipely-card p-6 text-center text-[14px] text-[#748189]">
                        No dishes match "{menuSearch}". Try another keyword.
                      </div>
                    ) : (
                      searchResults.map((dish) => (
                        <div
                          key={dish.id}
                          className="recipely-card flex items-center gap-3.5 p-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => openDetail(dish)}
                            className="h-[84px] w-[84px] shrink-0 overflow-hidden rounded-[14px] bg-[#F1F5F5]"
                          >
                            {dish.imageUrl ? (
                              <img
                                src={dish.imageUrl}
                                alt={dish.name ?? ""}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center bg-[#70B9BE] text-xs font-bold text-white">
                                {dish.name?.slice(0, 2)}
                              </div>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => openDetail(dish)}
                            className="min-w-0 flex-1 text-left"
                          >
                            <p className="line-clamp-2 text-[15px] font-extrabold leading-snug text-[#0A2533]">
                              {dish.name}
                            </p>
                            <p className="mt-1 flex items-center gap-2 text-[13px] font-semibold text-[#748189]">
                              <VegDot vegType={dish.vegType} />
                              <span>{money(dish.pricePaise)}</span>
                            </p>
                          </button>
                          <RecipelyArrowButton
                            label={`View ${dish.name}`}
                            onClick={() => openDetail(dish)}
                          />
                        </div>
                      ))
                    )}
                  </section>
                </div>
              )}

              {/* 9, 10, 11: Order Confirmation, Live Tracking & Order Served */}
              {tab === "orders" && (
                <div className="mt-4 space-y-4">
                  {confirmedOrder && (
                    <div className="rounded-[20px] bg-[#EAF6F6] p-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#70B9BE] text-white">
                          <Check className="h-6 w-6" strokeWidth={2.5} />
                        </div>
                        <div>
                          <p className="text-[12px] font-bold uppercase tracking-wider text-[#2F7D82]">
                            Order Confirmed
                          </p>
                          <h2 className="text-[18px] font-extrabold text-[#0A2533]">
                            Batch #{confirmedOrder.batchNo} · {confirmedOrder.id?.slice(0, 8)}
                          </h2>
                        </div>
                      </div>
                    </div>
                  )}

                  {orders.length === 0 ? (
                    <div className="recipely-card p-6 text-center">
                      <p className="text-[16px] font-extrabold text-[#0A2533]">
                        No orders placed yet
                      </p>
                      <p className="mt-1.5 text-[14px] text-[#748189]">
                        Add dishes to your table cart and place your first order.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab("menu")}
                        className="mt-4 inline-flex min-h-[46px] items-center justify-center rounded-[14px] bg-[#042628] px-6 text-[14px] font-bold text-white"
                      >
                        Browse Menu
                      </button>
                    </div>
                  ) : (
                    orders.map((order) => (
                      <article key={order.id} className="recipely-card p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[12px] font-bold text-[#97A2B0]">
                              Batch {order.batchNo}
                            </p>
                            <h3 className="text-[16px] font-extrabold text-[#0A2533]">
                              Order #{order.id?.slice(0, 8)}
                            </h3>
                          </div>
                          <span className="rounded-full bg-[#70B9BE]/15 px-3 py-1 text-[12px] font-bold text-[#2F7D82]">
                            {order.status}
                          </span>
                        </div>

                        <RecipelyOrderTimeline
                          status={order.status}
                          estimatedReadyAt={order.estimatedReadyAt}
                        />

                        <div className="space-y-2 border-t border-[#F1F5F5] pt-3">
                          {(order.items ?? []).map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between text-[14px]"
                            >
                              <span className="font-medium text-[#0A2533]">
                                {item.qty} × {item.name}
                              </span>
                              <span className="font-bold text-[#0A2533]">
                                {money((item.unitPricePaise ?? 0) * (item.qty ?? 0))}
                              </span>
                            </div>
                          ))}
                        </div>

                        {order.status === "SERVED" && (
                          <div className="grid grid-cols-2 gap-2.5 pt-1">
                            <button
                              type="button"
                              onClick={() => setTab("bill")}
                              className="min-h-[44px] rounded-[14px] bg-[#042628] text-[13px] font-bold text-white"
                            >
                              View Bill
                            </button>
                            <button
                              type="button"
                              onClick={() => setTab("menu")}
                              className="min-h-[44px] rounded-[14px] bg-[#F1F5F5] text-[13px] font-bold text-[#0A2533]"
                            >
                              Order More
                            </button>
                          </div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              )}

              {/* 13 & 14: Bill Summary & Bill Request Confirmation */}
              {tab === "bill" && (
                <div className="mt-4 space-y-4">
                  {!bill ? (
                    <div className="recipely-card p-6 text-center">
                      <p className="text-[16px] font-extrabold text-[#0A2533]">
                        No bill generated yet
                      </p>
                      <p className="mt-1.5 text-[14px] text-[#748189]">
                        Your table bill becomes available once your first order is placed.
                      </p>
                    </div>
                  ) : (
                    <>
                      {bill.status === "PAYMENT_REQUESTED" && (
                        <div className="rounded-[20px] bg-[#EAF6F6] p-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#70B9BE] text-white">
                              <Check className="h-5 w-5" />
                            </div>
                            <div>
                              <h2 className="text-[16px] font-extrabold text-[#0A2533]">
                                Staff notified for your bill
                              </h2>
                              <p className="text-[13px] text-[#748189]">
                                Pay online below or with cash/card at the counter.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="recipely-card p-5">
                        <div className="flex items-center justify-between">
                          <h2 className="text-[18px] font-extrabold text-[#0A2533]">
                            Table Bill
                          </h2>
                          <span className="rounded-full bg-[#F1F5F5] px-3 py-1 text-[12px] font-bold text-[#0A2533]">
                            {bill.status}
                          </span>
                        </div>

                        <div className="mt-4 space-y-2 border-b border-[#F1F5F5] pb-4">
                          {(bill.lines ?? []).map((line) => (
                            <p
                              key={line.id}
                              className="flex justify-between text-[14px] text-[#0A2533]"
                            >
                              <span>
                                {line.qty} × {line.name}
                              </span>
                            </p>
                          ))}
                        </div>

                        <div className="mt-4 space-y-2 text-[14px] text-[#748189]">
                          <p className="flex justify-between">
                            <span>Subtotal</span>
                            <strong className="text-[#0A2533]">
                              {money(bill.totals?.subtotalPaise)}
                            </strong>
                          </p>
                          <p className="flex justify-between">
                            <span>GST</span>
                            <strong className="text-[#0A2533]">
                              {money(bill.totals?.taxPaise)}
                            </strong>
                          </p>
                          {(bill.totals?.taxes ?? []).map((t) => (
                            <p key={t.rateBp} className="text-[12px] text-[#97A2B0]">
                              Rate {(t.rateBp ?? 0) / 100}% · CGST {money(t.cgstPaise)} · SGST{" "}
                              {money(t.sgstPaise)}
                            </p>
                          ))}
                          <p className="flex justify-between">
                            <span>Service charge</span>
                            <strong className="text-[#0A2533]">
                              {money(bill.totals?.serviceChargePaise)}
                            </strong>
                          </p>
                          <p className="flex justify-between">
                            <span>Discount</span>
                            <strong className="text-[#0A2533]">
                              {money(bill.totals?.discountPaise)}
                            </strong>
                          </p>
                          <p className="flex justify-between">
                            <span>Round-off</span>
                            <strong className="text-[#0A2533]">
                              {money(bill.totals?.roundOffPaise)}
                            </strong>
                          </p>
                          <p className="flex justify-between border-t border-[#F1F5F5] pt-3 text-[18px] font-extrabold text-[#0A2533]">
                            <span>Total</span>
                            <span>{money(bill.totals?.totalPaise)}</span>
                          </p>
                          <p className="flex justify-between text-[13px]">
                            <span>Paid</span>
                            <span>{money(bill.paidPaise)}</span>
                          </p>
                          <p className="flex justify-between text-[14px] font-bold text-[#042628]">
                            <span>Balance due</span>
                            <span>{money(bill.duePaise)}</span>
                          </p>
                        </div>

                        {bill.status === "OPEN" && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void action(async () => {
                                setBill(await guestApi.requestBill(credential));
                                setMessage(
                                  "Bill requested. Restaurant staff have been notified."
                                );
                                await load(credential);
                              })
                            }
                            className="mt-5 flex min-h-[52px] w-full items-center justify-center rounded-[16px] bg-[#042628] text-[15px] font-bold text-white"
                          >
                            Request Bill
                          </button>
                        )}

                        {bill.receiptUrl && (
                          <a
                            href={bill.receiptUrl}
                            className="mt-4 flex min-h-[50px] w-full items-center justify-center rounded-[16px] bg-[#70B9BE] text-[15px] font-bold text-white"
                          >
                            View Receipt
                          </a>
                        )}
                      </div>

                      {bill.status === "PAYMENT_REQUESTED" && (
                        <GuestPayment
                          guest={credential}
                          onChange={() => load(credential)}
                        />
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Circle / Table Hub (Recipely Account Pattern) */}
              {tab === "circle" && (
                <div className="mt-4 space-y-5">
                  <div className="recipely-card flex items-center gap-4 p-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#70B9BE]/20 text-[16px] font-extrabold text-[#042628]">
                      T{session.tableNumber}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-extrabold text-[#0A2533]">
                        {session.restaurantName}
                      </p>
                      <p className="text-[13px] text-[#748189]">
                        Table {session.tableNumber} · {session.status}
                        {code ? ` · Code ${code}` : ""}
                      </p>
                    </div>
                    <RecipelyArrowButton
                      label="Call waiter"
                      onClick={() => setHelpOpen(true)}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[16px] bg-[#042628] text-[15px] font-bold text-white"
                  >
                    <ConciergeBell className="h-5 w-5" />
                    Call Waiter / Table Assistance
                  </button>

                  <section className="space-y-3">
                    <RecipelySectionHeader title="Service Requests" />
                    {requests.length === 0 ? (
                      <div className="recipely-card p-5 text-[14px] text-[#748189]">
                        No service requests sent yet.
                      </div>
                    ) : (
                      requests.slice(0, 5).map((r) => (
                        <div
                          key={r.id}
                          className="recipely-card flex items-center justify-between p-4 text-[14px]"
                        >
                          <span className="font-bold text-[#0A2533]">
                            {r.type === "BILL" ? "Bill Request" : "Waiter Request"}
                          </span>
                          <span className="rounded-full bg-[#F1F5F5] px-3 py-1 text-[12px] font-bold text-[#70B9BE]">
                            {r.status}
                          </span>
                        </div>
                      ))
                    )}
                  </section>

                  <div className="pt-2 text-center">
                    <Link
                      to="/qr"
                      className="text-[13px] font-bold text-[#70B9BE] underline underline-offset-4"
                    >
                      Scan another table QR
                    </Link>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Bottom Dock Navigation */}
        {credential && session && (
          <RecipelyBottomNav
            leftItems={[
              {
                key: "menu",
                label: "Menu",
                icon: <UtensilsCrossed className="h-5 w-5" />,
                active: tab === "welcome" || tab === "menu" || tab === "search",
                onClick: () => setTab("menu"),
              },
              {
                key: "orders",
                label: "Order",
                icon: <ShoppingBag className="h-5 w-5" />,
                active: tab === "orders",
                badge: orders.length > 0 ? orders.length : undefined,
                onClick: () => setTab("orders"),
              },
            ]}
            centerAction={{
              label: "Open table cart",
              icon: <ShoppingBag className="h-6 w-6" />,
              badge: cartCount,
              onClick: () => setCartOpen(true),
            }}
            rightItems={[
              {
                key: "bill",
                label: "Bill",
                icon: <ReceiptText className="h-5 w-5" />,
                active: tab === "bill",
                onClick: () => setTab("bill"),
              },
              {
                key: "circle",
                label: "Circle",
                icon: <UserRound className="h-5 w-5" />,
                active: tab === "circle",
                onClick: () => setTab("circle"),
              },
            ]}
          />
        )}

        {/* 7: Cart Bottom Sheet */}
        <RecipelyBottomSheet
          open={cartOpen}
          onClose={() => setCartOpen(false)}
          title="Table Cart"
          subtitle={
            cartCount > 0
              ? `${cartCount} item${cartCount === 1 ? "" : "s"} · Subtotal ${money(cartSubtotal)}`
              : "Your shared table cart"
          }
        >
          {cart.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-[15px] font-bold text-[#0A2533]">Your cart is empty</p>
              <p className="mt-1 text-[13px] text-[#748189]">
                Explore the menu and add dishes for your table.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  setTab("menu");
                }}
                className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-[16px] bg-[#042628] px-6 text-[14px] font-bold text-white"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {cart.map((line) => {
                const dish = dishes.find((d) => d.id === line.menuItemId);
                return (
                  <div key={line.menuItemId} className="recipely-card p-4">
                    {dish && line.expectedUnitPricePaise !== dish.pricePaise && (
                      <button
                        type="button"
                        onClick={() =>
                          void change(dish, line.qty ?? 1, line.notes)
                        }
                        className="mb-2 text-[12px] font-bold text-[#70B9BE] underline"
                      >
                        Accept updated menu price ({money(dish.pricePaise)})
                      </button>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[15px] font-extrabold text-[#0A2533]">
                          {dish?.name ?? "Unavailable dish"}
                        </p>
                        <p className="text-[13px] font-semibold text-[#748189]">
                          {money((dish?.pricePaise ?? 0) * (line.qty ?? 0))}
                        </p>
                      </div>
                      <RecipelyQuantityControl
                        qty={line.qty ?? 0}
                        label={dish?.name ?? "dish"}
                        disabled={busy || !dish || !!submission.current}
                        onDecrease={() =>
                          dish &&
                          void change(dish, Math.max(0, (line.qty ?? 0) - 1), line.notes)
                        }
                        onIncrease={() =>
                          dish && void change(dish, (line.qty ?? 0) + 1, line.notes)
                        }
                      />
                    </div>
                    <input
                      disabled={busy || !!submission.current || !session?.canOrder}
                      aria-label={`Notes for ${dish?.name ?? "dish"}`}
                      className="recipely-input mt-3 py-2 text-[13px]"
                      maxLength={200}
                      defaultValue={line.notes}
                      placeholder="Kitchen note (optional)"
                      onBlur={(e) => {
                        if (dish && e.target.value !== (line.notes ?? "")) {
                          void change(dish, line.qty ?? 1, e.target.value);
                        }
                      }}
                    />
                  </div>
                );
              })}

              <div className="rounded-[16px] bg-[#F4F8F8] p-4">
                <div className="flex justify-between text-[14px] text-[#748189]">
                  <span>Estimated Subtotal</span>
                  <strong className="text-[#0A2533]">{money(cartSubtotal)}</strong>
                </div>
              </div>

              {!submission.current ? (
                <button
                  type="button"
                  disabled={busy || !session?.canOrder}
                  onClick={() => void requestQuoteAndReview()}
                  className="flex min-h-[52px] w-full items-center justify-center rounded-[16px] bg-[#042628] text-[15px] font-bold text-white"
                >
                  Review Order & GST
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void submit()}
                  className="flex min-h-[52px] w-full items-center justify-center rounded-[16px] bg-[#70B9BE] text-[15px] font-bold text-white"
                >
                  Retry Last Submission Safely
                </button>
              )}
            </div>
          )}
        </RecipelyBottomSheet>

        {/* 8: Review Order Sheet */}
        <RecipelyBottomSheet
          open={reviewOpen && !!quote}
          onClose={() => setReviewOpen(false)}
          title="Review Order"
          subtitle={
            session
              ? `${session.restaurantName} · Table ${session.tableNumber}`
              : undefined
          }
        >
          {quote && (
            <div className="space-y-4">
              <div className="recipely-card p-4 space-y-2">
                {(quote.lines ?? []).map((l, idx) => (
                  <div
                    key={`${l.menuItemId}-${idx}`}
                    className="flex justify-between text-[14px]"
                  >
                    <span className="font-medium text-[#0A2533]">
                      {l.qty} × {l.name ?? dishes.find((d) => d.id === l.menuItemId)?.name ?? "Dish"}
                    </span>
                    <span className="font-bold text-[#0A2533]">
                      {money((l.unitPricePaise ?? 0) * (l.qty ?? 1))}
                    </span>
                  </div>
                ))}
              </div>

              <div className="rounded-[16px] bg-[#F4F8F8] p-4 space-y-2 text-[14px]">
                <div className="flex justify-between text-[#748189]">
                  <span>Subtotal</span>
                  <strong className="text-[#0A2533]">{money(quote.subtotalPaise)}</strong>
                </div>
                <div className="flex justify-between text-[#748189]">
                  <span>GST & Taxes</span>
                  <strong className="text-[#0A2533]">{money(quote.taxPaise)}</strong>
                </div>
                <div className="flex justify-between border-t border-[#E6EBF2] pt-2 text-[17px] font-extrabold text-[#0A2533]">
                  <span>Total</span>
                  <span>{money(quote.totalPaise)}</span>
                </div>
                <p className="text-[12px] text-[#97A2B0]">
                  Estimated prep time: {quote.estimateMinutes ?? 15} minutes.
                </p>
              </div>

              <button
                type="button"
                disabled={busy || !session?.canOrder}
                onClick={() => void submit()}
                className="flex min-h-[54px] w-full items-center justify-center rounded-[16px] bg-[#042628] text-[15px] font-bold text-white"
              >
                Place Order · {money(quote.totalPaise)}
              </button>
            </div>
          )}
        </RecipelyBottomSheet>

        {/* 12: Call Waiter Sheet */}
        <RecipelyBottomSheet
          open={helpOpen}
          onClose={() => setHelpOpen(false)}
          title="How can we help?"
          subtitle="Select a request for your table"
        >
          <div className="space-y-3">
            {[
              { kind: "Assistance", icon: <ConciergeBell className="h-5 w-5" />, desc: "Call a waiter to your table" },
              { kind: "Water", icon: <Droplets className="h-5 w-5" />, desc: "Fresh drinking water" },
              { kind: "Cutlery", icon: <Utensils className="h-5 w-5" />, desc: "Extra plates, spoons or napkins" },
            ].map((item) => {
              const selected = helpKind === item.kind;
              return (
                <button
                  key={item.kind}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setHelpKind(item.kind)}
                  className={`flex w-full items-center gap-3.5 rounded-[16px] p-3.5 text-left transition ${
                    selected
                      ? "bg-[#EAF6F6] ring-2 ring-[#70B9BE]"
                      : "bg-[#F7FAFA] hover:bg-[#EEF4F4]"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-white text-[#042628] shadow-sm">
                    {item.icon}
                  </div>
                  <div className="flex-1">
                    <p className="text-[15px] font-bold text-[#0A2533]">{item.kind}</p>
                    <p className="text-[12px] text-[#748189]">{item.desc}</p>
                  </div>
                  {selected && <BellRing className="h-4 w-4 text-[#70B9BE]" />}
                </button>
              );
            })}

            <label className="block pt-1 text-[13px] font-bold text-[#0A2533]">
              Message (optional)
              <textarea
                className="recipely-input mt-1.5 min-h-[80px] resize-none"
                maxLength={200}
                placeholder="Any extra details for your waiter…"
                value={helpMessage}
                onChange={(e) => setHelpMessage(e.target.value)}
              />
            </label>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void action(async () => {
                  await guestApi.help(
                    credential,
                    helpKind + (helpMessage.trim() ? `: ${helpMessage.trim()}` : "")
                  );
                  setHelpOpen(false);
                  setHelpMessage("");
                  setMessage("Your request has been sent to the floor team.");
                  await load(credential);
                })
              }
              className="flex min-h-[52px] w-full items-center justify-center rounded-[16px] bg-[#042628] text-[15px] font-bold text-white"
            >
              Send Request
            </button>
          </div>
        </RecipelyBottomSheet>
      </RecipelyMobileFrame>
    </div>
  );
}
