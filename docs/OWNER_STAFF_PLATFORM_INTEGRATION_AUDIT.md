# INFINITYCORP — Owner, CRM & Staff Operations Integration Audit

**Audit Date:** 2026-12-21  
**Audit Type:** Read-Only Project Inspection  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (`Checkpoint verified backend security remediation`)  
**Scope:** Owner, CRM, Floor/Tables, Orders/Kitchen, Waiter, POS/Billing/Payments, Team/Shifts/Settings, Reports, Backend APIs, Realtime, Security, and Test Coverage  
**Status:** Complete (No source code, config, schema, or git state was modified)

---

## 1. Executive Summary

InfinityCorp's internal **Owner, Kitchen, Waiter, and POS/Cashier platform is substantially wired to the live Spring Boot backend** — significantly more integrated than a UI-only prototype. Almost every operational screen uses real backend REST APIs through `frontend/src/store/useProductStore.ts`, `frontend/src/features/phase2/`, and `frontend/src/features/live/LiveTools.tsx`, backed by **28 `@RestController` classes, 141 HTTP operations across 118 paths (zero drift against `backend/api/openapi.json`), and 32 Flyway migrations (`V1`–`V32`, 40 tables)**.

At the same time, **two major areas are NOT ready for production operations**, and **several concrete integration bugs exist**:

1. **CRM & Customer Intelligence is effectively unbuilt:** There is **no** CRM package, customer profile table, customer directory API, customer 360° timeline, segmentation, retention/CLV calculation, marketing consent center, or campaign system in either backend or frontend. Only a **phone-keyed Loyalty Ledger** (`loyalty_account` + `loyalty_transaction` + OTP device identity, `V22`–`V28`) exists in the backend — and it is **not integrated into any Owner UI**.
2. **Owner Dashboard & Operational Analytics are client-derived with correctness defects:** No dedicated dashboard KPI, occupancy, AOV, prep-time, or live-activity endpoint exists. `useProductStore.ts` fetches full lists of tables, orders, bills, and N+1 bill payments every 10 seconds and computes KPIs/charts client-side. Notably, `weeklySales` sums **all payments regardless of status** (including pending/failed/refunded), `activity` is hardcoded to `[]` in live mode, and `Settings` (`/owner/settings`) is deferred in live mode.
3. **Frontend operational test coverage is zero:** While F.1A QR/menu integration is verified (`114/114` frontend tests passing, production build passing, 3 retained screenshots) and backend security remediation passed (`132/132` tests per checkpoint report), **zero Vitest tests exist for any page under `pages/owner/*`, `pages/waiter/*`, `pages/kitchen/*`, `pages/auth/*`, `useProductStore.ts`, `KitchenLive.tsx`, `ReportsLive.tsx`, `SplitPanel.tsx`, `RefundPanel.tsx`, or `realtime.tsx`**.

### Key Quantitative Snapshot

| Metric | Count | Notes |
|---|---:|---|
| Backend `@RestController` classes | 28 | Zero drift vs `backend/api/openapi.json` |
| Backend HTTP operations / paths | 141 / 118 | OpenAPI 3.1.0, 331,245 bytes |
| Flyway migrations | 32 | `V1__foundation.sql` – `V32__restrict_runtime_deletion_and_ddl.sql` |
| Database tables | 40 | Plus views & triggers for loyalty invariants |
| Backend test files / `@Test` annotations | 15 / 143 | Checkpoint report recorded 132/132 executed & passing |
| Frontend routes audited | 27+ | Owner (10), Kitchen (2), Cashier (1), Waiter (8), Auth/Public (6), Legacy/QR/Games |
| Frontend Vitest files / tests (F.1A closure) | 17 / 114 | All passing per `tmp/f1a-recovery-tests.log` (0 operational page tests) |
| CRM capabilities implemented (out of 16) | 0 complete, 1 partial | Loyalty ledger backend only; 15 missing |

---

## 2. Current Repository and Git State

Verified via `git rev-parse`, `git branch`, `git log`, and `git status --short`:

