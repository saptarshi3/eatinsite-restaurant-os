import { create } from 'zustand';
import type { OrderBatch } from '@/features/qr-ordering/types/api';

export type ActiveSheetType =
  'call-waiter' | 'settings' | 'join-code' | 'reorder' | 'table-connect' | null;

export type WsConnectionStatus =
  'connected' | 'connecting' | 'reconnecting' | 'polling' | 'disconnected';

export type ToastVariant = 'default' | 'success' | 'warning' | 'danger';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void;
}

export interface TargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FlyingItemState {
  id: string;
  startX: number;
  startY: number;
  label?: string;
}

export interface UiState {
  toasts: ToastMessage[];
  activeSheet: ActiveSheetType;
  reorderBatch: OrderBatch | null;
  callWaiterDefaultType: string | null;
  wsStatus: WsConnectionStatus;
  isOnline: boolean;
  cartBadgeTargetRect: TargetRect | null;
  flyingItem: FlyingItemState | null;

  addToast: (toast: Omit<ToastMessage, 'id'>) => string;
  dismissToast: (id: string) => void;
  clearToasts: () => void;

  openSheet: (sheet: Exclude<ActiveSheetType, null>) => void;
  openReorderForBatch: (batch: OrderBatch) => void;
  openCallWaiter: (defaultType?: string) => void;
  closeSheet: () => void;

  setWsStatus: (status: WsConnectionStatus) => void;
  setIsOnline: (online: boolean) => void;
  setCartBadgeTargetRect: (rect: TargetRect | null) => void;
  triggerFlyingItem: (item: Omit<FlyingItemState, 'id'>) => void;
  clearFlyingItem: (id?: string) => void;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export const useUiStore = create<UiState>((set) => ({
  toasts: [],
  activeSheet: null,
  reorderBatch: null,
  callWaiterDefaultType: null,
  wsStatus: 'disconnected',
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  cartBadgeTargetRect: null,
  flyingItem: null,

  addToast: (toast) => {
    const id = generateId();
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, variant: 'default', durationMs: 3600, ...toast }],
    }));
    return id;
  },

  dismissToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },

  clearToasts: () => set({ toasts: [] }),

  openSheet: (sheet) => set({ activeSheet: sheet }),
  openReorderForBatch: (batch) => set({ activeSheet: 'reorder', reorderBatch: batch }),
  openCallWaiter: (defaultType) =>
    set({ activeSheet: 'call-waiter', callWaiterDefaultType: defaultType ?? null }),
  closeSheet: () => set({ activeSheet: null, reorderBatch: null, callWaiterDefaultType: null }),

  setWsStatus: (wsStatus) => set({ wsStatus }),
  setIsOnline: (isOnline) => set({ isOnline }),
  setCartBadgeTargetRect: (cartBadgeTargetRect) => set({ cartBadgeTargetRect }),

  triggerFlyingItem: (item) => {
    const id = generateId();
    set({ flyingItem: { id, ...item } });
  },

  clearFlyingItem: (id) => {
    set((state) => {
      if (!id || state.flyingItem?.id === id) {
        return { flyingItem: null };
      }
      return state;
    });
  },
}));
