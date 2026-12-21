import { beforeEach, it, expect, vi } from 'vitest';
import { rememberGuest, readGuest, clearGuest, purgeLegacyGuest } from './guestCredential';
beforeEach(() => clearGuest());
it('scopes the active credential to one table and rejects stale cleanup', () => {
  rememberGuest('table-a', 'synthetic-a', 'visit-a');
  expect(readGuest('table-b')).toBeUndefined();
  rememberGuest('table-b', 'synthetic-b', 'visit-b');
  expect(readGuest('table-a')).toBeUndefined();
  expect(clearGuest('synthetic-a')).toBe(false);
  expect(readGuest('table-b')).toBe('synthetic-b');
  clearGuest(); expect(readGuest('table-b')).toBeUndefined();
});
it('does not persist a credential across module reload', async () => {
  rememberGuest('table-a', 'synthetic-a', 'visit-a');
  vi.resetModules();
  expect((await import('./guestCredential')).readGuest('table-a')).toBeUndefined();
});
it('removes only legacy guest credentials from storage', () => {
  const entries = new Map([['restaurant-guest:a', 'old'], ['theme', 'dark'], ['restaurant-guest:b', 'old']]);
  const storage: Storage = { get length() { return entries.size; }, key: i => [...entries.keys()][i] ?? null, getItem: k => entries.get(k) ?? null, setItem: (k, v) => { entries.set(k, v); }, removeItem: k => { entries.delete(k); }, clear: () => entries.clear() };
  purgeLegacyGuest(storage);
  expect([...entries.keys()]).toEqual(['theme']);
});
