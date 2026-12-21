/**
 * Live Kitchen Display System (KDS) workspace for `KITCHEN`, `OWNER`, and `MANAGER` roles.
 *
 * Listens to `infinitycorp:kitchen-refresh` events dispatched by the shared `LiveProvider` STOMP
 * connection (no extra WebSocket) and performs item-level status transitions (`PLACED` ->
 * `ACCEPTED` -> `PREPARING` -> `READY`, plus admin `SERVED` and reasoned cancellation).
 */
import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChefHat,
  Clock3,
  Flame,
  RefreshCw,
  Search,
  Timer,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { useAuth } from "@/api/client";
import { SignOutButton } from "@/components/common/SignOutButton";
import { Modal } from "@/components/common/ui";
import { LiveConnectionContext } from "@/features/phase2/realtime";
import {
  kitchenApi,
  type KitchenItem,
  type KitchenItemStatus,
  type KitchenMetrics,
  type KitchenOrder,
} from "@/features/kitchen/api";

type FilterTab = "ACTIVE" | "PLACED" | "ACCEPTED" | "PREPARING" | "READY" | "COMPLETED";

const STATUS_BADGE: Record<KitchenItemStatus, string> = {
  PLACED: "border-brand-200 bg-brand-50 text-brand-700",
  ACCEPTED: "border-sky-200 bg-sky-50 text-sky-700",
  PREPARING: "border-amber-200 bg-amber-50 text-amber-800",
  READY: "border-emerald-200 bg-emerald-50 text-emerald-700",
  SERVED: "border-line bg-cream-50 text-ink-600",
  CANCELLED: "border-rose-200 bg-rose-50 text-rose-700",
};

const STATUS_LABEL: Record<KitchenItemStatus, string> = {
  PLACED: "New",
  ACCEPTED: "Accepted",
  PREPARING: "Preparing",
  READY: "Ready",
  SERVED: "Served",
  CANCELLED: "Cancelled",
};

function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return "Unavailable";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    return `${hrs}h ${mins % 60}m`;
  }
  return rem > 0 && mins < 10 ? `${mins}m ${rem}s` : `${mins}m`;
}

function ageMinutes(iso: string, now: number): number {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return 0;
  return Math.max(0, Math.floor((now - t) / 60000));
}

