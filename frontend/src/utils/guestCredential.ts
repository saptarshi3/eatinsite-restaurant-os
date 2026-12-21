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
export function purgeLegacyGuest(storage: Storage) {
  for (let i = storage.length - 1; i >= 0; i--) {
    const key = storage.key(i);
    if (key?.startsWith('restaurant-guest:')) storage.removeItem(key);
  }
}
if (typeof window !== 'undefined') {
  for (const name of ['sessionStorage', 'localStorage'] as const) {
    try { purgeLegacyGuest(window[name]); } catch { /* Storage is optional. */ }
  }
  window.addEventListener?.('pagehide', () => clearGuest());
}
