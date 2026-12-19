let active: { table: string; credential: string; sessionId: string } | null = null;
export function rememberGuest(table: string, credential: string, sessionId: string) { active = { table, credential, sessionId }; }
export function readGuest(table: string) { return active?.table === table ? active.credential : undefined; }
export function currentGuest() { return active?.credential; }
export function clearGuest(expected?: string) {
  if (expected && active?.credential !== expected) return false;
  const existed = active !== null;
  active = null;
  if (existed && typeof window !== "undefined") window.dispatchEvent(new Event("restaurant-guest-ended"));
  return true;
}
if (typeof window !== 'undefined') {
  try { for (let i = sessionStorage.length - 1; i >= 0; i--) {
    const key = sessionStorage.key(i);
    if (key?.startsWith('restaurant-guest:')) sessionStorage.removeItem(key);
  }
  } catch { /* Memory credentials also work when browser storage is unavailable. */ }
  window.addEventListener('pagehide', () => clearGuest());
}