function formatAge(iso: string, now: number): string {
  const mins = ageMinutes(iso, now);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export default function KitchenLive() {
  const user = useAuth((s) => s.user);
  const connStatus = useContext(LiveConnectionContext);
  const isAdmin = user?.role === "OWNER" || user?.role === "MANAGER";

  const [orders, setOrders] = useState<KitchenOrder[]>([]);
  const [metrics, setMetrics] = useState<KitchenMetrics | null>(null);
  const [tab, setTab] = useState<FilterTab>("ACTIVE");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [pendingItemId, setPendingItemId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{ item: KitchenItem; tableNumber: number } | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const includeCompleted = tab === "COMPLETED";

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const [queue, summary] = await Promise.all([
          kitchenApi.orders(includeCompleted),
          kitchenApi.metrics(),
        ]);
        setOrders(queue);
        setMetrics(summary);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not load kitchen queue");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [includeCompleted]
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  // Listen to shared LiveProvider STOMP refresh events — zero extra WebSockets!
  useEffect(() => {
    const onRefresh = () => {
      void load(true);
    };
    window.addEventListener("infinitycorp:kitchen-refresh", onRefresh);
    const onVisibility = () => {
      if (!document.hidden) void load(true);
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("infinitycorp:kitchen-refresh", onRefresh);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [load]);

  // Tick relative age labels every 30s (UI clock only; timing metrics stay backend-persisted)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (tab === "COMPLETED") {
        if (o.status !== "SERVED") return false;
      } else if (tab === "ACTIVE") {
        if (!["PLACED", "ACCEPTED", "PREPARING", "READY"].includes(o.status)) return false;
      } else if (o.status !== tab) {
        return false;
      }
      if (!q) return true;
      const tbl = `t${String(o.tableNumber).padStart(2, "0")}`;
      return (
        String(o.tableNumber).includes(q) ||
        tbl.includes(q) ||
        o.id.toLowerCase().includes(q) ||
        o.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [orders, tab, search]);

  const handleTransition = async (itemId: string, next: KitchenItemStatus) => {
    if (pendingItemId) return;
    setPendingItemId(itemId);
    setActionError("");
    try {
      await kitchenApi.transitionItem(itemId, next);
      await load(true);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not update item status");
      await load(true);
    } finally {
      setPendingItemId(null);
    }
  };

  const submitCancel = async () => {
    if (!cancelTarget || !cancelReason.trim() || cancelBusy) return;
    setCancelBusy(true);
    setActionError("");
    try {
      await kitchenApi.cancelItem(cancelTarget.item.id, cancelReason.trim());
      setCancelTarget(null);
      setCancelReason("");
      await load(true);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Could not cancel item");
    } finally {
      setCancelBusy(false);
    }
  };

  const nextAction = (status: KitchenItemStatus): { next: KitchenItemStatus; label: string; cls: string } | null => {
    switch (status) {
      case "PLACED":
        return { next: "ACCEPTED", label: "Accept", cls: "bg-brand-600 text-white hover:bg-brand-700" };
      case "ACCEPTED":
        return { next: "PREPARING", label: "Start prep", cls: "bg-amber-600 text-white hover:bg-amber-700" };
      case "PREPARING":
        return { next: "READY", label: "Mark ready", cls: "bg-emerald-600 text-white hover:bg-emerald-700" };
      case "READY":
        return isAdmin
          ? { next: "SERVED", label: "Mark served", cls: "bg-ink-800 text-white hover:bg-ink-900" }
          : null;
      default:
        return null;
    }
  };

  const tabs: Array<{ key: FilterTab; label: string; count?: number }> = [
    { key: "ACTIVE", label: "All active", count: metrics?.totalActiveOrders },
    { key: "PLACED", label: "New", count: metrics?.queuedOrders },
    { key: "ACCEPTED", label: "Accepted", count: metrics?.acceptedOrders },
    { key: "PREPARING", label: "Preparing", count: metrics?.preparingOrders },
    { key: "READY", label: "Ready", count: metrics?.readyOrders },
    { key: "COMPLETED", label: "Completed", count: metrics?.completedToday },
  ];

  return (
    <div className="min-h-screen bg-surface">
      {/* Header — no Owner navigation shown to KITCHEN staff */}
      <header className="sticky top-0 z-30 border-b border-line bg-white">
        <div className="mx-auto flex min-h-14 max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 md:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ink-900 text-white">
              <ChefHat className="h-[18px] w-[18px]" strokeWidth={1.9} />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="truncate text-[15px] font-semibold tracking-[-0.01em] text-ink-900">
                Kitchen display
              </div>
              <div className="truncate text-xs text-ink-500">
                {user?.restaurantName || "Restaurant"} · {user?.name || "Kitchen staff"}
              </div>
            </div>
            <img
              src="/images/eatinsite-logo.webp"
              alt="eatinsite"
              className="ml-2 hidden h-5 w-auto shrink-0 border-l border-line pl-3 object-contain mix-blend-multiply sm:block"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                connStatus === "live"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : connStatus === "connecting" || connStatus === "reconnecting"
                    ? "border-amber-200 bg-amber-50 text-amber-800"
                    : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {connStatus === "live" ? (
                <Wifi className="h-3 w-3" />
              ) : (
                <WifiOff className="h-3 w-3" />
              )}
              {connStatus === "live"
                ? "Live"
                : connStatus === "connecting"
                  ? "Connecting"
                  : connStatus === "reconnecting"
                    ? "Reconnecting"
                    : "Offline"}
            </span>

            <button
              type="button"
              onClick={() => void load(true)}
              disabled={refreshing}
              className="btn-outline h-9 px-3 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              Refresh
            </button>

            {isAdmin && (
              <Link to="/owner/dashboard" className="btn-outline h-9 px-3 text-xs">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Overview</span>
              </Link>
            )}

            <SignOutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] space-y-4 px-4 py-4 md:px-6 md:py-5">
        {/* Queue KPI strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <MetricCard label="New" value={metrics?.queuedOrders ?? 0} accent="text-brand-700" />
          <MetricCard label="Accepted" value={metrics?.acceptedOrders ?? 0} accent="text-sky-700" />
          <MetricCard label="Preparing" value={metrics?.preparingOrders ?? 0} accent="text-amber-700" />
          <MetricCard label="Ready" value={metrics?.readyOrders ?? 0} accent="text-emerald-700" />
          <MetricCard
            label="Avg prep time"
            value={formatDuration(metrics?.averagePrepSeconds)}
            subtle="From start to ready"
          />
          <MetricCard
            label="Longest wait"
            value={metrics?.longestWaitSeconds != null ? formatDuration(metrics.longestWaitSeconds) : "None"}
            subtle={`${metrics?.completedToday ?? 0} completed today`}
          />
        </div>

        {/* Filter tabs + search */}
        <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {tabs.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                    active
                      ? "bg-brand-600 text-white"
                      : "bg-surface text-ink-700 hover:bg-cream-100"
                  }`}
                >
                  <span>{t.label}</span>
                  {typeof t.count === "number" && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                        active ? "bg-white/20 text-white" : "bg-white text-ink-600"
                      }`}
                    >
                      {t.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search table, dish or ticket…"
              aria-label="Search kitchen orders"
              className="input h-9 w-full pl-8 pr-7 text-xs"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
            {error}
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800"
          >
            <span>{actionError}</span>
            <button type="button" className="font-medium underline" onClick={() => setActionError("")}>
              Dismiss
            </button>
          </div>
        )}

        {/* Order Queue */}
        {loading && orders.length === 0 ? (
          <div className="card p-10 text-center text-sm text-ink-500">Loading kitchen queue…</div>
        ) : filtered.length === 0 ? (
          <div className="card p-12 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-ink-300" strokeWidth={1.5} />
            <p className="mt-2.5 text-sm font-medium text-ink-800">
              {tab === "COMPLETED" ? "No completed orders yet" : "The queue is clear"}
            </p>
            <p className="mt-1 text-xs text-ink-500">
              {search
                ? "Try clearing your search filter."
                : "Incoming restaurant orders appear here automatically."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((order) => {
              const mins = ageMinutes(order.placedAt, now);
              const urgent =
                ["PLACED", "ACCEPTED", "PREPARING"].includes(order.status) && mins >= 15;
              const isNew = order.status === "PLACED";
              return (
                <article
                  key={order.id}
                  className={`card overflow-hidden transition-colors ${
                    isNew
                      ? "border-brand-300 ring-1 ring-brand-100"
                      : urgent
                        ? "border-amber-300 ring-1 ring-amber-100"
                        : ""
                  }`}
                >
                  {/* Ticket Header */}
                  <div
                    className={`flex items-start justify-between gap-2 border-b border-line px-4 py-3 ${
                      isNew ? "bg-brand-50/50" : urgent ? "bg-amber-50/50" : "bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-bold leading-none tabular-nums text-ink-900">
                          T{String(order.tableNumber).padStart(2, "0")}
                        </h2>
                        <span className="text-xs font-medium text-ink-500 tabular-nums">
                          Batch {order.batchNo} · #{order.id.slice(0, 8)}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-500 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="h-3 w-3" />
                          {formatAge(order.placedAt, now)}
                        </span>
                        <span>·</span>
                        <span>
                          {order.readyItems}/{order.totalItems} ready
                        </span>
                        {urgent && (
                          <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">
                            <AlertTriangle className="h-3 w-3" />
                            Long wait
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                        STATUS_BADGE[order.status]
                      }`}
                    >
                      {STATUS_LABEL[order.status]}
                    </span>
                  </div>

                  {/* Items */}
                  <div className="divide-y divide-line px-4">
                    {order.items.map((item) => {
                      const action = nextAction(item.status);
                      const isBusy = pendingItemId === item.id;
                      const canCancel =
                        ["PLACED", "ACCEPTED"].includes(item.status) ||
                        (isAdmin && item.status === "PREPARING");
                      const prepElapsed =
                        item.preparingAt && item.readyAt
                          ? Math.max(
                              0,
                              Math.round(
                                (Date.parse(item.readyAt) - Date.parse(item.preparingAt)) / 1000
                              )
                            )
                          : null;

                      return (
                        <div key={item.id} className="py-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-2 text-sm">
                                <span className="shrink-0 font-bold tabular-nums text-ink-900">
                                  {item.qty}×
                                </span>
                                <span
                                  className={`break-words font-medium ${
                                    item.status === "CANCELLED"
                                      ? "text-ink-400 line-through"
                                      : "text-ink-900"
                                  }`}
                                >
                                  {item.name}
                                </span>
                              </div>

                              {item.notes && (
                                <p className="ml-6 mt-1.5 break-words rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900">
                                  {item.notes}
                                </p>
                              )}

                              {(item.preparingAt || prepElapsed != null) && (
                                <div className="ml-6 mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-ink-500 tabular-nums">
                                  {item.preparingAt && (
                                    <span className="inline-flex items-center gap-1">
                                      <Flame className="h-3 w-3 text-amber-600" />
                                      Started {new Date(item.preparingAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                    </span>
                                  )}
                                  {prepElapsed != null && (
                                    <span className="inline-flex items-center gap-1 text-emerald-700">
                                      <Timer className="h-3 w-3" />
                                      {formatDuration(prepElapsed)}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>

                            <span
                              className={`shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                                STATUS_BADGE[item.status]
                              }`}
                            >
                              {STATUS_LABEL[item.status]}
                            </span>
                          </div>

                          {(action || canCancel) && (
                            <div className="ml-6 mt-2.5 flex flex-wrap items-center gap-2">
                              {action && (
                                <button
                                  type="button"
                                  disabled={!!pendingItemId}
                                  onClick={() => void handleTransition(item.id, action.next)}
                                  className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors disabled:opacity-50 ${action.cls}`}
                                >
                                  {isBusy ? "Updating…" : action.label}
                                </button>
                              )}
                              {canCancel && (
                                <button
                                  type="button"
                                  disabled={!!pendingItemId}
                                  onClick={() => {
                                    setCancelTarget({ item, tableNumber: order.tableNumber });
                                    setCancelReason("");
                                  }}
                                  className="min-h-[38px] rounded-lg border border-rose-200 bg-white px-3 text-xs font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                >
                                  Cancel
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Cancellation modal */}
      <Modal
        open={!!cancelTarget}
        onClose={() => {
          if (!cancelBusy) setCancelTarget(null);
        }}
        title={
          cancelTarget
            ? `Cancel ${cancelTarget.item.qty}× ${cancelTarget.item.name} (T${String(
                cancelTarget.tableNumber
              ).padStart(2, "0")})`
            : "Cancel item"
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-ink-600">
            Provide a reason for cancelling this item. This action is audited and updates the order
            and open bill automatically.
          </p>
          <textarea
            rows={3}
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            placeholder="e.g. Out of key ingredient, guest requested change..."
            className="input w-full text-sm"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="btn-outline"
              disabled={cancelBusy}
              onClick={() => setCancelTarget(null)}
            >
              Keep item
            </button>
            <button
              type="button"
              className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
              disabled={cancelBusy || !cancelReason.trim()}
              onClick={() => void submitCancel()}
            >
              {cancelBusy ? "Cancelling…" : "Confirm cancel"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function MetricCard({
  label,
  value,
  accent = "text-ink-900",
  subtle,
}: {
  label: string;
  value: number | string;
  accent?: string;
  subtle?: string;
}) {
  return (
    <div className="card px-4 py-3">
      <div className="text-[11px] font-medium text-ink-500">{label}</div>
      <div className={`mt-1 text-xl font-semibold leading-none tabular-nums ${accent}`}>
        {value}
      </div>
      {subtle && <div className="mt-1.5 text-[10px] text-ink-400">{subtle}</div>}
    </div>
  );
}
