import KitchenLive from "@/features/phase2/KitchenLive";
import ReportsLive from "@/features/phase2/ReportsLive";
import { CashierLive, ShiftManagement } from "@/features/phase2/StaffWorkspaces";
import { useAuth } from "@/api/client";
import { StaffGate, AssignedTableGate, DeferredLive } from "@/components/common/LiveSession";
import LiveDining from "@/features/live/LiveDining";
import LiveReceipt from "@/features/live/LiveReceipt";
import { Routes, Route, Navigate } from "react-router-dom";
import OwnerLayout from "@/layouts/OwnerLayout";

import DemoGate from "@/pages/auth/DemoGate";
import Login from "@/pages/auth/Login";
import NotFound from "@/pages/auth/NotFound";

import OwnerDashboard from "@/pages/owner/Dashboard";
import Floor from "@/pages/owner/Floor";
import Orders from "@/pages/owner/Orders";
import Menu from "@/pages/owner/Menu";
import Team from "@/pages/owner/Team";
import Billing from "@/pages/owner/Billing";
import Reports from "@/pages/owner/Reports";
import Settings from "@/pages/owner/Settings";

import KitchenOrders from "@/pages/kitchen/KitchenOrders";

import WaiterHome from "@/pages/waiter/WaiterHome";
import WaiterTables from "@/pages/waiter/WaiterTables";
import WaiterTableService from "@/pages/waiter/WaiterTableService";
import WaiterRequests from "@/pages/waiter/WaiterRequests";
import WaiterOnboarding from "@/pages/waiter/WaiterOnboarding";
import WaiterProfile from "@/pages/waiter/WaiterProfile";

import GuestMenu from "@/pages/guest/GuestMenu";
import DishCustomize from "@/pages/guest/DishCustomize";
import GuestCart from "@/pages/guest/GuestCart";
import GuestOrders from "@/pages/guest/GuestOrders";
import GuestBill from "@/pages/guest/GuestBill";
import GuestBook from "@/pages/guest/GuestBook";

import GamesHubPage from "@/features/table-games/pages/GamesHubPage";
import GameFlowPage from "@/features/table-games/pages/GameFlowPage";
import JoinRoomPage from "@/features/table-games/pages/JoinRoomPage";

import QrEntryPage from "@/features/qr-ordering/pages/QrEntryPage";
import QrSessionLayout from "@/features/qr-ordering/pages/QrSessionLayout";
import QrWelcomePage from "@/features/qr-ordering/pages/WelcomePage";
import QrMenuPage from "@/features/qr-ordering/pages/MenuPage";
import QrSearchPage from "@/features/qr-ordering/pages/SearchPage";
import QrDishPage from "@/features/qr-ordering/pages/DishPage";
import QrCartPage from "@/features/qr-ordering/pages/CartPage";
import QrCheckoutPage from "@/features/qr-ordering/pages/CheckoutPage";
import QrOrdersPage from "@/features/qr-ordering/pages/OrdersPage";
import QrOrderConfirmedPage from "@/features/qr-ordering/pages/OrderConfirmedPage";
import QrOrderTrackingPage from "@/features/qr-ordering/pages/OrderTrackingPage";
import QrRewardsPage from "@/features/qr-ordering/pages/RewardsPage";
import QrBillPage from "@/features/qr-ordering/pages/BillPage";
import QrPaymentPage from "@/features/qr-ordering/pages/PaymentPage";
import QrPaymentResultPage from "@/features/qr-ordering/pages/PaymentResultPage";

