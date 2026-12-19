# Chunk 1 — customer mobile shell and menu

Implemented using the installed taste skill. Scope is customer UI only; no Phase 3.1, backend, migration, pricing, cart-store or submission changes. Earlier outputs remain unchanged. output10.md was absent; output11.md is explicitly requested by this task.

## Files changed

- frontend/src/features/qr-ordering/components/QrShell.tsx: constrained mobile shell, compact header, four bottom links Menu/Order/Bill/Circle on desktop and phones, route-backed customization sheet, cart action retained.
- frontend/src/features/qr-ordering/pages/MenuPage.tsx: compact heading/search composition, existing URL filters and categories retained.
- frontend/src/features/qr-ordering/components/DishCard.tsx: quantity readout/decrease through existing cart functions; Add uses existing customization logic and preserves separate configured lines.
- frontend/src/features/qr-ordering/mobile-menu.css: new customer-only styles, 460px maximum, scroll containment, photos/cards, safe-area spacing, fixed navigation, content clearance, focus and reduced-motion rules.
- frontend/src/features/live/LiveDining.tsx: customer-scoped shell, compact heading, search/diet/category filters on actual API menu, inline decrease and quantity, fixed existing navigation. Existing service, cart, bill and order functions retained.
- project-outputs/output11.md: this report.

## Implementation

Actual /qr/:restaurantSlug/:tableToken menu uses QrSessionLayout → QrShell → MenuPage with DishCard/useQrData and existing Zustand cart state. This route previously expanded to desktop grids. It now retains a phone composition centered at larger widths; horizontal category rails remain scrollable. Food photos reuse existing restaurant image fields; no new menu records, stock substitutions or fake interactions introduced. Recommendation images retain a larger crop, rows use compact photos and readable names/descriptions/prices. Existing customizations render through the same DishPage route in a rounded bottom-sheet surface; Back to menu remains the dismissal/navigation control. No cart or tracking redesign.

Signed QR sessions use the separate LiveDining API client. Its menu was updated without replacing server-authoritative integer-paise calculations or guest credentials. Shared MobileShell was deliberately left unchanged so waiter screens are unaffected. Existing signed-session navigation (Home/Menu/Cart/Orders/Bill) remains intact; this separate implementation has no Circle API/route, so a fake live Circle was not introduced. The /qr route retains the real existing Circle route. Restaurant location in the legacy QR header is the existing configured branch; no location was invented for the signed-session response.

## Actual verification

Frontend npm test -- --run: PASS, 79 tests across 8 files. Production npm run build: PASS (TypeScript + Vite); existing large-bundle warning remains. Final build result checked after last source changes.

Browser viewport checks on /qr/the-garden-table/T08/menu at 360, 375, 390, 412, 430 and desktop 1280 pixels: PASS document scrollWidth equals viewport width at all six sizes after correcting rail overflow. Shell is viewport width minus the browser scrollbar on phones, 460px on desktop. Screenshot inspected at 390px; corrected recommendation-photo crop after first inspection. Category rails have content wider than their own visible area; keyboard activation of the final category moved the rail to scrollLeft 1271. Bottom links remain fixed and content has 168px bottom clearance for navigation plus cart action. Viewport override reset afterward.

Search Mango: PASS, matching Mango Lassi result. Unmatched search: PASS existing empty state, clear search restores menu. Vegetarian filter: PASS zero nonvegetarian article marks. Existing options route: PASS. Added Mango Lassi through its real customization handler: cart quantity 1, unit price ₹140, cart action ₹147 including GST. Decrease: PASS removes line and cart action returns to zero. Portion increase: PASS 1→2, existing customization total ₹140→₹280. No order submitted or payment made during this chunk. Four /qr bottom destinations and waiter action remain present; no server/API contracts changed.

## Known gaps

Signed-session LiveDining changes compile but were not exercised against a new live QR session in this chunk. Live Circle remains absent in the original implementation; adding a real backend-backed Circle is outside this visual change. Device hardware safe-area behavior and exhaustive keyboard/screen-reader checks are NOT RUN. Images depend on existing image availability; dishes without configured photos retain their honest name fallback. The existing test suite has no dedicated QR browser harness, so the responsive/interaction evidence above is manual browser verification, not automated coverage. No external competitor research or new visual assets were required for this scoped adaptation of existing material.

Stopped after this shell/menu chunk. No subsequent cart/tracking redesign or Phase 3 work started.
