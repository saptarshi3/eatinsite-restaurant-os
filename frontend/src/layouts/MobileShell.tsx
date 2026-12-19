import { LiveStatus } from "@/components/common/LiveSession";
import { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { ChevronLeft, LayoutGrid, BellRing, UserRound } from "lucide-react";
import { StatusChip } from "@/components/common/ui";
import { useProductStore as useStore, currentStaffId, isLive } from "@/store/useProductStore";

/**
 * Phone-frame shell used by all mobile-first experiences (guest & waiter).
 * Keeps mobile proportions centered on larger screens.
 */
export function MobileShell({
  children,
  footer,
  bottomNav,
  tone = "light",
}: {
  children: ReactNode;
  footer?: ReactNode;
  bottomNav?: ReactNode;
  tone?: "light" | "cream";
}) {
  return (
    <div className="flex min-h-screen justify-center bg-ink-950/90 sm:py-6">
      <div className="relative flex min-h-screen w-full max-w-[430px] flex-col overflow-hidden bg-white sm:min-h-[calc(100vh-3rem)] sm:rounded-[2.25rem] sm:shadow-pop">
        <div className={`flex-1 px-5 pb-4 ${tone === "cream" ? "bg-cream-50" : "bg-white"}`}><LiveStatus />{children}</div>
        {footer && !bottomNav && <div className="sticky bottom-0 z-30 bg-gradient-to-t from-white via-white px-4 pb-4 pt-3">{footer}</div>}
        {bottomNav && <div className="sticky bottom-0 z-30 border-t border-line/70 bg-white/95 backdrop-blur">{bottomNav}</div>}
      </div>
    </div>
  );
}

export function MobileBackLink({ to, label }: { to: string; label: string }) {
  return (
    <NavLink
      to={to}
      className="mb-5 mt-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold text-ink-700 transition hover:bg-cream-50"
    >
      <ChevronLeft className="h-3.5 w-3.5" /> {label}
    </NavLink>
  );
}

const BOTTOM_ITEMS = [
  { to: "/waiter/home", label: "Tables", icon: LayoutGrid },
  { to: "/waiter/requests", label: "Requests", icon: BellRing },
  { to: "/waiter/profile", label: "Profile", icon: UserRound },
];

export function WaiterBottomNav() {
  const open = useStore((s) => s.openRequests().length);
  return (
    <nav className="flex items-center justify-around px-3 py-2" aria-label="Waiter navigation">
      {BOTTOM_ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `relative flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-[10px] font-bold transition ${
              isActive ? "bg-brand-50 text-brand-800" : "text-ink-500 hover:text-ink-800"
            }`
          }
        >
          <item.icon className="h-5 w-5" strokeWidth={2.1} />
          {item.label}
          {item.to === "/waiter/requests" && open > 0 && (
            <span className="absolute right-[26%] top-1 h-1.5 w-1.5 rounded-full bg-coral-500" />
          )}
        </NavLink>
      ))}
    </nav>
  );
}

/** Small helper for waiter table tiles */
export function TableTileStatus({ status }: { status: Parameters<typeof StatusChip>[0]["status"] }) {
  return <StatusChip status={status} />;
}

export function useCurrentWaiter() {
  const users = useStore((s) => s.users);
  return users.find((u) => u.id === currentStaffId())!;
}
