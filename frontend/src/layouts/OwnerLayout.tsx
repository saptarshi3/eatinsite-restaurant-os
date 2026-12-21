/**
 * Shared Owner/Manager desktop sidebar and mobile drawer layout shell.
 *
 * Displays the platform `eatinsite` logo in navigation headers while preserving each authenticated
 * restaurant's own tenant name and address in the sidebar footer. Handles confirmed live sign-out
 * by calling `/api/auth/logout`, resetting live stores, and clearing the TanStack Query cache.
 */
import { liveRestaurantIdentity } from "@/utils/liveIdentity";
import { LiveStatus } from "@/components/common/LiveSession";
import { useAuth, logout } from "@/api/client";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Grid3X3,
  ReceiptText,
  BookOpen,
  Users,
  IndianRupee,
  Wallet,
  BarChart3,
  Settings as SettingsIcon,
  Bell,
  Menu as MenuIcon,
  X,
  CookingPot,
  ChevronRight,
  LogOut,
  Clock3,
  UserRound,
  CalendarClock,
} from "lucide-react";
import { BrandLogo } from "@/components/common/ui";
import { RESTAURANT } from "@/data/seed";
import { useProductStore as useStore, isLive, resetLive } from "@/store/useProductStore";
import { queryClient } from "@/features/qr-ordering/app/queryClient";
import { longDate } from "@/utils/format";

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; badge?: "pending" | "requests" };

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: "Operations",
    items: [
      { to: "/owner/dashboard", label: "Overview", icon: LayoutDashboard },
      { to: "/owner/floor", label: "Floor & tables", icon: Grid3X3 },
      { to: "/owner/reservations", label: "Reservations", icon: CalendarClock },
      { to: "/owner/orders", label: "Orders", icon: ReceiptText, badge: "requests" },
      { to: "/kitchen/orders", label: "Kitchen display", icon: CookingPot },
    ],
  },
  {
    label: "Management",
    items: [
      { to: "/owner/menu", label: "Menu", icon: BookOpen },
      { to: "/owner/team", label: "Team", icon: Users, badge: "pending" },
      { to: "/owner/billing", label: "Billing", icon: IndianRupee },
      { to: "/owner/payments", label: "Payments", icon: Wallet },
    ],
  },
  {
    label: "Business",
    items: [
      { to: "/owner/customers", label: "Customers", icon: UserRound },
      { to: "/owner/reports", label: "Reports", icon: BarChart3 },
      { to: "/owner/shifts", label: "Shifts & roles", icon: Clock3 },
      { to: "/owner/settings", label: "Settings", icon: SettingsIcon },
    ],
  },
];

const ALL_NAV = NAV_GROUPS.flatMap((g) => g.items);