- **Repository Root:** `C:/Users/sapta/Desktop/infinitycorp`
- **Current Branch:** `codex/frontend-integration`
- **Current HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`
- **Recent Commits:**
  - `527b0c5` — `Checkpoint verified backend security remediation`
  - `db4cd9a` — `Include frontend source in main repository`
  - `c882fb2` — `Initial project snapshot and security remediation`
- **Staged Changes:** None (`0` staged files)
- **Clean Directories:** `backend/`, `security-audit/`, `project-outputs/`, `.env`, `docker-compose.dev.yml` have zero git modifications.

### `git status --short` Summary (182 collapsed entries)

| Area | Status | Count | Context |
|---|---|---:|---|
| `frontend/` | `M` (modified) | 104 | F.0 migration + F.1A recovery/integration changes |
| `frontend/` | `D` (deleted/retired) | 47 | Retired old `qr-ordering/` tree & superseded docs |
| `frontend/` | `??` (untracked) | 26 | New `qr-ordering/`, `components/floor/`, `api/logout.test.ts`, `Payments.tsx`, etc. |
| `docs/` | `??` (untracked) | 1 | `docs/frontend-migration/` (F.0/F.1A reports + evidence screenshots) |
| Root | `D` (deleted) | 1 | Approved pre-existing deletion: `SYSTEM_ARCHITECTURE_AND_API_HANDBOOK.pdf` |
| Root | `??` (untracked) | 3 | `BACKEND_FRONTEND_INTEGRATION_HANDOFF.md`, `PROJECT_CURRENT_STATE_HANDOFF.md`, `testoutput.md` |
| **Total** | | **182** | Preserved untouched |

### Preserved Milestone Evidence

- **F.1A Final Status:** `PASS` (closed 21 Dec 2026 per `docs/frontend-migration/F1A_IMPLEMENTATION_REPORT.md` and `docs/frontend-migration/F1A_QR_SESSION_MENU_REPORT.md`).
- **Evidence Screenshots (confirmed on disk):**
  - `docs/frontend-migration/evidence/F1A_QR_ENTRY.png` (55,086 bytes)
  - `docs/frontend-migration/evidence/F1A_LIVE_MENU.png` (119,410 bytes)
  - `docs/frontend-migration/evidence/F1A_EXPIRED_SESSION.png` (97,510 bytes)
- **Stale Doc Note:** `PROJECT_CURRENT_STATE_HANDOFF.md` (dated 2026-12-20, pre-closure) is **stale** regarding F.1A — it still marks F.1A as PARTIAL and references the offline/online WS leak that `F1A_QR_SESSION_MENU_REPORT.md` (lines 20–36) documents as fixed.
- **No F.1B work started:** Cart, ordering, billing, payments, and live STOMP for guest QR remain unstarted/deferred.

---

## 3. Current Architecture

### Frontend Stack (`frontend/`)
- **Runtime:** React 18, TypeScript, Vite 5, Tailwind CSS v3, Zustand, TanStack Query, React Router v6 (`6.30.6`), Recharts, `@tanstack/react-table`, `@stomp/stompjs`.
- **Entry:** `frontend/src/main.tsx` mounts `<BrowserRouter><LiveProvider><App /></LiveProvider></BrowserRouter>`.
- **Dual-Mode Adapter:**
  - `useAuth` (`frontend/src/api/client.ts:27`) stores staff JWT **in memory only** (`token`), with HttpOnly refresh cookie (`credentials: "include"`).
  - `mode` allows `"demo"` **only** when `import.meta.env.DEV === true`. In production builds (`vite build`), `vite.config.ts:20` aliases `@/data/seed` to `frontend/src/data/production.ts` (empty seed arrays & blank metadata).
  - `useProductStore` (`frontend/src/store/useProductStore.ts:104`) bridges `useLiveData` (real backend API adapter) to the `TableFlowState` interface used by Owner and Waiter screens.
- **Data Fetching:**
  - `http` (`client.ts:31`): `openapi-fetch` client typed by `src/api/schema.d.ts`, handles silent JWT refresh (30s buffer) and link sanitization (`sanitizeApiLinks`).
  - `productRequest<T>` (`client.ts:363-370`): raw `fetch` wrapper used by `features/phase2/api.ts` and `useProductStore.ts`.
  - **Staff Polling:** `LiveSession.tsx:19` runs `reloadLive()` every **10 seconds** on all live staff routes (in addition to STOMP message triggers).
  - **N+1 Fetch Pattern:** `useProductStore.ts:68` fetches `GET /api/bills/{id}/payments` for **every bill** on every reload cycle.

### Backend Stack (`backend/`)
- **Runtime:** Java 21, Spring Boot 3.5.8, Spring Security, Spring Data JPA / JDBC, PostgreSQL, Redis, Flyway (32 migrations), WebSocket/STOMP, RustFS (object storage).
- **Security Filter Chains:**
  - `@Order(0)` `PartnerSecurity`: `/api/partner/**` (`X-Partner-Key` → `ROLE_PARTNER`).
  - `@Order(1)` `SecurityConfig.guestChain`: `/api/session/**` (`X-Session-Token` → `ROLE_GUEST`).
  - `@Order(2)` `SecurityConfig.securityFilterChain`: Staff JWT (`Authorization: Bearer` → `ROLE_OWNER|MANAGER|WAITER|CASHIER`), Origin check on `/api/auth/refresh` & `/api/auth/logout`, fallback `.anyRequest().denyAll()`.
- **Multi-Tenancy:** **No PostgreSQL RLS** and no Hibernate `@Filter`. Tenant isolation uses explicit `WHERE restaurant_id = ?` predicates derived from the authenticated principal plus composite tenant-scoped foreign keys `(restaurant_id, id)`.
- **Financial Arithmetic:** All money stored/calculated in integer `paise` (`long`) via `common/Money.java` (`BigInteger` half-up rounding, exact overflow checks).

---

## 4. Complete Frontend Screen Inventory

Source: `frontend/src/App.tsx`. Note: `LiveDining` is lazy-imported at `App.tsx:36` but **not mounted on any route**.

| Route | Component | Auth / Guard | Live Data Source | Status |
|---|---|---|---|---|
| `/` | Redirect | Public | `/demo` (dev) or `/login` (prod) | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/login`, `/set-password` | `pages/auth/Login.tsx` | Public | `POST /api/auth/login`, `set-password`, `forgot-password` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/demo` | `pages/auth/DemoGate.tsx` | Dev only | Redirects to `/login` in prod | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/t/:token` | `LiveQrEntryRedirect` | Public | Redirects to `/qr/t/:token` | IMPLEMENTED AND LIVE-VERIFIED |
| `/receipt/:token` | `features/live/LiveReceipt.tsx` | Public | `GET /api/public/receipts/{token}` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/owner/dashboard` | `pages/owner/Dashboard.tsx` | `StaffGate admin` | `useProductStore` (client-derived KPIs/charts) | PARTIALLY IMPLEMENTED |
| `/owner/floor` | `pages/owner/Floor.tsx` | `StaffGate admin` | `useProductStore` + `LiveTableTools` | PARTIALLY IMPLEMENTED |
| `/owner/orders` | `pages/owner/Orders.tsx` | `StaffGate admin` | `useProductStore` (`GET /api/orders`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/owner/menu` | `pages/owner/Menu.tsx` | `StaffGate admin` | `GET /api/admin/menu-categories` + `LiveCategoryTools` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/owner/team` | `pages/owner/Team.tsx` | `StaffGate admin` | `GET /api/admin/staff` + `LiveInviteTools` | PARTIALLY IMPLEMENTED |
| `/owner/billing` | `pages/owner/Billing.tsx` | `StaffGate admin` | `GET /api/bills` + `LiveCounterPayment` | PARTIALLY IMPLEMENTED |
| `/owner/payments` | `pages/owner/Payments.tsx` | `StaffGate admin` | Flattened N+1 `GET /api/bills/{id}/payments` | PARTIALLY IMPLEMENTED |
| `/owner/reports` | `features/phase2/ReportsLive.tsx` (live) / `pages/owner/Reports.tsx` (demo) | `StaffGate admin` | `GET /api/admin/reports/{kind}` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/owner/shifts` | `features/phase2/StaffWorkspaces.tsx` (`ShiftManagement`) | `StaffGate admin` | `GET /api/shifts`, start/end, assign-bulk, invite | PARTIALLY IMPLEMENTED |
| `/owner/settings` | `DeferredLive` wrapping `pages/owner/Settings.tsx` | `StaffGate admin` | Hidden in live nav; placeholder in live mode | DEFERRED |
| `/kitchen/orders` | `features/phase2/KitchenLive.tsx` (live) / `pages/kitchen/KitchenOrders.tsx` (demo) | `StaffGate admin` | `GET /api/kitchen/orders`, item status, cancel | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/cashier` | `features/phase2/StaffWorkspaces.tsx` (`CashierLive`) | `StaffGate` + role check | `useLiveData(s => s.bills)` + `LiveCounterPayment` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/home` | `pages/waiter/WaiterHome.tsx` | `StaffGate` | `useProductStore` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/tables` | `pages/waiter/WaiterTables.tsx` | `StaffGate` | `useProductStore` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/tables/:tableId` | `pages/waiter/WaiterTableService.tsx` | `StaffGate` + `AssignedTableGate` | `useProductStore` + `LiveTableActions` + `LiveCounterPayment` | PARTIALLY IMPLEMENTED |
| `/waiter/requests` | `pages/waiter/WaiterRequests.tsx` | `StaffGate` | `useProductStore` (`GET /api/service-requests`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/onboarding` | `pages/waiter/WaiterOnboarding.tsx` | Public | `POST /api/staff/otp/*`, `register` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/profile` | `pages/waiter/WaiterProfile.tsx` | `StaffGate` | `useProductStore`, `useAuth`, `PushOptIn` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/shifts` | `ShiftManagement` | `StaffGate` | `GET /api/shifts`, start/end | PARTIALLY IMPLEMENTED |
| `/qr` (entry/menu) | `features/qr-ordering/*` | Guest token | `GET /api/public/t/{token}`, `GET /api/session/menu` | IMPLEMENTED AND LIVE-VERIFIED |
| `/qr` (cart/order/bill/pay) | `features/qr-ordering/*` | Guest token | F.1B deferred | DEFERRED |
| `/guest/t/:tableCode/games/*` | `features/table-games/*` | Public/demo | Local demo room adapter only | MOCK ONLY |
| `/guest/book` | `pages/guest/GuestBook.tsx` | Public | Not audited in detail for this ops scope | NOT VERIFIED |

---

## 5. Owner Dashboard Integration Audit

**Route:** `/owner/dashboard` — **File:** `frontend/src/pages/owner/Dashboard.tsx`  
**Layout:** `frontend/src/layouts/OwnerLayout.tsx` (renders `<LiveStatus />` error banner above `<Outlet />`)

| Widget | Source / Hook | Backend Endpoint | Data Type | Failure Behavior | Date Filter Connected? | Status |
|---|---|---|---|---|---|---|
| KPI strip (`Today's sales`, `Collected today`, `Orders today`, `Tables in use`, `Avg bill`) | `useProductStore` (`adapted()`) | Indirect (`GET /api/bills`, `payments`, `orders`, `tables`) | **DERIVED client-side** from API (demo adds `+ 40` to `ordersToday`) | Shows `<LiveStatus />` banner; no mock fallback | No | PARTIALLY IMPLEMENTED |
| Revenue overview chart (7-day bars/area + 7-day avg) | `s.weeklySales` (`useProductStore.ts:133`) | Indirect (`GET /api/bills/{id}/payments` N+1) | **DERIVED client-side — BUG:** does NOT filter `p.status === "PAID"` | Shows `<LiveStatus />` banner | No | PARTIALLY IMPLEMENTED |
| Floor occupancy | `useProductStore` | Indirect (`GET /api/tables`, `orders`) | **DERIVED client-side** from API | Shows `<LiveStatus />` banner | No | PARTIALLY IMPLEMENTED |
| Payment method mix donut | `useProductStore` | Indirect (N+1 bill payments) | **DERIVED client-side** from paid `s.payments` | Shows `<LiveStatus />` banner | No | PARTIALLY IMPLEMENTED |
| Category revenue donut | `useProductStore` | Indirect (`GET /api/orders` + menu/bills) | **DERIVED client-side** via regex keyword bucketing (`toCategoryBucket`, lines 98–146) | Shows `<LiveStatus />` banner | No | PARTIALLY IMPLEMENTED |
| Running tables preview (top 12) | `useProductStore` | Indirect (`GET /api/tables`, `orders`) | **DERIVED client-side** from API | Shows `<LiveStatus />` banner | No | IMPLEMENTED — NOT LIVE-VERIFIED |
| Live activity feed | `useProductStore.ts:145` | None | **HARDCODED `[]` in live mode** (`seedActivity()` in demo) | Always empty in live | No | NOT IMPLEMENTED |
| Refresh behavior | `LiveSession.tsx:19` + STOMP | Full `reloadLive()` | 10s polling + STOMP invalidation | Banner error | N/A | PARTIALLY IMPLEMENTED |

**Tenant isolation:** Scoped via authenticated staff JWT (`GET /api/auth/me` → `restaurantId`). No client-side tenant switcher exists.  
**Critical bugs found:**
- `useProductStore.ts:133` sums **all** payment records (pending, failed, refunded) into `weeklySales` instead of filtering to succeeded/paid payments.
- `OwnerLayout.tsx:109` renders `RESTAURANT.city` and `RESTAURANT.branch` from `@/data/seed`, which are empty strings in production (`src/data/production.ts`).
- Heuristic category bucketing (`toCategoryBucket`) misclassifies custom restaurant categories instead of using canonical `menu_category.id` / `name`.

---

## 6. CRM and Customer Intelligence Audit

### Critical Distinction: Ephemeral Guest Session vs Durable Customer Identity

| Layer | Table / Source | Stored Fields | Durability & Scope |
|---|---|---|---|
| **QR Guest Session** | `table_session` (`V2__core_schema.sql:88-103`) | `id`, `restaurant_id`, `table_id`, `status`, `source`, `party_size`, `join_code`, timestamps, `closed_reason`, `version` | **Ephemeral table session** (`X-Session-Token`). Zero PII. Cannot be used as a CRM customer ID. |
| **Loyalty Identity** | `loyalty_account` (`V22__loyalty_foundation.sql:13-20`) | `id`, `restaurant_id`, `normalized_phone` (E.164), `ledger_revision`, `created_at` | **Durable tenant-scoped phone key** (`UNIQUE(restaurant_id, normalized_phone)`). **Zero profile attributes** (no name, email, DOB, tags, notes, or marketing consent). |
| **Device Binding** | `loyalty_device_identity` (`V23__loyalty_customer_identity.sql:1-11`) | `consented_at` (OTP opt-in only), 12-hour expiry | Per-device temporary OTP binding. Not a marketing consent record. |

### Complete 16-Capability CRM Matrix

| # | Capability | Frontend | Backend API | Database | Status |
|---|---|---|---|---|---|
| 1 | Customer directory (list/search/filter) | None | Missing (phone lookup only) | `loyalty_account` only | API MISSING |
| 2 | Individual customer profiles | None | Missing | No name/email/notes/tags cols | NOT IMPLEMENTED |
| 3 | Customer 360° timeline | None | Loyalty txns only (`LIMIT 100`) | No unified view | NOT IMPLEMENTED |
| 4 | Total visits | None | Missing | Not tracked across sessions | NOT IMPLEMENTED |
| 5 | First / last visit | None | Missing | Missing | NOT IMPLEMENTED |
| 6 | Total spending | None | Missing | Only per-bill `eligible_spend_paise` | NOT IMPLEMENTED |
| 7 | Average order value (AOV) | None | Missing | Missing | NOT IMPLEMENTED |
| 8 | Repeat customer identification | None | Missing | Phone dedup only | NOT IMPLEMENTED |
| 9 | Customer segmentation | None | Missing | Missing | NOT IMPLEMENTED |
| 10 | Loyalty member management | **Not integrated** | Policy CRUD, phone lookup, read, txns, adjust, OTP link/redeem (`V22`–`V28`) | Complete immutable ledger (`loyalty_*`) | PARTIALLY IMPLEMENTED |
| 11 | Retention metrics / cohorts | None | Missing | Missing | NOT IMPLEMENTED |
| 12 | Customer lifetime value (CLV) | None | Missing | Missing | NOT IMPLEMENTED |
| 13 | Inactive / at-risk detection | None | Missing | Missing | NOT IMPLEMENTED |
| 14 | Birthday / anniversary offers | None | Missing | Missing | NOT IMPLEMENTED |
| 15 | Marketing consent & preferences | None | OTP `optIn` only | No marketing consent table | NOT IMPLEMENTED |
| 16 | Campaign management | None | Missing | Missing | NOT IMPLEMENTED |

### CRM Navigation Recommendation

Do **not** create a duplicate analytics dashboard competing with `/owner/dashboard` or `/owner/reports`. Instead:
- Add **one** dedicated navigation section `/owner/customers` (with `/owner/customers/:id` detail drawer/page) for **Customer Directory, Profile, 360° Timeline, and Loyalty Ledger/Adjustments** (reusing the existing `loyalty_account` ledger rather than building a second loyalty system).
- Surface **aggregate customer intelligence KPIs** (Repeat Rate, Active Loyalty Members, Retention, CLV) inside `/owner/reports` (and optionally 1–2 summary cards on `/owner/dashboard`).

---

## 7. Floor and Table Management Audit

**Route:** `/owner/floor` — **Files:** `frontend/src/pages/owner/Floor.tsx`, `frontend/src/components/floor/TableBlueprint.tsx`, `frontend/src/features/live/LiveTools.tsx`

| Capability | Frontend Wiring | Backend Endpoint | Status |
|---|---|---|---|
| Floor layout & table blueprint | `Floor.tsx` + `TableBlueprint.tsx` (presentational) | `GET /api/tables` | IMPLEMENTED — NOT LIVE-VERIFIED |
| Add table | `s.addTable(seats, floor)` | `POST /api/admin/tables` (**BUG:** `floor` arg dropped at `useProductStore.ts:154`) | PARTIALLY IMPLEMENTED |
| Edit table | `LiveTableTools` (`LiveTools.tsx:16`) | `PUT /api/admin/tables/{id}` | IMPLEMENTED — NOT LIVE-VERIFIED |
| Out-of-service toggle | Not wired in `Floor.tsx` | `PATCH /api/admin/tables/{id}/out-of-service` | BACKEND ONLY |
| Download / rotate QR | `LiveTableTools` | `GET /api/admin/tables/{id}/qr.png`, `POST .../rotate-qr` | IMPLEMENTED — NOT LIVE-VERIFIED |
| Seat guests | `s.seatGuests(id, count, waiter)` | `PUT /api/admin/tables/{id}/waiter` + `POST /api/tables/{id}/seat` | IMPLEMENTED — NOT LIVE-VERIFIED |
| Assign waiter / unassign | `s.assignWaiter(id, waiter)` | `PUT /api/admin/tables/{id}/waiter` (`null` unassign → `unsupported()`) | PARTIALLY IMPLEMENTED |
| Request bill | `s.requestTableBill(id)` | `POST /api/bills/{id}/request` | IMPLEMENTED — NOT LIVE-VERIFIED |
| Mark cleaned / free table | `s.markTableCleaned(id)` | `POST /api/tables/{id}/free` (enforces `SEC-002` payment guard) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Arbitrary status transition / guest count edit | `unsupported()` in `useProductStore.ts:142` | No generic endpoint | NOT IMPLEMENTED |
| Reservation visibility & conflict UI | Not surfaced on `/owner/floor` | Partner reservation endpoints exist (`PartnerController`, `ReservationLifecycleController`) | BACKEND ONLY |
| Search / status / floor filters | Client-side only | No query params | PARTIALLY IMPLEMENTED |

**Safety & consistency checks:** Backend enforces optimistic versioning (`table_session.version`), composite tenant FKs, and `SEC-002` payment-pending release protection. `Floor.tsx` sums running totals client-side (`unitPrice * qty`, rupees).

---

## 8. Orders and Kitchen Audit

### Owner Orders (`/owner/orders`)
- **File:** `frontend/src/pages/owner/Orders.tsx`
- **Data:** Real API via `useProductStore` (`GET /api/orders`). Status filter pills and search are **client-side only**.
- **Display total:** Client-side sum `sum(i.unitPrice * i.qty)` (excludes GST/addons).
- **Status:** `IMPLEMENTED — NOT LIVE-VERIFIED`.

### Kitchen Display System (`/kitchen/orders`)
- **Live File:** `frontend/src/features/phase2/KitchenLive.tsx` (demo: `frontend/src/pages/kitchen/KitchenOrders.tsx`).
- **APIs wired:**
  - `GET /api/kitchen/orders` (initial load, STOMP event trigger, **10s polling**).
  - `PATCH /api/kitchen/items/{id}/status` (`PLACED → ACCEPTED → PREPARING → READY → SERVED`).
  - `PATCH /api/order-items/{id}/cancel` (via `window.prompt` reason).
- **Realtime:** Uses `useRealtime` (`frontend/src/features/phase2/realtime.tsx`) + `<ConnectionState />` + `<LiveStatus />`.
- **RBAC Gap (`App.tsx:161`):** `/kitchen/orders` is gated by `<StaffGate admin>` (`OWNER`/`MANAGER` only) in live mode; there is **no dedicated `KITCHEN` role** in backend `RoleController`/`SecurityConfig` or frontend route guards.
- **Persistence:** All transitions persist in PostgreSQL and trigger `DomainEvent.ORDER_CHANGED` via Redis pub/sub (`EventBridge`).
- **Status:** `IMPLEMENTED — NOT LIVE-VERIFIED`.

---

## 9. Waiter Dashboard Audit

| Route | File | Live API Wiring | Gaps / Bugs | Status |
|---|---|---|---|---|
| `/waiter/home` | `pages/waiter/WaiterHome.tsx` | `useProductStore` | Non-null assertion `s.users.find(...)!` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/tables` | `pages/waiter/WaiterTables.tsx` | `useProductStore` | No search/filters | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/tables/:tableId` | `pages/waiter/WaiterTableService.tsx` + `LiveTableActions` + `LiveCounterPayment` | `GET /api/tables/{id}/summary`, `POST /api/tables/{id}/orders` (Idempotency-Key), `PATCH /api/orders/{id}/status`, `POST /api/service-requests/{id}/ack|resolve`, `POST /api/tables/{id}/free` | Local `carts` state; counter payment embedded | PARTIALLY IMPLEMENTED |
| `/waiter/requests` | `pages/waiter/WaiterRequests.tsx` | `GET /api/service-requests`, `ack`, `resolve` | Waiter cannot reassign requests (`PATCH /api/admin/service-requests/{id}/assign` is admin-only) | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/onboarding` | `pages/waiter/WaiterOnboarding.tsx` | `POST /api/staff/otp/send` (Turnstile captcha), `verify`, `register` (multipart + `X-Registration-Token`) | Unused `useStore` import (line 6); `RESTAURANT.demoOtp` imported | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/profile` | `pages/waiter/WaiterProfile.tsx` | `useProductStore`, `useAuth`, `<PushOptIn />`, `<SignOutButton />` | Links to `/waiter/shifts` | IMPLEMENTED — NOT LIVE-VERIFIED |
| `/waiter/shifts` | `StaffWorkspaces.tsx` (`ShiftManagement`) | `GET /api/shifts`, `POST /api/shifts/start`, `POST /api/shifts/end` | Silently swallows `GET /api/shifts` error (`.catch(()=>{})`, line 18) | PARTIALLY IMPLEMENTED |

---

## 10. POS, Billing and Payment Audit

**Routes:** `/owner/billing`, `/owner/payments`, `/cashier`  
**Files:** `pages/owner/Billing.tsx`, `pages/owner/Payments.tsx`, `features/phase2/StaffWorkspaces.tsx` (`CashierLive`), `features/live/LiveTools.tsx` (`LiveCounterPayment`), `features/phase2/SplitPanel.tsx`, `features/phase2/RefundPanel.tsx`

| Capability | Backend API | Frontend Wiring | Financial Authority | Status |
|---|---|---|---|---|
| List bills / pending bills | `GET /api/bills`, `GET /api/bills/{id}` | `Billing.tsx`, `CashierLive` | Server (`bill` table, paise) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Bill generation & GST | `POST /api/bills/{id}/request` | `Floor.tsx`, `Billing.tsx` | Server `BillCalculator.java` (CGST/SGST split, service charge, round-off to ₹1) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Discounts | `POST /api/bills/{id}/request` (`discountPaise`, admin only) | **BUG:** `Billing.tsx:817-843` discount % toggle is **preview-only client math** (not sent to backend) | Client preview only | PARTIALLY IMPLEMENTED |
| Counter payment (Cash/Card) | `POST /api/bills/{id}/payments` (`Idempotency-Key`) | `CounterPaymentForm` (validates decimal places, converts to integer paise) | Server (`payment` table) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Split bills | `GET/POST/DELETE /api/bills/{id}/shares`, `POST .../shares/{share}/payments` | `SplitPanel.tsx` (polls every 10s + parent `LiveCounterPayment` polls every 3s = **duplicate polling**) | Server | PARTIALLY IMPLEMENTED |
| Post-bill revisions / write-off | `POST /api/admin/bills/{id}/revisions`, entries, close; `POST /api/bills/{id}/write-off` | `RevisionPanel` (in `SplitPanel.tsx`) | Server (`bill_revision`, `audit_log`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Refunds | `GET /api/admin/refunds`, `POST /api/admin/payments/{id}/refund` | `RefundPanel.tsx` (OWNER/MANAGER, online captures only) | Server (`payment_refund`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Public receipt & PDF | `GET /api/public/receipts/{token}`, `.../pdf` | `LiveReceipt.tsx`; **BUG:** `Billing.tsx:762` prints blank `RESTAURANT` metadata from `@/data/seed` in prod | Server (`invoice_archive`) | PARTIALLY IMPLEMENTED |
| Transaction history & CSV | `GET /api/bills/{id}/payments` (N+1) | `Payments.tsx` (client-side CSV export in rupees; client-side charts) | Server rows, client aggregation | PARTIALLY IMPLEMENTED |
| Online payment gateway (guest) | `POST /api/session/payments/start`, webhook `/api/webhooks/payment` | Guest F.1B deferred | Server | DEFERRED |

**Paise vs Rupee check:** Backend computes all arithmetic strictly in integer `paise` (`long`) using `Money.java` (`BigInteger` half-up). Frontend converts `paise / 100` for display in `useProductStore.ts:98` and `money()` in `phase2/api.ts`, and `Math.round(x * 100)` on input (`Menu.tsx`, `CounterPaymentForm`).

---

## 11. Team, Staff and Shift Audit

| Route / Feature | File | Backend API | Gaps / Notes | Status |
|---|---|---|---|---|
| Staff directory & status | `pages/owner/Team.tsx` | `GET /api/admin/staff` | Search/role/shift filters client-side | IMPLEMENTED — NOT LIVE-VERIFIED |
| Pending approvals / reject | `Team.tsx` | `POST /api/admin/staff/{id}/approve`, `reject` | Real API | IMPLEMENTED — NOT LIVE-VERIFIED |
| Suspend / reactivate | `Team.tsx` | `PATCH /api/admin/staff/{id}/suspend` | Reactivate is `unsupported()` (`useProductStore.ts:166`) | PARTIALLY IMPLEMENTED |
| Document viewer | `PrivateDocumentButton` | `GET /api/admin/staff/{id}/document` | Signed URL | IMPLEMENTED — NOT LIVE-VERIFIED |
| Invite code rotation | `LiveInviteTools` | `POST /api/admin/invite-code/rotate` | Real API | IMPLEMENTED — NOT LIVE-VERIFIED |
| Staff invite (CASHIER/MANAGER) | `ShiftManagement` | `POST /api/admin/staff/invite` | OWNER only | IMPLEMENTED — NOT LIVE-VERIFIED |
| Shifts (list/start/end) | `ShiftManagement` (`/owner/shifts`, `/waiter/shifts`) | `GET /api/shifts`, `POST /api/shifts/start|end` | **BUG:** swallows `GET /api/shifts` error silently (line 18) | PARTIALLY IMPLEMENTED |
| Bulk table assignment | `ShiftManagement` | `POST /api/admin/tables/assign-bulk` | OWNER/MANAGER | IMPLEMENTED — NOT LIVE-VERIFIED |
| Restaurant settings | `pages/owner/Settings.tsx` | Hidden in live mode (`DeferredLive`) | Only `GET /api/admin/tenant/setup` exists (read-only) | DEFERRED |

---

## 12. Reports and Analytics Audit

**Routes:** `/owner/reports` (`features/phase2/ReportsLive.tsx` in live; `pages/owner/Reports.tsx` in demo).

### Metric Correctness & Definition Audit

| Metric | Source / Query | Status Filter | Timezone | Refunds/Cancels | Tenant Filter | Calculated By | Test Coverage |
|---|---|---|---|---|---|---|---|
| Gross/Sales total | `ReportService` (`kind=sales`) | `b.status='PAID'` | `r.timezone` | **Does NOT subtract refunds** | `restaurant_id=?` | Backend | `InfrastructureIT` / `PhaseTwoIT` |
| Tax collected (`gst_paise`) | `ReportService` (`kind=sales`) | `b.status='PAID'` | `r.timezone` | No refund deduction | `restaurant_id=?` | Backend | Covered |
| Discounts | `ReportService` (`kind=sales`) | `b.status='PAID'` | `r.timezone` | N/A | `restaurant_id=?` | Backend | Covered |
| Refunds | `ReportService` (`kind=reconciliation`) | `payment_refund.status='SUCCEEDED'` | `coalesce(p.created_at, b.paid_at, b.created_at)` | Included | `restaurant_id=?` | Backend | Covered |
| Completed payments | `BillingService.succeeded()` | `status IN ('SUCCEEDED','REFUNDED') AND captured_unallocated=false` | UTC/instant | Separate refund table | `restaurant_id=?` | Backend | `BillingMathTest` |
| Item sales (`kind=items`) | `ReportService` | Paid bills, `i.status <> 'CANCELLED'` | `r.timezone` | Excludes cancelled items | `restaurant_id=?` | Backend | Covered |
| Waiter performance (`kind=waiters`) | `ReportService` | `PAID` bills during active assignment window | `r.timezone` | N/A | `restaurant_id=?` | Backend | Covered |
| Weekly sales chart | `useProductStore.ts:133` | **NONE (BUG: includes unpaid/failed)** | Browser local TZ | Subtracts `refundedPaise` only | Inherited | **Frontend** | **Zero tests** |
| Pending bills aggregate | None | N/A | N/A | N/A | N/A | Frontend list | Missing |
| Average order value (AOV) | `Dashboard.tsx` | Derived client-side | Browser local TZ | Unclear | Inherited | **Frontend** | **Zero tests** |
| Table occupancy % | `Dashboard.tsx` | Derived client-side | Real-time snapshot | N/A | Inherited | **Frontend** | **Zero tests** |
| Avg preparation time | None | N/A | N/A | N/A | N/A | **Not implemented** | Missing |
| Retention / repeat visits / CLV | None | N/A | N/A | N/A | N/A | **Not implemented** | Missing |

**CSV export:** `ReportsLive.tsx` properly requests `GET /api/admin/reports/{kind}` with `Accept: text/csv` (server-generated, integer paise). In contrast, `Payments.tsx` builds CSV client-side in rupees from filtered browser rows.

---

## 13. Backend API Mapping

All **28 controllers / 141 operations / 118 paths** match `backend/api/openapi.json` with **zero drift**.

| Frontend Feature | Frontend Component | Actual API Endpoint | Backend Controller / Service | Data Source | Auth | Integration Status |
|---|---|---|---|---|---|---|
| Staff Login / Refresh / Logout | `Login.tsx`, `client.ts` | `POST /api/auth/login`, `refresh`, `logout`, `GET /api/auth/me` | `AuthController` | PostgreSQL (`app_user`, `refresh_token`) | PermitAll / Cookie / JWT | IMPLEMENTED — NOT LIVE-VERIFIED |
| Password Reset / Set | `Login.tsx` | `POST /api/auth/set-password`, `forgot-password` | `AuthController` | PostgreSQL (`password_token`) | PermitAll | IMPLEMENTED — NOT LIVE-VERIFIED |
| Owner Dashboard KPIs & Charts | `Dashboard.tsx` | None dedicated (uses tables/orders/bills/payments) | N/A | Client-derived | JWT | PARTIALLY IMPLEMENTED |
| Owner Live Activity Feed | `Dashboard.tsx` | None | N/A | Hardcoded `[]` | JWT | API MISSING |
| Tables CRUD & QR | `Floor.tsx`, `LiveTools.tsx` | `GET /api/tables`, `POST/PUT /api/admin/tables`, `GET .../qr.png`, `POST .../rotate-qr`, `PUT .../waiter` | `TableController` | PostgreSQL (`dining_table`, `waiter_assignment`) | JWT (`OWNER`/`MANAGER`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Table Out-of-Service | Not wired | `PATCH /api/admin/tables/{id}/out-of-service` | `TableController` | PostgreSQL | JWT (`OWNER`/`MANAGER`) | BACKEND ONLY |
| Seat / Free Table | `Floor.tsx`, `WaiterTableService.tsx` | `POST /api/tables/{id}/seat`, `POST /api/tables/{id}/free` | `SessionController` | PostgreSQL (`table_session`) | JWT (staff) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Reservations & Partner | Not wired in Owner UI | `GET/POST /api/partner/*`, `POST /api/reservations/{id}/*`, `GET/PUT /api/admin/reservation-*-policy` | `PartnerController`, `Reservation*Controller` | PostgreSQL (`reservation*`) | `X-Partner-Key` / JWT | BACKEND ONLY |
| Menu & Categories | `Menu.tsx`, `LiveTools.tsx` | `GET /api/menu`, `GET/POST/PUT/DELETE /api/admin/menu-*`, `PATCH .../availability`, `POST .../image` | `MenuController` | PostgreSQL + RustFS | JWT | IMPLEMENTED — NOT LIVE-VERIFIED |
| Menu Localization | Not wired | `GET/PUT/DELETE /api/admin/menu/locales|translations/*` | `MenuLocalizationController` | PostgreSQL (`menu_*_translation`) | JWT (`OWNER`/`MANAGER`) | BACKEND ONLY |
| Orders & Items | `Orders.tsx`, `WaiterTableService.tsx` | `GET /api/orders`, `GET /api/tables/{id}/summary`, `POST /api/tables/{id}/orders`, `PATCH /api/orders/{id}/status`, `PATCH /api/order-items/{id}/cancel` | `OrderController` | PostgreSQL (`customer_order`, `order_item`) | JWT (staff) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Kitchen Display | `KitchenLive.tsx` | `GET /api/kitchen/orders`, `PATCH /api/kitchen/items/{id}/status` | `KitchenController` | PostgreSQL | JWT (`OWNER`/`MANAGER`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Service Requests | `WaiterRequests.tsx`, `WaiterTableService.tsx` | `GET /api/service-requests`, `POST .../{id}/ack|resolve`, `PATCH /api/admin/service-requests/{id}/assign` | `ServiceRequestController` | PostgreSQL (`service_request`) | JWT (staff) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Billing & Manual Pay | `Billing.tsx`, `CashierLive`, `LiveTools.tsx` | `GET /api/bills`, `GET /api/bills/{id}`, `POST .../request|reopen|write-off|payments`, `GET .../payments` | `BillingController` | PostgreSQL (`bill`, `payment`) | JWT (staff) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Split Bills | `SplitPanel.tsx` | `GET/POST/DELETE /api/bills/{id}/shares`, `POST .../shares/{share}/payments` | `SplitController` | PostgreSQL (`bill_share*`) | JWT (staff) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Bill Revisions | `SplitPanel.tsx` (`RevisionPanel`) | `GET/POST /api/admin/bills/{id}/revisions`, `GET/POST /api/admin/revisions/{id}/entries`, `POST .../close` | `RevisionController` | PostgreSQL (`bill_revision`, `revision_entry`) | JWT (`OWNER`/`MANAGER`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Refunds | `RefundPanel.tsx` | `GET /api/admin/refunds`, `POST /api/admin/payments/{id}/refund` | `RefundController` | PostgreSQL (`payment_refund`) | JWT (`OWNER`/`MANAGER`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Receipts (JSON / PDF) | `LiveReceipt.tsx` | `GET /api/public/receipts/{token}`, `GET .../pdf` | `BillingController`, `ReceiptPdfController` | PostgreSQL (`invoice_archive`) | PermitAll | IMPLEMENTED — NOT LIVE-VERIFIED |
| Staff & Onboarding | `Team.tsx`, `WaiterOnboarding.tsx` | `POST /api/staff/otp/*`, `register`, `GET /api/admin/staff*`, `POST .../approve|reject|invite`, `PATCH .../suspend` | `StaffController`, `RoleController` | PostgreSQL (`app_user`, `staff_registration`) + RustFS | PermitAll / JWT | IMPLEMENTED — NOT LIVE-VERIFIED |
| Shifts & Bulk Assign | `StaffWorkspaces.tsx` | `GET /api/shifts`, `POST /api/shifts/start|end`, `POST /api/admin/tables/assign-bulk` | `ShiftController` | PostgreSQL (`staff_shift`) | JWT | PARTIALLY IMPLEMENTED |
| Reports | `ReportsLive.tsx` | `GET /api/admin/reports/{sales|items|waiters|reconciliation}` (JSON & CSV) | `ReportController` / `ReportService` | PostgreSQL | JWT (`OWNER`/`MANAGER`) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Loyalty Admin | None | `GET/PUT /api/admin/loyalty/policy`, `POST .../accounts`, `GET .../accounts/{id}`, `.../transactions`, `POST .../adjustments` | `LoyaltyController` | PostgreSQL (`loyalty_*`) | JWT (`OWNER`/`MANAGER`) | BACKEND ONLY |
| Loyalty Guest Session | None (F.1B+) | `/api/session/loyalty*`, `/api/session/loyalty/redemption*` | `LoyaltySessionController`, `LoyaltyRedemptionController` | PostgreSQL (`loyalty_*`) | `ROLE_GUEST` + device cookie | BACKEND ONLY |
| CRM / Customer Directory | None | None | N/A | N/A | N/A | API MISSING |
| Web Push | `PushOptIn.tsx` | `GET /api/push/key`, `POST/DELETE /api/push/subscriptions` | `PushController` | PostgreSQL (`push_subscription`) | JWT (staff) | IMPLEMENTED — NOT LIVE-VERIFIED |
| Tenant Setup Info | Not wired | `GET /api/admin/tenant/setup` | `TenantSetupController` | PostgreSQL (`tenant_onboarding`) | JWT (`OWNER`/`MANAGER`) | BACKEND ONLY |
| Guest QR Entry & Menu | `features/qr-ordering/*` | `GET /api/public/t/{token}`, `POST .../join`, `GET /api/session/menu` | `SessionController` | PostgreSQL | PermitAll / `ROLE_GUEST` | IMPLEMENTED AND LIVE-VERIFIED |

---

## 14. Database and Data-Model Assessment

- **Flyway Migrations:** Exactly **32 files** (`V1__foundation.sql` through `V32__restrict_runtime_deletion_and_ddl.sql`). All preserved unmodified.
- **40 Tables by Domain:**
  - **Core / Tenant / Staff:** `restaurant`, `tenant_onboarding`, `app_user`, `staff_registration`, `registration_proof`, `password_token`, `refresh_token`, `staff_shift`, `audit_log`
  - **Floor / Tables / Sessions:** `dining_table`, `waiter_assignment`, `table_session`
  - **Menu:** `menu_category`, `menu_item`, `menu_locale`, `menu_locale_policy`, `menu_category_translation`, `menu_item_translation`
  - **Orders / Service:** `customer_order`, `order_item`, `service_request`
  - **Financial:** `bill`, `payment`, `invoice_counter`, `invoice_archive`, `bill_revision`, `revision_entry`, `bill_share`, `bill_share_item`, `gateway_event`, `gateway_capture`, `payment_refund`, `dev_gateway_order`
  - **Reservations:** `partner_key`, `reservation`, `reservation_deposit_payment`, `reservation_deposit_event`, `reservation_deposit_refund`, `reservation_refund_request`, `reservation_deposit_application`
  - **Loyalty:** `loyalty_policy`, `loyalty_account`, `loyalty_transaction`, `loyalty_device_identity`, `session_loyalty_nomination`, `loyalty_bill_earning`, `loyalty_bill_redemption`, `loyalty_point_consumption`, `loyalty_refund_effect`, `loyalty_clawback`, `loyalty_clawback_recovery`, `loyalty_redemption_restoration`
  - **Push / Misc:** `push_subscription`, `schema_marker`
- **Database Integrity Highlights:** Composite tenant-scoped FKs `(restaurant_id, id)`, immutable loyalty ledger triggers (`loyalty_no_mutation`, `loyalty_no_truncate`, `loyalty_validate_insert`), restricted runtime DB role (`V32` revokes `DELETE` on all tables except 6 workflow tables, revokes `CREATE` on `public`, revokes `ALL` on `dev_gateway_order`).
- **Missing Tables for Target Platform:** Durable `customer_profile` (name, email, phone FK, notes, tags, DOB/anniversary), `customer_marketing_consent`, `customer_campaign`, and optional materialized daily analytics rollups if dashboard scale requires it.

---

## 15. Realtime Integration Assessment

| Layer | Implementation | Endpoint / Topics | Auth | Status |
|---|---|---|---|---|
| **Backend STOMP Broker** | `WebSocketConfig.java`, `SocketAuth.java`, `EventBridge.java`, `DomainEvent.java` | Native WS `/ws`, broker `/topic`, origin `${app.public-origin}` | `CONNECT` accepts Bearer JWT **or** `X-Session-Token` (never both); client `SEND` forbidden; 15s session reaper | IMPLEMENTED — NOT LIVE-VERIFIED |
| **Redis Event Fanout** | `EventBridge.java` (`AFTER_COMMIT` → channel `resto.events`, local fallback) | 7 events: `TABLE_CHANGED`, `ORDER_PLACED`, `ORDER_CHANGED`, `SERVICE_REQUESTED`, `PAYMENT_COMPLETED`, `MENU_CHANGED`, `STAFF_PENDING` | Server-internal | IMPLEMENTED — NOT LIVE-VERIFIED |
| **Frontend Staff Realtime** | `frontend/src/features/phase2/realtime.tsx` | Native `@stomp/stompjs` `Client` → `ws(s)://${location.host}/ws`, subscribes to `.tables`, `.orders`, `.menu`, `.waiter.{id}`, plus `.admin`/`.alerts` for admin | Injects `Authorization: Bearer` via `beforeConnect`, 1–30s backoff, 12m renew | IMPLEMENTED — NOT LIVE-VERIFIED |
| **Frontend Staff Polling Fallback** | `LiveSession.tsx:19` (10s), `KitchenLive.tsx:11` (10s), `LiveTools.tsx:21` (3s), `SplitPanel.tsx:9` (10s) | REST endpoints | Bearer JWT | ACTIVE (duplicate share polling bug!) |
| **Frontend Guest QR Realtime** | `frontend/src/features/qr-ordering/lib/wsManager.ts` | Uses SockJS + STOMP **but returns early when `!isMockModeEnabled()`** | Mock only | DEFERRED (F.1B+) |

**Key observation:** Staff realtime is **already implemented using native WebSocket/STOMP** (not SockJS), matching the backend! However, `useProductStore` still triggers a heavy full `reloadLive()` (including N+1 bill payments) on every single WS event and every 10 seconds.

---

## 16. Security and Tenant Isolation

- **Multi-Tenant Isolation:** No PostgreSQL RLS and no Hibernate `@Filter`. Enforced explicitly via `WHERE restaurant_id = ?` in every SQL query and composite `(restaurant_id, id)` foreign keys across tables.
- **Security Filter Chains:** 3 stateless chains (`PartnerSecurity` `@Order(0)`, `guestChain` `@Order(1)`, `securityFilterChain` `@Order(2)`). Default rule is `.anyRequest().denyAll()`.
- **Recent Backend Remediation (`security-audit/minimum-backend-remediation-20261220-193600/BACKEND_REMEDIATION_REPORT.md`):**
  - 7/7 minimum backend blockers **fixed & retested** (`SEC-001` through `SEC-007`).
  - Default & dev `mvn -B verify`: **132/132 passed** (7 unit + 125 IT).
- **Remaining Security Gaps:**
  - **9 npm dependency vulnerabilities** (4 moderate, 2 high, 3 critical — React Router `6.30.6`, Zod) reported in F.0/F.1A.
  - **8 deferred frontend/header findings** (`SEC-010`, `SEC-021`, `SEC-022`, `SEC-029`, `SEC-037`, `SEC-038`, `SEC-039`, `SEC-054`) and 53 other audit findings outside the minimum backend remediation scope.
  - **RBAC gap:** Kitchen view `/kitchen/orders` and `/api/kitchen/**` only allow `OWNER`/`MANAGER` — no dedicated `KITCHEN` staff role exists.
  - **Production mock mode:** Properly **disabled** (`isMockModeEnabled()` returns `false` in prod, `demoMode()` throws in prod, `/demo` redirects to `/login`, `@/data/seed` aliased to `production.ts`).

---

## 17. Mock Data and Integration Gaps

### Confirmed Production-Safe Guards
- `vite.config.ts:20` swaps `@/data/seed` → `src/data/production.ts` during `vite build`.
- `isMockModeEnabled()` (`features/qr-ordering/lib/env.ts:9-14`) unconditionally returns `false` when `import.meta.env.PROD === true`.
- `useAuth.mode` (`api/client.ts:27`) refuses `"demo"` outside `DEV`.

### Remaining Mock / Hardcoded / Buggy Spots
1. **`useProductStore.ts:133`** — `weeklySales` sums **all payments without filtering `p.status === "PAID"`** (inflates revenue chart with pending/failed/refunded payments).
2. **`useProductStore.ts:145`** — `activity` is hardcoded to `[]` in live mode (no backend audit/activity feed endpoint).
3. **`useProductStore.ts:68`** — N+1 HTTP fetches (`GET /api/bills/{id}/payments` for every bill) on every 10s poll and every STOMP event.
4. **`LiveTools.tsx:21` & `SplitPanel.tsx:9`** — Duplicate polling of `GET /api/bills/{id}/shares` (3s + 10s simultaneously).
5. **`useProductStore.ts:154`** — Drops the `floor` zone argument when creating a table in live mode.
6. **`useProductStore.ts:169`** — `deleteMenuItem` actually calls `available(id, false)` (soft hide, not delete).
7. **`Billing.tsx:817-843`** — Discount % toggle is client-side preview math only; not sent to backend.
8. **`Billing.tsx:762` & `OwnerLayout.tsx:109`** — Read `RESTAURANT.city`, `branch`, `address`, `phone` from `@/data/seed` (empty strings in prod).
9. **`StaffWorkspaces.tsx:18`** — `ShiftManagement` silently swallows `GET /api/shifts` errors (`.catch(()=>{})`).
10. **`Login.tsx:21` & `NotFound.tsx:14`** — Hardcoded links to `/demo` (redirects to `/login` in prod).
11. **`App.tsx:36`** — Unused lazy import of `LiveDining`.
12. **`table-games/*`** — Uses `localDemoRoomAdapter.ts` (`MOCK ONLY`, intentionally out of scope for internal ops).

---

## 18. Existing Test Coverage and Evidence

| Suite | Files | Count | Execution Evidence | Operational Ops Coverage |
|---|---:|---:|---|---|
| Frontend Vitest (`npm test`) | 17 | 114/114 | **Executed & PASS** (`tmp/f1a-recovery-tests.log`, 21 Dec 2026 00:05) | **0 tests** for `owner/*`, `kitchen/*`, `waiter/*`, `auth/*`, `useProductStore`, `KitchenLive`, `ReportsLive`, `SplitPanel`, `RefundPanel`, `realtime` |
| Frontend Prod Build (`npm run build`) | — | — | **Executed & PASS** (`tmp/f1a-recovery-build.log`, 21 Dec 2026 00:06, 34.45s) | 0 hits for 7 demo/mock markers |
| Backend Maven (`mvn -B verify`) | 15 | 143 `@Test` in source (132/132 reported in checkpoint) | **Historical checkpoint PASS** (`BACKEND_REMEDIATION_REPORT.md`) | Good domain/security IT coverage (`InfrastructureIT`, `Loyalty*IT`, `PartnerReservationsIT`, `TenantMenuIT`, `PhaseTwoIT`, `SecurityRemediationIT`, `SessionSecurityIT`) |
| Browser E2E (Playwright) | 0 | 0 | F.1A manual browser screenshots only | None |

*(Note: Source scan counted 143 `@Test` annotations across 15 backend test files while the remediation checkpoint recorded 132/132 executed; tests were not re-run during this read-only audit.)*

---

## 19. Missing Backend APIs and Required Changes

1. **Dashboard Summary & Activity API (`GET /api/admin/dashboard/summary`, `GET /api/admin/activity`):** Server-calculated revenue (net of refunds), collected payments, pending bills, AOV, table occupancy %, category revenue by real `menu_category.id`, and recent audit activity feed — with `from`/`to` date params in `restaurant.timezone`. Eliminates N+1 payment fetches and client-side bugs.
2. **Restaurant Settings API (`GET/PUT /api/admin/settings`):** Persist restaurant display name, branch, address, city, phone, GSTIN, service charge, and timezone (replaces empty `RESTAURANT` prod metadata and unblocks `/owner/settings`).
3. **CRM & Customer Directory APIs (`/api/admin/customers*`):**
   - `GET /api/admin/customers` (paginated search/filter by phone, name, tier, inactivity)
   - `GET /api/admin/customers/{id}` (profile + aggregates: visits, first/last visit, lifetime spend, AOV, repeat flag)
   - `PUT /api/admin/customers/{id}` (name, email, DOB, anniversary, tags, notes)
   - `GET /api/admin/customers/{id}/timeline` (unified visits, orders, bills, loyalty txns, reservations)
   - `GET/PUT /api/admin/customers/{id}/consent` (channel-specific marketing opt-in/out)
   - Optional: segments, offers, campaigns (after foundation).
4. **Loyalty Directory / Search:** Add `GET /api/admin/loyalty/accounts` list endpoint (currently exact phone lookup only).
5. **Kitchen Role (`KITCHEN`):** Optional dedicated role in `app_user`, `SecurityConfig`, `SocketAuth`, and frontend `StaffGate` so kitchen displays do not require `OWNER`/`MANAGER` credentials.
6. **Table Management Enhancements:** Support `floor` zone persistence in `POST /api/admin/tables`, unassigning a waiter (`waiterId: null`), and a staff-facing reservation list endpoint (`GET /api/reservations`).
7. **Staff Reactivation:** `PATCH /api/admin/staff/{id}/reactivate` (currently `unsupported()` in frontend).
8. **Payments List Endpoint:** `GET /api/payments` (paginated, filterable by date/status/method) to eliminate the N+1 `GET /api/bills/{id}/payments` loop in `useProductStore.ts`.
9. **Analytics Metrics:** Server-side `avg_prep_seconds` (kitchen prep time), net-of-refunds sales summary, occupancy, retention/repeat rate, and CLV in `ReportService`.

---

## 20. Recommended Implementation Roadmap

The proposed sequence (O.1 → O.8) is **adjusted slightly** based on actual backend dependencies and fastest operational value:

| Order | Milestone | Rationale & Dependency | Backend Ready? |
|---|---|---|---|
| **1** | **O.1 — Hardening Core Operations, Live Verification & Dashboard Correctness** | Fix the high-impact client bugs (`weeklySales` status filter, N+1 payments, duplicate share polling, `floor` drop, blank `RESTAURANT` metadata, silent shift error, discount preview wiring), add `GET /api/payments` & `GET /api/admin/dashboard/summary` + `activity`, and live-verify + test **existing** Owner Dashboard, Floor, Orders, Kitchen, Waiter, and Billing. | Mostly ready (needs 2–3 focused endpoints) |
| **2** | **O.2 — Floor, Table & Reservations Operations** | Wire `out-of-service`, waiter unassign, `floor` persistence, and staff reservation visibility onto existing `Floor.tsx` / `TableBlueprint.tsx`. | Mostly ready (needs `GET /api/reservations`) |
| **3** | **O.3 — Orders & Kitchen Display Hardening** | Add optional `KITCHEN` role, verify STOMP reconnect + sound alerts, add `avg_prep_seconds` query, and write component/integration tests. | Ready (optional `KITCHEN` role) |
| **4** | **O.4 — Waiter Operations Hardening** | Fix silent shift errors, add request reassignment UI for admins, test onboarding/shift/table-service end-to-end. | Ready |
| **5** | **O.5 — POS, Billing, Payments & Settings** | Wire real server discount submission, remove duplicate share polling, implement `GET/PUT /api/admin/settings` for receipt header metadata & `/owner/settings`, verify split/revision/refund/CSV flows end-to-end. | Mostly ready (needs settings API) |
| **6** | **O.6 — CRM, Customer Identity & Loyalty UI** | Build durable `customer_profile` + `consent` schema extending `loyalty_account`, add `/owner/customers` directory/profile/360° timeline, reuse existing `V22`–`V28` loyalty ledger, and surface retention/CLV in `/owner/reports`. | Loyalty ready; CRM schema/APIs missing |
| **7** | **O.7 — Team, Shifts, Reports & Security Dependencies** | Add staff reactivation, upgrade vulnerable npm deps (React Router / Zod), resolve remaining `SEC-*` items, and add Playwright E2E coverage. | Mostly ready |
| **8** | **O.8 — Remaining Customer QR Ordering (F.1B+)** | Resume guest cart, ordering, live tracking, guest billing/payment, and native guest STOMP once the internal ops platform is stable. | Backend largely ready |

---

## 21. Priority-Ranked Outstanding Tasks

| Priority | Task | Area | File / Reference |
|---|---|---|---|
| **P0** | Fix `weeklySales` summing unpaid/failed/refunded payments | Owner Dashboard | `frontend/src/store/useProductStore.ts:133` |
| **P0** | Eliminate N+1 `GET /api/bills/{id}/payments` polling | Performance / API | `useProductStore.ts:68` + add `GET /api/payments` |
| **P0** | Wire real discount submission or clearly guard preview-only toggle | POS / Billing | `frontend/src/pages/owner/Billing.tsx:817-843` |
| **P0** | Add live-integration + Vitest tests for Owner/Kitchen/Waiter/Billing screens | Verification | `frontend/src/pages/**` (currently 0 tests) |
| **P1** | Fix duplicate `GET /api/bills/{id}/shares` polling (3s + 10s) | POS / Realtime | `LiveTools.tsx:21`, `SplitPanel.tsx:9` |
| **P1** | Add `GET/PUT /api/admin/settings` and replace blank `RESTAURANT` prod metadata | Settings / Receipts | `OwnerLayout.tsx:109`, `Billing.tsx:762`, `Settings.tsx` |
| **P1** | Persist `floor` zone on table creation & support waiter unassign | Floor | `useProductStore.ts:154`, `TableController.java` |
| **P1** | Stop silently swallowing `GET /api/shifts` errors | Shifts | `frontend/src/features/phase2/StaffWorkspaces.tsx:18` |
| **P1** | Add `GET /api/admin/dashboard/summary` (net of refunds, AOV, occupancy, real categories) & activity feed | Dashboard / Analytics | `ReportService.java`, `Dashboard.tsx` |
| **P2** | Design & build `customer_profile`, `customer_marketing_consent`, and `/owner/customers` UI reusing `loyalty_account` | CRM | New Flyway `V33+`, `LoyaltyController.java` |
| **P2** | Add dedicated `KITCHEN` role (remove `OWNER`/`MANAGER` requirement for KDS) | Kitchen / RBAC | `SecurityConfig.java`, `SocketAuth.java`, `App.tsx:161` |
| **P2** | Surface reservations (`GET /api/reservations`) & `out-of-service` toggle on `/owner/floor` | Floor / Reservations | `Floor.tsx`, `ReservationLifecycleController.java` |
| **P2** | Add staff reactivation endpoint & UI button | Team | `StaffController.java`, `Team.tsx` |
| **P3** | Upgrade 9 vulnerable npm packages (React Router, Zod) | Security | `frontend/package.json` |
| **P3** | Remove unused `LiveDining` import and prod `/demo` links | Cleanup | `App.tsx:36`, `Login.tsx:21`, `NotFound.tsx:14` |
| **P3** | Resume F.1B customer QR cart/order/payment/WS integration | Guest QR | `features/qr-ordering/*` |

---

## 22. Recommended First Implementation Milestone

**Start with `O.1 — Core Operations Correctness, Dashboard API & Live Verification`.**

Why this is the single best first milestone:
- The existing Owner, Floor, Orders, Kitchen, Waiter, and POS screens are **already connected** to real backend APIs — rebuilding them would waste substantial completed work.
- Fixing `weeklySales`, N+1 payment polling, duplicate share polling, `floor` drop, blank `RESTAURANT` metadata, silent shift errors, and preview-only discounts immediately makes the existing operational platform trustworthy.
- Adding `GET /api/admin/dashboard/summary`, `GET /api/admin/activity`, and `GET /api/payments` unblocks accurate analytics and scales polling/STOMP cleanly before adding CRM or F.1B guest traffic.
- Writing focused tests and live-verifying the existing operational platform establishes a reliable baseline before extending schema for CRM (`O.6`).

---

## 23. Risks and Decisions Requiring Review

1. **CRM Identity Strategy:** `loyalty_account` is keyed by `(restaurant_id, normalized_phone)`. Confirm whether `customer_profile` should be a 1:1 extension of `loyalty_account` (phone-verified) or allow unverified staff-entered guest profiles.
2. **Refunds in Revenue Reporting:** `ReportService` (`kind=sales`) currently excludes refunds from `total_paise` (refunds appear only in `kind=reconciliation`). Confirm whether executive dashboard "Net Sales" should deduct `payment_refund` where `status='SUCCEEDED'`.
3. **Kitchen Role (`KITCHEN`):** Decide whether to introduce a dedicated `KITCHEN` role or keep KDS restricted to `OWNER`/`MANAGER` tablets.
4. **Discount Policy:** Confirm whether cashiers/waiters should ever apply discounts or keep `discountPaise` strictly `OWNER`/`MANAGER` only.
5. **Security Debt:** 9 npm vulnerabilities (2 high, 3 critical) and 8 deferred frontend/header `SEC-*` findings must be resolved before any public production deployment.
6. **Stale Documentation:** Update or archive `PROJECT_CURRENT_STATE_HANDOFF.md` so future agents do not mistake pre-closure F.1A status for current truth.
7. **Database Migrations:** All 32 historical Flyway files (`V1`–`V32`) must remain immutable; any future CRM/settings schema work must start at `V33__...`.
