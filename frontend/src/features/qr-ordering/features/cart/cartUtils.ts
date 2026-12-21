import { useCallback } from 'react';
import { formatCurrency } from '@/features/qr-ordering/lib/currency';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import type {
  CartItem,
  CartResponse,
  CartWarning,
  OrderQuoteResponse,
  SessionStatus,
} from '@/features/qr-ordering/types/api';

export const CART_QUERY_KEY = ['cart'] as const;
export const MENU_QUERY_KEY = ['menu'] as const;
export const ORDERS_QUERY_KEY = ['orders'] as const;
export const SESSION_QUERY_KEY = ['session'] as const;

export const READ_ONLY_SESSION_STATUSES: ReadonlySet<SessionStatus> = new Set([
  'PAYMENT_PENDING',
  'NEEDS_CLEANING',
  'CLOSED',
]);

export function isSessionReadOnly(status: SessionStatus | null): boolean {
  return status !== null && READ_ONLY_SESSION_STATUSES.has(status);
}

export function getReadOnlySessionCopy(status: SessionStatus | null): {
  title: string;
  description: string;
} {
  if (status === 'PAYMENT_PENDING') {
    return {
      title: 'Cart locked while bill is active',
      description:
        'Your table has requested the bill. You can view your items, but adding or editing dishes is paused.',
    };
  }
  return {
    title: 'Table session closed',
    description:
      'This dining session has ended, so your cart is read-only. Scan a table QR code to start a new order.',
  };
}

export function useFormatMoney(): (amount: number) => string {
  const currencyCode = useSessionStore((s) => s.branding.currencyCode);
  const currencyLocale = useSessionStore((s) => s.branding.currencyLocale);

  return useCallback(
    (amount: number) =>
      formatCurrency(amount, {
        currencyCode,
        locale: currencyLocale,
      }),
    [currencyCode, currencyLocale],
  );
}

export function isCartItemUnavailable(item: CartItem): boolean {
  return item.available === false || item.soldOut === true;
}

export function hasCartItemPriceChanged(item: CartItem): boolean {
  return item.originalPrice != null && Math.abs(item.originalPrice - item.unitPrice) > 0.001;
}

export function getItemWarnings(item: CartItem, warnings?: CartWarning[]): CartWarning[] {
  if (!warnings?.length) return [];
  return warnings.filter((w) => w.itemId === item.id || w.itemId === item.menuItemId);
}

export function isUnavailabilityWarning(warning: CartWarning): boolean {
  const code = warning.code.toUpperCase();
  return (
    warning.severity === 'danger' ||
    code.includes('UNAVAILABLE') ||
    code.includes('SOLD_OUT') ||
    code.includes('OUT_OF_STOCK') ||
    code.includes('REMOVED')
  );
}

export function hasBlockingCartIssues(cart?: CartResponse): boolean {
  if (!cart) return false;
  if (cart.items.some(isCartItemUnavailable)) return true;
  if (cart.warnings?.some(isUnavailabilityWarning)) return true;
  return false;
}

export function getQuoteSignature(items: CartItem[]): string {
  return items
    .map((item) => {
      const mods = (item.selectedModifiers ?? [])
        .map((m) => `${m.groupId}:${m.optionId}:${m.priceDelta}`)
        .join(',');
      return `${item.id}:${item.menuItemId}:${item.quantity}:${item.unitPrice}:${item.notes ?? ""}:${mods}`;
    })
    .join('|');
}

export function getAddedByDisplay(
  addedBy: CartItem['addedBy'],
): { label: string; initial: string; avatarUrl?: string | null } | null {
  if (!addedBy) return null;

  if (typeof addedBy === 'string') {
    const trimmed = addedBy.trim();
    if (!trimmed) return null;
    return {
      label: trimmed,
      initial: trimmed.charAt(0).toUpperCase(),
    };
  }

  const name = addedBy.name?.trim();
  const explicitInitial = addedBy.initial?.trim();
  const avatarUrl = addedBy.avatarUrl ?? null;

  if (!name && !explicitInitial && !avatarUrl) return null;

  const label = name || explicitInitial || 'Guest';
  const initial = (explicitInitial || label.charAt(0)).toUpperCase();
  return { label, initial, avatarUrl };
}

export function mergeUniqueWarnings(
  cartWarnings?: CartWarning[],
  quoteWarnings?: CartWarning[],
): CartWarning[] {
  const combined = [...(cartWarnings ?? []), ...(quoteWarnings ?? [])];
  const seen = new Set<string>();
  const result: CartWarning[] = [];

  for (const w of combined) {
    const key = `${w.code}|${w.itemId ?? ''}|${w.message}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(w);
  }

  return result;
}

export function hasPriceWarning(cart?: CartResponse, quote?: OrderQuoteResponse): boolean {
  if (cart?.items.some(hasCartItemPriceChanged)) return true;
  const all = mergeUniqueWarnings(cart?.warnings, quote?.warnings);
  return all.some((w) => !isUnavailabilityWarning(w));
}
