import { useMemo } from "react";
import { useStore } from "@/store/useStore";
import { useQrStore } from "../state/qrStore";
import type { QrSession } from "../types";
import type { Bill, CartLine, CustomerOrder, RequestType } from "@/types";

const EMPTY_CART: CartLine[] = [];

export function useQrData(session: Pick<QrSession, "tableToken" | "demo">) {
  const isDemo = session.demo;
  const tableId = session.tableToken;

  const storeCart = useStore((s) => s.carts[tableId] ?? EMPTY_CART);
  const storeOrders = useStore((s) => s.orders);
  const storeBills = useStore((s) => s.bills);
  const storeAddToCart = useStore((s) => s.addToCart);
  const storeUpdateCartQty = useStore((s) => s.updateCartQty);
  const storeSetCartQty = useStore((s) => s.setCartQty);
  const storeRemoveCartLine = useStore((s) => s.removeCartLine);
  const storeClearCart = useStore((s) => s.clearCart);
  const storeCreateOrderBatch = useStore((s) => s.createOrderBatch);
  const storeRequestTableBill = useStore((s) => s.requestTableBill);
  const storeOrderingLocked = useStore((s) => s.orderingLocked);
  const storeCreateServiceRequest = useStore((s) => s.createServiceRequest);

  const demoCart = useQrStore((s) => s.demoCarts[tableId] ?? EMPTY_CART);
  const demoOrders = useQrStore((s) => s.demoOrders);
  const demoBills = useQrStore((s) => s.demoBills);
  const addToDemoCart = useQrStore((s) => s.addToDemoCart);
  const updateDemoCartQty = useQrStore((s) => s.updateDemoCartQty);
  const setDemoCartQty = useQrStore((s) => s.setDemoCartQty);
  const removeDemoCartLine = useQrStore((s) => s.removeDemoCartLine);
  const clearDemoCart = useQrStore((s) => s.clearDemoCart);
  const createDemoOrderBatch = useQrStore((s) => s.createDemoOrderBatch);
  const requestDemoBill = useQrStore((s) => s.requestDemoBill);

  const cart = isDemo ? demoCart : storeCart;

  const orders: CustomerOrder[] = useMemo(() => {
    const src = isDemo ? demoOrders : storeOrders;
    return src.filter((o) => o.tableId === tableId);
  }, [isDemo, demoOrders, storeOrders, tableId]);

  const bills: Bill[] = useMemo(() => {
    const src = isDemo ? demoBills : storeBills;
    return src.filter((b) => b.tableId === tableId);
  }, [isDemo, demoBills, storeBills, tableId]);

  const pendingBill = useMemo(
    () => bills.find((b) => b.status === "PENDING"),
    [bills]
  );

  const latestPaidBill = useMemo(
    () => bills.find((b) => b.status === "PAID"),
    [bills]
  );

  const isOrderingLocked = isDemo
    ? Boolean(pendingBill)
    : storeOrderingLocked(tableId);

  return {
    isDemo,
    cart,
    orders,
    bills,
    pendingBill,
    latestPaidBill,
    isOrderingLocked,
    addToCart: (line: Omit<CartLine, "id">) =>
      isDemo ? addToDemoCart(tableId, line) : storeAddToCart(tableId, line),
    updateCartQty: (lineId: string, delta: number) =>
      isDemo
        ? updateDemoCartQty(tableId, lineId, delta)
        : storeUpdateCartQty(tableId, lineId, delta),
    setCartQty: (lineId: string, qty: number) =>
      isDemo
        ? setDemoCartQty(tableId, lineId, qty)
        : storeSetCartQty(tableId, lineId, qty),
    removeCartLine: (lineId: string) =>
      isDemo
        ? removeDemoCartLine(tableId, lineId)
        : storeRemoveCartLine(tableId, lineId),
    clearCart: () => (isDemo ? clearDemoCart(tableId) : storeClearCart(tableId)),
    createOrderBatch: (waiterName: string, note?: string) =>
      isDemo
        ? createDemoOrderBatch(tableId, waiterName, note)
        : storeCreateOrderBatch(tableId, waiterName, note),
    requestBill: () =>
      isDemo ? requestDemoBill(tableId) : storeRequestTableBill(tableId),
    createServiceRequest: (type: RequestType, message: string) => {
      if (isDemo) return;
      storeCreateServiceRequest(tableId, type, message);
    },
  };
}
