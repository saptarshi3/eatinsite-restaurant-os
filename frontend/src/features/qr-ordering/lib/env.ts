const RAW_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export const API_BASE_URL = RAW_BASE_URL.replace(/\/+$/, '');

/**
 * Enables the built-in mock backend only when explicitly selected in development.
 * Never silently activates in production builds.
 */
export function isMockModeEnabled(): boolean {
  if (import.meta.env.PROD) return false;
  const flag = (import.meta.env.VITE_USE_MOCKS as string | undefined)?.trim().toLowerCase();
  if (flag === 'true') return true;
  return false;
}
