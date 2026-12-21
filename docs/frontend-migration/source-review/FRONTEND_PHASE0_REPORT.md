# Frontend Phase 0 Cleanup Report

**Primary write boundary:** `C:\Users\sapta\Desktop\redesign` (strictly honored; `C:\Users\sapta\Desktop\infinitycorp` and all files outside `redesign/` were NOT modified).

---

## 1. Baseline Git Status, Branch & Commit
- **Branch:** `main`
- **HEAD:** `0ac06aaa1ef619c67457442a86eb99812666b0ca`
- **Pre-existing uncommitted entries:** `48` (33 modified tracked files, 15 untracked entries — preserved without reset/clean/stash/commit).
- **SHA-256 baseline:** `245` files hashed to `%TEMP%\tableflow-phase0-baseline\sha256-before.json`.

## 2. Files Changed, Added & Removed (All Inside `C:\Users\sapta\Desktop\redesign`)

**Modified (25):**
- `src/utils/format.ts` — delegates table/order labels, badge classes, dots, and tile classes to `src/utils/status.ts`.
- `src/types/index.ts` — exported `PaymentStatus`.
- `src/components/floor/TableBlueprint.tsx` — derives tabletop/chair semantic tokens directly from `TABLE_STATUS_META`.
- `src/api/client.ts` — `logout()` returns `{ ok, error }` and never fakes success or clears auth state on server failure; `demoMode()` is gated behind `import.meta.env.DEV`.
- `src/layouts/OwnerLayout.tsx` — awaited `Sign out` button, clears `resetLive()` + `queryClient.clear()` on authoritative success, displays recoverable error banner on failure; `Switch role` shown only in `import.meta.env.DEV && !liveMode`.
- `src/App.tsx` — lazy-loaded all major route groups via `React.lazy()` + `<Suspense>`, gated `/demo` to dev builds, added `LegacyGuestRedirect` mapping `/guest/t/:tableCode*` → canonical `/qr/*` (keeping `/guest/t/:tableCode/games*` reachable).
- `vite.config.ts` — added `manualChunks` (`react-vendor`, `charts`, `table`, `motion`, `realtime`, `query`).
- `src/pages/owner/Billing.tsx` — flex-column sticky receipt panel with `xl:max-h-[calc(100vh-100px)]`, internal scroll body so Pay never covers line items, anchored bottom Pay bar with safe-area padding, double-submit lock (`settling`), truthful dev/prod settle button label, unified `max-w-[1440px]`.
- `src/pages/owner/Settings.tsx` — corrected QR URL pattern from `/guest/t/:tableCode` to `/qr/t/:tableToken`, gated `Reset sample workspace` behind `import.meta.env.DEV`, removed `Zustand`, `localStorage`, and `Spring Boot` text from UI.
- `src/pages/owner/Reports.tsx` — gated demo footnote behind `import.meta.env.DEV`, unified `max-w-[1440px]`.
- `src/pages/owner/{Dashboard,Orders,Menu,Team,Payments}.tsx` — unified workspace `max-w-[1440px]`; `Menu.tsx` sanitizes dish image URLs via `sanitizeImageUrl()`.
- `src/pages/kitchen/KitchenOrders.tsx` — `Switch role` gated behind `import.meta.env.DEV`.
- `src/pages/waiter/WaiterOnboarding.tsx` — `Development OTP — no SMS is sent. Use 1234.` and demo links gated behind `import.meta.env.DEV`.
- `src/pages/waiter/WaiterProfile.tsx` — `Switch role` gated behind `import.meta.env.DEV`; `min-h-[44px]` touch targets.
- `src/pages/waiter/WaiterRequests.tsx` — bumped action buttons to `min-h-[44px]` and `text-[13px]`.
- `src/features/qr-ordering/store/sessionStore.ts` — moved guest bearer token persistence from `localStorage` → `sessionStorage`, purged legacy `localStorage` token on rehydrate/reset, kept only non-sensitive `themeMode` in `localStorage`.
- `src/features/qr-ordering/components/ui/ImageWithPlaceholder.tsx` — validates `src` via `sanitizeImageUrl()`.
- `src/features/qr-ordering/components/layout/GlobalOverlays.tsx` — `Local Demo Controls` gated behind `import.meta.env.DEV`.
- `src/features/qr-ordering/features/session/{EntryPage,TableConnectSheet}.tsx` — `Demo code: AURE84` gated behind `import.meta.env.DEV && mockMode`.
- `src/features/qr-ordering/features/menu/MenuPage.tsx` — Veg and Bestseller filter chips bumped to `min-h-[44px]` / `text-[13px]`.

