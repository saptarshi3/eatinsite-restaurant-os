import { productRequest } from "@/api/client";

export type KitchenItemStatus =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "READY"
  | "SERVED"
  | "CANCELLED";

export interface KitchenItem {
  id: string;
  menuItemId: string;
  name: string;
  qty: number;
  status: KitchenItemStatus;
  notes: string | null;
  acceptedAt: string | null;
  preparingAt: string | null;
  readyAt: string | null;
  servedAt: string | null;
}

export interface KitchenOrder {
  id: string;
  tableId: string;
  tableNumber: number;
  batchNo: number;
  status: KitchenItemStatus;
  placedBy: string;
  placedAt: string;
  estimatedReadyAt: string | null;
  totalItems: number;
  readyItems: number;
  pendingItems: number;
  items: KitchenItem[];
}

export interface KitchenMetrics {
  queuedOrders: number;
  acceptedOrders: number;
  preparingOrders: number;
  readyOrders: number;
  totalActiveOrders: number;
  completedToday: number;
  averagePrepSeconds: number | null;
  longestWaitSeconds: number | null;
}

export const kitchenApi = {
  orders: (includeCompleted = false) =>
    productRequest<KitchenOrder[]>(
      `/api/kitchen/orders${includeCompleted ? "?includeCompleted=true" : ""}`
    ),
  metrics: () => productRequest<KitchenMetrics>("/api/kitchen/metrics"),
  transitionItem: (id: string, status: KitchenItemStatus) =>
    productRequest<void>(`/api/kitchen/items/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  cancelItem: (id: string, reason: string) =>
    productRequest<void>(`/api/kitchen/items/${encodeURIComponent(id)}/cancel`, {
      method: "PATCH",
      body: JSON.stringify({ reason }),
    }),
};
