import { PushOptIn } from "@/features/phase2/PushOptIn";
import { useAuth } from "@/api/client";
import { SignOutButton } from "@/components/common/SignOutButton";
import { Link } from "react-router-dom";
import { Phone, Mail, Utensils, Building2, Clock } from "lucide-react";
import { MobileShell, WaiterBottomNav } from "@/layouts/MobileShell";
import { useProductStore as useStore, currentStaffId, isLive } from "@/store/useProductStore";
import { useWaiterShift } from "@/features/waiter/useWaiterShift";

export default function WaiterProfile() {
  const s = useStore();
  const authUser = useAuth((v) => v.user);
  const { activeShift, loading: shiftLoading, error: shiftError } = useWaiterShift();
  const me = s.users.find((u) => u.id === currentStaffId());
  const myTables = s.tables.filter((t) => t.waiterId === currentStaffId());

  const name = me?.name ?? authUser?.name ?? "Waiter";
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
  const shiftLabel = !isLive()
    ? me?.shift ?? "Demo"
    : shiftLoading
      ? "Checking…"
      : shiftError
        ? "Unavailable"
        : activeShift
          ? `On duty since ${new Date(activeShift.started_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
          : "Not on shift";

  return (
    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">
      <div className="mt-6 flex flex-col items-center text-center">
        <div className="gradient-ink flex h-20 w-20 items-center justify-center rounded-full text-xl font-extrabold text-white">
          {initials}
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.02em]">{name}</h1>
        <p className="mt-0.5 text-sm text-ink-500">Waiter</p>
        <span className="chip-green mt-2">{me?.status ?? "ACTIVE"}</span>
      </div>

      <div className="mt-6 divide-y divide-line/70 rounded-2xl bg-white px-4 text-sm ring-1 ring-line/70">
        <Row icon={<Phone className="h-4 w-4" />} label="Phone" value={me?.phone || "Not recorded"} />
        <Row icon={<Mail className="h-4 w-4" />} label="Email" value={me?.email || "Not recorded"} />
        <Row icon={<Clock className="h-4 w-4" />} label="Shift" value={shiftLabel} />
        <Row icon={<Utensils className="h-4 w-4" />} label="Assigned tables" value={String(myTables.length)} />
        <Row
          icon={<Building2 className="h-4 w-4" />}
          label="Restaurant"
          value={isLive() ? authUser?.restaurantName ?? "Restaurant" : "The Garden Table"}
        />
      </div>

      <div className="mt-5 rounded-2xl bg-white p-4 text-sm text-ink-500 ring-1 ring-line/70">
        Table assignments and account status are managed by your restaurant manager.
      </div>
      {isLive() && <PushOptIn />}
      {isLive() && (
        <Link to="/waiter/shifts" className="btn-outline mt-5 min-h-[44px] w-full justify-center">
          Manage my shift
        </Link>
      )}
      <div className="mt-3 pb-4">
        <SignOutButton />
      </div>
    </MobileShell>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5">
      <span className="flex shrink-0 items-center gap-2 text-ink-500">
        {icon} {label}
      </span>
      <span className="truncate text-right font-semibold">{value}</span>
    </div>
  );
}
