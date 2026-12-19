import { beforeEach, it, expect, vi } from 'vitest';
import { rememberGuest, readGuest, clearGuest } from './guestCredential';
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
