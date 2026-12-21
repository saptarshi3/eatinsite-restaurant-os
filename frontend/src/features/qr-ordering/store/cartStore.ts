/**
 * Memory-only Zustand store tracking guest cart state, the active order `idempotencyKey`, and any
 * `pendingSubmission` snapshot retained after an ambiguous network response for safe retry.
 */
import { create } from 'zustand';
import type { CartItem, CartResponse, MenuItem, SelectedModifier } from '@/features/qr-ordering/types/api';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0;
    const v = char === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function modifiersMatch(a?: SelectedModifier[], b?: SelectedModifier[]): boolean {
  const listA = a ?? [];
  const listB = b ?? [];
  if (listA.length !== listB.length) return false;
  const sigA = listA
    .map((m) => `${m.groupId}:${m.optionId}`)
    .sort()
    .join('|');
  const sigB = listB
    .map((m) => `${m.groupId}:${m.optionId}`)
    .sort()
    .join('|');
  return sigA === sigB;
}

function emptyLocalCart(): CartResponse {
  return {
    cartId: 'local-browse-cart',
    items: [],
    itemCount: 0,
    subtotal: 0,
  };
}

export interface ExternalUpdateNotice {
  timestamp: number;
  message: string;
}

export interface CartState {
  pendingSubmission: { key:string; items:import('@/api/schema').components['schemas']['OrderLine'][] } | null;
  idempotencyKey: string | null;
  externalUpdateNotice: ExternalUpdateNotice | null;
  localCart: CartResponse;

  ensureIdempotencyKey: () => string;
  rotateIdempotencyKey: () => string;
  markExternalUpdate: (message?: string) => void;
  clearExternalUpdate: () => void;

  addLocalCartItem: (payload: {
    menuItem: MenuItem;
    quantity: number;
    notes?: string;
    selectedModifiers?: SelectedModifier[];
  }) => CartResponse;
  updateLocalCartItem: (
    cartItemId: string,
    payload: { quantity: number; notes?: string },
  ) => CartResponse;
  removeLocalCartItem: (cartItemId: string) => CartResponse;
  clearLocalCart: () => void;
  setLocalCart: (cart: CartResponse) => void;
}

export const useCartStore = create<CartState>()(
  (set, get) => ({
      idempotencyKey: null,
      pendingSubmission:null,
      externalUpdateNotice: null,
      localCart: emptyLocalCart(),

      ensureIdempotencyKey: () => {
        const existing = get().idempotencyKey;
        if (existing) return existing;
        const fresh = generateUuid();
        set({ idempotencyKey: fresh });
        return fresh;
      },

      rotateIdempotencyKey: () => {
        const fresh = generateUuid();
        set({ idempotencyKey: fresh, pendingSubmission:null });
        return fresh;
      },

      markExternalUpdate: (message = 'Table cart was updated by a co-diner') => {
        set({
          externalUpdateNotice: {
            timestamp: Date.now(),
            message,
          },
        });
      },

      clearExternalUpdate: () => set({ externalUpdateNotice: null }),

      addLocalCartItem: ({ menuItem, quantity, notes, selectedModifiers }) => {
        const current = get().localCart;
        const modDelta = (selectedModifiers ?? []).reduce((sum, m) => sum + m.priceDelta, 0);
        const unitPrice = Math.round((menuItem.price + modDelta) * 100) / 100;
        const normalizedNotes = notes?.trim() || null;

        const existingIndex = current.items.findIndex(
          (item) =>
            item.menuItemId === menuItem.id &&
            (item.notes ?? null) === normalizedNotes &&
            modifiersMatch(item.selectedModifiers, selectedModifiers),
        );

        let nextItems: CartItem[];
        if (existingIndex >= 0) {
          nextItems = current.items.map((item, idx) => {
            if (idx !== existingIndex) return item;
            const nextQty = Math.min(99, item.quantity + quantity);
            return {
              ...item,
              quantity: nextQty,
              unitPrice,
              lineTotal: Math.round(unitPrice * nextQty * 100) / 100,
            };
          });
        } else {
          const newItem: CartItem = {
            id: `local-${generateUuid()}`,
            menuItemId: menuItem.id,
            name: menuItem.name,
            imageUrl: menuItem.imageUrl,
            unitPrice,
            quantity,
            lineTotal: Math.round(unitPrice * quantity * 100) / 100,
            notes: normalizedNotes,
            dietary: menuItem.dietary,
            available: menuItem.available,
            soldOut: menuItem.soldOut,
            selectedModifiers,
          };
          nextItems = [...current.items, newItem];
        }

        const { itemCount, subtotal } = computeOptimisticTotals(nextItems);
        const nextCart: CartResponse = {
          ...current,
          items: nextItems,
          itemCount,
          subtotal,
          updatedAt: new Date().toISOString(),
        };
        set({ localCart: nextCart });
        return nextCart;
      },

      updateLocalCartItem: (cartItemId, { quantity, notes }) => {
        const current = get().localCart;
        const nextItems = current.items
          .map((item) => {
            if (item.id !== cartItemId) return item;
            return {
              ...item,
              quantity,
              lineTotal: Math.round(item.unitPrice * quantity * 100) / 100,
              notes: notes !== undefined ? notes.trim() || null : item.notes,
            };
          })
          .filter((item) => item.quantity > 0);

        const { itemCount, subtotal } = computeOptimisticTotals(nextItems);
        const nextCart: CartResponse = {
          ...current,
          items: nextItems,
          itemCount,
          subtotal,
          updatedAt: new Date().toISOString(),
        };
        set({ localCart: nextCart });
        return nextCart;
      },

      removeLocalCartItem: (cartItemId) => {
        return get().updateLocalCartItem(cartItemId, { quantity: 0 });
      },

      clearLocalCart: () => {
        set({ localCart: emptyLocalCart() });
      },

      setLocalCart: (cart) => {
        set({ localCart: cart });
      },
    }),
);

/**
 * Pure helper to compute optimistic totals for a list of cart items.
 */
export function computeOptimisticTotals(items: CartItem[]): {
  itemCount: number;
  subtotal: number;
} {
  let itemCount = 0;
  let subtotal = 0;
  for (const item of items) {
    if (item.quantity <= 0) continue;
    itemCount += item.quantity;
    subtotal += item.unitPrice * item.quantity;
  }
  return { itemCount, subtotal: Math.round(subtotal * 100) / 100 };
}

/**
 * Pure helper to apply an optimistic quantity update to a cached `CartResponse`.
 */
export function applyOptimisticCartQuantity(
  cart: CartResponse | undefined,
  cartItemId: string,
  nextQuantity: number,
): CartResponse | undefined {
  if (!cart) return cart;

  const updatedItems = cart.items
    .map((item) => {
      if (item.id !== cartItemId) return item;
      return {
        ...item,
        quantity: nextQuantity,
        lineTotal: Math.round(item.unitPrice * nextQuantity * 100) / 100,
      };
    })
    .filter((item) => item.quantity > 0);

  const { itemCount, subtotal } = computeOptimisticTotals(updatedItems);

  return {
    ...cart,
    items: updatedItems,
    itemCount,
    subtotal,
  };
}

if (typeof window !== 'undefined') {
  for (const storage of ['localStorage','sessionStorage'] as const) {
    try { window[storage].removeItem('table-qr-cart'); } catch { /* Optional storage. */ }
  }
}
