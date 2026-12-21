import { lazy } from 'react';
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom';
import { AppShell } from '@/features/qr-ordering/app/AppShell';

const EntryPage = lazy(() => import('@/features/qr-ordering/features/session/EntryPage'));
const HomePage = lazy(() => import('@/features/qr-ordering/features/home/HomePage'));
const MenuPage = lazy(() => import('@/features/qr-ordering/features/menu/MenuPage'));
const SearchPage = lazy(() => import('@/features/qr-ordering/features/search/SearchPage'));
const ItemDetailPage = lazy(() => import('@/features/qr-ordering/features/menu/ItemDetailPage'));
const CartPage = lazy(() => import('@/features/qr-ordering/features/cart/CartPage'));
const ReviewPage = lazy(() => import('@/features/qr-ordering/features/cart/ReviewPage'));
const OrdersPage = lazy(() => import('@/features/qr-ordering/features/orders/OrdersPage'));
const BillPage = lazy(() => import('@/features/qr-ordering/features/bill/BillPage'));
const PaymentStatusPage = lazy(() => import('@/features/qr-ordering/features/bill/PaymentStatusPage'));

const devPreviewRoutes: RouteObject[] = [];
if (import.meta.env.DEV) {
  const DesignPreviewPage = lazy(() => import('@/features/qr-ordering/features/preview/DesignPreviewPage'));
  devPreviewRoutes.push({ path: '/qr/__preview', element: <DesignPreviewPage /> });
}

const childRoutes: RouteObject[] = [
  { path: '/qr/t/:token', element: <EntryPage /> },
  { path: '/qr', element: <HomePage /> },
  { path: '/qr/menu', element: <MenuPage /> },
  { path: '/qr/search', element: <SearchPage /> },
  { path: '/qr/item/:id', element: <ItemDetailPage /> },
  { path: '/qr/cart', element: <CartPage /> },
  { path: '/qr/review', element: <ReviewPage /> },
  { path: '/qr/orders', element: <OrdersPage /> },
  { path: '/qr/bill', element: <BillPage /> },
  { path: '/qr/payment/status', element: <PaymentStatusPage /> },
  ...devPreviewRoutes,
  { path: '*', element: <Navigate to="/qr" replace /> },
];

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: childRoutes,
  },
]);
