import { staffLifecycle } from "@/utils/dashboardPresentation";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/api/client";
import { LiveInviteTools, PrivateDocumentButton } from "@/features/live/LiveTools";
import { RESTAURANT } from "@/data/seed";
import {
  UserPlus,
  FileText,
  Ban,
  Play,
  Wallet,
  Search,
  X,
  Phone,
  Mail,
  Clock4,
  ArrowUpRight,
  Users,
  Grid3X3,
} from "lucide-react";
import { PageHeader, Modal, EmptyState } from "@/components/common/ui";
import { useProductStore as useStore, isLive, tableDisplay } from "@/store/useProductStore";
import { FLOOR_ZONES, STATUS_DOT, STATUS_LABEL, rupee, tableFloor, timeAgo } from "@/utils/format";
import type { DiningTable, FloorZone, StaffRole, User } from "@/types";

type TabKey = "roster" | "pending" | "invitations" | "coverage";
type RoleFilter = "ALL" | "manager" | "waiter" | "cashier";
type ShiftFilter = "ALL" | "DINNER" | "LUNCH";

const ROLE_FILTERS: Array<{ key: RoleFilter; label: string }> = [
  { key: "ALL", label: "All" },
  { key: "manager", label: "Manager" },
  { key: "waiter", label: "Waiter" },
  { key: "cashier", label: "Cashier" },
];

const SHIFT_FILTERS: Array<{ key: ShiftFilter; label: string }> = [
  { key: "ALL", label: "All shifts" },
  { key: "DINNER", label: "Dinner" },
  { key: "LUNCH", label: "Lunch" },
];

const FLOOR_SHORT: Record<FloorZone, string> = {
  "Main dining area": "Main",
  "First floor": "1st Fl",
  "Second floor": "2nd Fl",
  "Third floor": "3rd Fl",
};

const ROLE_BADGE_CLASS: Record<StaffRole, string> = {
  owner: "chip-blue",
  manager: "chip-blue",
  waiter: "chip-neutral",
  cashier: "chip-amber",
  kitchen: "chip-green",
};

function roleLabel(role: StaffRole) {
  if (role === "owner") return "Owner";
  if (role === "manager") return "Manager";
  if (role === "cashier") return "Cashier";
  if (role === "kitchen") return "Kitchen";
  return "Waiter";
}

function shiftLabel(shift?: User["shift"]) {
  if (shift === "DINNER") return "Dinner";
  if (shift === "LUNCH") return "Lunch";
  return "Unscheduled";
}

function statusChip(status: User["status"]) {
  if (status === "ACTIVE") return { label: "Active", cls: "chip-green" };
  if (status === "PENDING") return { label: "Pending", cls: "chip-amber" };
  if (status === "SUSPENDED") return { label: "Suspended", cls: "chip-red" };
  if (status === "REJECTED") return { label: "Rejected", cls: "chip-neutral" };
  return { label: "Invited", cls: "chip-blue" };
}

