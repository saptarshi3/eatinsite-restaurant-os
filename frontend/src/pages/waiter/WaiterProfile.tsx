import { SignOutButton } from "@/components/common/SignOutButton";
import { PushOptIn } from "@/features/phase2/PushOptIn";
import { useAuth, logout } from "@/api/client";
import { Link } from "react-router-dom";
import { Phone, Utensils, Building2 } from "lucide-react";
import { MobileShell, WaiterBottomNav } from "@/layouts/MobileShell";
import { useProductStore as useStore, currentStaffId, isLive, tableDisplay } from "@/store/useProductStore";

export default function WaiterProfile() {
  const s = useStore();
  const me = s.users.find((u) => u.id === currentStaffId())!;
  const myTables = s.tables.filter((t) => t.waiterId === me.id);

  return (
    <MobileShell bottomNav={<WaiterBottomNav />} tone="cream">
      <div className="mt-8 flex flex-col items-center text-center">
        <div className="gradient-ink flex h-20 w-20 items-center justify-center rounded-full text-xl font-extrabold text-white">
          {me.name.split(" ").map((p) => p[0]).join("")}
        </div>
        <h1 className="mt-4 text-2xl font-extrabold tracking-[-0.02em]">{me.name}</h1>
        <p className="mt-0.5 text-sm text-ink-500">{isLive() ? "Waiter" : `Waiter · ${me.shift} shift`}</p>
        <span className="chip-green mt-2">{me.status}</span>
      </div>

      <div className="mt-7 divide-y divide-line/70 rounded-2xl bg-white px-4 text-sm ring-1 ring-line/70">
        <Row icon={<Phone className="h-4 w-4" />} label="Phone" value={me.phone} />
        <Row icon={<Utensils className="h-4 w-4" />} label="Assigned tables" value={String(myTables.length)} />
        <Row icon={<Building2 className="h-4 w-4" />} label="Restaurant" value={isLive() ? useAuth.getState().user?.restaurantName ?? "Restaurant" : "The Garden Table"} />
      </div>

      <div className="mt-5 rounded-2xl bg-white p-4 text-sm text-ink-500 ring-1 ring-line/70">
        Need to change your assigned tables? Ask the owner from the floor map, or use the invite flow to
        join a new restaurant.
      </div>
      {isLive()&&<PushOptIn/>}{isLive()&&<Link to="/waiter/shifts" className="btn-outline mt-5 w-full">Manage my shift</Link>}<SignOutButton />
    </MobileShell>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3.5">
      <span className="flex items-center gap-2 text-ink-500">{icon} {label}</span>
      <span className="text-right font-semibold">{value}</span>
    </div>
  );
}
