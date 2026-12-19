import { it, expect } from 'vitest';
import { extractCredential } from './credentialHandoff';
it('captures fragment credentials and removes them while preserving unrelated navigation', () => {
  const result = extractCredential(new URL('https://restaurant.example/set-password?lang=en#token=synthetic-one-use'), 'token');
  expect(result.value).toBe('synthetic-one-use');
  expect(result.cleanUrl).toBe('/set-password?lang=en');
});
it('consumes legacy query handoffs for already-delivered links', () => {
  expect(extractCredential(new URL('https://restaurant.example/waiter/onboarding?code=synthetic-invite'), 'code').cleanUrl).toBe('/waiter/onboarding');
});
