# InfinityCorp — Full Frontend Functional Audit & Live Application Walkthrough

**Date:** 2026-12-21  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged)  
**Audit Mode:** Read-only inspection + live browser walkthrough (zero source files modified)  
**QR Phase F.1B:** **Not started / paused**

---

## 1. Repository State

- **Branch:** `codex/frontend-integration`
- **HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (`Checkpoint verified backend security remediation`)
- **Pre-existing dirty working tree preserved untouched:**
  - All F.0 / F.1A QR migration changes (`frontend/src/features/qr-ordering/*`, `docs/frontend-migration/*`).
  - All CRM.1 files (`backend/src/main/java/com/infinitycorp/resto/crm/*`, `V33__crm_foundation.sql`, `V34__decouple_customer_profile.sql`, `frontend/src/features/crm/*`, `docs/crm/*`).
  - Pre-existing deletions (including `SYSTEM_ARCHITECTURE_AND_API_HANDBOOK.pdf` and retired `qr-ordering/` files).
- **Zero destructive commands run:** No commits, pushes, merges, resets, volume deletions, migration edits, or `.env` overwrites.
- **Database protection:** Existing `infinitycorp-postgres-1` (at Flyway `V31`) was **not migrated or mutated**. It was stopped cleanly while disposable `--rm` containers ran the live audit through `V34`.

---

## 2. Application Startup Results

| Service | Host / Port | Status | Notes |
|---|---|---|---|
| **PostgreSQL 16** (`audit-pg`, `--rm`) | `127.0.0.1:15432` | `UP` (disposable) | Flyway migrated `V1–V34` + `db/dev/R__demo_seed.sql` + disposable audit seed. Existing `infinitycorp-postgres-1` untouched at `V31`. |
| **Redis 7** (`audit-redis`, `--rm`) | `127.0.0.1:16379` | `UP` (disposable) | Authenticated with disposable audit password. |
| **RustFS 1.0.7** (`infinitycorp-rustfs-1`) | `127.0.0.1:9000`, `9001` | `UP` (healthy) | Existing container preserved running. |
| **Spring Boot 3.5.8** (`dev` profile, UTC) | `http://127.0.0.1:18080` | `UP` (`/actuator/health`) | Launched via `mvn spring-boot:run` from `target/classes` because packaged `backend/target/resto-0.1.0-SNAPSHOT.jar` is stale (missing `V34__decouple_customer_profile.sql`). |
| **React / Vite 5.4.21** | `http://localhost:5173` | `UP` | Proxies `/api` and `/ws` to `http://127.0.0.1:18080`; `/api/auth/me` returned expected `401` unauthenticated. |
| **Playwright Chromium** (`chromium-1255`) | Headless | `READY` | `playwright-core` installed isolated in scratch directory (`--no-save`); zero repo `package.json` churn. |

> **Startup finding:** `backend/target/resto-0.1.0-SNAPSHOT.jar` only packages migrations through `V33__crm_foundation.sql` and does **not** include `V34__decouple_customer_profile.sql`. Running the backend from the jar without rebuilding would miss `V34`.

### Disposable Seed Dataset (`audit-pg` only)

- Active accounts: `OWNER` (`owner@example.invalid`), `MANAGER` (`manager@audit.local`), `CASHIER` (`cashier@audit.local`), `WAITER` (`waiter@audit.local`), plus 1 `PENDING` waiter (`pending@audit.local`). *(No passwords stored in repo or report.)*
- 10 tables (`Main Dining` T01–T04, `Window` T05–T07, `Patio` T08–T10); T01 & T02 assigned to active waiter with active shift.
- 3 menu categories, 15 menu items.
- 2 open sessions (T01 `OCCUPIED` with `PLACED` order `₹700` + `OPEN` bill `INV-AUDIT-001` `₹735`; T02 `OCCUPIED` with `PREPARING` order `₹450`), 1 closed session (T03 `CLOSED` with `SERVED` order `₹1,050` + `PAID` bill `INV-AUDIT-002` `₹1,102.50` + `SUCCEEDED` `UPI_QR` payment `UPI-AUDIT-001`).
- 1 open service request (`CALL_WAITER`: `"Need chilled water"` on T01).
- Loyalty policy enabled (`NEVER` expiry), 1 linked CRM profile (`Priya Sharma`, `110 pts`, WhatsApp `OPTED_IN` with `PAPER_FORM` / `AUDIT-FORM-001` evidence), 1 unlinked CRM profile (`Meera Nair`).