**Added (5):**
- `src/utils/status.ts`
- `src/utils/status.test.ts`
- `src/utils/safeUrl.ts`
- `src/utils/safeUrl.test.ts`
- `src/features/qr-ordering/store/sessionStore.test.ts`

**Removed (1):**
- `public/debug-overflow.html` (SEC-010; verified absent from fresh `dist/` as well).

## 3. Files Intentionally Not Changed
- `standalone-qr/**` (separate standalone QR repo)
- `package.json` / `package-lock.json` (no mass upgrades or `--force` fixes; see SEC-021 below)
- `src/features/table-games/**`
- `src/features/phase2/**`, `src/features/live/**` (backend-dependent live flows)
- All files outside `C:\Users\sapta\Desktop\redesign` (including `C:\Users\sapta\Desktop\infinitycorp`).

## 4. Unified Status System (Task A)
Created `src/utils/status.ts` with typed maps for `TABLE_STATUS_META`, `ORDER_STATUS_META`, `BILL_STATUS_META`, `PAYMENT_STATUS_META`, `REQUEST_STATUS_META`, and `STAFF_STATUS_META`.
- **`OCCUPIED` ("Seated"):** crimson/rose `#BE123C` / `#FFF1F2` (`bg-rose-700` dot)
- **`PAYMENT_PENDING` ("Bill due"):** amber `#B45309` / `#FFFBEB` (`bg-amber-600` dot)
- **`FREE` ("Available"):** emerald `#059669` / `#ECFDF5`
- **`RESERVED` ("Reserved"):** teal `#0F766E` / `#F0FDFA`
- **`BROWSING` ("Browsing"):** cobalt `#1D4ED8` / `#EFF6FF`
- Both `src/utils/format.ts` and `src/components/floor/TableBlueprint.tsx` now read from `TABLE_STATUS_META`. Covered by `src/utils/status.test.ts`.

## 5. Production Demo/Dev Content Scan (`dist/assets/*.js`)
| Pattern | Hits | Note |
| --- | --- | --- |
| `Use 1234` | `0` | Eliminated from production bundle |
| `Demo OTP` | `0` | Eliminated from production bundle |
| `Development OTP` | `0` | Guarded by `import.meta.env.DEV` |
| `Spring Boot` | `0` | Removed from UI |
| `Reset demo` | `0` | Guarded by `import.meta.env.DEV` |
| `Local Demo Controls` | `0` | Guarded by `import.meta.env.DEV` |
| `debug-overflow` | `0` | Removed from `public/` and `dist/` |
| `Zustand` | `2` | Library internals only (`zustand` npm warning strings), zero UI text |
| `AURE84` | `1` | Inside lazy `mockServer-*.js` chunk (never loaded unless mock mode enabled) |

## 6. Route Lazy Loading & Bundle Size Before/After (Task C)
| Metric | Before | After | Delta |
| --- | --- | --- | --- |
| Initial `index-*.js` | `1,633.8 KB` (`461.7 KB` gzip) | `343.0 KB` (`100.3 KB` gzip) | **`−79.0%` (`−78.3%` gzip)** |
| Separate vendor chunks | none | `charts` `414.8 KB`, `react-vendor` `160.6 KB`, `motion` `124.5 KB`, `realtime` `63.6 KB`, `query` `44.7 KB`, `table` `35.0 KB` | Loaded only when needed |
| Route chunks | QR only | All Owner, Kitchen, Cashier, Shifts, Waiter, Live, Table Games & QR routes split via `React.lazy()` | Clean `<Suspense>` fallback |

