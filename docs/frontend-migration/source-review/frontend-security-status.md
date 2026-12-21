# Frontend Security Status

**Workspace:** `C:\Users\sapta\Desktop\redesign`
**Date:** 2026-12-20

| ID | Finding | Status | Evidence / Remaining Action |
|---|---|---|---|
| **SEC-010** | Unsafe debug-overflow iframe gadget | `FIXED AND VERIFIED` | `public/debug-overflow.html` deleted; fresh `dist/` scan reports `0` occurrences of `debug-overflow`. |
| **SEC-021** | React Router runtime dependency advisory | `BLOCKED` | `react-router` / `react-router-dom` remain at `6.30.6`. Advisory fix requires major upgrade to v7 (`7.18.8`). No `npm audit fix --force` was executed. Plan a controlled v7 migration with full route regression testing. |
| **SEC-022** | Security headers (CSP, HSTS, frame-ancestors, etc.) | `BLOCKED` | No frontend hosting header config (`vercel.json`, `netlify.toml`, `_headers`) exists inside `C:\Users\sapta\Desktop\redesign`. Configure `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `frame-ancestors` at the HTTPS reverse proxy / hosting layer. |
| **SEC-029** | Logout & refresh-cookie revocation | `PARTIALLY FIXED` | `src/api/client.ts` `logout()` awaits `POST /api/auth/logout`, returns `{ ok, error }`, clears `resetLive()` and `queryClient.clear()`, and `OwnerLayout.tsx` renders an error banner on failure while hiding `Switch role` in production. Backend HttpOnly refresh-cookie revocation could not be verified live because backend `127.0.0.1:18080` was offline. |
| **SEC-037** | API-returned unsafe URLs | `FIXED AND VERIFIED` | `src/utils/safeUrl.ts` validates image and external link URLs (rejects `javascript:`, `data:`, `vbscript:`, malformed/protocol-relative URLs). Wired into `ImageWithPlaceholder.tsx` and `Menu.tsx`. Covered by `src/utils/safeUrl.test.ts`. |
| **SEC-038** | Sensitive tokens/credentials in URLs | `BLOCKED` | Existing backend API/routing requires tokens in paths/queries for `/t/:token`, `/receipt/:token`, `/set-password?token=`, and `/qr/t/:token`. Frontend does not log them to console/analytics. Requires backend one-time POST exchange endpoint to fully resolve. |
| **SEC-039** | Guest session token lifecycle | `FIXED AND VERIFIED` | `src/features/qr-ordering/store/sessionStore.ts` stores guest bearer tokens in `sessionStorage` (never `localStorage`), purges legacy `localStorage` keys on rehydrate/reset, and clears stale tokens on expiry/reset. Covered by `sessionStore.test.ts`. |
| **SEC-054** | Demo OTP hints & production seed leakage | `FIXED AND VERIFIED` | Guarded dynamic `mockServer` import in `src/features/qr-ordering/api/client.ts` with `if (import.meta.env.DEV && isMockModeEnabled())`. Fresh `dist/` scan confirmed `0` hits for `AURE84`, `Use 1234`, `Demo OTP`, `Development OTP`, `Spring Boot`, `Reset demo`, `Local Demo Controls`, and no `mockServer` chunk in `dist/assets/`. |