---

## 3. Complete Route Inventory & Classification

Source: `frontend/src/App.tsx`. Only the mandated classifications are used.

| Route | UI | API | Persisted | Realtime | Responsive | Status |
|---|---|---|---|---|---|---|
| `/` | Redirect | — | — | — | — | `IMPLEMENTED` |
| `/login`, `/set-password` | Implemented | `/api/auth/login`, `set-password`, `forgot-password` | Yes | — | Yes | `LIVE-VERIFIED` |
| `/demo` | Dev-only gate | — | — | — | — | `MOCK / DEMO` |
| `/t/:token` | Redirect → `/qr/t/:token` | — | — | — | — | `LIVE-VERIFIED` |
| `/receipt/:token` | Implemented | `/api/public/receipts/{token}` | Yes | — | Not tested | `API EXISTS` |
| `/owner/dashboard` | Implemented | Client-derived from `useProductStore` | Partial | WS + 10s poll | Desktop/Tablet/Mobile OK | `PARTIALLY FUNCTIONAL` |
| `/owner/floor` | Implemented | `/api/tables`, `assign`, `seat`, `free`, `edit` | Yes | WS + 10s poll | **Mobile 63px overflow** | `PARTIALLY FUNCTIONAL` |
| `/owner/orders` | Implemented | `/api/orders` | Read-only view | WS + 10s poll | Desktop/Tablet/Mobile OK | `LIVE-VERIFIED` |
| `/owner/menu` | Implemented | `/api/admin/menu-categories` + item CRUD | Yes | WS + 10s poll | Desktop/Tablet/Mobile OK | `LIVE-VERIFIED` |
| `/owner/billing` | Implemented | `/api/bills`, `payments`, `shares` | Partial | WS + 10s + **3s `/shares` poll** | Desktop/Tablet/Mobile OK | `PARTIALLY FUNCTIONAL` |
| `/owner/payments` | Implemented | Flattened N+1 `/api/bills/{id}/payments` | Read-only | WS + 10s poll | Desktop OK | `PARTIALLY FUNCTIONAL` |
| `/owner/reports` | `ReportsLive` | `/api/admin/reports/{kind}` | Yes + CSV | Manual/filter fetch | Desktop OK | `LIVE-VERIFIED` |
| `/owner/team` | Implemented | `/api/admin/staff`, invite/approve/suspend | Partial | WS + 10s poll | Desktop OK | `PARTIALLY FUNCTIONAL` |
| `/owner/shifts` | `ShiftManagement` | `/api/shifts`, `start`, `end`, `assign-bulk` | Yes | Manual reload on mutate | Desktop OK | `LIVE-VERIFIED` |
| `/owner/settings` | `DeferredLive` notice | None | No | — | Desktop OK | `DEFERRED` |
| `/owner/customers` | CRM.1 Overview/Directory/etc. | `/api/admin/crm/*` | Yes | Manual/query fetch | Desktop OK | `LIVE-VERIFIED` |
| `/owner/customers/:id` | CRM.1 Customer 360 | `/api/admin/crm/customers/{id}*` | Yes | Manual/query fetch | Desktop OK | `LIVE-VERIFIED` |
| `/kitchen/orders` | `KitchenLive` | `/api/kitchen/orders`, `items/{id}/status`, `cancel` | **Yes (reload verified)** | **Duplicate WS + 2× 10s poll** | Desktop/Tablet/Mobile OK | `PARTIALLY FUNCTIONAL` |
| `/cashier` | `CashierLive` | `/api/bills`, `LiveCounterPayment` | Yes | WS + 10s + **3s `/shares` poll** | Desktop OK | `PARTIALLY FUNCTIONAL` |
| `/waiter/home` | Implemented | `useProductStore` | Read-only | WS + 10s poll | Mobile OK (copy mismatch) | `PARTIALLY FUNCTIONAL` |
| `/waiter/tables` | Implemented | `useProductStore` | Read-only | WS + 10s poll | Mobile OK | `LIVE-VERIFIED` |
| `/waiter/tables/:tableId` | Implemented | `useProductStore` + `LiveTableActions` | Yes | WS + 10s poll | Mobile OK | `PARTIALLY FUNCTIONAL` |
| `/waiter/requests` | Implemented | `/api/service-requests`, `ack`, `resolve` | **Yes (reload verified)** | WS + 10s poll | **Broken UUID chip overlap** | `BROKEN` |
| `/waiter/shifts` | `ShiftManagement` | `/api/shifts`, `start`, `end` | Yes | Manual reload on mutate | Mobile OK | `LIVE-VERIFIED` |
| `/waiter/onboarding` | Implemented | Onboarding invite/OTP | Not mutated | — | Mobile OK | `NOT VERIFIED` |
| `/waiter/profile` | Implemented | `useAuth` + `PushOptIn` | Read-only | — | Mobile OK | `LIVE-VERIFIED` |
| `/qr/t/:token` → `/qr/menu` | F.1A QR Shell | `/api/public/t/{token}`, `/api/session/menu` | Read-only | None (no WS) | Mobile OK | `LIVE-VERIFIED` |
| `/qr/cart`, `/review`, `/orders`, `/bill`, `/payment/status` | F.1B placeholders | Deferred | No | No | — | `DEFERRED` |
| `/guest/t/:tableCode/games*` | Table games | Local demo adapter | Local only | No | — | `MOCK / DEMO` |
| `/guest/book` | Public booking | Not verified | — | — | — | `NOT VERIFIED` |