export default function App() {
 const live=useAuth(s=>s.mode)==="live";
  return (
    <Routes>
      <Route path="/" element={<Navigate to={import.meta.env.DEV ? "/demo" : "/login"} replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/set-password" element={<Login />} />
      <Route path="/t/:token" element={<LiveDining />} />
      <Route path="/receipt/:token" element={<LiveReceipt />} />
      <Route path="/demo" element={<DemoGate />} />

      {/* Owner (desktop) */}
      <Route path="/owner" element={<StaffGate admin><OwnerLayout /></StaffGate>}>
        <Route index element={<Navigate to="/owner/dashboard" replace />} />
        <Route path="dashboard" element={<OwnerDashboard />} />
        <Route path="floor" element={<Floor />} />
        <Route path="orders" element={<Orders />} />
        <Route path="menu" element={<Menu />} />
        <Route path="team" element={<Team />} />
        <Route path="billing" element={<Billing />} />
        <Route path="reports" element={live?<ReportsLive/>:<Reports/>} />
        <Route path="shifts" element={<ShiftManagement/>}/>
        <Route path="settings" element={<DeferredLive><Settings /></DeferredLive>} />
      </Route>

      {/* Kitchen */}
      <Route path="/kitchen/orders" element={live?<StaffGate admin><KitchenLive/></StaffGate>:<KitchenOrders/>} />
      <Route path="/kitchen" element={<Navigate to="/kitchen/orders" replace />} />

      <Route path="/cashier" element={<StaffGate><CashierLive/></StaffGate>}/>
      <Route path="/waiter/shifts" element={<StaffGate><ShiftManagement/></StaffGate>}/>
      {/* Waiter (mobile) */}
      <Route path="/waiter/home" element={<StaffGate><WaiterHome /></StaffGate>} />
      <Route path="/waiter/tables" element={<StaffGate><WaiterTables /></StaffGate>} />
      <Route path="/waiter/tables/:tableId" element={<StaffGate><AssignedTableGate><WaiterTableService /></AssignedTableGate></StaffGate>} />
      <Route path="/waiter/requests" element={<StaffGate><WaiterRequests /></StaffGate>} />
      <Route path="/waiter/onboarding" element={<WaiterOnboarding />} />
      <Route path="/waiter/profile" element={<StaffGate><WaiterProfile /></StaffGate>} />
      <Route path="/waiter" element={<Navigate to="/waiter/home" replace />} />

      {/* Guest (mobile) */}
      <Route path="/guest/t/:tableCode" element={<GuestMenu />} />
      <Route path="/guest/t/:tableCode/item/:itemId" element={<DishCustomize />} />
      <Route path="/guest/t/:tableCode/cart" element={<GuestCart />} />
      <Route path="/guest/t/:tableCode/orders" element={<GuestOrders />} />
      <Route path="/guest/t/:tableCode/games" element={<GamesHubPage />} />
      <Route path="/guest/t/:tableCode/games/join" element={<JoinRoomPage />} />
      <Route path="/guest/t/:tableCode/games/:gameId" element={<GameFlowPage />} />
      <Route path="/guest/t/:tableCode/bill" element={<GuestBill />} />
      <Route path="/guest/book" element={<GuestBook />} />
      <Route path="/guest" element={<Navigate to="/guest/book" replace />} />

      {/* Premium QR ordering experience */}
      <Route path="/qr/:restaurantSlug/:tableToken" element={<QrSessionLayout />}>
        <Route index element={<QrWelcomePage />} />
        <Route path="menu" element={<QrMenuPage />} />
        <Route path="menu/:itemId" element={<QrDishPage />} />
        <Route path="search" element={<QrSearchPage />} />
        <Route path="cart" element={<QrCartPage />} />
        <Route path="checkout" element={<QrCheckoutPage />} />
        <Route path="orders" element={<QrOrdersPage />} />
        <Route path="order/:orderId" element={<QrOrderTrackingPage />} />
        <Route path="order/:orderId/confirmed" element={<QrOrderConfirmedPage />} />
        <Route path="rewards" element={<QrRewardsPage />} />
        <Route path="bill" element={<QrBillPage />} />
        <Route path="pay" element={<QrPaymentPage />} />
        <Route path="pay/result/:paymentId" element={<QrPaymentResultPage />} />
      </Route>
      <Route path="/qr" element={<QrEntryPage />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
