import { LiveTableTools } from "@/features/live/LiveTools";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Plus,
  IndianRupee,
  Check,
  UserCheck,
  UserMinus,
  ReceiptText,
  Layers,
  ArrowLeft,
  Search,
  Users,
  Clock,
  X,
  CalendarClock,
  Pencil,
  Ban,
} from "lucide-react";
import { StatusChip, Modal } from "@/components/common/ui";
import {
  TableBlueprint,
  TABLE_BLUEPRINT_STYLE,
} from "@/components/floor/TableBlueprint";
import { useProductStore as useStore, isLive, runLive, reloadLive, useLiveData } from "@/store/useProductStore";
import { api } from "@/api/client";
import {
  rupee,
  minAgo,
  FLOOR_ZONES,
  tableFloor,
} from "@/utils/format";
import type { DiningTable, FloorZone, TableStatus } from "@/types";

type StatusFilter =
  | "ALL"
  | "FREE"
  | "RESERVED"
  | "OCCUPIED"
  | "BROWSING"
  | "PAYMENT_PENDING"
  | "NEEDS_CLEANING";

type FloorFilter = "ALL" | FloorZone;
type LeftTab = "LIST" | "DETAIL";

const FLOOR_SHORT_LABEL: Record<FloorZone, string> = {
  "Main dining area": "Main Dining",
  "First floor": "1st Floor",
  "Second floor": "2nd Floor",
  "Third floor": "3rd Floor",
};

const SHORT_BADGE_LABEL: Record<TableStatus, string> = {
  FREE: "Open",
  RESERVED: "Booked",
  OCCUPIED: "Seated",
  BROWSING: "Browse",
  PAYMENT_PENDING: "Bill",
  NEEDS_CLEANING: "Clean",
  OUT_OF_SERVICE: "Off",
};

const FILTER_PILLS: Array<{ key: StatusFilter; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "FREE", label: "Open" },
  { key: "RESERVED", label: "Booked" },
  { key: "OCCUPIED", label: "Seated" },
  { key: "PAYMENT_PENDING", label: "Bill due" },
  { key: "BROWSING", label: "Browse" },
];

const LEGEND_ITEMS: Array<{ status: TableStatus; label: string }> = [
  { status: "FREE", label: "Available" },
  { status: "RESERVED", label: "Reserved" },
  { status: "OCCUPIED", label: "Seated" },
  { status: "BROWSING", label: "Browsing" },
  { status: "PAYMENT_PENDING", label: "Bill due" },
  { status: "NEEDS_CLEANING", label: "Cleaning" },
];

const SEAT_OPTIONS = [2, 4, 6, 8, 10] as const;

