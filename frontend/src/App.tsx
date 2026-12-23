/**
 * Top-level application router and global providers (TanStack Query, Framer Motion config).
 *
 * Separates lazy-loaded route trees across authentication, Owner/Manager admin workspaces,
 * Kitchen Display System, Cashier workspace, Waiter mobile views, legacy public receipts, and
 * canonical `/qr/*` guest ordering routes. Role enforcement is handled server-side and mirrored
 * client-side via `StaffGate` / `AssignedTableGate`.
 */
import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import { useAuth } from "@/api/client";
import { StaffGate, AssignedTableGate, DeferredLive } from "@/components/common/LiveSession";
import { queryClient } from "@/features/qr-ordering/app/queryClient";
import { AppShell as QrAppShell } from "@/features/qr-ordering/app/AppShell";

import OwnerLayout from "@/layouts/OwnerLayout";
import NotFound from "@/pages/auth/NotFound";

// Lazy-loaded route chunks (Task C: reduce initial JS payload)
const DemoGate = lazy(() => import("@/pages/auth/DemoGate"));
const Login = lazy(() => import("@/pages/auth/Login"));

const OwnerDashboard = lazy(() => import("@/pages/owner/Dashboard"));
const Floor = lazy(() => import("@/pages/owner/Floor"));
const Reservations = lazy(() => import("@/pages/owner/Reservations"));
const Orders = lazy(() => import("@/pages/owner/Orders"));
const Menu = lazy(() => import("@/pages/owner/Menu"));
const Team = lazy(() => import("@/pages/owner/Team"));
const Billing = lazy(() => import("@/pages/owner/Billing"));
const Payments = lazy(() => import("@/pages/owner/Payments"));
const Reports = lazy(() => import("@/pages/owner/Reports"));
const Settings = lazy(() => import("@/pages/owner/Settings"));
const CustomersPage = lazy(() => import("@/features/crm/CustomersPage"));
const CustomerDetailPage = lazy(() => import("@/features/crm/CustomerDetailPage"));
const CrmDemoAccessNotice = lazy(() =>
  import("@/features/crm/CrmDemoAccessNotice").then((m) => ({ default: m.CrmDemoAccessNotice }))
);

const KitchenOrders = lazy(() => import("@/pages/kitchen/KitchenOrders"));
const KitchenLive = lazy(() => import("@/features/phase2/KitchenLive"));
const ReportsLive = lazy(() => import("@/features/phase2/ReportsLive"));
const CashierLive = lazy(() =>
  import("@/features/phase2/StaffWorkspaces").then((m) => ({ default: m.CashierLive }))
);
const ShiftManagement = lazy(() =>
  import("@/features/phase2/StaffWorkspaces").then((m) => ({ default: m.ShiftManagement }))
);

const LiveDining = lazy(() => import("@/features/live/LiveDining"));
const LiveReceipt = lazy(() => import("@/features/live/LiveReceipt"));

const WaiterHome = lazy(() => import("@/pages/waiter/WaiterHome"));
const WaiterTables = lazy(() => import("@/pages/waiter/WaiterTables"));
const WaiterTableService = lazy(() => import("@/pages/waiter/WaiterTableService"));
const WaiterRequests = lazy(() => import("@/pages/waiter/WaiterRequests"));
const WaiterOnboarding = lazy(() => import("@/pages/waiter/WaiterOnboarding"));
const WaiterProfile = lazy(() => import("@/pages/waiter/WaiterProfile"));
const WaiterShifts = lazy(() => import("@/pages/waiter/WaiterShifts"));

const GuestBook = lazy(() => import("@/pages/guest/GuestBook"));
const GamesHubPage = lazy(() => import("@/features/table-games/pages/GamesHubPage"));
const GameFlowPage = lazy(() => import("@/features/table-games/pages/GameFlowPage"));
const JoinRoomPage = lazy(() => import("@/features/table-games/pages/JoinRoomPage"));

