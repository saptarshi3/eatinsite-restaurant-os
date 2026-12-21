# Frontend Pre-Merge Quality Gate Report

**Workspace:** `C:\Users\sapta\Desktop\redesign`
**Branch / HEAD (baseline):** `main` / `0ac06aaa1ef619c67457442a86eb99812666b0ca`
**Date:** 2026-12-20
**Scope:** Frontend stabilization, Phase 0 preservation, visual defect remediation, security audit verification, and multi-viewport QA. Zero backend (`C:\Users\sapta\Desktop\infinitycorp`), database, migration, or `standalone-qr/` modifications were performed.

---

## A. Executive Summary

### What was fixed in this stabilization pass
1. **Customer QR visual defect root cause (blank icons, black/white containers):** Restored missing `qr-` Tailwind token prefixes across 18 files in `src/features/qr-ordering/` (fixing 287 un-prefixed dead utility classes such as `bg-canvas`, `bg-surface`, `text-ink-*`, `border-hairline`, `rounded-card`, `shadow-card`).
2. **Customer QR item detail empty hero:** Updated `ItemDetailPage.tsx` so when `sanitizeImageUrl(item.imageUrl)` is null/invalid, the oversized dark hero collapses into a compact sticky top bar (`< Dish details X`), keeping dietary indicators, prep time, calories, price, GST note, allergens, quantity stepper, kitchen instructions, and the fixed `Add to cart` CTA cleanly visible.
3. **QR Home shortcut routing:** Fixed missing `/qr` route prefixes in `QuickActionsGrid.tsx` (`/menu`, `/orders`, `/bill` → `/qr/menu`, `/qr/orders`, `/qr/bill`).
4. **QR entry route param resolution:** Fixed `EntryPage.tsx` to read both `:token` and `:tableToken` route parameters so `/qr/the-garden-table/T08` resolves properly.
5. **Primary QR CTA button contrast:** Changed `Button.tsx` primary variant from `text-white` to `!text-white` to prevent cascade override and ensure crisp white text on `#0F5C4D`.
6. **SEC-054 production demo leakage (`AURE84`):** Guarded dynamic import of `mockServer` in `src/features/qr-ordering/api/client.ts` behind `import.meta.env.DEV && isMockModeEnabled()`. Fresh `dist/` scan confirms **0 hits** for `AURE84`, `Use 1234`, `Demo OTP`, `Development OTP`, `Spring Boot`, `Reset demo`, `Local Demo Controls`, and `debug-overflow`, and **no `mockServer` chunk** in `dist/assets/`.
7. **Responsive `1024×768` overflow on Owner Floor:** Adjusted `src/pages/owner/Floor.tsx` outer grid and inner 2×2 blueprint breakpoint from `lg:` to `xl:` so all 38 multi-viewport Playwright checks pass with **0 overflow failures**.
8. **Phase 0 improvements preserved:** Unified `src/utils/status.ts`, `src/utils/safeUrl.ts`, `sessionStorage` guest token lifecycle (`sessionStore.ts`), `SEC-010` removal of `public/debug-overflow.html`, sticky billing Pay action, lazy-loaded routes & manual chunks, and legacy `/guest/t/:tableCode*` redirects remain intact.

### What remains open / blocked
- **SEC-021 (`react-router` / `react-router-dom` `6.30.6`):** Blocked pending controlled major-version upgrade to React Router v7 (`7.18.8`) to avoid unrequested breaking changes or `npm audit fix --force`.
- **SEC-022 (HTTP security headers / CSP / HSTS):** Blocked because no hosting/proxy configuration file (`vercel.json`, `netlify.toml`, `_headers`) exists inside `C:\Users\sapta\Desktop\redesign`. Headers must be configured at the HTTPS reverse-proxy/hosting boundary.
- **SEC-029 (Logout & refresh-cookie revocation):** Partially fixed on the frontend (`logout()` awaits `POST /api/auth/logout`, clears `resetLive()` and `queryClient.clear()`, surfaces errors). Live HttpOnly refresh-cookie revocation could not be verified because backend `127.0.0.1:18080` was not running.
- **SEC-038 (Credentials in URLs):** Blocked by backend contract on path/query token endpoints (`/t/:token`, `/receipt/:token`, `/set-password?token=`, `/qr/t/:token`). Frontend does not log them.
- **QR camera scanner library:** No camera QR library (`getUserMedia`, `Html5Qrcode`, `jsQR`, `QrScanner`) exists in `src/`; the app uses manual code/link entry and explicit Browse Mode.
- **QR dish photography:** Every item in `src/features/qr-ordering/api/mockMenu.ts` has `imageUrl: null` (27 local dish photos exist under `public/images/dishes/` for the owner POS seed data).
- **ESLint (`npm run lint`):** No `lint` script or ESLint configuration exists in `package.json`.

---

## B. Security Finding Status

See [frontend-security-status.md](./frontend-security-status.md) for detailed evidence.

