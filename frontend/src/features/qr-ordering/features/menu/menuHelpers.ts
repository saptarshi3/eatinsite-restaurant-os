import type {
  CartItem,
  CartResponse,
  DietaryPreference,
  MenuItem,
  SessionStatus,
  SpiceLevel,
} from '@/features/qr-ordering/types/api';

export const DIETARY_LABELS: Record<DietaryPreference, string> = {
  VEG: 'Veg',
  NON_VEG: 'Non-Veg',
  VEGAN: 'Vegan',
  EGG: 'Egg',
};

export const SPICE_LABELS: Record<SpiceLevel, string> = {
  0: 'No spice',
  1: 'Mild',
  2: 'Medium',
  3: 'Hot',
};

export function isItemSoldOut(item: Pick<MenuItem, 'available' | 'soldOut'>): boolean {
  return Boolean(item.soldOut || !item.available);
}

export function isOrderingLocked(sessionStatus: SessionStatus | null): boolean {
  return (
    sessionStatus === 'PAYMENT_PENDING' ||
    sessionStatus === 'NEEDS_CLEANING' ||
    sessionStatus === 'CLOSED'
  );
}

export function hasRequiredModifiers(item: Pick<MenuItem, 'modifierGroups'>): boolean {
  if (!item.modifierGroups || item.modifierGroups.length === 0) return false;
  return item.modifierGroups.some((group) => group.required || group.minSelect > 0);
}

export function getCartQuantityForItem(cart: CartResponse | undefined, menuItemId: string): number {
  if (!cart?.items?.length) return 0;
  let total = 0;
  for (const item of cart.items) {
    if (item.menuItemId === menuItemId && item.quantity > 0) {
      total += item.quantity;
    }
  }
  return total;
}

/**
 * Finds the best matching cart line item for quick +/- stepper adjustments.
 * Prefers an unmodified line without notes; otherwise returns the most recent matching line.
 */
export function findTargetCartItem(
  cart: CartResponse | undefined,
  menuItemId: string,
): CartItem | undefined {
  if (!cart?.items?.length) return undefined;
  const matches = cart.items.filter((item) => item.menuItemId === menuItemId && item.quantity > 0);
  if (matches.length === 0) return undefined;

  const plainMatch = matches.find(
    (item) => (!item.selectedModifiers || item.selectedModifiers.length === 0) && !item.notes,
  );
  return plainMatch ?? matches[matches.length - 1];
}

export function buildOptimisticAddedCart(
  previousCart: CartResponse | undefined,
  item: MenuItem,
  quantity: number,
): CartResponse {
  const existingItems = previousCart?.items ?? [];
  const optimisticItem: CartItem = {
    id: `optimistic-${item.id}-${Date.now()}`,
    menuItemId: item.id,
    name: item.name,
    imageUrl: item.imageUrl ?? null,
    unitPrice: item.price,
    quantity,
    lineTotal: item.price * quantity,
    dietary: item.dietary,
    available: item.available,
    soldOut: item.soldOut,
  };

  const nextItems = [...existingItems, optimisticItem];
  let itemCount = 0;
  let subtotal = 0;
  for (const line of nextItems) {
    if (line.quantity <= 0) continue;
    itemCount += line.quantity;
    subtotal += line.unitPrice * line.quantity;
  }

  return {
    ...(previousCart ?? {}),
    items: nextItems,
    itemCount,
    subtotal,
  };
}
