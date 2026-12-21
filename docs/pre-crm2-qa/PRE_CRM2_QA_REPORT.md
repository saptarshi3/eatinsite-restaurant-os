# InfinityCorp — Full Website Launch & Pre-CRM.2 Quality Audit Report

**Date:** 2026-12-21  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged)  
**Audit Type:** Inspection-only full website launch & live browser QA before CRM.2 (zero source code modified)

---

## 1. Executive Summary

The complete InfinityCorp local development stack (PostgreSQL 16, Redis 7, RustFS, Spring Boot backend, and Vite React frontend) was started cleanly against the **existing** local Docker containers and database volumes — with **no data deleted or reset**. The existing local database upgraded smoothly from **Flyway V31 → V37** (`6` additive migrations applied in `0.843s`, `success = t`).

A live headless Chromium QA sweep inspected **32 route/viewport combinations** across **Owner**, **Manager**, **Cashier**, **Waiter**, and **Public QR Entry (F.1A)** at **Desktop (`1440×900`)**, **Tablet (`768×1024`)**, and **Mobile (`390×844`)**.

Key outcomes:
- **0 P0 (Critical)** and **0 P1 (High)** defects found.
- **0 horizontal overflows**, **0 broken images**, **0 JavaScript page errors**, and **0 unexpected HTTP 4xx/5xx API failures** across all 32 inspected views.
- **1 P2 / Usability Defect (`QA-004`)**: Cashier `Settled bills` KPI card omits the `Online` tender pill (`₹134.00 Cash + ₹0.00 UPI + ₹55.00 Card` shown while `₹105.00 Online` is included in `₹294.00 Retained collections`).
- **2 P3 / Low Defects (`QA-001`, `QA-002`)**: Duplicate React sibling `key={billId}` warning in `LiveTools.tsx:334` on `/owner/billing` and `/cashier`, and browser console `Permissions policy violation: unload is not allowed in this document.` noise.
- **1 Credential Limitation (Blocked)**: Dedicated `KITCHEN` staff account does not exist yet in the pre-V36 local database (Kitchen Display was inspected via `OWNER` at `/kitchen/orders`).
- **Services remain RUNNING** so you can open and browse the application immediately.

**Readiness Decision for CRM.2:** **READY TO PROCEED** (no P0/P1 blockers; 1 minor P2 display discrepancy and 2 P3 console warnings documented for optional cleanup).

---

## 2. Git State Before and After

- **Branch:** `codex/frontend-integration`
- **HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged)
- **Modified/untracked count before audit:** `260` (all pre-existing O.1–O.5, CRM.1, and F.1A changes preserved untouched).
- **Source code modified during audit:** **None** (inspection-only; no commits, pushes, merges, resets, or deployments).
- **Files added by QA:** `docs/pre-crm2-qa/PRE_CRM2_QA_REPORT.md` and `docs/pre-crm2-qa/evidence/*.png` (32 genuine screenshots).

---

## 3. Environment & Startup Commands

1. **Docker infrastructure (existing containers preserved — no `down -v`):**
   ```powershell
   docker start infinitycorp-postgres-1 infinitycorp-redis-1
   ```
   - `infinitycorp-postgres-1` (`postgres:16`, `127.0.0.1:5432`) — healthy / accepting connections
   - `infinitycorp-redis-1` (`redis:7`, `127.0.0.1:6379`) — running
   - `infinitycorp-rustfs-1` (`rustfs/rustfs:1.0.7`, `127.0.0.1:9000–9001`) — already running & healthy