*Note: `LiveDining` is lazy-imported in `frontend/src/App.tsx:36` but not mounted on any route.*

---

## 4. Owner Module Results

### Dashboard (`/owner/dashboard`) — `PARTIALLY FUNCTIONAL`
- **Works:** Renders real totals (`Today's sales ₹0`, `Orders today 2`, `Tables in use 2 / 10`, `Awaiting ₹735`), Recharts bar/area toggle, and navigation buttons (`Live floor`, `View orders`).
- **Defects observed live:**
  1. **`UPI_QR` payment shown as `Card`:** `Payment mix` displays `Card · 1 txn · ₹1,102.5` even though the backend payment is `UPI_QR`. Root cause: `frontend/src/store/useProductStore.ts:132` (`p.method === "CASH" ? "Cash" : p.method === "ONLINE" ? "Online" : "Card"`).
  2. **`weeklySales` ignores payment status:** `useProductStore.ts:138` sums all payments regardless of status (`PENDING`/`FAILED`/`REFUNDED` included), unlike `collectedToday` which filters `status === "PAID"`.
  3. **`Live activity` hardcoded empty:** Shows `● Live` + `No recent events` even with active orders, bills, and requests (`activity: []` in live mode).
  4. **Closed table `T03` listed under `Running tables` with `₹1,050`:** `T03` is `Available` (closed session), yet its served order from yesterday is counted in `Running ₹2,200` and `Running tables`.
  5. **Hardcoded demo location in sidebar:** Displays `Development restaurant / Kolkata · Ballygunge` in live mode.
  6. **Category & floor grouping ignores backend values:** `Category revenue` buckets all dishes into `Other (6 items, ₹2,200)` via string heuristics instead of `menu_category.name`; `Floor occupancy` ignores `dining_table.section` (`Main Dining`, `Window`, `Patio`) and uses demo floors (`First floor`, `Second floor`, `Third floor`).

