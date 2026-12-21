/**
 * Applies tenant-specific restaurant branding (name, accent color scale, contrast tokens, and
 * light/dark theme) strictly inside the `.qr-app` guest ordering surface.
 *
 * Updates `document.title` on `/qr*` routes to the individual restaurant's name so tenant identity
 * stays separate from the platform-level `eatinsite` brand.
 */
import type { RestaurantBranding, ThemeMode } from '@/features/qr-ordering/types/api';

export const DEFAULT_ACCENT_HEX = '#0F5C4D';

export const DEFAULT_BRANDING: RestaurantBranding = {
  name: 'Table Dining',
  logoUrl: null,
  accentColor: DEFAULT_ACCENT_HEX,
  currencyCode: 'INR',
  currencyLocale: 'en-IN',
  tagline: null,
};

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

function parseHexColor(hex?: string | null): RgbColor | null {
  if (!hex) return null;
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const rChar = cleaned[0] ?? '0';
    const gChar = cleaned[1] ?? '0';
    const bChar = cleaned[2] ?? '0';
    return {
      r: parseInt(rChar + rChar, 16),
      g: parseInt(gChar + gChar, 16),
      b: parseInt(bChar + bChar, 16),
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return {
      r: parseInt(cleaned.slice(0, 2), 16),
      g: parseInt(cleaned.slice(2, 4), 16),
      b: parseInt(cleaned.slice(4, 6), 16),
    };
  }
  return null;
}

function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixColors(a: RgbColor, b: RgbColor, weightB: number): RgbColor {
  const wA = 1 - weightB;
  return {
    r: a.r * wA + b.r * weightB,
    g: a.g * wA + b.g * weightB,
    b: a.b * wA + b.b * weightB,
  };
}

function relativeLuminance({ r, g, b }: RgbColor): number {
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/**
 * Generates and applies `--accent-50` through `--accent-900`, `--accent`,
 * and `--accent-contrast` CSS variables on `:root` from a restaurant hex color.
 */
export function applyRestaurantBranding(branding?: Partial<RestaurantBranding> | null): void {
  if (typeof document === 'undefined') return;

  const baseRgb = parseHexColor(branding?.accentColor) ?? parseHexColor(DEFAULT_ACCENT_HEX)!;
  const white: RgbColor = { r: 255, g: 255, b: 255 };
  const deepDark: RgbColor = { r: 14, g: 13, b: 12 };

  const baseLum = relativeLuminance(baseRgb);
  const darkTintRgb = mixColors(baseRgb, white, baseLum < 0.16 ? 0.52 : 0.42);
  const lightInkRgb =
    baseLum > 0.32 ? mixColors(baseRgb, deepDark, 0.42) : mixColors(baseRgb, deepDark, 0.18);

  const scale: Record<string, string> = {
    '--accent-50': rgbToHex(mixColors(baseRgb, white, 0.92)),
    '--accent-100': rgbToHex(mixColors(baseRgb, white, 0.82)),
    '--accent-200': rgbToHex(mixColors(baseRgb, white, 0.66)),
    '--accent-300': rgbToHex(mixColors(baseRgb, white, 0.46)),
    '--accent-400': rgbToHex(mixColors(baseRgb, white, 0.24)),
    '--accent-500': rgbToHex(mixColors(baseRgb, white, 0.1)),
    '--accent-600': rgbToHex(baseRgb),
    '--accent-700': rgbToHex(mixColors(baseRgb, deepDark, 0.18)),
    '--accent-800': rgbToHex(mixColors(baseRgb, deepDark, 0.34)),
    '--accent-900': rgbToHex(mixColors(baseRgb, deepDark, 0.52)),
    '--accent-soft-light': `rgba(${Math.round(baseRgb.r)}, ${Math.round(baseRgb.g)}, ${Math.round(baseRgb.b)}, 0.09)`,
    '--accent-soft-dark': `rgba(${Math.round(darkTintRgb.r)}, ${Math.round(darkTintRgb.g)}, ${Math.round(darkTintRgb.b)}, 0.16)`,
    '--accent-soft-border-light': `rgba(${Math.round(baseRgb.r)}, ${Math.round(baseRgb.g)}, ${Math.round(baseRgb.b)}, 0.22)`,
    '--accent-soft-border-dark': `rgba(${Math.round(darkTintRgb.r)}, ${Math.round(darkTintRgb.g)}, ${Math.round(darkTintRgb.b)}, 0.3)`,
    '--accent-ink-light': rgbToHex(lightInkRgb),
    '--accent-ink-dark': rgbToHex(darkTintRgb),
  };

  const target = document.querySelector<HTMLElement>('.qr-app') ?? document.documentElement;
  const rootStyle = target.style;
  for (const [token, value] of Object.entries(scale)) {
    rootStyle.setProperty(token, value);
  }
  rootStyle.setProperty('--accent', scale['--accent-600']!);

  const contrast = baseLum > 0.42 ? '#14110F' : '#FFFFFF';
  rootStyle.setProperty('--accent-contrast', contrast);

  if (branding?.name && window.location.pathname.startsWith('/qr')) {
    document.title = branding.name;
  }
}

/**
 * Resolves `'system' | 'light' | 'dark'` and updates `data-theme` on `<html>`.
 */
export function resolveTheme(mode: ThemeMode): 'light' | 'dark' {
  if (mode === 'dark') return 'dark';
  if (mode === 'light') return 'light';
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export function applyThemeMode(mode: ThemeMode): 'light' | 'dark' {
  const resolved = resolveTheme(mode);
  if (typeof document !== 'undefined') {
    const target = document.querySelector<HTMLElement>('.qr-app');
    if (target) {
      target.setAttribute('data-theme', resolved);
    }
  }
  return resolved;
}