| Finding | Status | Summary |
|---|---|---|
| **SEC-010** | `FIXED AND VERIFIED` | `public/debug-overflow.html` removed; `0` occurrences in `dist/` |
| **SEC-021** | `BLOCKED` | `react-router` / `react-router-dom` locked at `6.30.6`; requires v7 migration (`7.18.8`) |
| **SEC-022** | `BLOCKED` | No frontend hosting header config exists in `redesign/`; set at proxy/host boundary |
| **SEC-029** | `PARTIALLY FIXED` | Frontend logout awaits API, clears state/cache/live subs, shows errors; live cookie revocation untested (no live backend) |
| **SEC-037** | `FIXED AND VERIFIED` | `src/utils/safeUrl.ts` wired into `ImageWithPlaceholder.tsx` and `Menu.tsx`; unit tested |
| **SEC-038** | `BLOCKED` | Backend requires token-bearing URLs for QR/receipt/reset flows; frontend avoids logging |
| **SEC-039** | `FIXED AND VERIFIED` | Guest bearer token stored in `sessionStorage` only; legacy `localStorage` purged; unit tested |
| **SEC-054** | `FIXED AND VERIFIED` | `mockServer` import gated by `import.meta.env.DEV`; `dist/` scan confirms `0` hits and no mock chunk |

---

## C. Visual Review

See [frontend-visual-review.md](./frontend-visual-review.md) and `evidence/` screenshots.
- `evidence/qr-home-390x844.png`: Verified clean surfaces, visible icons, Browse Mode badge, locked `View Bill` shortcut, and designed dish card placeholders.
- `evidence/qr-item-detail-390x844.png`: Verified compact top bar when `imageUrl` is null, readable hierarchy, allergens, GST note, quantity stepper, kitchen instructions, and crisp white text on `#0F5C4D` `Add to cart · ₹640` CTA.
- `evidence/qr-cart-390x844.png`: Verified clean empty state and crisp white text on `#0F5C4D` `Browse Menu` button.
- `evidence/owner-floor-1440x900.png`: Verified all 4 floors visible with architectural SVG tables/chairs and distinct semantic status colors.

---

## D. Route & Functionality Coverage

All major lazy-loaded route groups build cleanly with zero TypeScript errors and zero Playwright `pageerror`s across the tested viewport matrix:
- Customer QR: `/qr`, `/qr/menu`, `/qr/item/:id`, `/qr/cart`, `/qr/the-garden-table/:tableToken` (plus legacy `/guest/t/:tableCode*` redirects preserving query/hash).
- Owner POS: `/owner`, `/owner/floor`, `/owner/orders`, `/owner/menu`, `/owner/team`, `/owner/billing`, `/owner/payments`, `/owner/reports`, `/owner/settings`.
- Waiter: `/waiter`, `/waiter/requests`, `/waiter/tables`, `/waiter/profile`, `/waiter/onboarding`.
- Kitchen: `/kitchen/orders`.
- Live backend-dependent flows (auth cookies, WebSocket push, live payment verification) could not be end-to-end verified because backend `127.0.0.1:18080` was offline.

---

## E. Build & Test Evidence

See [frontend-test-results.md](./frontend-test-results.md).
- `npx tsc --noEmit`: **PASS** (exit `0`)
- `npm test` (`vitest run`): **PASS** (`11/11` files, `87/87` tests passed)
- `npm run build` (`tsc -b && vite build`): **PASS** (exit `0`, `17.01s`)
  - Initial entry JS: `dist/assets/index-DH-JuCp0.js` — **`350.51 kB`** (**`100.03 kB` gzipped**) (down from pre-Phase-0 `1,633.8 kB`)
  - `charts` chunk split cleanly (`424.74 kB` / `114.14 kB` gzipped) — not loaded on QR routes
  - `mockServer` chunk: **ABSENT**
- `npm run lint`: **NOT CONFIGURED** (no `lint` script in `package.json`)
- Playwright multi-viewport matrix (10 viewports, 38 route checks): **PASS** (`38/38` checks, `0` overflow failures, `0` `pageerror`s)

---

## F. File Preservation

See [frontend-changed-files-manifest.md](./frontend-changed-files-manifest.md).
- Baseline SHA-256 manifest: `249` files recorded before edits.
- Modified files in `src/`: **`21`** (`0` added in `src/`, `0` deleted in `src/`).
- `FRONTEND_PHASE0_REPORT.md`: Preserved untouched.
- `C:\Users\sapta\Desktop\infinitycorp`: Untouched.
- `C:\Users\sapta\Desktop\redesign\standalone-qr`: Untouched.
- No destructive git commands, commits, or merges executed.

---

## G. Final Decision

**`PARTIALLY READY — BLOCKED ITEMS REMAIN`**

The frontend builds cleanly, passes all 87 unit tests and all 38 responsive viewport checks with zero runtime errors, and resolves all visual defects and frontend-owned security issues (`SEC-010`, `SEC-037`, `SEC-039`, `SEC-054`). It is ready for **human review**; full merge/release closure requires resolving the documented blocked items (`SEC-021` React Router v7 migration, `SEC-022` host security headers, `SEC-029` live refresh-cookie revocation test, `SEC-038` backend token-exchange flow, and adding an ESLint `lint` script).