const QrEntryPage = lazy(() => import("@/features/qr-ordering/features/session/EntryPage"));
const QrHomePage = lazy(() => import("@/features/qr-ordering/features/home/HomePage"));
const QrMenuPage = lazy(() => import("@/features/qr-ordering/features/menu/MenuPage"));
const QrSearchPage = lazy(() => import("@/features/qr-ordering/features/search/SearchPage"));
const QrItemDetailPage = lazy(() => import("@/features/qr-ordering/features/menu/ItemDetailPage"));
const QrCartPage = lazy(() => import("@/features/qr-ordering/features/cart/CartPage"));
const QrReviewPage = lazy(() => import("@/features/qr-ordering/features/cart/ReviewPage"));
const QrOrdersPage = lazy(() => import("@/features/qr-ordering/features/orders/OrdersPage"));
const QrBillPage = lazy(() => import("@/features/qr-ordering/features/bill/BillPage"));
const QrPaymentStatusPage = lazy(() =>
  import("@/features/qr-ordering/features/bill/PaymentStatusPage")
);

function RouteLoading() {
  return (
    <div className="flex min-h-[240px] w-full flex-col items-center justify-center gap-3 p-6" role="status">
      <img
        src="/images/eatinsite-logo.webp"
        alt="eatinsite"
        className="h-6 w-auto object-contain mix-blend-multiply opacity-85"
      />
      <div className="flex items-center gap-2.5 text-sm text-ink-500">
        <span className="h-2.5 w-2.5 rounded-full bg-brand-600/80" />
        <span>Loading view…</span>
      </div>
    </div>
  );
}

/**
 * Task D: Redirects legacy printed /guest/t/:tableCode/* QR URLs to the canonical
 * /qr/t/:tableCode route, preserving exact token segment, search, and hash without logging.
 */
export function LegacyGuestRedirect({ subpath = "" }: { subpath?: string }) {
  const { tableCode = "", itemId } = useParams();
  const location = useLocation();
  const trimmed = tableCode.trim();
  const targetPath =
    subpath === "item" && itemId
      ? `/qr/item/${encodeURIComponent(itemId)}`
      : subpath
        ? `/qr/${subpath}`
        : trimmed
          ? `/qr/t/${encodeURIComponent(trimmed)}`
          : "/qr";

  return (
    <Navigate
      to={{
        pathname: targetPath,
        search: location.search,
        hash: location.hash,
      }}
      replace
    />
  );
}

const IS_DEV = Boolean(import.meta.env.DEV);

export function LiveQrEntryRedirect() {
  const { token } = useParams<{ token: string }>();
  return <Navigate to={token ? `/qr/t/${encodeURIComponent(token)}` : '/qr'} replace />;
}