2. **Spring Boot backend (loaded `.env` into process env with quote stripping, profile `dev`, UTC JVM timezone):**
   ```powershell
   Get-Content .env | Where-Object { $_ -match '^[A-Z0-9_]+=' } | ForEach-Object {
     $k, $v = $_ -split '=', 2; $v = $v.Trim()
     if (($v.StartsWith("'") -and $v.EndsWith("'")) -or ($v.StartsWith('"') -and $v.EndsWith('"'))) { $v = $v.Substring(1, $v.Length - 2) }
     [Environment]::SetEnvironmentVariable($k, $v, 'Process')
   }
   $env:SPRING_PROFILES_ACTIVE="dev"; $env:SERVER_PORT="18080"
   java "-Duser.timezone=UTC" -jar backend/target/resto-0.1.0-SNAPSHOT.jar
   ```
3. **React/Vite frontend (proxying `/api` and `/ws` to `http://127.0.0.1:18080`):**
   ```powershell
   Set-Location frontend
   npx vite --host localhost --port 5173 --strictPort
   ```

---

## 4. Running URLs (Left Active)

| Service | URL | Health |
|---|---|---|
| **Frontend (Website)** | `http://localhost:5173` | HTTP `200` |
| **Backend API** | `http://127.0.0.1:18080` | `{"status":"UP","groups":["liveness","readiness"]}` |
| **RustFS S3 / Console** | `http://127.0.0.1:9000` / `http://127.0.0.1:9001` | Healthy |

---

## 5. Database & Migration Status

Local database `infinitycorp-postgres-1` (`resto`) upgraded safely from **V31** to **V37** without altering or deleting existing rows:

| Version | Description | Success |
|---|---|---|
| `37` | `billing refund settlement` | `t` |
| `36` | `kitchen role and timestamps` | `t` |
| `35` | `floor and reservations` | `t` |
| `34` | `decouple customer profile` | `t` |
| `33` | `crm foundation` | `t` |
| `32` | `restrict runtime deletion and ddl` | `t` |

Existing seeded restaurant inspected: **MVP verification restaurant** (`Asia/Kolkata`, `3` tables across `MVP smoke` and `Phase 2 demonstration`, `1` open bill due `₹84`, `2` paid invoices totaling `₹294`, `4` captured payments: Cash `₹134`, Card `₹55`, Online `₹105`).

---

## 6. Browser & Viewport Details

- **Browser:** Playwright Chromium (`chromium-1255`, headless) via isolated cached `playwright-core`.
- **Viewports tested:**
  - Desktop: `1440 × 900`
  - Tablet: `768 × 1024`
  - Mobile: `390 × 844`

---

## 7. Test Users / Roles Used (No Passwords or Secrets)

All credentials read from local `.env` without logging or exposing values:

| Role | Account Source (`.env`) | Status in Local DB | Login Result |
|---|---|---|---|
| `OWNER` | `MVP_TEST_OWNER_EMAIL` | `ACTIVE` | **Passed** |
| `MANAGER` | `PHASE2_TEST_MANAGER_EMAIL` | `ACTIVE` | **Passed** |
| `CASHIER` | `PHASE2_TEST_CASHIER_EMAIL` | `ACTIVE` | **Passed** |
| `WAITER` | `MVP_TEST_WAITER_EMAIL` | `ACTIVE` | **Passed** |
| `KITCHEN` | *(none in pre-V36 local DB)* | Not seeded | **Blocked** (credential unavailable; `/kitchen/orders` inspected as `OWNER`) |
| `GUEST` (Public QR) | Invalid token probe (`/t/invalid-qa-token`) | N/A | **Passed** (error state rendered cleanly) |

---

## 8. Modules Inspected & Functional Results