### Floor Management (`/owner/floor`) — `PARTIALLY FUNCTIONAL`
- **Works:** Lists all 10 real tables, displays occupancy (`2/10 occupied · Running ₹1,150`), seated badges (`T01 ₹700`, `T02 ₹450`), filter pills, search, add table, and table details/QR download/rotation drawer.
- **Defects:**
  - **Mobile horizontal overflow:** `scrollWidth: 453px` vs `clientWidth: 390px` (63px overflow).
  - Demo floor names (`First floor`–`Third floor`) shown instead of backend `section` (`Window`, `Patio`).
  - Hardcoded demo default selection `"T08"` in `Floor.tsx:86` (falls back to `s.tables[0]`).

### Orders (`/owner/orders`) — `LIVE-VERIFIED`
- **Works:** Shows real KOT tickets (`T02 #1 Preparing`, `T01 #2 Order received`, `T03 #3 Served`), working filter pills (`All 3`, `New 1`, `Preparing 1`, `Ready 0`, `Served 1`), search, and `Open table` links.
- **Minor polish:** Footer displays redundant `Table T02`.

### Menu (`/owner/menu`) — `LIVE-VERIFIED`
- **Works:** Renders all 15 dishes across 3 real categories (`Category 1–3`), search, veg/non-veg filter, sold-out filter, live stock toggles, edit/delete buttons, and collapsible `Manage menu categories`.

### Billing (`/owner/billing`) — `PARTIALLY FUNCTIONAL`
- **Works:** Lists real bills (`INV-AUDIT-001` `PENDING` `₹735.00`, `INV-AUDIT-002` `PAID` `₹1,102.50`), GST calculation (`₹35.00` / `₹52.50`), quick-bill banner for `T02`, and counter payment form + split/refund panels.
- **Defects observed live:**
  1. **Hardcoded demo restaurant identity on live invoice:** Right panel prints **`The Garden Table · Ballygunge / 17B Ballygunge Place, Kolkata 700019`** for a real live bill.
  2. **`Discount (preview)` (`0% / 5% / 10%`) is frontend-only** — does not send or persist discounts to backend.
  3. **Payment `Method` column shows `—`** for paid `INV-AUDIT-002` (`UPI_QR` payment exists).
  4. **Unpaid bill timestamp faked:** `INV-AUDIT-001` shows `1 sec ago` (`requestedAt: b.paidAt ? ... : Date.now()` instead of backend `createdAt`).
  5. **3-second `/api/bills/{id}/shares` polling storm** inside `LiveCounterPayment` (`5` hits in a few seconds).

### Payments (`/owner/payments`) — `PARTIALLY FUNCTIONAL`
- **Works:** Displays KPI cards, payment ledger, CSV export button, and transaction detail drawer (`UPI-AUDIT-001`).
- **Defects:**
  - `UPI_QR` payment rendered as **`Card` (100%)** in table, donut chart, and detail drawer — right next to `Reference: UPI-AUDIT-001`.
  - Uses N+1 `GET /api/bills/{id}/payments` fetch on every reload cycle.

### Reports (`/owner/reports`) — `LIVE-VERIFIED`
- **Works:** Fetches real `/api/admin/reports/sales` (`2026-12-20`, `1` bill, `₹1,050.00` subtotal, `₹52.50` GST, `₹1,102.50` total), report selector (`sales`, `items`, `waiters`, `reconciliation`), date filters, pagination, and CSV download.
- **Minor notes:** Date inputs sit inline next to label text; React StrictMode triggers 2 initial fetches in dev.

### Team (`/owner/team`) — `PARTIALLY FUNCTIONAL`
- **Works:** Real roster (`Audit Manager`, `Audit Cashier`, `Audit Waiter`), assigned tables (`T01`, `T02`), pending approvals (`1`), invite flow, and suspend controls.
- **Defects:**
  - `Dinner / Lunch shift` KPI shows `0D / 0L · 3 unscheduled` because backend `StaffView` has no `shift` field.
  - `INVITED` staff are excluded from both `roster` and `pending` tabs (`Team.tsx:101-106`).