export default function App() {
  const live = useAuth((s) => s.mode) === "live";
  const defaultEntry = IS_DEV ? "/demo" : "/login";

  return (
    <QueryClientProvider client={queryClient}>
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/" element={<Navigate to={defaultEntry} replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/set-password" element={<Login />} />
        <Route path="/t/:token" element={<LiveQrEntryRedirect />} />
        <Route path="/receipt/:token" element={<LiveReceipt />} />
        {IS_DEV ? (
          <Route path="/demo" element={<DemoGate />} />
        ) : (
          <Route path="/demo" element={<Navigate to="/login" replace />} />
        )}

        {/* Owner (desktop) */}
        <Route
          path="/owner"
          element={
            <StaffGate admin>
              <OwnerLayout />
            </StaffGate>
          }
        >
          <Route index element={<Navigate to="/owner/dashboard" replace />} />
          <Route path="dashboard" element={<OwnerDashboard />} />
          <Route path="floor" element={<Floor />} />
          <Route path="reservations" element={<Reservations />} />
          <Route path="orders" element={<Orders />} />
          <Route path="menu" element={<Menu />} />
          <Route path="team" element={<Team />} />
          <Route path="billing" element={<Billing />} />
          <Route path="payments" element={<Payments />} />
          <Route path="reports" element={live ? <ReportsLive /> : <Reports />} />
          <Route path="customers" element={live ? <CustomersPage /> : <CrmDemoAccessNotice />} />
          <Route
            path="customers/:id"
            element={live ? <CustomerDetailPage /> : <CrmDemoAccessNotice />}
          />
          <Route path="shifts" element={<ShiftManagement />} />
          <Route
            path="settings"
            element={
              <DeferredLive>
                <Settings />
              </DeferredLive>
            }
          />
        </Route>

        {/* Kitchen */}
        <Route
          path="/kitchen/orders"
          element={
            live ? (
              <StaffGate kitchen>
                <KitchenLive />
              </StaffGate>
            ) : (
              <KitchenOrders />
            )
          }
        />
        <Route path="/kitchen" element={<Navigate to="/kitchen/orders" replace />} />

        <Route
          path="/cashier"
          element={
            <StaffGate>
              <CashierLive />
            </StaffGate>
          }
        />
        <Route
          path="/waiter/shifts"
          element={
            <StaffGate>
              <WaiterShifts />
            </StaffGate>
          }
        />

        {/* Waiter (mobile) */}
        <Route
          path="/waiter/home"
          element={
            <StaffGate>
              <WaiterHome />
            </StaffGate>
          }
        />
        <Route
          path="/waiter/tables"
          element={
            <StaffGate>
              <WaiterTables />
            </StaffGate>
          }
        />
        <Route
          path="/waiter/tables/:tableId"
          element={
            <StaffGate>
              <AssignedTableGate>
                <WaiterTableService />
              </AssignedTableGate>
            </StaffGate>
          }
        />
        <Route
          path="/waiter/requests"
          element={
            <StaffGate>
              <WaiterRequests />
            </StaffGate>
          }
        />
        <Route path="/waiter/onboarding" element={<WaiterOnboarding />} />
        <Route
          path="/waiter/profile"
          element={
            <StaffGate>
              <WaiterProfile />
            </StaffGate>
          }
        />
        <Route path="/waiter" element={<Navigate to="/waiter/home" replace />} />

        {/* Legacy /guest/t/* routes redirected safely to canonical /qr/* (Task D) */}
        <Route path="/guest/t/:tableCode" element={<LegacyGuestRedirect />} />
        <Route path="/guest/t/:tableCode/item/:itemId" element={<LegacyGuestRedirect subpath="item" />} />
        <Route path="/guest/t/:tableCode/cart" element={<LegacyGuestRedirect subpath="cart" />} />
        <Route path="/guest/t/:tableCode/orders" element={<LegacyGuestRedirect subpath="orders" />} />
        <Route path="/guest/t/:tableCode/bill" element={<LegacyGuestRedirect subpath="bill" />} />
        {/* Table Games remain reachable under /guest/t/:tableCode/games */}
        <Route path="/guest/t/:tableCode/games" element={<GamesHubPage />} />
        <Route path="/guest/t/:tableCode/games/join" element={<JoinRoomPage />} />
        <Route path="/guest/t/:tableCode/games/:gameId" element={<GameFlowPage />} />
        <Route path="/guest/book" element={<GuestBook />} />
        <Route path="/guest" element={<Navigate to="/guest/book" replace />} />

        {/* Canonical QR ordering experience */}
        <Route
          path="/qr"
          element={
            <MotionConfig reducedMotion="user">
              <QrAppShell />
            </MotionConfig>
          }
        >
          <Route index element={<QrHomePage />} />
          <Route path=":restaurantSlug/:tableToken" element={<QrEntryPage />} />
          <Route path="t/:token" element={<QrEntryPage />} />
          <Route path="menu" element={<QrMenuPage />} />
          <Route path="search" element={<QrSearchPage />} />
          <Route path="item/:id" element={<QrItemDetailPage />} />
          <Route path="cart" element={<QrCartPage />} />
          <Route path="review" element={<QrReviewPage />} />
          <Route path="orders" element={<QrOrdersPage />} />
          <Route path="bill" element={<QrBillPage />} />
          <Route path="payment/status" element={<QrPaymentStatusPage />} />
          <Route path="*" element={<Navigate to="/qr" replace />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
    </QueryClientProvider>
  );
}
