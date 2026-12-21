export interface FormatCurrencyOptions {
  currencyCode?: string | null;
  locale?: string | null;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
}

const DEFAULT_LOCALE = 'en-IN';
const DEFAULT_CURRENCY = 'INR';

const formatterCache = new Map<string, Intl.NumberFormat>();

function getFormatter(
  locale: string,
  currency: string,
  minFrac: number,
  maxFrac: number,
): Intl.NumberFormat {
  const key = `${locale}|${currency}|${minFrac}|${maxFrac}`;
  const existing = formatterCache.get(key);
  if (existing) return existing;

  try {
    const fmt = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    });
    formatterCache.set(key, fmt);
    return fmt;
  } catch {
    const fallback = new Intl.NumberFormat(DEFAULT_LOCALE, {
      style: 'currency',
      currency: DEFAULT_CURRENCY,
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    });
    formatterCache.set(key, fallback);
    return fallback;
  }
}

/**
 * Formats a numeric monetary value using the restaurant's locale and currency.
 * Whole currency amounts omit trailing `.00` unless `minimumFractionDigits` is specified.
 */
export function formatCurrency(amount: number, options?: FormatCurrencyOptions): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const locale = options?.locale || DEFAULT_LOCALE;
  const currency = options?.currencyCode || DEFAULT_CURRENCY;
  const hasFraction = Math.abs(safeAmount % 1) > 0.001;
  const minFrac = options?.minimumFractionDigits ?? (hasFraction ? 2 : 0);
  const maxFrac = options?.maximumFractionDigits ?? 2;

  return getFormatter(locale, currency, minFrac, maxFrac).format(safeAmount);
}
