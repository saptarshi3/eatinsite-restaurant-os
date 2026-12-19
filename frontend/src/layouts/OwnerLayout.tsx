import { SignOutButton } from "@/components/common/SignOutButton";
import { LiveStatus } from "@/components/common/LiveSession";
import { useAuth, logout } from "@/api/client";
import { useEffect, useState } from "react";

import { NavLink, Outlet, useLocation } from "react-router-dom";

import {

  LayoutDashboard, Grid3X3, ReceiptText, BookOpen, Users, IndianRupee,

  BarChart3, Settings as SettingsIcon, HelpCircle, Bell, Menu as MenuIcon, X,

  CookingPot, ChevronRight, LogOut,

} from "lucide-react";

import { BrandLogo } from "@/components/common/ui";

import { RESTAURANT } from "@/data/seed";

import { useProductStore as useStore, currentStaffId, isLive } from "@/store/useProductStore";

import { longDate } from "@/utils/format";



type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; badge?: "pending" | "requests" };



const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [

  {

    label: "Operations",

    items: [

      { to: "/owner/dashboard", label: "Overview", icon: LayoutDashboard },

      { to: "/owner/floor", label: "Floor & tables", icon: Grid3X3 },

      { to: "/owner/orders", label: "Orders", icon: ReceiptText, badge: "requests" },

      { to: "/kitchen/orders", label: "Kitchen display", icon: CookingPot },

    ],

  },

  {

    label: "Management",

    items: [

      { to: "/owner/menu", label: "Menu", icon: BookOpen },

      { to: "/owner/team", label: "Team & payments", icon: Users, badge: "pending" },

      { to: "/owner/billing", label: "Billing", icon: IndianRupee },

    ],

  },

  {

    label: "Business",

    items: [

      { to: "/owner/reports", label: "Reports", icon: BarChart3 },
      { to: "/owner/shifts", label: "Shifts & roles", icon: Users },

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

            {group.items.filter(n => !isLive() || !["/owner/settings"].includes(n.to)).map((n) => {

              const count = n.badge === "pending" ? pending : n.badge === "requests" ? requests : 0;

              return (

                <NavLink

                  key={n.to}

                  to={n.to}

                  onClick={onNavigate}

                  className={({ isActive }) => `nav-link ${isActive ? "nav-link-active" : ""}`}

                >

                  <n.icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} />

                  <span className="truncate">{n.label}</span>

                  {count > 0 && (

                    <span className="ml-auto min-w-[20px] rounded-full bg-brand-100 px-1.5 py-0.5 text-center text-[10px] font-extrabold text-brand-800">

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

  return (

    <div className="mt-6 flex flex-col gap-3">

      <div className="rounded-2xl bg-cream-100 p-3.5">

        <div className="flex items-center gap-2.5">

          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-brand-700 shadow-card">

            <HelpCircle className="h-4 w-4" />

          </span>

          <div className="text-xs leading-tight">

            <div className="font-bold text-ink-900">Need a hand?</div>

            <div className="text-ink-500">We're here to help</div>

          </div>

        </div>

      </div>

      <div className="flex items-center gap-3 rounded-2xl border border-line/70 bg-white p-3">

        <div className="gradient-ink flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold text-white">

          G

        </div>

        <div className="min-w-0 text-xs leading-tight">

          <div className="truncate font-bold">{useAuth.getState().mode === "live" ? useAuth.getState().user?.restaurantName ?? "Restaurant" : RESTAURANT.name}</div>

          <div className="truncate text-ink-500">

            {RESTAURANT.city} · {RESTAURANT.branch}

          </div>

        </div>

      </div>

    </div>

  );

}



export default function OwnerLayout() {

  const [drawerOpen, setDrawerOpen] = useState(false);

  const location = useLocation();

  const { requests } = useBadges();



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



  return (

    <div className="min-h-screen bg-surface">

      <div className="flex">

        {/* Desktop sidebar */}

        <aside className="sticky top-0 hidden h-screen w-[258px] shrink-0 flex-col justify-between overflow-y-auto border-r border-line/80 bg-cream-50 px-4 py-5 lg:flex">

          <div>

            <div className="px-2 pb-4">

              <BrandLogo />

            </div>

            <NavItems />

          </div>

          <SidebarFooter /><SignOutButton />

        </aside>



        <div className="min-w-0 flex-1">

          {/* Top bar */}

          <header className="sticky top-0 z-30 border-b border-line/70 bg-surface/85 backdrop-blur-md">

            <div className="flex h-16 items-center justify-between gap-3 px-4 md:px-6 lg:px-8">

              <div className="flex min-w-0 items-center gap-3">

                <button

                  type="button"

                  onClick={() => setDrawerOpen(true)}

                  className="rounded-xl border border-line bg-white p-2 text-ink-700 lg:hidden"

                  aria-label="Open navigation"

                >

                  <MenuIcon className="h-5 w-5" />

                </button>

                <div className="hidden items-center gap-1.5 text-[13px] font-semibold text-ink-400 sm:flex">

                  <span>Workspace</span>

                  <ChevronRight className="h-3.5 w-3.5" />

                  <span className="font-bold text-ink-900">{activeLabel}</span>

                </div>

                <div className="sm:hidden">

                  <BrandLogo subtitle="RESTAURANT OS" />

                </div>

              </div>



              <div className="flex items-center gap-2 sm:gap-3">

                <div className="hidden rounded-full border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink-500 md:block">

                  {longDate()}

                </div>

                <NavLink

                  to="/owner/orders"

                  className="relative rounded-full border border-line bg-white p-2.5 text-ink-700 transition hover:text-ink-900"

                  aria-label="Open orders and requests"

                >

                  <Bell className="h-[18px] w-[18px]" />

                  {requests > 0 && (

                    <span className="absolute right-1.5 top-1.5 flex h-2 w-2">

                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coral-500 opacity-60" />

                      <span className="relative inline-flex h-2 w-2 rounded-full bg-coral-500" />

                    </span>

                  )}

                </NavLink>

                <div className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2.5">

                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-ink-900 text-[11px] font-extrabold text-white">

                    {isLive() ? (useAuth.getState().user?.name ?? "S").split(" ").map(p => p[0]).join("").slice(0,2) : "AG"}
                  </span>

                  <div className="hidden text-xs leading-tight sm:block">

                    <div className="font-bold">{isLive() ? useAuth.getState().user?.name : "Arnav"}</div>

                    <div className="text-[10px] text-ink-400">Owner</div>

                  </div>

                </div>

              </div>

            </div>

          </header>



          <main className="mx-auto w-full max-w-[1440px] px-4 py-6 pb-16 md:px-6 md:py-8 lg:px-8">

            <LiveStatus /><Outlet />

          </main>

        </div>

      </div>



      {/* Mobile drawer */}

      {drawerOpen && (

        <div className="fixed inset-0 z-50 lg:hidden">

          <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />

          <div className="relative flex h-full w-[300px] max-w-[85vw] flex-col overflow-y-auto bg-cream-50 px-4 py-5 shadow-pop">

            <div className="flex items-center justify-between px-2 pb-3">

              <BrandLogo />

              <button

                onClick={() => setDrawerOpen(false)}

                className="rounded-full p-2 text-ink-500 hover:bg-cream-200"

                aria-label="Close navigation"

              >

                <X className="h-5 w-5" />

              </button>

            </div>

            <NavItems onNavigate={() => setDrawerOpen(false)} />

            <div className="mt-auto pt-6">

              <SidebarFooter /><SignOutButton />

              

            </div>

          </div>

        </div>

      )}

    </div>

  );

}

