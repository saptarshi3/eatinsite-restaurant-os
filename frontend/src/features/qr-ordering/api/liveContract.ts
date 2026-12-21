import { z } from 'zod';
import { sanitizeImageUrl } from '@/utils/safeUrl';
import type { EntryResponse, MenuResponse, SessionInfo } from '../types/api';

const backendState = z.object({
  id: z.string().min(1), tableId: z.string().min(1), restaurantId: z.string().min(1),
  restaurantName: z.string().min(1), tableNumber: z.number().int(),
  status: z.enum(['BROWSING', 'OCCUPIED', 'PAYMENT_PENDING', 'NEEDS_CLEANING', 'CLOSED']),
  partySize: z.number().int().nullish(), startedAt: z.string().optional(),
});

export function mapSession(data: unknown): SessionInfo {
  const s = backendState.parse(data);
  if (s.status === 'CLOSED') throw new Error('This table session has ended. Scan again.');
  return {
    sessionId: s.id, tableId: s.tableId, tableLabel: String(s.tableNumber),
    restaurantId: s.restaurantId, status: s.status, guestCount: s.partySize ?? undefined,
    startedAt: s.startedAt, branding: { name: s.restaurantName, currencyCode: 'INR', currencyLocale: 'en-IN' },
    serviceCategories:[{type:'CALL_WAITER',label:'Call waiter'}],
  };
}

const backendScan = z.object({ outcome: z.string(), guestToken: z.string().min(1).nullish(), session: z.unknown().optional() });

/** Validate only the credential envelope; the server verifies its signature and session. */
export function isIssuedGuestCredential(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 4096 && /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value);
}

export function mapScan(data: unknown, qrToken: string): EntryResponse {
  const scan = backendScan.parse(data);
  if (scan.outcome === 'JOIN_CODE_REQUIRED') return { valid: true, joinRequired: true, qrToken };
  if (scan.outcome === 'TABLE_BUSY') return { valid: false, joinRequired: false, qrToken, reason: 'This table is unavailable. Please ask your server.' };
  if (!['CREATED', 'JOINED', 'RESUMED'].includes(scan.outcome) || !isIssuedGuestCredential(scan.guestToken) || scan.guestToken === qrToken || !scan.session) {
    throw new Error('The restaurant did not return a valid guest session. Scan again.');
  }
  return { valid: true, joinRequired: false, qrToken, token: scan.guestToken, session: mapSession(scan.session) };
}

const itemSchema = z.object({
  id: z.string().min(1), categoryId: z.string().min(1), name: z.string(), description: z.string().nullish(),
  pricePaise: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER), taxRateBp: z.number().int().nonnegative().optional(),
  vegType: z.enum(['VEG', 'NON_VEG', 'EGG']), spiceLevel: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  allergens: z.string().nullish(), prepMinutes: z.number().int().nullish(), imageUrl: z.string().nullish(),
  available: z.boolean(), sortOrder: z.number().int().optional(),
});
const menuSchema = z.array(z.object({ id: z.string().min(1), name: z.string(), active: z.boolean(), sortOrder: z.number().int(), items: z.array(itemSchema) }));

export function mapMenu(data: unknown): MenuResponse {
  const categories = menuSchema.parse(data);
  return { categories: categories.filter(c => c.active).map(c => ({
    id: c.id, name: c.name, sortOrder: c.sortOrder,
    items: c.items.filter(i => i.categoryId === c.id).map(i => ({
      id: i.id, categoryId: i.categoryId, name: i.name, description: i.description,
      imageUrl: sanitizeImageUrl(i.imageUrl), price: i.pricePaise / 100, pricePaise: i.pricePaise,
      taxNote: i.taxRateBp === undefined ? undefined : `GST ${i.taxRateBp / 100}%`,
      dietary: i.vegType, spiceLevel: i.spiceLevel, prepTimeMinutes: i.prepMinutes,
      allergens: i.allergens?.split(',').map(a => a.trim()).filter(Boolean) ?? [],
      available: i.available, soldOut: !i.available,
    })),
  })) };
}