function useBadges() {
  const pending = useStore((s) => s.pendingApplications().length);
  const requests = useStore((s) => s.openRequests().length);
  return { pending, requests };
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  const { pending, requests } = useBadges();
  return (
    <nav className="flex flex-col" aria-label="Main navigation">
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <div className="nav-group-label">{group.label}</div>
          <div className="flex flex-col gap-0.5">
            {group.items
              .filter((n) => !isLive() || !["/owner/settings"].includes(n.to))
              .map((n) => {
                const count = n.badge === "pending" ? pending : n.badge === "requests" ? requests : 0;
                return (
                  <NavLink
                    key={n.to}
                    to={n.to}
                    onClick={onNavigate}
                    className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}
                  >
                    <n.icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span className="truncate">{n.label}</span>
                    {count > 0 && (
                      <span className="ml-auto min-w-[20px] rounded-md bg-brand-50 px-1.5 py-0.5 text-center text-[11px] font-medium tabular-nums text-brand-700">
                        {count}
                      </span>
                    )}
                  </NavLink>
                );
              })}
          </div>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter() {
  const auth = useAuth();
  const identity = liveRestaurantIdentity(auth.user);
  const restaurantName = auth.mode === "live" ? identity.name : RESTAURANT.name;
  const initial = restaurantName.trim().charAt(0).toUpperCase() || "T";

  return (
    <div className="mt-6 border-t border-line pt-4">
      <div className="flex items-center gap-2.5 rounded-lg border border-line bg-cream-50 p-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-ink-900 text-xs font-semibold text-white">
          {initial}
        </div>
        <div className="min-w-0 text-xs leading-tight">
          <div className="truncate font-medium text-ink-900">{restaurantName}</div>
          <div className="truncate text-ink-500">
            {auth.mode === "live" ? identity.address : `${RESTAURANT.city} · ${RESTAURANT.branch}`}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OwnerLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const location = useLocation();
  const navigate = useNavigate();
  const { requests } = useBadges();
  const liveMode = isLive();
  const showDevSwitch = import.meta.env.DEV && !liveMode;

  const handleSignOut = async () => {
    if (signingOut) return;
    setLogoutError("");
    if (liveMode) {
      setSigningOut(true);
      try {
        const res = await logout();
        if (!res.ok) {
          setLogoutError(res.error ?? "Sign out failed. Please try again.");
          return;
        }
        resetLive();
        queryClient.clear();
        navigate("/login", { replace: true });
      } catch {
        setLogoutError("Sign out could not be confirmed. Please retry.");
      } finally {
        setSigningOut(false);
      }
      return;
    }
    if (import.meta.env.DEV) {
      navigate("/demo");
    } else {
      navigate("/login");
    }
  };

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const activeLabel =
    ALL_NAV.find((n) => location.pathname === n.to || location.pathname.startsWith(n.to + "/"))?.label ?? "Overview";

  const authUser = useAuth.getState().user;
  const displayName = isLive() ? authUser?.name ?? "Owner" : "Arnav";
  const initials = isLive()
    ? (authUser?.name ?? "O")
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "AG";

  return (
    <div className="min-h-screen bg-surface">
      <div className="flex">
        {/* Desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col justify-between overflow-y-auto border-r border-line bg-white px-3 py-4 lg:flex">
          <div>
            <div className="px-2 pb-3">
              <BrandLogo />
            </div>
            <NavItems />
          </div>
          <SidebarFooter />
        </aside>

        <div className="min-w-0 flex-1">
          {/* Top bar */}
          <header className="sticky top-0 z-30 border-b border-line bg-white">
            <div className="flex h-14 items-center justify-between gap-3 px-4 md:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className="rounded-lg border border-line bg-white p-1.5 text-ink-700 hover:bg-cream-50 lg:hidden"
                  aria-label="Open navigation"
                >
                  <MenuIcon className="h-4 w-4" strokeWidth={1.75} />
                </button>
                <div className="hidden items-center gap-1.5 text-[13px] text-ink-500 sm:flex">
                  <span>Workspace</span>
                  <ChevronRight className="h-3.5 w-3.5 text-ink-400" strokeWidth={1.75} />
                  <span className="font-medium text-ink-900">{activeLabel}</span>
                </div>
                <div className="sm:hidden">
                  <BrandLogo />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="hidden text-xs text-ink-500 md:block md:pr-1">{longDate()}</div>

                <NavLink
                  to="/owner/orders"
                  className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white text-ink-600 transition-colors hover:bg-cream-50 hover:text-ink-900"
                  aria-label="Open orders and requests"
                >
                  <Bell className="h-4 w-4" strokeWidth={1.75} />
                  {requests > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-medium tabular-nums text-white">
                      {requests > 9 ? "9+" : requests}
                    </span>
                  )}
                </NavLink>

                <div className="flex items-center gap-2 rounded-lg border border-line bg-white py-1 pl-1 pr-2.5">
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-ink-900 text-[10px] font-semibold text-white">
                    {initials}
                  </span>
                  <div className="hidden text-xs leading-tight sm:block">
                    <div className="font-medium text-ink-900">{displayName}</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={signingOut}
                  onClick={() => void handleSignOut()}
                  aria-label={showDevSwitch ? "Switch role" : "Sign out"}
                  className="hidden h-9 items-center gap-1.5 rounded-lg border border-line bg-white px-3 text-xs font-medium text-ink-700 transition-colors hover:bg-cream-50 hover:text-ink-900 disabled:opacity-50 sm:inline-flex"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{signingOut ? "Signing out…" : showDevSwitch ? "Switch role" : "Sign out"}</span>
                </button>
              </div>
            </div>
            {logoutError && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs text-rose-800 md:px-6"
              >
                <span>{logoutError}</span>
                <button
                  type="button"
                  className="font-medium underline"
                  onClick={() => setLogoutError("")}
                >
                  Dismiss
                </button>
              </div>
            )}
          </header>

          <main className="mx-auto w-full max-w-[1440px] px-4 py-5 pb-16 md:px-6 md:py-6">
            <LiveStatus />
            <Outlet />
          </main>
        </div>
      </div>

      {/* Mobile drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink-950/40" onClick={() => setDrawerOpen(false)} />
          <div className="relative flex h-full w-[268px] max-w-[85vw] flex-col overflow-y-auto border-r border-line bg-white px-3 py-4 shadow-pop">
            <div className="flex items-center justify-between px-2 pb-3">
              <BrandLogo />
              <button
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-1.5 text-ink-500 hover:bg-cream-100 hover:text-ink-900"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <NavItems onNavigate={() => setDrawerOpen(false)} />
            <div className="mt-auto pt-4">
              <SidebarFooter />
              <button
                type="button"
                disabled={signingOut}
                onClick={() => {
                  setDrawerOpen(false);
                  void handleSignOut();
                }}
                className="btn-outline mt-3 min-h-[44px] w-full justify-start gap-2 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                {signingOut ? "Signing out…" : showDevSwitch ? "Switch role" : "Sign out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
