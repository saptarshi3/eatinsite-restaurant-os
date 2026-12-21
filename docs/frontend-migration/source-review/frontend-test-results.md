# Frontend Test & Build Verification Results

**Workspace:** `C:\Users\sapta\Desktop\redesign`
**Date:** 2026-12-20

## 1. Automated Commands

| Command | Result | Details |
|---|---|---|
| `npx tsc --noEmit` | **PASS** (exit `0`) | Zero TypeScript errors |
| `npm test` (`vitest run`) | **PASS** (exit `0`) | `11/11` test files, `87/87` tests passing (includes `status.test.ts`, `safeUrl.test.ts`, `sessionStore.test.ts`, and table-games tests) |
| `npm run build` (`tsc -b && vite build`) | **PASS** (exit `0`) | Built in `17.01s`, `3058` modules transformed |
| `npm run lint` | **NOT CONFIGURED** | No `lint` script or ESLint configuration exists in `package.json` |
| `npm audit` | **HIGH (react-router)** | Flags `react-router` / `react-router-dom` `6.30.6`; remediation requires major upgrade to v7 (`7.18.8`) |

## 2. Production Bundle Breakdown

| Chunk | Size | Gzipped |
|---|---|---|
| `dist/assets/index-DH-JuCp0.js` (initial entry) | `350.51 kB` | `100.03 kB` |
| `dist/assets/index-DyQpDKYI.css` | `109.50 kB` | `18.70 kB` |
| `dist/assets/react-vendor-Tqq18z-Y.js` | `164.48 kB` | `53.67 kB` |
| `dist/assets/motion-BttsK35k.js` | `127.53 kB` | `42.77 kB` |
| `dist/assets/charts-BRpvkg1y.js` (lazy owner analytics) | `424.74 kB` | `114.14 kB` |
| `dist/assets/realtime-Ca08Vg4F.js` | `65.09 kB` | `20.74 kB` |
| `dist/assets/table-q5jhJRQP.js` | `35.87 kB` | `11.37 kB` |
| `dist/assets/query-CCYdfcyD.js` | `45.74 kB` | `14.10 kB` |
| `dist/assets/HomePage-DDPV0YfL.js` | `53.85 kB` | `18.84 kB` |
| `dist/assets/ItemDetailPage-TySM0FOO.js` | `14.03 kB` | `4.64 kB` |
| `dist/assets/CartPage-B5-CmI0r.js` | `17.36 kB` | `5.97 kB` |
| `dist/assets/BillPage-DZoC4BiK.js` | `23.58 kB` | `7.25 kB` |
| `dist/assets/Billing-DDR8QZpV.js` | `24.18 kB` | `6.78 kB` |
| `dist/assets/Floor-W9Dx_tvC.js` | `25.73 kB` | `6.99 kB` |
| `dist/assets/Dashboard-kTDHwfJt.js` | `28.95 kB` | `7.67 kB` |
| `dist/assets/Team-CwHNhQlT.js` | `29.48 kB` | `7.06 kB` |
| `dist/assets/Payments-DeqQRaF8.js` | `26.00 kB` | `7.25 kB` |
| `dist/assets/*mock*` | **ABSENT** | — |

## 3. Production Leak Scan (`dist/**/*.{js,css,html}`)

| Search Term | Hits |
|---|---|
| `AURE84` | `0` |
| `Use 1234` | `0` |
| `Demo OTP` | `0` |
| `Development OTP` | `0` |
| `Spring Boot` | `0` |
| `Reset demo` | `0` |
| `Local Demo Controls` | `0` |
| `debug-overflow` | `0` |

## 4. Playwright Multi-Viewport Matrix

Source: `evidence/viewport-matrix.json`
- **Total checks:** `38`
- **Overflow failures:** `0`
- **Runtime `pageerror`s:** `0`
- **Viewports covered:**
  - Mobile: `430×932`, `390×844`, `375×812`, `360×800` (`/qr`, `/qr/menu`, `/qr/item/item-burrata-fig`, `/qr/cart`, `/waiter/requests`)
  - Tablet: `1024×768`, `820×1180`, `768×1024` (`/owner/floor`, `/owner/billing`, `/kitchen/orders`)
  - Desktop: `1440×900`, `1366×768`, `1280×800` (`/owner/floor`, `/owner/billing`, `/kitchen/orders`)

*Note: Live backend `127.0.0.1:18080` was unreachable during this session; auth refresh-cookie revocation, live WebSocket order updates, and payment-provider webhooks could not be end-to-end verified.*
