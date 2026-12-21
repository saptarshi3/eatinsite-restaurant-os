import { describe, expect, it } from 'vitest';
import { shouldRestoreStaff, isStaffWorkspace, liveRestaurantIdentity, billCreatedTimestamp } from './liveIdentity';

describe('O.1 live identity and timestamps', () => {
  it('restores on staff entry only and distinguishes public onboarding', () => {
    for (const path of ['/qr', '/qr/menu', '/t/printed', '/receipt/printed', '/guest/book', '/waiter/onboarding']) expect(shouldRestoreStaff(path)).toBe(false);
    for (const path of ['/login', '/demo', '/owner/dashboard', '/cashier', '/waiter/home', '/kitchen/orders']) expect(shouldRestoreStaff(path)).toBe(true);
    expect(isStaffWorkspace('/login')).toBe(false);
    expect(isStaffWorkspace('/ownerfake')).toBe(false);
  });
  it('renders persisted tenant metadata and explicitly missing fields', () => {
    expect(liveRestaurantIdentity({ restaurantName: 'Bistro', restaurantAddress: 'Main road', restaurantGstin: 'GST' })).toEqual({ name: 'Bistro', address: 'Main road', gstin: 'GST' });
    expect(liveRestaurantIdentity(null)).toEqual({ name: 'Restaurant name not configured', address: 'Address not configured', gstin: undefined });
  });
  it('maps creation timestamp rather than current time or paid time', () => {
    expect(billCreatedTimestamp('2026-12-20T12:00:00Z')).toBe(Date.UTC(2026, 11, 20, 12));
    expect(billCreatedTimestamp(undefined)).toBeNaN();
  });
});
