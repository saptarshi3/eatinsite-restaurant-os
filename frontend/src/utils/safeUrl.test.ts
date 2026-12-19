import { describe, it, expect } from 'vitest';
import { safeApiUrl } from './safeUrl';
describe('API URL boundary', () => {
  it('rejects active schemes, external origins, userinfo and backslashes', () => {
    for (const value of ['javascript:alert(1)', 'data:text/html,test', 'vbscript:test', '//evil.example/path', 'https://safe.example@evil.example/', 'https:\\evil.example', 'https://evil.example/']) {
      expect(safeApiUrl(value, 'internal', 'https://restaurant.example')).toBeNull();
    }
  });
  it('allows same-origin HTTPS paths', () => {
    expect(safeApiUrl('/receipt/example', 'internal', 'https://restaurant.example')).toBe('https://restaurant.example/receipt/example');
  });
});