function tableCode(t: DiningTable) {
  return t.label ?? (isLive() ? tableDisplay(t.id) : t.id);
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((p) => p[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Team() {
  const s = useStore();
  const currentUserRole = useAuth((st) => st.user?.role);

  const [tab, setTab] = useState<TabKey>("roster");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [shiftFilter, setShiftFilter] = useState<ShiftFilter>("ALL");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);

  const active = s.activeStaff();
  const live = isLive();
  const { invited } = staffLifecycle(s.users);
  const pending = s.pendingApplications();

  // Include suspended staff in demo/live roster so reactivate controls remain reachable
  const roster = useMemo(
    () =>
      s.users.filter(
        (u) => u.role !== "owner" && (u.status === "ACTIVE" || u.status === "SUSPENDED")
      ),
    [s.users]
  );

  const suspendedCount = roster.filter((u) => u.status === "SUSPENDED").length;
  const dinnerCount = active.filter((u) => u.shift === "DINNER").length;
  const lunchCount = active.filter((u) => u.shift === "LUNCH").length;
  const unscheduledCount = active.filter((u) => !u.shift).length;

  const assignedTables = useMemo(
    () => s.tables.filter((t) => Boolean(t.waiterId)),
    [s.tables]
  );

  const tableStatsById = useMemo(() => {
    const map = new Map<string, { runningTotal: number; activeOrders: number }>();
    for (const t of s.tables) {
      const orders = s.ordersForTable(t.id).filter((o) => o.status !== "CANCELLED");
      const orderSum = orders.reduce(
        (sum, o) => sum + o.items.reduce((isum, i) => isum + i.unitPrice * i.qty, 0),
        0
      );
      const bill = s.billForTable(t.id);
      const runningTotal =
        t.status === "PAYMENT_PENDING" && bill
          ? bill.total
          : t.status === "OCCUPIED" || t.status === "PAYMENT_PENDING"
            ? orderSum
            : 0;
      const activeOrders = orders.filter((o) => o.status !== "SERVED").length;
      map.set(t.id, { runningTotal, activeOrders });
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.tables, s.orders, s.bills]);

  const tablesByWaiter = useMemo(() => {
    const map = new Map<string, DiningTable[]>();
    for (const t of s.tables) {
      if (!t.waiterId) continue;
      const list = map.get(t.waiterId);
      if (list) list.push(t);
      else map.set(t.waiterId, [t]);
    }
    return map;
  }, [s.tables]);

  const query = search.trim().toLowerCase();
  const matchesFilters = (u: User) => {
    if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
    if (shiftFilter !== "ALL" && u.shift !== shiftFilter) return false;
    if (query) {
      const hay = `${u.name} ${u.phone} ${u.email ?? ""}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  };

  const filteredRoster = useMemo(
    () => roster.filter(matchesFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roster, roleFilter, shiftFilter, query]
  );

  const filteredPending = useMemo(
    () => pending.filter(matchesFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pending, roleFilter, shiftFilter, query]
  );

  const hasFilters = roleFilter !== "ALL" || shiftFilter !== "ALL" || query.length > 0;
  const resetFilters = () => {
    setSearch("");
    setRoleFilter("ALL");
    setShiftFilter("ALL");
  };

  // Resolve active inspector selection gracefully across tabs
  const selectedUser: User | null = useMemo(() => {
    if (tab === "invitations") return null;
    if (selectedId) {
      const found = s.users.find((u) => u.id === selectedId);
      if (found) return found;
    }
    if (tab === "pending") return filteredPending[0] ?? pending[0] ?? roster[0] ?? null;
    if (tab === "coverage") {
      const withTables = active.find((u) => (tablesByWaiter.get(u.id)?.length ?? 0) > 0);
      return withTables ?? active[0] ?? pending[0] ?? null;
    }
    return filteredRoster[0] ?? roster[0] ?? pending[0] ?? null;
  }, [selectedId, s.users, tab, filteredPending, pending, filteredRoster, roster, active, tablesByWaiter]);

  const canSuspend = (u: User) =>
    u.status === "ACTIVE" &&
    (u.role === "waiter" ||
      (isLive() && currentUserRole === "OWNER" && ["manager", "cashier"].includes(u.role)));

  const canReactivate = (u: User) => !isLive() && u.status === "SUSPENDED";

  const coverageGroups = useMemo(() => {
    if (live) return [{key:"ACTIVE",label:"Active waiters",members:active.filter(user=>user.role==="waiter")}];
    const groups: Array<{ key: string; label: string; members: User[] }> = [
      { key: "DINNER", label: "Dinner shift", members: active.filter((u) => u.shift === "DINNER") },
      { key: "LUNCH", label: "Lunch shift", members: active.filter((u) => u.shift === "LUNCH") },
      {
        key: "UNSCHEDULED",
        label: "Unassigned shift",
        members: active.filter((u) => !u.shift),
      },
    ];
    return groups.filter((g) => g.members.length > 0 || g.key !== "UNSCHEDULED");
  }, [active, live]);

  const unassignedLiveTables = useMemo(
    () =>
      s.tables.filter(
        (t) => !t.waiterId && ["OCCUPIED", "PAYMENT_PENDING", "BROWSING"].includes(t.status)
      ),
    [s.tables]
  );

  const selectedTables = selectedUser ? (tablesByWaiter.get(selectedUser.id) ?? []) : [];
  const selectedOrdersCount = selectedTables.reduce(
    (sum, t) => sum + (tableStatsById.get(t.id)?.activeOrders ?? 0),
    0
  );
  const selectedRunningTotal = selectedTables.reduce(
    (sum, t) => sum + (tableStatsById.get(t.id)?.runningTotal ?? 0),
    0
  );

  const inspectorStatus = selectedUser ? statusChip(selectedUser.status) : null;

  return (
    <div className="mx-auto max-w-[1440px]">
      <PageHeader
        title="Team"
        subtitle="Manage staff roster, verify onboarding documents, and track floor coverage."
        action={
          <>
            <Link to="/owner/payments" className="btn-outline">
              <Wallet className="h-4 w-4" strokeWidth={1.75} /> View payments
            </Link>
            <button type="button" className="btn-primary" onClick={() => setInviteOpen(true)}>
              <UserPlus className="h-4 w-4" strokeWidth={1.75} /> Invite staff
            </button>
          </>
        }
      />

      {/* Flat 4-column KPI strip */}
      <div className="card mt-5 grid grid-cols-2 overflow-hidden lg:grid-cols-4">
        <div className="border-b border-r border-line p-4 lg:border-b-0">
          <div className="text-xs font-medium text-ink-500">Active staff</div>
          <div className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
            {active.length}
          </div>
          <div className="mt-1.5 text-xs tabular-nums text-ink-500">
            {suspendedCount > 0
              ? `${suspendedCount} suspended`
              : `${active.filter((u) => u.role === "waiter").length} waiters · ${active.filter((u) => u.role === "manager").length} mgr`}
          </div>
        </div>

        <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
          <div className="text-xs font-medium text-ink-500">Pending approvals</div>
          <div className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
            {pending.length}
          </div>
          <div className="mt-1.5 text-xs text-ink-500">
            {pending.length === 0 ? "All caught up" : "Awaiting verification"}
          </div>
        </div>

        <div className="border-r border-line p-4">
          <div className="text-xs font-medium text-ink-500">{live ? "Invitations pending" : "Dinner / Lunch shift"}</div>
          <div className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
            {live ? invited.length : `${dinnerCount}D / ${lunchCount}L`}
          </div>
          <div className="mt-1.5 text-xs tabular-nums text-ink-500">
            {live ? "Awaiting activation" : unscheduledCount > 0 ? `${unscheduledCount} unscheduled` : "Active shift split"}
          </div>
        </div>

        <div className="p-4">
          <div className="text-xs font-medium text-ink-500">Assigned tables</div>
          <div className="mt-1.5 text-[24px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink-900">
            {assignedTables.length}
          </div>
          <div className="mt-1.5 text-xs tabular-nums text-ink-500">
            of {s.tables.length} tables covered
          </div>
        </div>
      </div>

      {/* Tabbed split workspace */}
      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_340px]">
        {/* Left column */}
        <section className="card min-w-0 overflow-hidden">
          {/* Tabs */}
          <div
            className="no-scrollbar flex items-center gap-1 overflow-x-auto border-b border-line px-3"
            role="tablist"
            aria-label="Team views"
          >
            <TabButton
              active={tab === "roster"}
              onClick={() => setTab("roster")}
              label="Active roster"
              count={roster.length}
            />
            <TabButton
              active={tab === "pending"}
              onClick={() => setTab("pending")}
              label="Pending approvals"
              count={pending.length}
              tone={pending.length > 0 ? "amber" : "neutral"}
            />
            <TabButton active={tab === "invitations"} onClick={() => setTab("invitations")} label="Invitations" count={invited.length} />
            <TabButton
              active={tab === "coverage"}
              onClick={() => setTab("coverage")}
              label={live ? "Table coverage" : "Shift coverage"}
            />
          </div>

          {/* Filter toolbar for roster & pending tabs */}
          {(tab === "roster" || tab === "pending") && (
            <div className="flex flex-col gap-2.5 border-b border-line bg-cream-50 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400"
                    strokeWidth={1.75}
                  />
                  <input
                    className="input h-9 pl-8 pr-8 text-[13px]"
                    placeholder="Search name, phone, or email"
                    aria-label="Search team members"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-ink-400 hover:bg-cream-200 hover:text-ink-700"
                    >
                      <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  )}
                </div>

                {!live && <div className="inline-flex rounded-lg border border-line bg-white p-0.5">
                  {SHIFT_FILTERS.map((opt) => {
                    const activeOpt = shiftFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setShiftFilter(opt.key)}
                        aria-pressed={activeOpt}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          activeOpt
                            ? "bg-brand-600 text-white"
                            : "text-ink-600 hover:bg-cream-100 hover:text-ink-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {ROLE_FILTERS.map((opt) => {
                    const activeOpt = roleFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setRoleFilter(opt.key)}
                        aria-pressed={activeOpt}
                        className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                          activeOpt
                            ? "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200"
                            : "border border-line bg-white text-ink-600 hover:bg-cream-100 hover:text-ink-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {hasFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-medium text-brand-700 hover:underline"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Tab content: Active roster */}
          {tab === "roster" && (
            filteredRoster.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<Users className="h-5 w-5" strokeWidth={1.75} />}
                  title={hasFilters ? "No matching staff" : "No active staff yet"}
                  note={
                    hasFilters
                      ? "Try adjusting your search or role and shift filters."
                      : "Invite staff members or approve pending applications to populate the roster."
                  }
                  action={
                    hasFilters ? (
                      <button type="button" className="btn-outline btn-sm" onClick={resetFilters}>
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-line bg-cream-50 text-left text-xs font-medium text-ink-500">
                      <th className="py-2.5 pl-4 pr-3 font-medium">Member</th>
                      <th className="px-3 py-2.5 font-medium">Role</th>
                      <th className="px-3 py-2.5 font-medium">Shift</th>
                      <th className="px-3 py-2.5 font-medium">Assigned tables</th>
                      <th className="py-2.5 pl-3 pr-4 text-right font-medium">Status / access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredRoster.map((u) => {
                      const assigned = tablesByWaiter.get(u.id) ?? [];
                      const selected = selectedUser?.id === u.id;
                      const st = statusChip(u.status);
                      return (
                        <tr
                          key={u.id}
                          onClick={() => setSelectedId(u.id)}
                          className={`cursor-pointer transition-colors ${
                            selected ? "bg-brand-50/60" : "hover:bg-cream-50"
                          }`}
                        >
                          <td className="py-3 pl-4 pr-3">
                            <div className="flex min-w-0 items-center gap-3">
                              <div
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                                  selected
                                    ? "bg-brand-600 text-white"
                                    : "bg-cream-100 text-ink-700"
                                }`}
                              >
                                {initials(u.name)}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-[13px] font-medium text-ink-900">
                                  {u.name}
                                </div>
                                <div className="truncate text-xs tabular-nums text-ink-500">
                                  {u.phone || u.email || "—"}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-3 py-3">
                            <span className={ROLE_BADGE_CLASS[u.role]}>{roleLabel(u.role)}</span>
                          </td>

                          <td className="whitespace-nowrap px-3 py-3 text-[13px] text-ink-600">
                            {u.shift ? (
                              <span className="inline-flex items-center rounded-md border border-line bg-white px-2 py-0.5 text-xs font-medium text-ink-700">
                                {shiftLabel(u.shift)}
                              </span>
                            ) : (
                              <span className="text-xs text-ink-400">—</span>
                            )}
                          </td>

                          <td className="px-3 py-3">
                            {assigned.length === 0 ? (
                              <span className="text-xs text-ink-400">Unassigned</span>
                            ) : (
                              <div className="flex flex-wrap items-center gap-1">
                                {assigned.slice(0, 4).map((t) => (
                                  <span
                                    key={t.id}
                                    className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-1.5 py-0.5 text-xs font-medium tabular-nums text-ink-700"
                                  >
                                    <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[t.status]}`} />
                                    {tableCode(t)}
                                  </span>
                                ))}
                                {assigned.length > 4 && (
                                  <span className="text-xs font-medium tabular-nums text-ink-500">
                                    +{assigned.length - 4}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>

                          <td
                            className="whitespace-nowrap py-3 pl-3 pr-4 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-2">
                              {u.status === "SUSPENDED" && (
                                <span className={st.cls}>{st.label}</span>
                              )}
                              {canSuspend(u) ? (
                                <button
                                  type="button"
                                  className="btn-outline btn-sm"
                                  onClick={() => s.suspendStaff(u.id)}
                                >
                                  <Ban className="h-3.5 w-3.5" strokeWidth={1.75} /> Suspend
                                </button>
                              ) : canReactivate(u) ? (
                                <button
                                  type="button"
                                  className="btn-primary btn-sm"
                                  onClick={() => s.reactivateStaff(u.id)}
                                >
                                  <Play className="h-3.5 w-3.5" strokeWidth={1.75} /> Reactivate
                                </button>
                              ) : (
                                u.status !== "SUSPENDED" && (
                                  <span className={st.cls}>{st.label}</span>
                                )
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}

          {/* Tab content: Pending approvals */}
          {tab === "pending" && (
            filteredPending.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon={<UserPlus className="h-5 w-5" strokeWidth={1.75} />}
                  title={hasFilters ? "No matching applications" : "No pending applications"}
                  note={
                    hasFilters
                      ? "Clear your filters to see all pending onboarding requests."
                      : "New waiter registrations from /waiter/onboarding appear here."
                  }
                  action={
                    hasFilters ? (
                      <button type="button" className="btn-outline btn-sm" onClick={resetFilters}>
                        Clear filters
                      </button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <div className="divide-y divide-line">
                {filteredPending.map((u) => {
                  const selected = selectedUser?.id === u.id;
                  return (
                    <div
                      key={u.id}
                      onClick={() => setSelectedId(u.id)}
                      className={`flex cursor-pointer flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                        selected ? "bg-brand-50/60" : "hover:bg-cream-50"
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold ${
                            selected
                              ? "bg-brand-600 text-white"
                              : "bg-brand-50 text-brand-700"
                          }`}
                        >
                          {initials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-sm font-medium text-ink-900">
                              {u.name}
                            </span>
                            <span className={ROLE_BADGE_CLASS[u.role]}>{roleLabel(u.role)}</span>
                          </div>
                          <div className="mt-0.5 text-xs text-ink-500">
                            Applied {u.appliedAt ? timeAgo(u.appliedAt) : "recently"}
                            {u.phone ? ` · ${u.phone}` : ""}
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            <span className="chip-green">Document received</span>
                            <span
                              className="inline-flex items-center gap-1 font-medium text-brand-700"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <FileText className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                              {isLive() ? (
                                <PrivateDocumentButton id={u.id} label={u.docName} />
                              ) : (
                                u.docName ?? "ID document"
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex shrink-0 items-center gap-2 sm:pl-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => s.approveApplication(u.id)}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn-outline btn-sm text-coral-600"
                          onClick={() => setRejecting(u.id)}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          )}

          {tab === "invitations" && <div className="space-y-3 p-4">
            {invited.length === 0 ? <p className="text-sm text-ink-500">No invitations awaiting activation.</p> : invited.map(user => <div key={user.id} className="rounded-lg border border-line p-3"><div className="flex flex-wrap justify-between gap-2"><strong>{user.name}</strong><span className="chip-amber">Invited · awaiting activation</span></div><p className="mt-1 text-xs text-ink-500">{roleLabel(user.role)}{user.appliedAt ? ` · Invited ${timeAgo(user.appliedAt)}` : ""}</p></div>)}
          </div>}

          {/* Tab content: Shift coverage */}
          {tab === "coverage" && (
            <div className="divide-y divide-line">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-cream-50 px-4 py-3 text-xs text-ink-500">
                <span>{live ? "Active waiter table assignments by actual section." : "Waiter assignments grouped by shift and floor zone."}</span>
                <Link to="/owner/floor" className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline">
                  Manage floor <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </Link>
              </div>

              {coverageGroups.map((group) => {
                const groupTables = group.members.reduce(
                  (sum, m) => sum + (tablesByWaiter.get(m.id)?.length ?? 0),
                  0
                );
                const groupGuests = group.members.reduce(
                  (sum, m) =>
                    sum +
                    (tablesByWaiter.get(m.id) ?? []).reduce((gs, t) => gs + (t.guests ?? 0), 0),
                  0
                );
                const groupRunning = group.members.reduce(
                  (sum, m) =>
                    sum +
                    (tablesByWaiter.get(m.id) ?? []).reduce(
                      (rs, t) => rs + (tableStatsById.get(t.id)?.runningTotal ?? 0),
                      0
                    ),
                  0
                );

                return (
                  <div key={group.key}>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream-50/60 px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[13px] font-semibold text-ink-900">
                          {group.label}
                        </span>
                        <span className="chip-neutral tabular-nums">
                          {group.members.length} staff
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-xs tabular-nums text-ink-600">
                        <span>{groupTables} tables</span>
                        <span>{groupGuests} guests</span>
                        <span className="font-medium text-ink-900">{rupee(groupRunning)}</span>
                      </div>
                    </div>

                    {group.members.length === 0 ? (
                      <div className="px-4 py-4 text-xs text-ink-500">
                        No active staff assigned to this shift.
                      </div>
                    ) : (
                      <div className="divide-y divide-line">
                        {group.members.map((u) => {
                          const assigned = tablesByWaiter.get(u.id) ?? [];
                          const guestLoad = assigned.reduce((sum, t) => sum + (t.guests ?? 0), 0);
                          const running = assigned.reduce(
                            (sum, t) => sum + (tableStatsById.get(t.id)?.runningTotal ?? 0),
                            0
                          );
                          const zones = Array.from(
                            new Set(assigned.map((t) => tableFloor(t)))
                          ).sort(
                            (a, b) => FLOOR_ZONES.indexOf(a) - FLOOR_ZONES.indexOf(b)
                          );
                          const selected = selectedUser?.id === u.id;

                          return (
                            <div
                              key={u.id}
                              onClick={() => setSelectedId(u.id)}
                              className={`flex cursor-pointer flex-col gap-3 px-4 py-3.5 transition-colors sm:flex-row sm:items-start sm:justify-between ${
                                selected ? "bg-brand-50/60" : "hover:bg-cream-50"
                              }`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <div
                                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-semibold ${
                                      selected
                                        ? "bg-brand-600 text-white"
                                        : "bg-cream-100 text-ink-700"
                                    }`}
                                  >
                                    {initials(u.name)}
                                  </div>
                                  <span className="text-[13px] font-medium text-ink-900">
                                    {u.name}
                                  </span>
                                  <span className={ROLE_BADGE_CLASS[u.role]}>
                                    {roleLabel(u.role)}
                                  </span>
                                  {zones.length > 0 && (
                                    <span className="text-xs text-ink-500">
                                      {zones.map((z) => (live ? z : FLOOR_SHORT[z])).join(" · ")}
                                    </span>
                                  )}
                                </div>

                                {assigned.length === 0 ? (
                                  <div className="mt-2 pl-9 text-xs text-ink-400">
                                    No tables assigned
                                  </div>
                                ) : (
                                  <div
                                    className="mt-2 flex flex-wrap gap-1.5 pl-9"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {assigned.map((t) => {
                                      const floor = tableFloor(t);
                                      return (
                                        <Link
                                          key={t.id}
                                          to={`/owner/floor?table=${encodeURIComponent(t.id)}`}
                                          className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-2 py-1 text-xs font-medium text-ink-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                                        >
                                          <span
                                            className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[t.status]}`}
                                          />
                                          <span className="tabular-nums">{tableCode(t)}</span>
                                          <span className="text-ink-400">·</span>
                                          <span className="font-normal text-ink-500">
                                            {live ? floor : FLOOR_SHORT[floor]}
                                          </span>
                                        </Link>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>

                              <div className="flex shrink-0 items-baseline gap-4 pl-9 sm:flex-col sm:items-end sm:gap-1 sm:pl-3">
                                <div className="text-sm font-semibold tabular-nums text-ink-900">
                                  {rupee(running)}
                                </div>
                                <div className="text-xs tabular-nums text-ink-500">
                                  {assigned.length} {assigned.length === 1 ? "table" : "tables"} ·{" "}
                                  {guestLoad} {guestLoad === 1 ? "guest" : "guests"}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {unassignedLiveTables.length > 0 && (
                <div className="bg-amber-50/50 px-4 py-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-medium text-amber-800">
                      {unassignedLiveTables.length} active{" "}
                      {unassignedLiveTables.length === 1 ? "table has" : "tables have"} no waiter
                      assigned
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {unassignedLiveTables.map((t) => (
                        <Link
                          key={t.id}
                          to={`/owner/floor?table=${encodeURIComponent(t.id)}`}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-white px-2 py-0.5 text-xs font-medium tabular-nums text-amber-900 hover:bg-amber-50"
                        >
                          {tableCode(t)} · {live ? tableFloor(t) : FLOOR_SHORT[tableFloor(t)]}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Right column: Sticky Member / Applicant Inspector */}
        <aside className="card overflow-hidden lg:sticky lg:top-20">
          <div className="border-b border-line bg-cream-50 px-4 py-3">
            <h2 className="text-[13px] font-semibold text-ink-900">
              {selectedUser?.status === "PENDING" ? "Applicant review" : "Member details"}
            </h2>
          </div>

          {!selectedUser ? (
            <div className="p-6 text-center text-sm text-ink-500">
              Select a team member or applicant to inspect details and manage access.
            </div>
          ) : (
            <>
              {/* Identity header */}
              <div className="border-b border-line p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-sm font-semibold text-white">
                    {initials(selectedUser.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold text-ink-900">
                      {selectedUser.name}
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span className={ROLE_BADGE_CLASS[selectedUser.role]}>
                        {roleLabel(selectedUser.role)}
                      </span>
                      {inspectorStatus && (
                        <span className={inspectorStatus.cls}>{inspectorStatus.label}</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Contact, shift & live metrics */}
              <div className="divide-y divide-line text-[13px]">
                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-ink-500">
                    <Phone className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} /> Phone
                  </span>
                  <span className="font-medium tabular-nums text-ink-900">
                    {selectedUser.phone || "—"}
                  </span>
                </div>

                {selectedUser.email && (
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-ink-500">
                      <Mail className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} /> Email
                    </span>
                    <span className="truncate font-medium text-ink-900">{selectedUser.email}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="inline-flex items-center gap-1.5 text-ink-500">
                    <Clock4 className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} /> Shift
                  </span>
                  <span className="font-medium text-ink-900">
                    {live ? "Schedule not configured" : shiftLabel(selectedUser.shift)}
                  </span>
                </div>

                {selectedUser.status === "PENDING" && selectedUser.appliedAt && (
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="text-ink-500">Applied</span>
                    <span className="font-medium text-ink-900">
                      {timeAgo(selectedUser.appliedAt)}
                    </span>
                  </div>
                )}

                {selectedUser.status !== "PENDING" && (
                  <>
                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="text-ink-500">Active orders</span>
                      <span className="font-semibold tabular-nums text-ink-900">
                        {selectedOrdersCount}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                      <span className="text-ink-500">Running table total</span>
                      <span className="font-semibold tabular-nums text-ink-900">
                        {rupee(selectedRunningTotal)}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* ID verification document */}
              {(selectedUser.status === "PENDING" || selectedUser.docName) && (
                <div className="border-t border-line p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-500">ID verification</span>
                    <span className="chip-green">Document received</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-line bg-cream-50 px-3 py-2.5 text-xs">
                    <FileText className="h-4 w-4 shrink-0 text-brand-700" strokeWidth={1.75} />
                    <span className="min-w-0 truncate font-medium text-brand-700">
                      {isLive() ? (
                        <PrivateDocumentButton id={selectedUser.id} label={selectedUser.docName} />
                      ) : (
                        selectedUser.docName ?? "ID document"
                      )}
                    </span>
                  </div>
                </div>
              )}

              {/* Live assigned tables */}
              {selectedUser.status !== "PENDING" && (
                <div className="border-t border-line p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-500">
                      <Grid3X3 className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} />
                      Assigned tables
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-ink-700">
                      {selectedTables.length}
                    </span>
                  </div>

                  {selectedTables.length === 0 ? (
                    <div className="mt-2.5 rounded-lg border border-dashed border-line bg-cream-50 px-3 py-3 text-xs text-ink-500">
                      No tables currently assigned.{" "}
                      <Link to="/owner/floor" className="font-medium text-brand-700 hover:underline">
                        Open floor plan
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-2.5 space-y-1.5">
                      {selectedTables.map((t) => {
                        const stats = tableStatsById.get(t.id);
                        return (
                          <Link
                            key={t.id}
                            to={`/owner/floor?table=${encodeURIComponent(t.id)}`}
                            className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-xs transition-colors hover:border-brand-300 hover:bg-brand-50/60"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[t.status]}`}
                                />
                                <span className="font-semibold tabular-nums text-ink-900">
                                  {tableCode(t)}
                                </span>
                                <span className="truncate text-ink-500">
                                  {live ? tableFloor(t) : FLOOR_SHORT[tableFloor(t)]}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[11px] text-ink-500">
                                {STATUS_LABEL[t.status]}
                                {t.guests ? ` · ${t.guests} guests` : ""}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <span className="font-medium tabular-nums text-ink-900">
                                {stats && stats.runningTotal > 0 ? rupee(stats.runningTotal) : "—"}
                              </span>
                              <ArrowUpRight className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="border-t border-line bg-cream-50 p-4">
                {selectedUser.status === "PENDING" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      className="btn-primary w-full"
                      onClick={() => s.approveApplication(selectedUser.id)}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn-outline w-full text-coral-600"
                      onClick={() => setRejecting(selectedUser.id)}
                    >
                      Reject
                    </button>
                  </div>
                ) : canSuspend(selectedUser) ? (
                  <button
                    type="button"
                    className="btn-outline w-full text-coral-600"
                    onClick={() => s.suspendStaff(selectedUser.id)}
                  >
                    <Ban className="h-4 w-4" strokeWidth={1.75} /> Suspend access
                  </button>
                ) : canReactivate(selectedUser) ? (
                  <button
                    type="button"
                    className="btn-primary w-full"
                    onClick={() => s.reactivateStaff(selectedUser.id)}
                  >
                    <Play className="h-4 w-4" strokeWidth={1.75} /> Reactivate access
                  </button>
                ) : (
                  <div className="text-center text-xs text-ink-500">
                    {selectedUser.status === "SUSPENDED"
                      ? "Account is suspended."
                      : "Active workspace access."}
                  </div>
                )}
              </div>
            </>
          )}
        </aside>
      </div>

      {/* Reject modal */}
      <Modal open={!!rejecting} onClose={() => setRejecting(null)} title="Reject application">
        <label className="field-label">Reason</label>
        <textarea
          className="input mt-1.5"
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Documents could not be verified"
        />
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button type="button" className="btn-outline" onClick={() => setRejecting(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={() => {
              if (rejecting) {
                s.rejectApplication(rejecting, reason || "Application rejected by owner");
              }
              setRejecting(null);
              setReason("");
            }}
          >
            Reject
          </button>
        </div>
      </Modal>

      {/* Invite modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite a team member">
        {isLive() ? (
          <LiveInviteTools />
        ) : (
          <>
            <p className="text-sm text-ink-600">
              Share the waiter registration link with your new team member. Their application will
              appear under pending approvals for verification.
            </p>
            <div className="mt-4 divide-y divide-line rounded-lg border border-line bg-cream-50 text-sm">
              <div className="px-4 py-3">
                <div className="text-xs font-medium text-ink-500">Registration link</div>
                <code className="mt-1 block font-medium text-brand-700">/waiter/onboarding</code>
              </div>
              <div className="px-4 py-3">
                <div className="text-xs font-medium text-ink-500">Invite code</div>
                <code className="mt-1 block font-medium tabular-nums text-brand-700">
                  {import.meta.env.DEV ? RESTAURANT.inviteCode : "Unavailable"}
                </code>
              </div>
            </div>
            <button
              type="button"
              className="btn-primary mt-5 w-full"
              onClick={() => setInviteOpen(false)}
            >
              Done
            </button>
          </>
        )}
      </Modal>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  label,
  count,
  tone = "neutral",
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  count?: number;
  tone?: "amber" | "neutral";
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-[13px] font-medium transition-colors ${
        active
          ? "border-brand-600 text-brand-700"
          : "border-transparent text-ink-500 hover:text-ink-900"
      }`}
    >
      <span>{label}</span>
      {typeof count === "number" && (
        <span
          className={`inline-flex min-w-[20px] items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
            tone === "amber"
              ? "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200/80"
              : active
                ? "bg-brand-50 text-brand-700"
                : "bg-cream-100 text-ink-600"
          }`}
        >
          {count}
        </span>
      )}
    </button>
  );
}