### Shifts (`/owner/shifts`) — `LIVE-VERIFIED`
- **Works:** Displays active waiter shift (`Audit Waiter · On duty`), waiter selector, start/end shift controls, bulk table assignment collapsible, and Owner-only invitation form.

### Settings (`/owner/settings`) — `DEFERRED`
- Intentionally renders `DeferredLive` notice in live mode.

---

## 5. Kitchen Module Results (`/kitchen/orders`) — `PARTIALLY FUNCTIONAL`

- **Works:**
  - Loads real active kitchen orders (`Table 2 · Batch 1 · PREPARING`, `Table 1 · Batch 1 · PLACED`).
  - **Persistence verified live:** Clicked `Mark accepted` on `T01` (`PLACED`), reloaded the full page, and confirmed `ACCEPTED` persisted in PostgreSQL (`persistedAccepted: true`).
  - Both `OWNER` and `MANAGER` can access `/kitchen/orders`.
- **Authorization:** `CASHIER` and `WAITER` are properly redirected away (`/cashier` and `/waiter/home`). **However, there is no dedicated `KITCHEN` role** in the backend/frontend — kitchen display requires `OWNER` or `MANAGER`.
- **Defect:** `KitchenLive.tsx` mounts a **second** `useRealtime` WebSocket connection **and** a **second** 10-second `setInterval` on top of `LiveProvider`. Visually confirmed in `KITCHEN_ORDERS_DESKTOP.png` (two `"Live updates connected"` labels) and network log (2 `/ws` sockets, 3 `/api/kitchen/orders` hits).

---

## 6. Waiter Module Results

- **`/waiter/home` — `PARTIALLY FUNCTIONAL`:**
  - Real assigned tables (`T01`, `T02`) and open request (`Need chilled water`) load accurately.
  - **Contradiction bug:** Hero stat says **`0 Need attention`**, while BOTH `T01` and `T02` cards right below it show **`Needs attention`** badges.
  - **Status text bug:** `T01` says `Order preparing` even though its order is `PLACED` (`Order received`).
- **`/waiter/tables` — `LIVE-VERIFIED`:** Lists assigned tables cleanly on mobile (`390×844`), zero overflow.
- **`/waiter/tables/:tableId` — `PARTIALLY FUNCTIONAL`:** Loads real table, order batch, `Order / Service / Bill` tabs, `Order progress & join code`, and `Add items for the guest` button. Free table button is properly disabled until paid/cleaned.
- **`/waiter/requests` — `BROKEN` (UI) / Persisted (API):**
  - **Severe visual bug:** `WaiterRequests.tsx:79` renders `T{r.tableId.replace("T", "")}`. In live mode `r.tableId` is a UUID, so the chip renders **`Te18ae776-18dc-4e18-8702-dec69824e1c4`** and **completely overlaps/crushes the request text on mobile** (`WAITER_REQUESTS_MOBILE.png`).
  - **Persistence verified live:** Clicked `Acknowledge`, reloaded the page, and confirmed `acknowledged` persisted in PostgreSQL (`persistedAcknowledged: true`).
- **`/waiter/shifts` — `LIVE-VERIFIED`:** Waiter sees own active shift (`Audit Waiter · On duty`) and `Start shift` / `End shift` controls.
- **`/waiter/onboarding` — `NOT VERIFIED`:** Renders invite code + mobile OTP form cleanly; OTP/registration mutation not exercised.
- **`/waiter/profile` — `LIVE-VERIFIED`:** Shows real waiter profile, assigned table count (`2`), push alert opt-in, shift link, and sign out.
- **Authorization:** Navigating to `/owner/dashboard` or `/kitchen/orders` as `WAITER` redirects back to `/waiter/home`.

---

## 7. Cashier Results (`/cashier`) — `PARTIALLY FUNCTIONAL`

