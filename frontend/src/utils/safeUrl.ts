/**
 * Shared URL validation/normalization utility (SEC-037).
 * Rejects javascript:, data:, vbscript:, protocol-relative //, and malformed URLs.
 */

export interface SafeUrlOptions {
  /** Allow same-origin relative paths like /images/dishes/x.jpg (default true). */
  allowRelative?: boolean;
  /** Allow http://localhost and http://127.0.0.1 in development (default true when DEV). */
  allowLocalHttp?: boolean;
  /** Optional explicit hostname allowlist (lowercase, exact match or subdomain match). */
  allowedHosts?: string[];
}

const DEFAULT_ALLOW_LOCAL_HTTP =
  typeof import.meta !== "undefined" && Boolean(import.meta.env?.DEV);

function hasControlChars(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) return true;
  }
  return false;
}

function hostMatches(hostname: string, allowlist: string[]): boolean {
  const host = hostname.toLowerCase();
  return allowlist.some((entry) => {
    const allowed = entry.toLowerCase().replace(/^\.+/, "");
    return host === allowed || host.endsWith(`.${allowed}`);
  });
}

/**
 * Validates and normalizes an API-returned or user-supplied URL.
 * Returns a safe URL string or `null` when rejected.
 */
export function sanitizeUrl(
  raw: string | null | undefined,
  options: SafeUrlOptions = {}
): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || hasControlChars(trimmed)) return null;

  const {
    allowRelative = true,
    allowLocalHttp = DEFAULT_ALLOW_LOCAL_HTTP,
    allowedHosts,
  } = options;

  // Reject protocol-relative URLs (//evil.com) and backslash tricks
  if (trimmed.startsWith("//") || trimmed.startsWith("\\\\")) return null;

  // Relative same-origin paths (must start with single "/" and not contain "://")
  if (trimmed.startsWith("/")) {
    if (!allowRelative) return null;
    if (trimmed.includes("\\")) return null;
    return trimmed;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  const protocol = parsed.protocol.toLowerCase();
  const hostname = parsed.hostname.toLowerCase();

  if (protocol === "https:") {
    if (allowedHosts && allowedHosts.length > 0 && !hostMatches(hostname, allowedHosts)) {
      return null;
    }
    return parsed.toString();
  }

  if (protocol === "http:" && allowLocalHttp) {
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return parsed.toString();
    }
  }

  return null;
}

/** Convenience helper for dish/logo/media <img> src attributes. */
export function sanitizeImageUrl(raw: string | null | undefined): string | undefined {
  return sanitizeUrl(raw, { allowRelative: true }) ?? undefined;
}

/** Convenience helper for external anchor/redirect href values. */
export function sanitizeExternalHref(
  raw: string | null | undefined,
  allowedHosts?: string[]
): string | undefined {
  return sanitizeUrl(raw, { allowRelative: false, allowedHosts }) ?? undefined;
}
