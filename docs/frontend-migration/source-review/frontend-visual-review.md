# Frontend Visual Review

**Workspace:** `C:\Users\sapta\Desktop\redesign`
**Date:** 2026-12-20
**Evidence Directory:** `evidence/`

## 1. Customer QR Item Detail (`evidence/qr-item-detail-390x844.png`)
- **Original Problem:** Large empty black hero rectangle dominated the screen when no dish image existed; button contrast issue after Tailwind token fix.
- **Root Cause:** (1) 287 un-prefixed Tailwind classes in `src/features/qr-ordering/` failed to match the `qr-` config prefix. (2) `ItemDetailPage.tsx` reserved a tall hero even when `item.imageUrl` was `null`. (3) Primary emerald button text color needed `!text-white` override.
- **Changes Made:** Restored `qr-` prefixes across 18 files; collapsed hero into a compact sticky bar (`< Dish details X`) when `!sanitizeImageUrl(item.imageUrl)`; applied `!text-white` in `src/features/qr-ordering/components/ui/Button.tsx`.
- **Verified Result (`390×844`):** Clean layout showing veg dot, prep time, calories, dish title, price + `Excl. 5% GST`, tags, allergens, quantity stepper, kitchen instructions, and crisp white text on `#0F5C4D` `Add to cart · ₹640` fixed bottom button. Zero overflow.
- **Remaining Limitation:** `mockMenu.ts` still has `imageUrl: null` for all items (local dish photos exist only in `public/images/dishes/` for owner POS seed data).

## 2. Customer QR Table Home (`evidence/qr-home-390x844.png`)
- **Original Problem:** Blank header/banner, white icon blocks, broken shortcut routing, and `/qr/the-garden-table/T08` showing `"Invalid table QR link"`.
- **Root Cause:** Un-prefixed Tailwind utility classes; `QuickActionsGrid.tsx` missing `/qr` route prefixes; `EntryPage.tsx` reading only `:token` instead of `:token ?? :tableToken`.
- **Changes Made:** Restored `qr-` prefixes; fixed `/qr/menu`, `/qr/orders`, `/qr/bill` links; updated `EntryPage.tsx` param extraction.
- **Verified Result (`390×844`):** `Table 08` pill, `Aurelia Dining Room` heading, search bar, `Browsing` pill + `Code` action, 4 crisp icon shortcuts (including locked `View Bill` with dashed border & lock badge), `Recommended` carousel with clean designed dish placeholders, bottom navigation. Zero overflow.

## 3. Customer QR Cart (`evidence/qr-cart-390x844.png`)
- **Original Problem:** Dark text contrast on emerald `Browse Menu` CTA button.
- **Changes Made:** Updated `Button.tsx` primary variant to `!text-white`.
- **Verified Result (`390×844`):** Clean empty-state card with crisp white text on `#0F5C4D` `Browse Menu` button, properly framed above bottom navigation. Zero overflow.

## 4. Owner Floor Blueprint (`evidence/owner-floor-1440x900.png`)
- **Original Problem:** Horizontal overflow at `1024×768` tablet landscape viewport.
- **Changes Made:** Updated `src/pages/owner/Floor.tsx` outer grid and inner 2×2 blueprint breakpoint from `lg:` to `xl:`.
- **Verified Result:** All 4 floors (`Main dining area`, `First floor`, `Second floor`, `Third floor`) render simultaneously with architectural SVG tables/chairs and distinct semantic status colors (`Available`, `Reserved`, `Seated`, `Browsing`, `Bill due`, `Cleaning`). Verified `0` overflow across `1440×900`, `1366×768`, `1280×800`, `1024×768`, `820×1180`, and `768×1024`.

## 5. Additional Evidence Files
- `evidence/qr-menu-390x844.png`
- `evidence/waiter-requests-390x844.png`
- `evidence/owner-billing-1440x900.png`
- `evidence/kitchen-orders-1440x900.png`
- `evidence/viewport-matrix.json` (`38/38` checks passed, `0` overflow failures, `0` `pageerror`s)