- **Works:** Loads real bills (`INV-AUDIT-001` unpaid `₹735.00`, `INV-AUDIT-002` paid), counter payment form (Cash/Card), split bill panel, and sign out.
- **Authorization:** Navigating to `/owner/dashboard` or `/kitchen/orders` as `CASHIER` redirects back to `/cashier`.
- **Defects:**
  - `LiveCounterPayment` polls `GET /api/bills/{id}/shares` every **3 seconds** for **every bill rendered** (`4` hits per bill in ~2 seconds during audit).
  - `Sign out` button spans full width under the page title instead of compact header alignment.

---

## 8. Realtime & Synchronization Verification

- **STOMP WebSocket (`/ws`):** Connected cleanly (`Live updates connected`) across all authenticated staff routes (`OWNER`, `MANAGER`, `CASHIER`, `WAITER`).
- **Defects:**
  1. **Duplicate WebSocket + polling on `/kitchen/orders`:** `LiveProvider` + `KitchenLive` open **2 concurrent `/ws` sockets** and run **2 independent 10s polls** simultaneously.
  2. **Aggressive `/shares` polling:** `LiveCounterPayment` polls `GET /api/bills/{billId}/shares` every `3s` with no visibility check and no WebSocket integration (scales at `N/3` req/s for `N` bills on `/cashier`).
  3. **N+1 payments fetch:** `useProductStore.ts:68` fetches `GET /api/bills/{id}/payments` individually for every bill on every 10s poll and every WS message.
  4. **Unnecessary guest `/api/auth/refresh`:** `LiveProvider` calls `restore()` on unauthenticated `/qr/*` guest routes, generating a `401` console error on every QR scan.
  5. **No WebSocket on CRM / Reports:** CRM.1 and Reports use fetch-on-mount / filter change (expected).
  6. **No WebSocket on F.1A QR menu:** Confirmed **zero** app WebSockets opened on `/qr/menu`.

---

## 9. Responsive Findings (`1440×900`, `768×1024`, `390×844`)

| Route | Desktop `1440×900` | Tablet `768×1024` | Mobile `390×844` | Notes |
|---|---|---|---|---|
| `/owner/dashboard` | `scrollWidth 1440` (OK) | `scrollWidth 768` (OK) | `scrollWidth 390` (OK) | Clean stacking at all breakpoints. |
| `/owner/floor` | `scrollWidth 1440` (OK) | `scrollWidth 768` (OK) | **`scrollWidth 453` (63px overflow)** | Horizontal overflow on mobile. |
| `/owner/orders` | `scrollWidth 1440` (OK) | `scrollWidth 768` (OK) | `scrollWidth 390` (OK) | Clean cards. |
| `/owner/menu` | `scrollWidth 1440` (OK) | `scrollWidth 768` (OK) | `scrollWidth 390` (OK) | Table scrolls inside container. |
| `/owner/billing` | `scrollWidth 1440` (OK) | `scrollWidth 768` (OK) | `scrollWidth 390` (OK) | Clean stacking. |
| `/kitchen/orders` | `scrollWidth 1440` (OK) | `scrollWidth 768` (OK) | `scrollWidth 390` (OK) | Duplicate status text visible on all sizes. |
| `/waiter/requests` | — | — | `scrollWidth 390` (**Severe overlap**) | Raw UUID chip crushes request text vertically. |
| `/qr/menu` (F.1A) | — | — | `scrollWidth 390` (OK) | Live menu browsing banner & disabled `ADD` buttons clean. |

---

## 10. Failed / Misleading Controls & Console Errors