## 7. Legacy QR Redirect & Settings URL Correction (Task D)
- `LegacyGuestRedirect` in `src/App.tsx` redirects `/guest/t/:tableCode` → `/qr/t/:tableCode` (plus `/item/:itemId`, `/cart`, `/orders`, `/bill`), preserving `location.search` and `location.hash` without logging tokens.
- Verified in Playwright: `/guest/t/T08?ref=printed#top` redirected cleanly through `/qr/t/T08` to `/qr`.
- `Settings.tsx` updated from `/guest/t/:tableCode` to `/qr/t/:tableToken` (verified live: `true`).
- `/guest/t/:tableCode/games*` remains active for Table Games.

## 8. Billing Sticky Pay Action (Task E)
- `src/pages/owner/Billing.tsx`: right thermal-receipt `<aside>` uses `flex flex-col xl:max-h-[calc(100vh-100px)]` with `min-h-0 flex-1 overflow-y-auto` on itemized lines/totals and a `shrink-0` footer holding payment controls + `Print GST receipt` with `pb-[max(1rem,env(safe-area-inset-bottom))]`.
- Added `settling` guard preventing duplicate clicks while payment completes.
- Verified at `1440×900` in Playwright (`billing-sticky-1440.png`).

## 9. Typography, Page Widths & Touch Targets (Task F)
- Unified primary Owner workspace containers (`Dashboard`, `Floor`, `Orders`, `Menu`, `Team`, `Billing`, `Payments`, `Reports`) to `max-w-[1440px]`.
- Bumped mobile action targets to `min-h-[44px]` and `text-[13px]` in `WaiterRequests.tsx`, `WaiterProfile.tsx`, `WaiterOnboarding.tsx`, and `MenuPage.tsx` quick filters.
- Verified zero horizontal overflow at `390px` on `/waiter/requests` (`false`) and `/qr/menu` (`false`).

## 10. Component Consolidation (Task G)
- Consolidated table/order status color & label maps into `src/utils/status.ts` (consumed by `format.ts` and `TableBlueprint.tsx`).
- Reused `sanitizeImageUrl()` across `Menu.tsx` and `ImageWithPlaceholder.tsx`.
- Left broader structural merges (`VegDot` vs `VegNonVegMark`, `EmptyState`) out of scope to avoid unnecessary rewrite.