| Module / Route | Role(s) | Result | Notes |
|---|---|---|---|
| `/owner/dashboard` | `OWNER`, `MANAGER` | **Passed** | Real KPIs (`₹294` gross/retained, `1` pending `₹84`, `2/3` tables, Payment mix & Category revenue exact); hard reload preserves session on `http://localhost:5173`. |
| `/owner/floor` | `OWNER` | **Passed** | Sections (`MVP smoke`, `Phase 2 demonstration`), blueprint cards (`T01 0/4`, `T02 ?/4 Cleaning`, `T03 ?/4 ₹84 Bill due`), zero overlap. |
| `/owner/reservations` | `OWNER` | **Passed** | KPI cards, date filters, search, empty state with `+ New reservation` across Desktop/Tablet/Mobile. |
| `/owner/orders`, `/owner/menu`, `/owner/team`, `/owner/shifts` | `OWNER` | **Passed** | All rendered cleanly with zero overflow or API errors. |
| `/owner/billing`, `/owner/payments`, `/owner/reports`, `/owner/settings` | `OWNER` | **Passed** (with `QA-001` warning) | Real persisted data; duplicate React key warning logged on `/owner/billing`. |
| `/owner/customers` (CRM.1) | `OWNER` | **Passed** | `₹294.00` total / `₹0.00` attributed / `₹294.00` anonymous; explicit Attribution note; CRM.2 non-loyalty attribution properly excluded as deferred. |
| `/kitchen/orders` | `OWNER` (`KITCHEN` blocked) | **Partially tested** | Data-minimized KDS (`Zero ₹ prices`), `T03 Batch 1 · Accepted`, `Long wait` badge, `Avg prep time: Unavailable`. Dedicated `KITCHEN` login blocked (no seeded account). |
| `/cashier` | `CASHIER` | **Passed** (with `QA-001`, `QA-004`) | `1` pending (`₹84`), `2` settled (`INV/2026-27/000001`, `000002`), `2` void, Cash/UPI/Card controls, zero overflow; redirected away from `/owner/dashboard` back to `/cashier`. |
| Receipt JSON & PDF | Public | **Passed** | Verified existing invoice `INV/2026-27/000001`: `GET /api/public/receipts/{token}` -> `200` (`495` bytes), `/pdf` -> `200` (`9,790` bytes, `application/pdf`). |
| `/waiter/home`, `/tables`, `/requests`, `/shifts`, `/profile` | `WAITER` | **Passed** | Assigned tables `T01–T03` only, real shift (`ON SHIFT · 11:46 AM`), open calls & bill requests; redirected away from `/owner/customers` back to `/waiter/*`. |
| `/t/invalid-qa-token` (F.1A) | Public | **Passed** | Redirected to `/qr/t/invalid-qa-token`; displayed clean `Unable to open table · Table not found` card. |

---

## 9. Visual QA Results

All **32 inspected page/viewport combinations** reported:
- **Horizontal overflow:** `0 / 32` (`scrollWidth === clientWidth` on Desktop `1440×900`, Tablet `768×1024`, Mobile `390×844`)
- **Broken images:** `0 / 32`
- **Inspected screenshots directly (pixel review):**
  - `QA_OWNER_DASHBOARD_DESKTOP.png` — Crisp hierarchy, aligned cards, exact `₹294` reconciliation across charts.
  - `QA_OWNER_FLOOR_DESKTOP.png` — Clean section containers, legible table blueprints, no overlapping chairs or labels.
  - `QA_CASHIER_DESKTOP.png` — Clean split layout, clear status pills and tax breakdown; caught missing `Online` tender icon in `Settled bills` card (`QA-004`).
  - `QA_CASHIER_MOBILE.png` — Clean vertical stacking, readable inputs and totals, zero horizontal clip.
  - `QA_OWNER_CRM_DESKTOP.png` — Clear separation of attributed vs. total restaurant revenue, explicit CRM.2 attribution note.
  - `QA_OWNER_KITCHEN_VIEW_DESKTOP.png` — Zero prices shown, clear `Long wait` highlight and `Unavailable` average prep time.
  - `QA_OWNER_RESERVATIONS_MOBILE.png` — Clean 2-column KPI grid, filter pills, readable empty state.
  - `QA_WAITER_HOME_MOBILE.png` — Clean mobile layout, bottom nav, concise truncation of long request notes.
  - `QA_QR_INVALID_MOBILE.png` — Clean centered public error state.

---

## 10. Console, Network & Realtime Findings

