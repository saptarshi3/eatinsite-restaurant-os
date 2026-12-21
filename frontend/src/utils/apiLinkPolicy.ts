/** API links require a trusted origin as well as an approved protocol. */
export function safeApiUrl(raw: unknown, kind: 'internal' | 'asset' = 'internal', origin = location.origin): string | null {
  if (typeof raw !== 'string' || !raw || /[\u0000-\u0020\u007f\\]/.test(raw)) return null;
  try {
    const url = new URL(raw, origin);
    const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.username || url.password || (url.protocol !== 'https:' && !(import.meta.env.DEV && local && url.protocol === 'http:'))) return null;
    const allowed = new Set([origin]);
    if (kind === 'asset') {
      for (const value of (import.meta.env.VITE_ASSET_ORIGINS ?? '').split(',')) if (value.trim()) allowed.add(new URL(value.trim()).origin);
      if (import.meta.env.DEV) for (const host of ['localhost', '127.0.0.1']) allowed.add(`http://${host}:9000`);
    }
    return allowed.has(url.origin) ? url.href : null;
  } catch { return null; }
}

export function sanitizeApiLinks<T>(value: T): T {
  if (Array.isArray(value)) return value.map(sanitizeApiLinks) as T;
  if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([key, field]) => [key,
      ['url', 'imageUrl', 'receiptUrl', 'checkoutUrl'].includes(key) && typeof field === 'string'
        ? safeApiUrl(field, key === 'receiptUrl' ? 'internal' : 'asset') ?? ''
        : sanitizeApiLinks(field)])) as T;
  }
  return value;
}
