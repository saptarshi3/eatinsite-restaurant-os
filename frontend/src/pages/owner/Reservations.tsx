import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarClock,
  Check,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
  Ban,
  Armchair,
  CheckCircle2,
  Clock,
  Pencil,
  Phone,
  Mail,
} from "lucide-react";
import { Modal } from "@/components/common/ui";
import {
  reservationsApi,
  type AvailableTable,
  type ReservationSummary,
  type ReservationView,
} from "@/features/reservations/api";
import { isLive, reloadLive, useLiveData } from "@/store/useProductStore";

type DatePreset = "TODAY" | "TOMORROW" | "NEXT7" | "CUSTOM";
type StatusFilter = "ALL" | ReservationView["status"];

const STATUS_BADGE: Record<ReservationView["status"], string> = {
  HELD: "bg-amber-50 text-amber-800 border-amber-200",
  CONFIRMED: "bg-brand-50 text-brand-700 border-brand-200",
  ARRIVED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  COMPLETED: "bg-surface text-ink-600 border-line",
  CANCELLED: "bg-rose-50 text-rose-700 border-rose-200",
  NO_SHOW: "bg-orange-50 text-orange-800 border-orange-200",
  EXPIRED: "bg-surface text-ink-500 border-line",
};

const STATUS_LABELS: Record<StatusFilter, string> = {
  ALL: "All",
  HELD: "Held",
  CONFIRMED: "Confirmed",
  ARRIVED: "Seated",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
  EXPIRED: "Expired",
};

function toLocalDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, days: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + days);
  return copy;
}

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

function defaultStartLocal(): string {
  const d = new Date(Date.now() + 2 * 60 * 60 * 1000);
  d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
  return toDatetimeLocalValue(d.toISOString());
}