### Network (`>= 400`) — 5 Total (ALL Expected)
| Count | Method & Path | Status | Classification |
|---|---|---|---|
| `4` | `POST /api/auth/refresh` | `401` | **Expected** — initial unauthenticated `/login` session-restore probe (once per browser context: `OWNER`, `CASHIER`, `WAITER`, `MANAGER`). |
| `1` | `GET /api/public/t/invalid-qa-token` | `404` | **Expected** — deliberate invalid QR token probe. |

**Unexpected 4xx/5xx API errors:** **`0`**.

### Page Errors (Uncaught Exceptions)
**`0`**.

### Console Errors / Warnings
- **`Warning: Encountered two children with the same key`** on `/owner/billing` and `/cashier` (see `QA-001`).
- **`Permissions policy violation: unload is not allowed in this document.`** across navigations (see `QA-002`).

### Realtime (WebSocket)
- **OWNER / CASHIER / WAITER:** `wsCount = 2` in Vite dev server due to React 18 StrictMode double-effect mount (`1` logical shared `LiveProvider` STOMP connection; `Live updates connected` badge shown on all screens).
- **QR_PUBLIC (invalid token):** `wsCount = 1`.

---

## 11. Defect Register

### `QA-004` — Cashier `Settled bills` card omits `Online` tender total
- **Module / Route:** Cashier Workspace (`/cashier`)
- **Severity:** **P2 — Medium** (misleading partial tender breakdown)
- **Steps to reproduce:** Log in as `CASHIER` when the restaurant has settled `ONLINE` payments (e.g., `MVP verification restaurant` has `₹105.00` Online, `₹134.00` Cash, `₹55.00` Card = `₹294.00`).
- **Expected:** Method breakdown in the `Settled bills` KPI card sums to `₹294.00` (including `Online ₹105.00` when `> 0`).
- **Actual:** Only `Cash` (`₹134.00`), `UPI` (`₹0.00`), and `Card` (`₹55.00`) are rendered (sum `₹189.00`), even though `Retained collections` correctly displays `₹294.00`.
- **Evidence:** `docs/pre-crm2-qa/evidence/QA_CASHIER_DESKTOP.png`
- **Suggested fix:** Render the `Online` chip in `CashierLive` (`StaffWorkspaces.tsx`) when `summary.byMethod.Online > 0` (already computed in `summary.byMethod`).

### `QA-001` — Duplicate React sibling `key={billId}` warning in `LiveCounterPayment`
- **Module / Route:** Owner Billing (`/owner/billing`) & Cashier Workspace (`/cashier`)
- **Severity:** **P3 — Low** (console warning; risk of stale child state on bill switch)
- **Steps to reproduce:** Open `/owner/billing` or `/cashier` with an active bill selected and check browser console.
- **Expected:** Unique sibling React keys.
- **Actual:** `frontend/src/features/live/LiveTools.tsx:334` renders `<CounterPaymentForm key={billId} .../>` and `<SplitPanel key={billId} .../>` as siblings inside the same fragment, logging `Warning: Encountered two children with the same key`.
- **Evidence:** `docs/qa/pre-crm2/qa-results.json` (`consoleErrors`)
- **Suggested fix:** Change sibling keys to `pay-${billId}` and `split-${billId}`.

### `QA-002` — Browser console `unload` permissions-policy violation noise
- **Module / Route:** All routes
- **Severity:** **P3 — Low** (cosmetic console noise)
- **Steps to reproduce:** Open DevTools console and navigate any route.
- **Expected:** Clean console without permissions-policy violations.
- **Actual:** `Permissions policy violation: unload is not allowed in this document.` logged on navigation (from a third-party client dependency registering an `unload` listener).
- **Suggested fix:** Audit dependencies (`sockjs-client` / `@stomp/stompjs`) for `unload` listeners and replace with `pagehide` if configurable.

---

## 12. Screenshot Evidence (`docs/pre-crm2-qa/evidence/`)

