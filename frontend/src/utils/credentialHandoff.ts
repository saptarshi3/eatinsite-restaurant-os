const pending = new Map<string, string>();

export function extractCredential(url: URL, name: string) {
  const fragment = new URLSearchParams(url.hash.slice(1));
  const value = fragment.get(name) ?? url.searchParams.get(name);
  fragment.delete(name);
  url.searchParams.delete(name);
  url.hash = fragment.toString();
  return { value, cleanUrl: url.pathname + url.search + url.hash };
}

/** Retain only through the initial render, including React development double rendering. */
export function captureCredential(name: string): string | null {
  if (pending.has(name)) return pending.get(name)!;
  const { value, cleanUrl } = extractCredential(new URL(location.href), name);
  if (value !== null) {
    history.replaceState(history.state, '', cleanUrl);
    pending.set(name, value);
  }
  return value;
}

export function clearCredential(name: string) { pending.delete(name); }