| Control / Location | Classification | Details |
|---|---|---|
| `Discount (preview)` `0% / 5% / 10%` (`/owner/billing`) | Functional only in frontend state | Does not persist discount to backend. |
| `Live activity` panel (`/owner/dashboard`) | UI-only / placeholder | Hardcoded `[]` in live mode despite green `● Live` dot. |
| `Dinner / Lunch` shift filters (`/owner/team`) | Connected to API but missing field | Backend `StaffView` has no `shift`; always `0D / 0L`. |
| `Mark accepted` (`/kitchen/orders`) | Fully functional and persisted | Reload-verified `PLACED` → `ACCEPTED`. |
| `Acknowledge` (`/waiter/requests`) | Fully functional and persisted | Reload-verified `OPEN`/`ESCALATED` → `ACKNOWLEDGED`. |
| `ADD` buttons (`/qr/menu` F.1A) | Disabled intentionally | F.1B ordering deferred. |
| `Permissions policy violation: unload is not allowed in this document.` | Console error (all pages) | Non-blocking browser permissions policy warning. |
| `POST /api/auth/refresh` `401` on `/qr/t/:token` | Failed network request | Unauthenticated QR route triggers staff session refresh. |

---

## 11. CRM.1 Regression & F.1A QR Preservation

- **CRM.1 Regression — `PASS`:**
  - Sidebar link `Customers` → `/owner/customers` loads real data (`₹1,102.50` total / `₹1,102.50` attributed / `₹0.00` anonymous / `2` customers / `1 with points`).
  - Attribution note clearly visible.
  - Customer 360 (`/owner/customers/00000000-0000-0000-0000-000000000601`, Priya Sharma) loads verified visits (`1`), spend (`₹1,102.50`), loyalty balance (`110 pts`), unified timeline, and evidence-backed WhatsApp consent (`PAPER_FORM`, `STAFF_CAPTURED`, `PROMOTIONS`, `AUDIT-FORM-001`).
  - Zero console/API failures, zero overflow.
- **F.1A QR Preservation — `PASS`:**
  - `/qr/t/<redacted>` exchanges token via `/api/public/t/...` and redirects to `/qr/menu`.
  - Loads 15 real dishes via `/api/session/menu`, disables `ADD` buttons, shows read-only browsing banner, opens zero WebSockets.
  - **QR Phase F.1B remains untouched and paused.**

---

## 12. Missing APIs & Data Contract Gaps

1. **Dedicated Owner Dashboard summary API** (KPIs, real activity feed, accurate payment mix, category revenue by real `menu_category`).
2. **Batch payments endpoint** (replace N+1 `GET /api/bills/{id}/payments` per reload).
3. **`shift` / schedule metadata** on `StaffView` (if `Dinner / Lunch` roster UX is kept).
4. **Dedicated `KITCHEN` role** in auth/RBAC (currently only `OWNER`/`MANAGER` can access `/kitchen/orders`).
5. **Server-side restaurant profile/branding metadata** for live sidebar & invoice header (eliminate hardcoded `Kolkata · Ballygunge` / `The Garden Table`).
6. **Non-loyalty customer-to-bill attribution** (previously documented as deferred in CRM.1).

---

## 13. Screenshots Captured (`docs/frontend-audit/evidence/`)

All 25 genuine full-page Playwright Chromium screenshots saved on disk:

- **Owner:** `OWNER_DASHBOARD_DESKTOP.png`, `OWNER_DASHBOARD_TABLET.png`, `OWNER_DASHBOARD_MOBILE.png`, `OWNER_FLOOR_DESKTOP.png`, `OWNER_ORDERS_DESKTOP.png`, `OWNER_MENU_DESKTOP.png`, `OWNER_BILLING_DESKTOP.png`, `OWNER_PAYMENTS_DESKTOP.png`, `OWNER_REPORTS_DESKTOP.png`, `OWNER_TEAM_DESKTOP.png`, `OWNER_SHIFTS_DESKTOP.png`, `OWNER_SETTINGS_DESKTOP.png`
- **CRM.1:** `CRM_OVERVIEW_REGRESSION.png`, `CRM_PROFILE_REGRESSION.png`
- **Kitchen:** `KITCHEN_ORDERS_DESKTOP.png`, `KITCHEN_ORDERS_TABLET.png`, `KITCHEN_ORDERS_MOBILE.png`
- **Cashier:** `CASHIER_DESKTOP.png`
- **Waiter:** `WAITER_HOME_MOBILE.png`, `WAITER_TABLES_MOBILE.png`, `WAITER_TABLE_SERVICE_MOBILE.png`, `WAITER_REQUESTS_MOBILE.png`, `WAITER_SHIFTS_MOBILE.png`, `WAITER_PROFILE_MOBILE.png`
- **QR F.1A:** `QR_F1A_ENTRY_MOBILE.png`