export default function Floor() {
  const s = useStore();
  const nav = useNavigate();
  const [searchParams] = useSearchParams();
  const initialParam = searchParams.get("table");

  const [selectedId, setSelectedId] = useState<string | null>(
    initialParam
  );
  const [leftTab, setLeftTab] = useState<LeftTab>(
    initialParam ? "DETAIL" : "LIST"
  );
  const [search, setSearch] = useState("");
  const [activeFloor, setActiveFloor] = useState<FloorFilter>("ALL");
  const [filter, setFilter] = useState<StatusFilter>("ALL");

  const [seatOpen, setSeatOpen] = useState(false);
  const [seatGuests, setSeatGuests] = useState(2);
  const [seatWaiterId, setSeatWaiterId] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);

  const [partyOpen, setPartyOpen] = useState(false);
  const [partyCount, setPartyCount] = useState(2);

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameFrom, setRenameFrom] = useState("");
  const [renameTo, setRenameTo] = useState("");
  const [renameError, setRenameError] = useState("");

  const [addOpen, setAddOpen] = useState(false);
  const [addFloor, setAddFloor] = useState<FloorZone>(isLive() ? "Unassigned" : "Main dining area");
  const [addCustomSection, setAddCustomSection] = useState("");
  const [addSeats, setAddSeats] = useState<number>(4);
  const [addNumber, setAddNumber] = useState<number>(0);
  const [addError, setAddError] = useState("");

  const selected =
    (selectedId ? s.tableById(selectedId) : undefined) ??
    s.tables[0];

  const tableRunningTotal = (tableId: string) =>
    s
      .ordersForTable(tableId)
      .filter((o) => o.status !== "CANCELLED")
      .reduce(
        (sum, o) =>
          sum + o.items.reduce((itemSum, i) => itemSum + (i.status === "CANCELLED" ? 0 : i.unitPrice * i.qty), 0),
        0
      );

  const tableDisplayAmount = (t: DiningTable) => {
    const running = tableRunningTotal(t.id);
    const tBill = s.billForTable(t.id);
    if (isLive()) return t.sessionId && tBill?.status === "PENDING" ? tBill.dueAmount ?? tBill.total : 0;
    return t.status === "PAYMENT_PENDING" && tBill ? tBill.total : running;
  };

  const isTableOccupied = (t: DiningTable) =>
    isLive() ? !!t.sessionId : t.status === "OCCUPIED" || t.status === "PAYMENT_PENDING";

  const live = isLive();
  const zones = live ? [...new Set(s.tables.map(tableFloor))] : FLOOR_ZONES;
  const floorGroups = useMemo(() => {
    const byFloor = new Map<FloorZone, DiningTable[]>();
    for (const f of zones) byFloor.set(f, []);
    for (const t of s.tables) {
      byFloor.get(tableFloor(t))!.push(t);
    }
    return zones.map((floor) => {
      const tables = byFloor.get(floor) ?? [];
      const occupied = tables.filter(isTableOccupied).length;
      const ready = tables.filter((t) => t.status === "FREE").length;
      const capacity = tables.reduce((sum, t) => sum + t.seats, 0);
      const runningTotal = tables.reduce(
        (sum, t) => sum + (isTableOccupied(t) ? tableDisplayAmount(t) : 0),
        0
      );
      return { floor, tables, occupied, total: tables.length, ready, capacity, runningTotal };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.tables, s.orders, s.bills]);

  const allStats = useMemo(() => {
    const occupied = s.tables.filter(isTableOccupied).length;
    const ready = s.tables.filter((t) => t.status === "FREE").length;
    const runningTotal = s.tables.reduce(
      (sum, t) => sum + (isTableOccupied(t) ? tableDisplayAmount(t) : 0),
      0
    );
    return { occupied, total: s.tables.length, ready, runningTotal };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.tables, s.orders, s.bills]);

  const floorScopedTables =
    activeFloor === "ALL"
      ? s.tables
      : s.tables.filter((t) => tableFloor(t) === activeFloor);

  const counts: Record<StatusFilter, number> = {
    ALL: floorScopedTables.length,
    FREE: floorScopedTables.filter((t) => t.status === "FREE").length,
    RESERVED: floorScopedTables.filter((t) => t.status === "RESERVED").length,
    OCCUPIED: floorScopedTables.filter((t) => t.status === "OCCUPIED").length,
    BROWSING: floorScopedTables.filter((t) => t.status === "BROWSING").length,
    PAYMENT_PENDING: floorScopedTables.filter(
      (t) => t.status === "PAYMENT_PENDING"
    ).length,
    NEEDS_CLEANING: floorScopedTables.filter(
      (t) => t.status === "NEEDS_CLEANING"
    ).length,
  };

  const query = search.trim().toLowerCase();
  const matchesFilter = (t: DiningTable) => {
    if (filter !== "ALL" && t.status !== (filter as TableStatus)) return false;
    if (query) {
      const waiter = t.waiterId ? s.waiterName(t.waiterId) : "";
      const hay = `${t.label ?? t.id} ${tableFloor(t)} ${waiter} ${TABLE_BLUEPRINT_STYLE[t.status].label
        }`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  };

  const visibleTables = floorScopedTables.filter(matchesFilter);

  const visibleGroups =
    activeFloor === "ALL"
      ? floorGroups
        .map((g) => ({ ...g, visible: g.tables.filter(matchesFilter) }))
        .filter((g) => (filter === "ALL" && !query) || g.visible.length > 0)
      : floorGroups
        .filter((g) => g.floor === activeFloor)
        .map((g) => ({ ...g, visible: g.tables.filter(matchesFilter) }));

  const orders = selected ? s.ordersForTable(selected.id) : [];
  const lineItems = orders
    .filter((o) => o.status !== "CANCELLED")
    .flatMap((o) => o.items.filter(i => i.status !== "CANCELLED").map((i) => ({ ...i, orderId: o.id })));
  const total = lineItems.reduce((sum, i) => sum + i.unitPrice * i.qty, 0);
  const bill = selected ? s.billForTable(selected.id) : undefined;
  const selectedLabel = selected ? selected.label ?? selected.id : "";
  const selectedFloor = selected ? tableFloor(selected) : live ? "Unassigned" : "Main dining area";
  const nextTableCode = `T${String(s.tables.length + 1).padStart(2, "0")}`;

  const selectTable = (id: string) => {
    setSelectedId(id);
    setLeftTab("DETAIL");
  };

  const openAddModal = () => {
    setAddFloor(activeFloor === "ALL" ? (live ? "Unassigned" : "Main dining area") : activeFloor);
    setAddCustomSection("");
    setAddSeats(4);
    const maxNum = live
      ? Math.max(0, ...useLiveData.getState().tables.map((t) => t.number ?? 0))
      : s.tables.length;
    setAddNumber(maxNum + 1);
    setAddError("");
    setAddOpen(true);
  };

  const handleAddTable = async () => {
    const targetSection = addCustomSection.trim() || addFloor;
    setAddError("");
    if (live) {
      try {
        await api.createTable({
          number: addNumber > 0 ? addNumber : Math.max(0, ...useLiveData.getState().tables.map((t) => t.number ?? 0)) + 1,
          capacity: addSeats,
          section: targetSection === "Unassigned" ? undefined : targetSection,
        });
        await reloadLive();
      } catch (e) {
        setAddError(e instanceof Error ? e.message : "Could not create table");
        return;
      }
    } else {
      s.addTable(addSeats, targetSection);
    }
    if (activeFloor !== "ALL" && activeFloor !== targetSection) {
      setActiveFloor(targetSection);
    }
    if (filter !== "ALL" && filter !== "FREE") {
      setFilter("ALL");
    }
    setAddOpen(false);
  };

  const handleRenameSection = async () => {
    setRenameError("");
    const next = renameTo.trim();
    if (!next) {
      setRenameError("Enter a new section name");
      return;
    }
    try {
      await api.renameSection(renameFrom, next);
      await reloadLive();
      if (activeFloor === renameFrom) setActiveFloor(next);
      setRenameOpen(false);
    } catch (e) {
      setRenameError(e instanceof Error ? e.message : "Could not rename section");
    }
  };

  const waiterTableCount = (waiterId: string) =>
    s.tables.filter((t) => t.waiterId === waiterId).length;

  return (
      <div className="mx-auto grid min-w-0 max-w-[1440px] grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[312px_minmax(0,1fr)]">
        {/* Left column: Searchable Table List OR Selected Table Order Docket */}
        <aside className="card flex min-w-0 flex-col overflow-hidden lg:sticky lg:top-20 lg:max-h-[calc(100vh-104px)]">
          {/* Panel mode switch */}
          <div className="flex items-center border-b border-line bg-white px-2 pt-2">
            <button
              type="button"
              onClick={() => setLeftTab("LIST")}
              className={`flex-1 border-b-2 pb-2.5 text-xs font-medium transition-colors ${leftTab === "LIST"
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-ink-500 hover:text-ink-900"
                }`}
            >
              Tables ({visibleTables.length})
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("DETAIL")}
              className={`flex-1 border-b-2 pb-2.5 text-xs font-medium transition-colors ${leftTab === "DETAIL"
                  ? "border-brand-600 text-brand-700"
                  : "border-transparent text-ink-500 hover:text-ink-900"
                }`}
            >
              Selected · {selectedLabel || "—"}
            </button>
          </div>

          {leftTab === "LIST" ? (
            <div className="flex min-h-0 flex-1 flex-col">
              {/* Compact filter pills */}
              <div className="flex flex-wrap gap-1.5 border-b border-line p-2.5">
                {FILTER_PILLS.map((opt) => {
                  const active = filter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setFilter(opt.key)}
                      aria-pressed={active}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${active
                          ? "border-brand-600 bg-brand-50 text-brand-700"
                          : "border-line bg-white text-ink-600 hover:bg-surface"
                        }`}
                    >
                      <span>{opt.label}</span>
                      <span
                        className={`rounded px-1 py-0.5 text-[10px] leading-none tabular-nums ${active
                            ? "bg-brand-600 text-white"
                            : "bg-surface text-ink-500"
                          }`}
                      >
                        {counts[opt.key]}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Search bar */}
              <div className="border-b border-line p-2.5">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search table, floor, or waiter..."
                    aria-label="Search tables"
                    className="input h-8 w-full pl-8 pr-7 text-xs"
                  />
                  {search && (
                    <button
                      type="button"
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-400 hover:bg-surface hover:text-ink-700"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable table rows */}
              <div className="flex-1 divide-y divide-line overflow-y-auto">
                {visibleTables.length === 0 ? (
                  <div className="px-4 py-10 text-center text-xs text-ink-500">
                    No matching tables.{" "}
                    <button
                      type="button"
                      className="font-medium text-brand-700 hover:underline"
                      onClick={() => {
                        setFilter("ALL");
                        setSearch("");
                      }}
                    >
                      Reset
                    </button>
                  </div>
                ) : (
                  visibleTables.map((t) => {
                    const style = TABLE_BLUEPRINT_STYLE[t.status];
                    const isSelected = selected?.id === t.id;
                    const amount = tableDisplayAmount(t);
                    const occupied = isTableOccupied(t);
                    const waiter = t.waiterId ? s.waiterName(t.waiterId) : null;

                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => selectTable(t.id)}
                        className={`flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors ${isSelected
                            ? "bg-brand-50/70"
                            : "bg-white hover:bg-surface/80"
                          }`}
                      >
                        {/* Left tinted time/status block (mirrors reference) */}
                        <span
                          className="flex h-11 w-[52px] shrink-0 flex-col items-center justify-center rounded-lg text-[10px] font-semibold leading-tight tabular-nums"
                          style={{
                            backgroundColor: style.badgeBg,
                            color: style.badgeInk,
                          }}
                        >
                          <span>{t.label ?? t.id}</span>
                          <span className="mt-0.5 font-normal opacity-90">
                            {occupied && t.seatedAt
                              ? minAgo(t.seatedAt).replace(" min", "m")
                              : SHORT_BADGE_LABEL[t.status]}
                          </span>
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-medium text-ink-900">
                              {waiter ??
                                (t.status === "FREE"
                                  ? "Available now"
                                  : style.label)}
                            </span>
                            {amount > 0 && occupied && (
                              <span className="shrink-0 text-xs font-semibold text-ink-900 tabular-nums">
                                {rupee(amount)}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-ink-500">
                            <span>{live ? tableFloor(t) : FLOOR_SHORT_LABEL[tableFloor(t)]}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5 tabular-nums">
                              <Users className="h-3 w-3" strokeWidth={1.75} />
                              {t.sessionId && t.guests == null
                                ? `?/${t.seats}`
                                : `${t.guests ?? 0}/${t.seats}`}
                            </span>
                            <span className="ml-auto text-[10px] font-medium" style={{ color: style.badgeInk }}>
                              {style.label}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* Selected table thermal docket & actions */
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
              <button
                type="button"
                onClick={() => setLeftTab("LIST")}
                className="mb-3 inline-flex w-fit items-center gap-1 rounded-md border border-line bg-white px-2 py-1 text-[11px] font-medium text-ink-600 hover:bg-surface hover:text-ink-900"
              >
                <ArrowLeft className="h-3 w-3" strokeWidth={1.75} />
                Back to table list
              </button>

              {selected ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-xl font-semibold leading-none tracking-[-0.02em] text-ink-900 tabular-nums">
                          {selectedLabel}
                        </h2>
                        <span className="rounded border border-line bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-600">
                          {selectedFloor}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs text-ink-500">
                        {statusNote(selected)}
                      </p>
                    </div>
                    <StatusChip status={selected.status} />
                  </div>

                  <div className="mt-3 grid grid-cols-2 divide-x divide-line rounded-lg border border-line bg-surface/60 text-xs">
                    <div className="p-2.5">
                      <div className="text-ink-500">Waiter</div>
                      <div className="mt-0.5 font-medium text-ink-900">
                        {selected.waiterId ? s.waiterName(selected.waiterId) : "—"}
                      </div>
                    </div>
                    <div className="p-2.5">
                      <div className="flex items-center gap-1 text-ink-500">
                        <Clock className="h-3 w-3" /> Elapsed
                      </div>
                      <div className="mt-0.5 font-medium text-ink-900 tabular-nums">
                        {selected.seatedAt ? minAgo(selected.seatedAt) : "—"}
                      </div>
                    </div>
                  </div>

                  {/* Capacity & Party size card */}
                  <div className="mt-3 rounded-lg border border-line bg-white p-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-ink-700">Seating capacity</span>
                      {selected.sessionId && (
                        <button
                          type="button"
                          className="font-medium text-brand-700 hover:underline"
                          onClick={() => {
                            setPartyCount(selected.guests ?? 1);
                            setPartyOpen(true);
                          }}
                        >
                          Update guests
                        </button>
                      )}
                    </div>
                    {selected.sessionId ? (
                      selected.guests != null ? (
                        <div className="mt-1 space-y-1">
                          <div className="flex items-center justify-between tabular-nums">
                            <span className="font-semibold text-ink-900">
                              {selected.guests} / {selected.seats} guests seated
                            </span>
                            <span className="text-ink-500">
                              {Math.round((selected.guests / Math.max(1, selected.seats)) * 100)}%
                            </span>
                          </div>
                          <div className="text-[11px] text-ink-500">
                            {Math.max(0, selected.seats - selected.guests) === 0
                              ? "At full capacity"
                              : `${Math.max(0, selected.seats - selected.guests)} seat${Math.max(0, selected.seats - selected.guests) === 1 ? "" : "s"} available`}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-1 text-[11px] text-ink-500">
                          Guest count not recorded · {selected.seats} seats total
                        </p>
                      )
                    ) : (
                      <p className="mt-1 text-[11px] text-ink-500">
                        {selected.seats} seats available
                      </p>
                    )}
                  </div>

                  {/* Upcoming reservation indicator */}
                  {selected.nextReservationId && (
                    <div className="mt-3 rounded-lg border border-brand-200 bg-brand-50/70 p-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-semibold text-brand-800">
                          <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Upcoming reservation
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-brand-700">
                          {selected.nextReservationStatus ?? "CONFIRMED"}
                        </span>
                      </div>
                      <div className="mt-1 text-[11px] text-brand-900">
                        {selected.nextReservationGuestName ? `${selected.nextReservationGuestName} · ` : ""}
                        {selected.nextReservationPartySize ?? "?"} guests
                        {selected.nextReservationAt
                          ? ` · ${new Date(selected.nextReservationAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                          : ""}
                      </div>
                      <button
                        type="button"
                        onClick={() => nav("/owner/reservations")}
                        className="mt-1.5 text-[11px] font-semibold text-brand-700 hover:underline"
                      >
                        Open reservations →
                      </button>
                    </div>
                  )}

                  {isLive() && <LiveTableTools tableId={selected.id} />}

                  <div className="mt-4">
                    <div className="flex items-center justify-between border-b border-line pb-2">
                      <h3 className="text-xs font-semibold text-ink-900">
                        Running order
                      </h3>
                      <span className="text-[11px] text-ink-500 tabular-nums">
                        {selected.sessionId && selected.guests == null
                          ? `Guest count not recorded`
                          : `${selected.guests ?? 0}/${selected.seats} seats`}
                      </span>
                    </div>

                    {lineItems.length ? (
                      <>
                        <div className="max-h-48 divide-y divide-line/80 overflow-y-auto text-[13px]">
                          {lineItems.map((i) => (
                            <div
                              key={`${i.orderId}-${i.id}`}
                              className="flex items-baseline justify-between gap-2 py-2"
                            >
                              <span className="min-w-0 truncate text-ink-800">
                                <span className="font-medium text-ink-900 tabular-nums">
                                  {i.qty}×
                                </span>{" "}
                                {i.name}
                              </span>
                              <span className="shrink-0 font-medium text-ink-900 tabular-nums">
                                {rupee(i.unitPrice * i.qty)}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-between border-t border-dashed border-ink-300 pt-2 text-sm font-semibold text-ink-900">
                          <span>Current total</span>
                          <span className="tabular-nums">{rupee(total)}</span>
                        </div>
                      </>
                    ) : (
                      <p className="py-4 text-xs text-ink-500">
                        No active order items for this table.
                      </p>
                    )}
                  </div>

                  {bill && (
                    <div
                      className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium tabular-nums ${bill.status === "PAID"
                          ? "border-brand-200 bg-brand-50 text-brand-800"
                          : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                    >
                      {bill.displayId ?? bill.id} ·{" "}
                      {bill.status === "PAID"
                        ? `Paid ${rupee(bill.total)}`
                        : `Due ${rupee(bill.total)}`}
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className="btn-outline whitespace-nowrap px-2.5 text-xs"
                      onClick={() => nav("/owner/orders")}
                    >
                      <ReceiptText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      View orders
                    </button>
                    <button
                      type="button"
                      className="btn-outline whitespace-nowrap px-2.5 text-xs"
                      onClick={() => setAssignOpen(true)}
                    >
                      <UserCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      Assign waiter
                    </button>
                    <button
                      type="button"
                      className="btn-primary col-span-2 justify-center"
                      onClick={() => {
                        if (selected.status === "OCCUPIED")
                          s.requestTableBill(selected.id);
                      }}
                      disabled={selected.status !== "OCCUPIED"}
                    >
                      <IndianRupee className="h-4 w-4" strokeWidth={1.75} />
                      Create bill
                    </button>
                    <button
                      type="button"
                      className={`${["FREE", "BROWSING"].includes(selected.status)
                          ? "btn-dark"
                          : "btn-outline"
                        } col-span-2 justify-center`}
                      onClick={() => setSeatOpen(true)}
                      disabled={!["FREE", "BROWSING"].includes(selected.status)}
                    >
                      Seat guests
                    </button>
                    {selected.status === "NEEDS_CLEANING" && (
                      <button
                        type="button"
                        className="btn-primary col-span-2 justify-center"
                        onClick={() => s.markTableCleaned(selected.id)}
                      >
                        <Check className="h-4 w-4" strokeWidth={1.75} />
                        Mark cleaned
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-outline col-span-2 justify-center text-xs"
                      disabled={selected.status !== "OUT_OF_SERVICE" && ["OCCUPIED", "PAYMENT_PENDING", "NEEDS_CLEANING"].includes(selected.status)}
                      title={["OCCUPIED", "PAYMENT_PENDING", "NEEDS_CLEANING"].includes(selected.status) ? "Close the active session before marking out of service" : undefined}
                      onClick={() => s.toggleOutOfService(selected.id)}
                    >
                      <Ban className="h-3.5 w-3.5" strokeWidth={1.75} />
                      {selected.status === "OUT_OF_SERVICE" ? "Return to service" : "Mark out of service"}
                    </button>
                  </div>
                </>
              ) : (
                <p className="py-6 text-xs text-ink-500">
                  Select a table on the floor map to inspect details.
                </p>
              )}
            </div>
          )}
        </aside>

        {/* Right column: Architectural Visual Floor & Chair Map */}
        <section className="card flex min-w-0 flex-col p-4">
          {/* Top bar: Title + Floor Tabs + Add Table */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line pb-3">
            <div>
              <h1 className="text-[20px] font-semibold leading-none tracking-[-0.02em] text-ink-900">
                Manage tables
              </h1>
              <p className="mt-1 text-xs text-ink-500">
                Filled chairs show seated guests; outlined chairs are open seats.
              </p>
            </div>

            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
              <div
                className="inline-flex min-w-0 max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-line bg-surface p-1"
                role="tablist"
                aria-label={live ? "Select table section" : "Select dining floor"}
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeFloor === "ALL"}
                  onClick={() => setActiveFloor("ALL")}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${activeFloor === "ALL"
                      ? "bg-brand-600 text-white"
                      : "text-ink-600 hover:bg-white hover:text-ink-900"
                    }`}
                >
                  <Layers className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {live ? "All sections" : "All floors"}
                </button>
                {floorGroups.map((g) => {
                  const active = activeFloor === g.floor;
                  return (
                    <button
                      key={g.floor}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActiveFloor(g.floor)}
                      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${active
                          ? "bg-brand-600 text-white"
                          : "text-ink-600 hover:bg-white hover:text-ink-900"
                        }`}
                    >
                      {live ? g.floor : FLOOR_SHORT_LABEL[g.floor]}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn-outline h-9 px-3 text-xs"
                onClick={openAddModal}
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                Add table
              </button>
            </div>
          </div>

          {/* Legend + Live Totals */}
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {LEGEND_ITEMS.map((item) => (
                <span
                  key={item.status}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ink-600"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{
                      backgroundColor: TABLE_BLUEPRINT_STYLE[item.status].chairFill,
                    }}
                  />
                  {item.label}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="text-ink-500">
                {allStats.occupied}/{allStats.total} occupied
              </span>
              <span className="font-semibold text-ink-900">
                Running {rupee(allStats.runningTotal)}
              </span>
            </div>
          </div>

          {/* Blueprint canvas */}
          {visibleTables.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-line bg-surface/50 py-16 text-sm text-ink-500">
              No tables match the current filter.{" "}
              <button
                type="button"
                className="ml-1 font-medium text-brand-700 hover:underline"
                onClick={() => {
                  setFilter("ALL");
                  setSearch("");
                }}
              >
                Show all
              </button>
            </div>
          ) : activeFloor === "ALL" ? (
            /* 2×2 Architectural Blueprint across all 4 floors */
              <div className="grid min-w-0 flex-1 gap-3 xl:grid-cols-2">
                {visibleGroups.map((group) => (
                  <div
                    key={group.floor}
                    className="flex flex-col rounded-xl border border-line bg-surface/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
                      <button
                        type="button"
                        onClick={() => setActiveFloor(group.floor)}
                        className="flex items-center gap-2 text-left transition-colors hover:text-brand-700"
                        title={`Zoom into ${group.floor}`}
                      >
                        <h2 className="text-[13px] font-semibold text-ink-900">
                          {group.floor}
                        </h2>
                        <span className="rounded border border-line bg-white px-1.5 py-0.5 text-[10px] font-medium text-ink-600 tabular-nums">
                          {group.occupied}/{group.total}
                        </span>
                      </button>

                      <div className="flex items-center gap-2 text-[11px] tabular-nums">
                        <span className="text-ink-500">{group.capacity} seats</span>
                        <span className="text-ink-500">· {group.ready} open</span>
                        <span className="font-semibold text-ink-900">
                          {rupee(group.runningTotal)}
                        </span>
                        {live && group.floor !== "Unassigned" && (
                          <button
                            type="button"
                            aria-label={`Rename section ${group.floor}`}
                            onClick={() => {
                              setRenameFrom(group.floor);
                              setRenameTo(group.floor);
                              setRenameError("");
                              setRenameOpen(true);
                            }}
                            className="rounded p-1 text-ink-400 hover:bg-white hover:text-ink-700"
                          >
                            <Pencil className="h-3 w-3" strokeWidth={1.75} />
                          </button>
                        )}
                      </div>
                    </div>

                    {group.visible.length === 0 ? (
                      <p className="py-6 text-center text-xs text-ink-500">
                        No tables assigned yet.
                      </p>
                    ) : (
                      <div className="mt-2.5 flex flex-1 flex-wrap items-center justify-center gap-x-3 gap-y-3 py-1">
                        {group.visible.map((t) => (
                          <TableBlueprint
                            key={t.id}
                            table={t}
                            selected={selected?.id === t.id}
                            runningTotal={tableDisplayAmount(t)}
                            compact
                            onClick={() => selectTable(t.id)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              ) : (
              /* Spacious Single-Floor Architectural Blueprint (mirrors reference closely) */
              <div className="flex flex-1 flex-col rounded-xl border border-line bg-surface/40 p-5">
                {visibleGroups.map((group) => (
                  <div key={group.floor} className="flex flex-1 flex-col">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveFloor("ALL")}
                          className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-surface"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {live ? "All sections" : "All floors"}
                        </button>
                        <h2 className="text-[15px] font-semibold text-ink-900">
                          {group.floor}
                        </h2>
                        <span className="rounded border border-line bg-white px-2 py-0.5 text-[11px] font-medium text-ink-600 tabular-nums">
                          {group.occupied}/{group.total} occupied
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs tabular-nums">
                        <span className="text-ink-500">{group.ready} available</span>
                        <span className="font-semibold text-ink-900">
                          {rupee(group.runningTotal)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-1 flex-wrap items-center justify-center gap-x-8 gap-y-10 py-4">
                      {group.visible.map((t) => (
                        <TableBlueprint
                          key={t.id}
                          table={t}
                          selected={selected?.id === t.id}
                          runningTotal={tableDisplayAmount(t)}
                          compact={false}
                          onClick={() => selectTable(t.id)}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
        )}
            </section>

      {/* Add table modal */}
          <Modal
            open={addOpen}
            onClose={() => setAddOpen(false)}
            title="Add table"
          >
            <div className="space-y-4">
              {addError && (
                <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {addError}
                </div>
              )}

              <div>
                <label className="field-label">Table number</label>
                <input
                  type="number"
                  min={1}
                  value={addNumber || ""}
                  onChange={(e) => setAddNumber(Number(e.target.value))}
                  className="input mt-1.5 tabular-nums"
                  placeholder="e.g. 11"
                />
              </div>

              <div>
                <label className="field-label">{live ? "Section" : "Floor"}</label>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {(live ? [...new Set([...zones, "Unassigned"])] : FLOOR_ZONES).map((zone) => {
                    const active = !addCustomSection.trim() && addFloor === zone;
                    return (
                      <button
                        key={zone}
                        type="button"
                        onClick={() => {
                          setAddFloor(zone);
                          setAddCustomSection("");
                        }}
                        aria-pressed={active}
                        className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors ${active
                            ? "border-brand-600 bg-brand-50 text-brand-700"
                            : "border-line bg-white text-ink-700 hover:border-ink-300 hover:bg-surface"
                          }`}
                      >
                        {zone}
                      </button>
                    );
                  })}
                </div>
                {live && (
                  <input
                    type="text"
                    maxLength={40}
                    value={addCustomSection}
                    onChange={(e) => setAddCustomSection(e.target.value)}
                    placeholder="Or create a new section name..."
                    aria-label="New section name"
                    className="input mt-2 text-xs"
                  />
                )}
              </div>

              <div>
                <label className="field-label">Seats</label>
                <div className="mt-1.5 grid grid-cols-5 gap-2">
                  {SEAT_OPTIONS.map((count) => {
                    const active = addSeats === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => setAddSeats(count)}
                        aria-pressed={active}
                        className={`rounded-lg border py-2.5 text-center text-sm font-medium tabular-nums transition-colors ${active
                            ? "border-brand-600 bg-brand-600 text-white"
                            : "border-line bg-white text-ink-800 hover:border-ink-300 hover:bg-surface"
                          }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-line bg-surface/60 px-3 py-2 text-xs text-ink-600">
                <span>New table preview</span>
                <span className="font-medium text-ink-900 tabular-nums">
                  {addNumber > 0 ? `T${String(addNumber).padStart(2, "0")}` : nextTableCode} · {addCustomSection.trim() || addFloor} · {addSeats} seats
                </span>
              </div>

              <button
                type="button"
                className="btn-primary w-full justify-center"
                onClick={() => void handleAddTable()}
              >
                <Plus className="h-4 w-4" strokeWidth={1.75} />
                Create table {addNumber > 0 ? `T${String(addNumber).padStart(2, "0")}` : nextTableCode}
              </button>
            </div>
          </Modal>

          {/* Rename section modal */}
          <Modal
            open={renameOpen}
            onClose={() => setRenameOpen(false)}
            title={`Rename section "${renameFrom}"`}
          >
            <div className="space-y-4">
              {renameError && (
                <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {renameError}
                </div>
              )}
              <div>
                <label className="field-label">New section name</label>
                <input
                  type="text"
                  maxLength={40}
                  value={renameTo}
                  onChange={(e) => setRenameTo(e.target.value)}
                  className="input mt-1.5"
                />
              </div>
              <button
                type="button"
                className="btn-primary w-full justify-center"
                onClick={() => void handleRenameSection()}
              >
                Save section name
              </button>
            </div>
          </Modal>

          {/* Update party size modal */}
          <Modal
            open={partyOpen}
            onClose={() => setPartyOpen(false)}
            title={`Update guest count for ${selectedLabel}`}
          >
            <label className="field-label">Seated guests (max {selected?.seats ?? 4})</label>
            <input
              type="number"
              min={1}
              max={selected?.seats ?? 4}
              value={partyCount}
              onChange={(e) => setPartyCount(Number(e.target.value))}
              className="input mt-1.5 tabular-nums"
            />
            <button
              type="button"
              className="btn-primary mt-5 w-full justify-center"
              disabled={!selected || partyCount < 1 || partyCount > (selected?.seats ?? 4)}
              onClick={() => {
                if (selected) s.setGuestCount(selected.id, partyCount);
                setPartyOpen(false);
              }}
            >
              Save guest count
            </button>
          </Modal>

          {/* Seat modal */}
          <Modal
            open={seatOpen}
            onClose={() => setSeatOpen(false)}
            title={`Seat guests at ${selectedLabel}`}
          >
            <label className="field-label">Number of guests</label>
            <input
              type="number"
              min={1}
              max={selected?.seats ?? 4}
              value={seatGuests}
              onChange={(e) => setSeatGuests(Number(e.target.value))}
              className="input mt-1.5"
            />
            <label className="mt-4 block field-label">Assign waiter</label>
            <select
              className="input mt-1.5"
              onChange={(e) => setSeatWaiterId(e.target.value || null)}
              defaultValue={selected?.waiterId ?? ""}
            >
              <option value="">Unassigned</option>
              {s
                .activeStaff()
                .filter((u) => u.role === "waiter")
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
            </select>
            <button
              type="button"
              className="btn-primary mt-5 w-full"
              onClick={() => {
                if (selected)
                  s.seatGuests(
                    selected.id,
                    seatGuests,
                    seatWaiterId ?? selected.waiterId
                  );
                setSeatOpen(false);
              }}
            >
              Confirm and seat
            </button>
          </Modal>

          {/* Assign waiter modal */}
          <Modal
            open={assignOpen}
            onClose={() => setAssignOpen(false)}
            title={`Assign waiter to ${selectedLabel}`}
          >
            <div className="flex flex-col gap-2">
              {s
                .activeStaff()
                .filter((u) => u.role === "waiter")
                .map((u) => {
                  const count = waiterTableCount(u.id);
                  const isCurrent = selected?.waiterId === u.id;
                  return (
                    <button
                      key={u.id}
                      type="button"
                      className={`btn-outline justify-between ${isCurrent ? "border-brand-600 bg-brand-50 text-brand-700" : ""}`}
                      onClick={() => {
                        if (selected) s.assignWaiter(selected.id, u.id);
                        setAssignOpen(false);
                      }}
                    >
                      <span className="inline-flex items-center gap-2">
                        <UserCheck className="h-4 w-4" strokeWidth={1.75} />
                        {u.name}
                      </span>
                      <span className="text-[11px] font-normal text-ink-500 tabular-nums">
                        {count} {count === 1 ? "table" : "tables"}
                      </span>
                    </button>
                  );
                })}
              {selected?.waiterId && (
                <button
                  type="button"
                  className="btn-outline mt-2 justify-start border-rose-200 text-rose-700 hover:bg-rose-50"
                  onClick={() => {
                    if (selected) s.assignWaiter(selected.id, null);
                    setAssignOpen(false);
                  }}
                >
                  <UserMinus className="h-4 w-4" strokeWidth={1.75} />
                  Unassign waiter (keep session active)
                </button>
              )}
            </div>
          </Modal>
      </div>
      );
}

      function statusNote(t: DiningTable): string {
  const map: Record<TableStatus, string> = {
        OCCUPIED: "Guests have active orders and are being served.",
      FREE: "Table is clean and ready for seating.",
      BROWSING: "Guests scanned the QR code and are browsing.",
      PAYMENT_PENDING: "Bill requested and awaiting settlement.",
      NEEDS_CLEANING: "Payment settled. Clear and reset the table.",
      RESERVED: "Held for an upcoming reservation.",
      OUT_OF_SERVICE: "Temporarily unavailable for seating.",
  };
      return map[t.status];
}