32 genuine screenshots captured during this audit:
- **Owner Desktop (`1440×900`):** `QA_OWNER_DASHBOARD_DESKTOP.png`, `QA_OWNER_FLOOR_DESKTOP.png`, `QA_OWNER_RESERVATIONS_DESKTOP.png`, `QA_OWNER_ORDERS_DESKTOP.png`, `QA_OWNER_MENU_DESKTOP.png`, `QA_OWNER_TEAM_DESKTOP.png`, `QA_OWNER_SHIFTS_DESKTOP.png`, `QA_OWNER_BILLING_DESKTOP.png`, `QA_OWNER_PAYMENTS_DESKTOP.png`, `QA_OWNER_REPORTS_DESKTOP.png`, `QA_OWNER_SETTINGS_DESKTOP.png`, `QA_OWNER_CRM_DESKTOP.png`, `QA_OWNER_KITCHEN_VIEW_DESKTOP.png`
- **Owner Tablet (`768×1024`):** `QA_OWNER_DASHBOARD_TABLET.png`, `QA_OWNER_FLOOR_TABLET.png`, `QA_OWNER_RESERVATIONS_TABLET.png`, `QA_OWNER_CRM_TABLET.png`
- **Owner Mobile (`390×844`):** `QA_OWNER_DASHBOARD_MOBILE.png`, `QA_OWNER_FLOOR_MOBILE.png`, `QA_OWNER_RESERVATIONS_MOBILE.png`, `QA_OWNER_CRM_MOBILE.png`
- **Manager (`1440×900`):** `QA_MANAGER_DASHBOARD_DESKTOP.png`
- **Cashier:** `QA_CASHIER_DESKTOP.png`, `QA_CASHIER_TABLET.png`, `QA_CASHIER_MOBILE.png`
- **Waiter:** `QA_WAITER_HOME_MOBILE.png`, `QA_WAITER_HOME_TABLET.png`, `QA_WAITER_TABLES_MOBILE.png`, `QA_WAITER_REQUESTS_MOBILE.png`, `QA_WAITER_SHIFTS_MOBILE.png`, `QA_WAITER_PROFILE_MOBILE.png`
- **Public QR (F.1A):** `QA_QR_INVALID_MOBILE.png`

---

## 13. Workflows Not Tested & Exact Reasons

- **Dedicated `KITCHEN` account login:** **Blocked** — local DB predated O.3 (`V31` → `V37`) and has no seeded `KITCHEN` user. (Verified previously in O.3 & O.4 acceptance; `/kitchen/orders` inspected as `OWNER`.)
- **Mutating payment/refund/reservation workflows on real local data:** **Not tested** intentionally per safety rule (no altering existing local financial records; full mutation flows were already verified in O.2/O.4/O.5 disposable E2E suites and `mvn verify`).
- **CRM.2 non-loyalty customer-to-order/bill attribution & F.1B guest ordering/payment:** **Not applicable** (deferred future phases).

---

## 14. Recommended Fixes (Priority Order)

1. **`QA-004` (P2):** Display `Online` tender total in the Cashier `Settled bills` card when `summary.byMethod.Online > 0`.
2. **`QA-001` (P3):** Use unique sibling keys (`pay-${billId}`, `split-${billId}`) in `LiveTools.tsx:334`.
3. **`QA-002` (P3):** Investigate third-party `unload` permissions-policy warning.
4. *(Optional dev convenience)* Seed a dedicated local `KITCHEN` test account for manual local KDS inspection.

---

## 15. Final Readiness Assessment for CRM.2

**READY FOR CRM.2** — The full application runs cleanly against the upgraded **V37** local database with zero P0/P1 defects, zero unexpected API errors, zero page errors, zero horizontal overflows, verified receipt JSON/PDF generation, verified RBAC redirects, and verified reload session persistence on `http://localhost:5173`.

**Both frontend (`http://localhost:5173`) and backend (`http://127.0.0.1:18080`) remain running for your manual inspection. Stopped here; CRM.2 has not been started.**