---

## 14. Highest-Priority Defects

| Priority | Severity | Defect | Location |
|---|---|---|---|
| **P0** | High | Raw UUID chip overlaps & crushes request text on mobile | `WaiterRequests.tsx:79` |
| **P0** | High | `UPI_QR` payments misclassified as `Card` in Dashboard & Payments | `useProductStore.ts:132` |
| **P1** | High | Hardcoded demo branding (`The Garden Table · Ballygunge` / `Kolkata · Ballygunge`) on live invoices & sidebar | `Billing.tsx`, `OwnerLayout.tsx` |
| **P1** | High | `weeklySales` sums all payment statuses including `PENDING`/`FAILED`/`REFUNDED` | `useProductStore.ts:138` |
| **P1** | High | `LiveCounterPayment` polls `/api/bills/{id}/shares` every 3s per bill | `LiveTools.tsx:21` |
| **P1** | Medium | Duplicate WebSocket + 10s poll on `/kitchen/orders` | `KitchenLive.tsx:10-11` |
| **P1** | Medium | Closed table `T03` counted in `Running tables` & `Running ₹2,200` | `Dashboard.tsx` / `useProductStore.ts` |
| **P2** | Medium | Mobile horizontal overflow (`453px` vs `390px`) on `/owner/floor` | `Floor.tsx` |
| **P2** | Medium | Waiter Home hero shows `0 Need attention` while cards show `Needs attention` & `Order preparing` on `PLACED` order | `WaiterHome.tsx` |
| **P2** | Medium | Unauthenticated `/qr/*` triggers `POST /api/auth/refresh` (`401` console error) | `LiveSession.tsx:15` |
| **P2** | Low | `Discount (preview)` is UI-only; unpaid bill `requestedAt` uses `Date.now()`; `INVITED` staff hidden in Team; no `KITCHEN` role | `Billing.tsx`, `Team.tsx`, `App.tsx` |

---

## 15. Suggested Implementation Order (Next Workstream)

1. **Quick correctness & UI fixes (1 PR):** Fix `WaiterRequests.tsx` UUID chip (`tableDisplay(r.tableId)`), fix `UPI_QR` method mapping in `useProductStore.ts`, fix `weeklySales` status filter, fix closed-table `T03` running total, fix `WaiterHome` badge/status text, and fix `/owner/floor` mobile overflow.
2. **Remove demo branding leaks & guard refresh:** Replace hardcoded `The Garden Table` / `Kolkata · Ballygunge` with live restaurant metadata; skip `restore()` on `/qr/*` and `/receipt/*`.
3. **Fix realtime & polling storms:** Reuse `LiveConnectionContext` in `KitchenLive.tsx` (eliminate 2nd WebSocket), trigger `/shares` refresh from WS events instead of 3s `setInterval`, and batch bill payments.
4. **Operational polish:** Label or wire Billing `Discount`, add `INVITED` filter in Team, map real backend `section` & `menu_category.name` on Dashboard/Floor.
5. **Decision gate:** Decide whether to introduce a dedicated `KITCHEN` role and real `/api/admin/dashboard` summary endpoint before starting QR Phase F.1B.

---

## 16. Final Git Status

Verified after audit completion:
- Zero source code files modified or deleted.
- New untracked audit artifacts only:
  - `docs/frontend-audit/FRONTEND_FUNCTIONAL_AUDIT.md`
  - `docs/frontend-audit/evidence/*.png` (25 screenshots)
- Disposable backend (`:18080`), Vite (`:5173`), and `--rm` Docker containers (`audit-pg`, `audit-redis`) stopped cleanly after verification.
