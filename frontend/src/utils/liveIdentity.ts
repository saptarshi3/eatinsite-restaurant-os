export function isStaffWorkspace(path: string): boolean {
  return /^\/(owner|waiter|kitchen|cashier)(\/|$)/.test(path) && !/^\/waiter\/onboarding(\/|$)/.test(path);
}

export function shouldRestoreStaff(path: string): boolean {
  return isStaffWorkspace(path) || path === '/login' || path === '/' || path === '/demo';
}

export function liveRestaurantIdentity(user?: { restaurantName?: string | null; restaurantAddress?: string | null; restaurantGstin?: string | null } | null) {
  return {
    name: user?.restaurantName?.trim() || 'Restaurant name not configured',
    address: user?.restaurantAddress?.trim() || 'Address not configured',
    gstin: user?.restaurantGstin?.trim() || undefined,
  };
}

export function billCreatedTimestamp(createdAt?: string | null): number {
  return createdAt ? Date.parse(createdAt) : Number.NaN;
}