export default function Reservations() {
  const nav = useNavigate();
  const live = isLive();
  const updatedAt = useLiveData((s) => s.updatedAt);

  const [preset, setPreset] = useState<DatePreset>("TODAY");
  const [customDate, setCustomDate] = useState<string>(toLocalDateStr(new Date()));
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");

  const [summary, setSummary] = useState<ReservationSummary | null>(null);
  const [items, setItems] = useState<ReservationView[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  const [selected, setSelected] = useState<ReservationView | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  // Create / edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<ReservationView | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("+91");
  const [guestEmail, setGuestEmail] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [startLocal, setStartLocal] = useState(defaultStartLocal());
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [tableId, setTableId] = useState("");
  const [source, setSource] = useState("PHONE");
  const [notes, setNotes] = useState("");
  const [confirmImmediately, setConfirmImmediately] = useState(true);
  const [availableTables, setAvailableTables] = useState<AvailableTable[]>([]);
  const [checkingAvail, setCheckingAvail] = useState(false);
  const [formError, setFormError] = useState("");

  const range = useMemo(() => {
    const today = new Date();
    if (preset === "TODAY") {
      const s = toLocalDateStr(today);
      return { from: s, to: s, summaryDate: s };
    }
    if (preset === "TOMORROW") {
      const s = toLocalDateStr(addDays(today, 1));
      return { from: s, to: s, summaryDate: s };
    }
    if (preset === "NEXT7") {
      return { from: toLocalDateStr(today), to: toLocalDateStr(addDays(today, 6)), summaryDate: toLocalDateStr(today) };
    }
    return { from: customDate, to: customDate, summaryDate: customDate };
  }, [preset, customDate]);

  const load = async () => {
    if (!live) return;
    setLoading(true);
    setError("");
    try {
      const [sum, list] = await Promise.all([
        reservationsApi.summary(range.summaryDate),
        reservationsApi.list({
          from: range.from,
          to: range.to,
          status: statusFilter,
          search: search.trim() || undefined,
          limit: 150,
        }),
      ]);
      setSummary(sum);
      setItems(list);
      if (selected) {
        const refreshed = list.find((r) => r.id === selected.id);
        if (refreshed) setSelected(refreshed);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load reservations");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, range.from, range.to, range.summaryDate, statusFilter, updatedAt]);

  const checkAvailability = async (excludeId?: string) => {
    if (!live || !startLocal) return;
    const parsed = new Date(startLocal);
    if (Number.isNaN(parsed.getTime())) return;
    setCheckingAvail(true);
    try {
      const list = await reservationsApi.availability({
        startAt: parsed.toISOString(),
        durationMinutes,
        partySize,
        excludeReservationId: excludeId,
      });
      setAvailableTables(list);
    } catch {
      setAvailableTables([]);
    } finally {
      setCheckingAvail(false);
    }
  };

  useEffect(() => {
    if (formOpen && live) {
      void checkAvailability(editing?.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formOpen, startLocal, durationMinutes, partySize, editing?.id]);

  const openCreate = () => {
    setEditing(null);
    setGuestName("");
    setGuestPhone("+91");
    setGuestEmail("");
    setPartySize(2);
    setStartLocal(defaultStartLocal());
    setDurationMinutes(90);
    setTableId("");
    setSource("PHONE");
    setNotes("");
    setConfirmImmediately(true);
    setFormError("");
    setFormOpen(true);
  };

  const openEdit = (r: ReservationView) => {
    setEditing(r);
    setGuestName(r.guestName);
    setGuestPhone(r.guestPhone);
    setGuestEmail(r.guestEmail ?? "");
    setPartySize(r.partySize);
    setStartLocal(toDatetimeLocalValue(r.startAt));
    setDurationMinutes(r.durationMinutes);
    setTableId(r.tableId);
    setSource(r.source);
    setNotes(r.notes ?? "");
    setFormError("");
    setFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    const parsed = new Date(startLocal);
    if (Number.isNaN(parsed.getTime())) {
      setFormError("Please select a valid date and time");
      return;
    }
    setBusy(true);
    try {
      if (editing) {
        const updated = await reservationsApi.update(editing.id, {
          guestName: guestName.trim(),
          guestPhone: guestPhone.trim(),
          guestEmail: guestEmail.trim() || undefined,
          partySize,
          startAt: parsed.toISOString(),
          durationMinutes,
          tableId: tableId || undefined,
          notes: notes.trim() || undefined,
        });
        setSelected(updated);
      } else {
        const created = await reservationsApi.create({
          guestName: guestName.trim(),
          guestPhone: guestPhone.trim(),
          guestEmail: guestEmail.trim() || undefined,
          partySize,
          startAt: parsed.toISOString(),
          durationMinutes,
          tableId: tableId || undefined,
          source,
          notes: notes.trim() || undefined,
          confirmImmediately,
        });
        setSelected(created);
      }
      setFormOpen(false);
      await Promise.all([load(), reloadLive()]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Could not save reservation");
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError("");
    try {
      await fn();
      await Promise.all([load(), reloadLive()]);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusy(false);
    }
  };

  if (!live) {
    return (
      <div className="card p-6 text-sm text-ink-600">
        Reservations are connected to the live restaurant backend. Switch to live mode to manage reservations.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-ink-900">
            Reservations
          </h1>
          <p className="mt-0.5 text-xs text-ink-500">
            Manage upcoming bookings, table allocations, arrivals and cancellations
            {summary?.timezone ? ` · ${summary.timezone}` : ""}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="btn-outline h-9 px-3 text-xs"
            onClick={() => void load()}
            disabled={loading}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} strokeWidth={1.75} />
            Refresh
          </button>
          <button
            type="button"
            className="btn-primary h-9 px-3.5 text-xs"
            onClick={openCreate}
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
            New reservation
          </button>
        </div>
      </div>

      {/* Summary KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <SummaryCard label="Total for day" value={summary?.total ?? 0} />
        <SummaryCard label="Upcoming" value={summary?.upcoming ?? 0} tone="brand" />
        <SummaryCard label="Expected soon" value={summary?.expectedSoon ?? 0} tone="amber" />
        <SummaryCard label="Seated" value={summary?.arrived ?? 0} tone="emerald" />
        <SummaryCard label="Completed" value={summary?.completed ?? 0} />
        <SummaryCard
          label="Cancelled / No-show"
          value={`${summary?.cancelled ?? 0} / ${summary?.noShow ?? 0}`}
          tone="rose"
        />
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["TODAY", "TOMORROW", "NEXT7", "CUSTOM"] as DatePreset[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPreset(p)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                preset === p
                  ? "border-brand-600 bg-brand-600 text-white"
                  : "border-line bg-white text-ink-600 hover:bg-surface"
              }`}
            >
              {p === "TODAY" ? "Today" : p === "TOMORROW" ? "Tomorrow" : p === "NEXT7" ? "Next 7 days" : "Custom"}
            </button>
          ))}
          {preset === "CUSTOM" && (
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              aria-label="Custom reservation date"
              className="input h-8 w-auto text-xs"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="input h-8 w-auto text-xs"
          >
            {(Object.keys(STATUS_LABELS) as StatusFilter[]).map((k) => (
              <option key={k} value={k}>
                {STATUS_LABELS[k]}
              </option>
            ))}
          </select>

          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault();
              void load();
            }}
          >
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guest or phone..."
              aria-label="Search reservations"
              className="input h-8 w-52 pl-8 pr-7 text-xs"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch("");
                  setTimeout(() => void load(), 0);
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </form>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {error}
        </div>
      )}

      {actionError && (
        <div role="alert" className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          <span>{actionError}</span>
          <button type="button" className="underline" onClick={() => setActionError("")}>
            Dismiss
          </button>
        </div>
      )}

      {/* Main split layout: Directory + Detail panel */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="card overflow-hidden">
          {loading && items.length === 0 ? (
            <div className="p-10 text-center text-xs text-ink-500">Loading reservations…</div>
          ) : items.length === 0 ? (
            <div className="p-12 text-center">
              <CalendarClock className="mx-auto h-8 w-8 text-ink-300" strokeWidth={1.5} />
              <p className="mt-2 text-sm font-medium text-ink-700">No reservations found</p>
              <p className="mt-1 text-xs text-ink-500">
                Try another date or create a new reservation.
              </p>
              <button type="button" className="btn-primary mt-4 h-9 text-xs" onClick={openCreate}>
                <Plus className="h-3.5 w-3.5" /> New reservation
              </button>
            </div>
          ) : (
            <>
              {/* Mobile stacked card list */}
              <div className="divide-y divide-line md:hidden">
                {items.map((r) => {
                  const isSelected = selected?.id === r.id;
                  const start = new Date(r.startAt);
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setSelected(r);
                        setActionError("");
                      }}
                      className={`block w-full px-4 py-3 text-left transition-colors ${
                        isSelected ? "bg-brand-50/60" : "bg-white hover:bg-surface/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-ink-900">{r.guestName}</div>
                          <div className="text-[11px] text-ink-500">{r.guestPhone}</div>
                        </div>
                        <span
                          className={`shrink-0 inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE[r.status]}`}
                        >
                          {STATUS_LABELS[r.status]}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-600 tabular-nums">
                        <span className="font-semibold text-ink-900">
                          {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                        <span>{start.toLocaleDateString([], { month: "short", day: "numeric" })} · {r.durationMinutes}m</span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3 w-3 text-ink-400" strokeWidth={1.75} />
                          {r.partySize}
                        </span>
                        <span>
                          T{String(r.tableNumber).padStart(2, "0")} · {r.tableSection ?? "Unassigned"}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Tablet/Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-line bg-surface/60 text-[11px] font-medium text-ink-500">
                    <tr>
                      <th className="px-4 py-2.5">Time</th>
                      <th className="px-4 py-2.5">Guest</th>
                      <th className="px-4 py-2.5">Party</th>
                      <th className="px-4 py-2.5">Table</th>
                      <th className="px-4 py-2.5">Source</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {items.map((r) => {
                      const isSelected = selected?.id === r.id;
                      const start = new Date(r.startAt);
                      return (
                        <tr
                          key={r.id}
                          onClick={() => {
                            setSelected(r);
                            setActionError("");
                          }}
                          className={`cursor-pointer transition-colors ${
                            isSelected ? "bg-brand-50/60" : "bg-white hover:bg-surface/60"
                          }`}
                        >
                          <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                            <div className="font-semibold text-ink-900">
                              {start.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </div>
                            <div className="text-[11px] text-ink-500">
                              {start.toLocaleDateString([], { month: "short", day: "numeric" })} · {r.durationMinutes}m
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium text-ink-900">{r.guestName}</div>
                            <div className="text-[11px] text-ink-500">{r.guestPhone}</div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                            <span className="inline-flex items-center gap-1 text-ink-700">
                              <Users className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} />
                              {r.partySize}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span className="font-medium text-ink-900 tabular-nums">
                              T{String(r.tableNumber).padStart(2, "0")}
                            </span>
                            <span className="ml-1.5 text-[11px] text-ink-500">
                              {r.tableSection ?? "Unassigned"}
                            </span>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-ink-500">
                            {r.source}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3">
                            <span
                              className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE[r.status]}`}
                            >
                              {STATUS_LABELS[r.status]}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        {/* Detail Drawer */}
        <aside className="card p-4">
          {!selected ? (
            <div className="py-10 text-center text-xs text-ink-500">
              Select a reservation to inspect details and run lifecycle actions.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-ink-900">{selected.guestName}</h2>
                  <span
                    className={`mt-1 inline-flex rounded-md border px-2 py-0.5 text-[11px] font-medium ${STATUS_BADGE[selected.status]}`}
                  >
                    {STATUS_LABELS[selected.status]}
                  </span>
                </div>
                {["HELD", "CONFIRMED"].includes(selected.status) && (
                  <button
                    type="button"
                    className="btn-outline h-8 px-2.5 text-xs"
                    onClick={() => openEdit(selected)}
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                )}
              </div>

              <div className="space-y-2 rounded-lg border border-line bg-surface/50 p-3 text-xs">
                <div className="flex items-center gap-2 text-ink-700">
                  <Clock className="h-3.5 w-3.5 text-ink-400" />
                  <span className="tabular-nums">
                    {new Date(selected.startAt).toLocaleString([], {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}{" "}
                    ({selected.durationMinutes} min)
                  </span>
                </div>
                <div className="flex items-center gap-2 text-ink-700">
                  <Users className="h-3.5 w-3.5 text-ink-400" />
                  <span>
                    {selected.partySize} guests · Table{" "}
                    <strong className="tabular-nums">
                      T{String(selected.tableNumber).padStart(2, "0")}
                    </strong>{" "}
                    ({selected.tableSection ?? "Unassigned"})
                  </span>
                </div>
                <div className="flex items-center gap-2 text-ink-700">
                  <Phone className="h-3.5 w-3.5 text-ink-400" />
                  <span>{selected.guestPhone}</span>
                </div>
                {selected.guestEmail && (
                  <div className="flex items-center gap-2 text-ink-700">
                    <Mail className="h-3.5 w-3.5 text-ink-400" />
                    <span className="truncate">{selected.guestEmail}</span>
                  </div>
                )}
              </div>

              {selected.notes && (
                <div className="rounded-lg border border-line bg-white p-3 text-xs text-ink-700">
                  <div className="mb-1 text-[11px] font-medium text-ink-500">Notes</div>
                  {selected.notes}
                </div>
              )}

              {selected.cancellationReason && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                  <div className="mb-1 text-[11px] font-medium">Cancellation reason</div>
                  {selected.cancellationReason}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                {selected.status === "HELD" && (
                  <button
                    type="button"
                    disabled={busy}
                    className="btn-primary justify-center text-xs"
                    onClick={() => void runAction(() => reservationsApi.confirm(selected.id))}
                  >
                    <Check className="h-3.5 w-3.5" /> Confirm reservation
                  </button>
                )}
                {selected.status === "CONFIRMED" && (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      className="btn-primary justify-center text-xs"
                      onClick={() => void runAction(() => reservationsApi.seat(selected.id))}
                    >
                      <Armchair className="h-3.5 w-3.5" /> Mark arrived & seat guests
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="btn-outline justify-center text-xs"
                      onClick={() => void runAction(() => reservationsApi.noShow(selected.id))}
                    >
                      <Ban className="h-3.5 w-3.5" /> Mark no-show
                    </button>
                  </>
                )}
                {selected.status === "ARRIVED" && (
                  <>
                    <button
                      type="button"
                      className="btn-outline justify-center text-xs"
                      onClick={() => nav(`/owner/floor?table=${encodeURIComponent(selected.tableId)}`)}
                    >
                      View table on Floor →
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      className="btn-primary justify-center text-xs"
                      onClick={() => void runAction(() => reservationsApi.complete(selected.id))}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark completed
                    </button>
                  </>
                )}
                {["HELD", "CONFIRMED"].includes(selected.status) && (
                  <button
                    type="button"
                    disabled={busy}
                    className="btn-outline justify-center border-rose-200 text-xs text-rose-700 hover:bg-rose-50"
                    onClick={() => {
                      setCancelReason("");
                      setCancelOpen(true);
                    }}
                  >
                    <X className="h-3.5 w-3.5" /> Cancel reservation
                  </button>
                )}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? "Edit reservation" : "New reservation"}
      >
        <form className="space-y-3" onSubmit={(e) => void handleSave(e)}>
          {formError && (
            <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {formError}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">Guest name</label>
              <input
                className="input mt-1 text-xs"
                required
                maxLength={120}
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Priya Sharma"
              />
            </div>
            <div>
              <label className="field-label">Phone (E.164)</label>
              <input
                className="input mt-1 text-xs"
                required
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+919876543210"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">Email (optional)</label>
              <input
                type="email"
                className="input mt-1 text-xs"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="guest@example.com"
              />
            </div>
            <div>
              <label className="field-label">Party size</label>
              <input
                type="number"
                min={1}
                max={50}
                required
                className="input mt-1 text-xs tabular-nums"
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">Date & arrival time</label>
              <input
                type="datetime-local"
                required
                className="input mt-1 text-xs"
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
              />
            </div>
            <div>
              <label className="field-label">Duration (minutes)</label>
              <select
                className="input mt-1 text-xs"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
              >
                <option value={60}>60 min</option>
                <option value={90}>90 min</option>
                <option value={120}>120 min</option>
                <option value={180}>180 min</option>
              </select>
            </div>
          </div>

          <div>
            <label className="field-label">
              Table allocation{" "}
              <span className="font-normal text-ink-400">
                ({checkingAvail ? "Checking availability…" : `${availableTables.length} available`})
              </span>
            </label>
            <select
              className="input mt-1 text-xs"
              value={tableId}
              onChange={(e) => setTableId(e.target.value)}
            >
              {!editing && <option value="">Auto-assign best available table</option>}
              {availableTables.map((t) => (
                <option key={t.tableId} value={t.tableId}>
                  T{String(t.tableNumber).padStart(2, "0")} · {t.capacity} seats ({t.section ?? "Unassigned"})
                </option>
              ))}
              {editing && !availableTables.some((t) => t.tableId === editing.tableId) && (
                <option value={editing.tableId}>
                  T{String(editing.tableNumber).padStart(2, "0")} (current)
                </option>
              )}
            </select>
          </div>

          {!editing && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="field-label">Source</label>
                <select
                  className="input mt-1 text-xs"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                >
                  <option value="PHONE">Phone</option>
                  <option value="STAFF">Staff / In-person</option>
                  <option value="WALK_IN">Walk-in</option>
                  <option value="ONLINE">Online</option>
                </select>
              </div>
              <label className="mt-6 flex items-center gap-2 text-xs text-ink-700">
                <input
                  type="checkbox"
                  checked={confirmImmediately}
                  onChange={(e) => setConfirmImmediately(e.target.checked)}
                />
                Confirm immediately
              </label>
            </div>
          )}

          <div>
            <label className="field-label">Notes / special requests</label>
            <textarea
              maxLength={500}
              rows={2}
              className="input mt-1 text-xs"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="High chair, dietary notes, window seat..."
            />
          </div>

          <button type="submit" disabled={busy} className="btn-primary w-full justify-center text-xs">
            {busy ? "Saving…" : editing ? "Save changes" : "Create reservation"}
          </button>
        </form>
      </Modal>

      {/* Cancel modal */}
      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancel reservation"
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!selected) return;
            void runAction(async () => {
              await reservationsApi.cancel(selected.id, cancelReason.trim());
              setCancelOpen(false);
            });
          }}
        >
          <div>
            <label className="field-label">Reason (required)</label>
            <input
              required
              maxLength={300}
              className="input mt-1.5 text-xs"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Guest requested cancellation"
            />
          </div>
          <button
            type="submit"
            disabled={busy || !cancelReason.trim()}
            className="btn-danger w-full justify-center text-xs"
          >
            Confirm cancellation
          </button>
        </form>
      </Modal>
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number | string;
  tone?: "neutral" | "brand" | "amber" | "emerald" | "rose";
}) {
  const accent =
    tone === "brand"
      ? "text-brand-700"
      : tone === "amber"
        ? "text-amber-700"
        : tone === "emerald"
          ? "text-emerald-700"
          : tone === "rose"
            ? "text-rose-700"
            : "text-ink-900";
  return (
    <div className="card p-3">
      <div className="text-[11px] font-medium text-ink-500">{label}</div>
      <div className={`mt-1 text-xl font-semibold tabular-nums ${accent}`}>{value}</div>
    </div>
  );
}