## 11. Security Findings Status (Task H)
| Finding | Status | Notes |
| --- | --- | --- |
| **SEC-010** | **FIXED AND VERIFIED** | Deleted `public/debug-overflow.html`; verified absent in both `public/` and rebuilt `dist/`. |
| **SEC-021** | **BLOCKED BY BACKEND/HOSTING** | `react-router` / `react-router-dom` are locked at `6.30.6` (`npm audit` flags `high` advisory on `6.0.0–7.18.2`; only fix offered is major bump `react-router-dom@7.18.8`). Left un-forced per task rules to avoid breaking React Router v6 APIs without dedicated migration testing. |
| **SEC-022** | **BLOCKED BY BACKEND/HOSTING** | No hosting header config (`vercel.json`, `netlify.toml`, `_headers`) exists inside `redesign/`. Response headers (CSP, HSTS over HTTPS, `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) must be configured on the reverse proxy / hosting platform. |
| **SEC-029** | **PARTIALLY ADDRESSED** | `logout()` now awaits `POST /api/auth/logout`, returns `{ ok, error }`, avoids fake success on error, clears `resetLive()` + `queryClient.clear()`, and `OwnerLayout` renders an explicit `Sign out` button with recoverable error banner. Full closure requires live backend confirmation that HttpOnly refresh cookie revocation succeeds. |
| **SEC-037** | **FIXED AND VERIFIED** | Added `src/utils/safeUrl.ts` (`sanitizeUrl`, `sanitizeImageUrl`, `sanitizeExternalHref`), wired into `ImageWithPlaceholder.tsx` and `Menu.tsx`, verified by unit tests (`src/utils/safeUrl.test.ts`). |
| **SEC-038** | **BLOCKED BY BACKEND/HOSTING** | Existing backend routes require tokens in path/query (`/t/:token`, `/receipt/:token`, `/set-password?token=`, `/qr/t/:token`). Frontend does not log them; full remediation requires backend one-time POST/header token exchange. |
| **SEC-039** | **FIXED AND VERIFIED** | Moved guest QR session storage in `src/features/qr-ordering/store/sessionStore.ts` from `localStorage` → `sessionStorage`, purging any legacy `localStorage` entry on rehydrate and clearing token on table change/expiry. Unit tested in `sessionStore.test.ts`. |
| **SEC-054** | **FIXED AND VERIFIED** | Guarded demo OTP (`Use 1234`), `Reset demo`, `Local Demo Controls`, and `Demo code: AURE84` UI behind `import.meta.env.DEV`; production `dist/` scan confirmed `0` hits for `Use 1234`, `Demo OTP`, `Development OTP`, `Spring Boot`, `Reset demo`, and `Local Demo Controls`. |

## 12. Commands Run & Exit Codes
- `npx tsc --noEmit` → **exit `0`**
- `npm test` (`vitest run`) → **exit `0`**
- `npm run build` (`tsc -b && vite build`) → **exit `0`** (`19.77s`)
- `npm audit --json` → inspected (`react-router`, `react-router-dom`, `vite`, `vitest`, `esbuild`, `zod` advisories recorded)
- `node verify-phase0.mjs` (Playwright) → **exit `0`** (`pageerrors: 0`)
- ESLint: **NOT FOUND** (`package.json` has no `lint` script).

## 13. Test Counts
- **Test files:** `11 passed (11)`
- **Tests:** `87 passed (87)`, `0` failed, `0` skipped
  - Pre-existing: `79` tests (`money.test.ts` + 7 `table-games` suites)
  - New Phase 0 tests: `8` tests (`status.test.ts` 3, `safeUrl.test.ts` 4, `sessionStore.test.ts` 1)

## 14. Browser Verification Evidence
- Screenshots saved to:
  - `C:\Users\sapta\.gemini\antigravity\brain\778ced1a-1aa8-4143-bff6-8a906f32a7a9\scratch\phase0-verify\floor-unified-status.png`
  - `C:\Users\sapta\.gemini\antigravity\brain\778ced1a-1aa8-4143-bff6-8a906f32a7a9\scratch\phase0-verify\billing-sticky-1440.png`
- Verified live: legacy redirect (`/guest/t/T08?ref=printed#top` → `/qr`), Settings QR URL (`/qr/t/:tableToken`), zero horizontal overflow @390px on `/waiter/requests` and `/qr/menu`, `pageerrors: 0`.
- **Not tested live:** authenticated live-backend login/logout revocation, WebSocket reconnect, and push notifications (no backend running on `127.0.0.1:18080`).

## 15. Backend / Hosting Dependencies Blocking Full Closure
- **SEC-021:** Scheduled migration from `react-router-dom@6.30.6` to patched v7 (`7.18.8+`) with full route regression suite.
- **SEC-022:** Reverse-proxy / CDN response headers (`Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors`).
- **SEC-029:** Live backend confirmation that `POST /api/auth/logout` revokes refresh token & clears HttpOnly cookie.
- **SEC-038:** Backend endpoint update to exchange sensitive tokens via POST body/header rather than URL path/query.

## 16. Final Boundary & SHA-256 Verification
- Compared all `245` baseline SHA-256 hashes inside `C:\Users\sapta\Desktop\redesign`:
  - **Changed:** `25` files (all inside `src/` + `vite.config.ts`)
  - **Added:** `5` files (all inside `src/`) + this report (`FRONTEND_PHASE0_REPORT.md`)
  - **Removed:** `1` file (`public/debug-overflow.html`)
- **Zero files outside `C:\Users\sapta\Desktop\redesign` were modified.**
