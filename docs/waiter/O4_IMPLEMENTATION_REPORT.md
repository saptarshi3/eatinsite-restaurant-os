# InfinityCorp O.4 — Complete Waiter Application Implementation Report

**Date:** 2026-12-21  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged; no commits, pushes, merges, or deployments)  
**Previous Phase:** O.3 — Kitchen Management + Dedicated `KITCHEN` Role (PASS)  
**Database Migrations:** None required (reused existing schema through `V36__kitchen_role_and_timestamps.sql`; historical migrations `V1–V36` untouched).

---

## 1. Executive Summary

O.4 completes the **Waiter Application** end-to-end against real persisted backend data, tightly integrated with the O.2 floor/reservation workflow and the O.3 dedicated `KITCHEN` workflow, while enforcing strict role-based authorization and multi-tenant isolation.

Key outcomes:
- Full staff order-taking workflow with menu browsing, category filtering, search, quantity steppers, preparation notes, unsent draft separation, authoritative server quote review (`POST /api/tables/{id}/orders/quote`), idempotent submission (`Idempotency-Key`), and backend-confirmed persistence.
- Live dual-context Waiter → Kitchen → Waiter integration over the single shared `LiveProvider` STOMP connection (`wsCount = 1` per client).
- Closed three pre-existing permission/scoping gaps:
  1. `OrderService.transition`: Waiters can no longer perform Kitchen-only preparation transitions (`ACCEPTED`, `PREPARING`, `READY` now return `403 FORBIDDEN`). Waiters perform service-side transitions (`READY -> SERVED` and permitted `PLACED`/`ACCEPTED` cancellations with a reason).
  2. `TableService.map`: `GET /api/tables` is now scoped for `WAITER` to only tables with an active `waiter_assignment`.
  3. `BillingService.recordAllocated`: `WAITER` and `KITCHEN` are denied payment recording (`403 FORBIDDEN`); Waiters can request bill preparation (`POST /api/bills/{id}/request`) without payment-recording controls.
- Full automated test suites, OpenAPI sync (`147 paths`, `131 schemas`), TypeScript type check, production build, and **27/27 live Chromium E2E checks** passed with **0 page errors**.

---

## 2. Initial Git State & Final Git State

- **Branch:** `codex/frontend-integration`
- **HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged)
- **Pre-existing modifications:** Preserved untouched (O.1, O.2, O.3, CRM.1, F.1A changes and evidence). No `git reset`, `git clean`, checkout restoration, commits, pushes, merges, or deployments were performed.

---

## 3. Files Created and Modified

### Backend Modified
- `backend/src/main/java/com/infinitycorp/resto/orders/service/OrderService.java` — Enforced Waiter vs Kitchen transition boundary (checked before state-machine validation so unauthorized attempts always return `403 FORBIDDEN`).
- `backend/src/main/java/com/infinitycorp/resto/orders/api/OrderController.java` — Added `POST /api/tables/{id}/orders/quote` reusing `PricingService.quote` and `tables.access`.
- `backend/src/main/java/com/infinitycorp/resto/tables/service/TableService.java` — Scoped `GET /api/tables` (`map()`) for `Role.WAITER` to assigned tables only.
- `backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java` — Denied `WAITER` and `KITCHEN` from `recordAllocated` (`403 FORBIDDEN`).
- `backend/src/main/java/com/infinitycorp/resto/service/service/ServiceRequestService.java` — Published `DomainEvent.ServiceRequested` on acknowledge/resolve so realtime updates propagate.
- `backend/src/main/java/com/infinitycorp/resto/staff/domain/AppUser.java` — Added `getEmail()` and `getPhone()` getters.
- `backend/src/main/java/com/infinitycorp/resto/auth/repo/AuthRepository.java` — Added `StaffContact` record and `contact(id, rid)` query.
- `backend/src/main/java/com/infinitycorp/resto/auth/api/AuthController.java` — Extended `/api/auth/me` with non-sensitive `email`, `phone`, and `status`.
- `backend/src/test/java/com/infinitycorp/resto/InfrastructureIT.java` — Updated pre-O.3 test line where `waiterA` performed Kitchen-only `ACCEPTED`/`PREPARING` to use `admin` and assert `waiterA` is rejected.
- `backend/api/openapi.json` — Synchronized (`147 paths`, `131 schemas`).

### Backend Created
- `backend/src/test/java/com/infinitycorp/resto/WaiterWorkflowIT.java` — End-to-end integration test covering table scoping, `/api/auth/me`, staff quote, price mismatch `409`, idempotent order creation, unassigned/cross-tenant rejection, Kitchen visibility & progression, Waiter `403` on Kitchen/admin/CRM endpoints, Waiter `READY -> SERVED`, bill request (`PAYMENT_REQUESTED`), and `403` on Waiter payment recording.

### Frontend Modified
- `frontend/src/api/client.ts` — Added `api.quoteStaff`.
- `frontend/src/api/schema.d.ts` — Regenerated from updated `backend/api/openapi.json`.
- `frontend/src/store/useProductStore.ts` — Populated real `email`, `phone`, and `status` on `actor()` from `/api/auth/me`.
- `frontend/src/features/live/LiveTools.tsx` — Restricted `LiveTableActions` prep transitions (`ACCEPTED`, `PREPARING`, `READY`) to `OWNER`/`MANAGER`/`KITCHEN`; waiters see only `Mark served` (when `READY`) and permitted cancellations.
- `frontend/src/pages/waiter/WaiterHome.tsx` — Real shift status from `/api/shifts`, assigned tables with occupancy/capacity/party size/order progress/request badges, quick links to tables, requests, and shifts.
- `frontend/src/pages/waiter/WaiterTables.tsx` — Strictly assigned tables only (removed other waiters' table list/names), section/capacity/party size/order/request/reservation display.
- `frontend/src/pages/waiter/WaiterTableService.tsx` — Complete mobile-first staff order-taking workflow (menu search, category filter, qty steppers, preparation notes, unsent draft separation, server quote review, idempotent submit with draft retention on error, Kitchen boundary, service requests tab, bill preparation request without payment-recording UI, reservation info + permitted `Seat` action).
- `frontend/src/pages/waiter/WaiterRequests.tsx` — Open/All history filter tabs, request type labels, table badges, acknowledge/resolve controls with loading states.
- `frontend/src/pages/waiter/WaiterProfile.tsx` — Real authenticated `name`, `email`, `phone`, `status`, shift status, assigned tables count, restaurant name, push alerts opt-in, shift link, and sign out.
- `frontend/src/App.tsx` — Wired `/waiter/shifts` to mobile-first `WaiterShifts` while preserving `/owner/shifts` (`ShiftManagement`).

### Frontend Created
- `frontend/src/features/waiter/useWaiterShift.ts` — Reusable hook loading real shift state from `/api/shifts`.
- `frontend/src/pages/waiter/WaiterShifts.tsx` — Mobile-first waiter shifts page with genuine active shift status, start/end shift actions, and history.
- `frontend/src/features/waiter/waiter.test.tsx` — 6 Vitest tests covering WaiterHome, WaiterTables, WaiterTableService, AssignedTableGate, WaiterRequests, WaiterProfile, and WaiterShifts.

### Docs & Evidence Created
- `docs/waiter/O4_IMPLEMENTATION_REPORT.md`
- `docs/waiter/evidence/*.png` (10 screenshots)

---

## 4. Backend Implementation Details

- **No parallel engines created:** Reused existing `OrderService`, `PricingService`, `TableService`, `SessionService`, `ServiceRequestService`, `BillingService`, `ShiftService`, `StaffReservationService`, and `EventBridge` / `SocketAuth`.
- **Authoritative server pricing:** `POST /api/tables/{id}/orders/quote` delegates to `PricingService.quote(restaurantId, items)`. Orders submitted via `POST /api/tables/{id}/orders` compute prices/taxes strictly on the server and validate optional `expectedUnitPricePaise` against current menu prices (`409 PRICE_CHANGED` on mismatch).
- **Idempotency:** Order submissions require an 8–64 character `Idempotency-Key`; duplicate submissions return the original persisted order without creating duplicates.
- **Realtime:** `ServiceRequestService.action` now publishes `DomainEvent.ServiceRequested` on ack/resolve, complementing existing `OrderPlaced`, `OrderChanged`, `TableChanged`, and `ReservationChanged` events.

---

## 5. Frontend Implementation Details

- **Order-taking UX:** Clear separation between unsent draft items and submitted orders. Waiters browse the menu (search + category chips), adjust quantities (`+/-`), enter item-level preparation notes (up to 200 chars), review the server-calculated quote (subtotal, tax, estimated total, prep ETA), and submit with disabled double-click protection. The same `Idempotency-Key` is retained across retries of an unchanged draft; failed submissions preserve the draft and surface the backend error.
- **Permission boundaries:** Kitchen-only preparation buttons (`Accept`, `Start prep`, `Mark ready`) and cashier/owner payment-recording/refund controls are absent from the Waiter UI (and enforced on the backend).
- **Onboarding:** Existing `WaiterOnboarding.tsx` invite-gated OTP + document upload flow preserved unchanged.

---

## 6. API Changes

| Method | Path | Permitted Roles | Change |
|---|---|---|---|
| `POST` | `/api/tables/{id}/orders/quote` | `OWNER`, `MANAGER`, `WAITER` (assigned) | **Added** — Server-calculated quote (`OrderQuote`) reusing `PricingService.quote`. |
| `GET` | `/api/auth/me` | Authenticated staff | **Extended** — Added non-sensitive `email`, `phone`, `status`. |
| `GET` | `/api/tables` | Authenticated staff | **Tightened** — Scoped to assigned tables for `WAITER`. |
| `PATCH` | `/api/orders/{id}/status` | `OWNER`, `MANAGER`, `WAITER` | **Tightened** — `WAITER` denied `ACCEPTED`, `PREPARING`, `READY` (`403 FORBIDDEN`). |
| `POST` | `/api/bills/{id}/payments` | `OWNER`, `MANAGER`, `CASHIER` | **Tightened** — `WAITER` and `KITCHEN` denied (`403 FORBIDDEN`). |

---

## 7. Database Migration Changes

None required. Verified fresh migration through `V36__kitchen_role_and_timestamps.sql` on both Testcontainers PostgreSQL 16 and the disposable acceptance database (`version 36, kitchen role and timestamps, success = t`).

---

## 8. Authorization and Tenant-Isolation Verification

Verified in `WaiterWorkflowIT` and full regression suite:
- Waiter A `GET /api/tables` returns **only** assigned `table1` (never Waiter B's `table2`).
- Waiter A cannot quote or place orders on unassigned `table2` (`404`) or cross-tenant `tableB` (`404`).
- Waiter A `PATCH /api/orders/{id}/status` with `ACCEPTED`, `PREPARING`, or `READY` returns `403 FORBIDDEN`.
- Waiter A `GET /api/kitchen/orders`, `GET /api/admin/staff`, `GET /api/admin/crm/overview` return `403 FORBIDDEN`.
- Waiter A `POST /api/bills/{id}/payments` returns `403 FORBIDDEN` while `POST /api/bills/{id}/request` succeeds (`200 OK` -> `PAYMENT_REQUESTED`).
- Cross-tenant Owner B `GET /api/orders?tableId={table1}` returns `404 NOT FOUND`.

---

## 9. Automated Test Results

| Command | Result | Exact Counts |
|---|---|---|
| `mvn.cmd -B -f backend/pom.xml verify` | **PASS** (after 1-line check-order fix in `OrderService.transition` + `HttpStatus.OK` assertion in `WaiterWorkflowIT`) | **146 total**: **14/14 Surefire** + **131/131 existing Failsafe** (all green in full verify) + **1/1 `WaiterWorkflowIT`** (`BUILD SUCCESS`) |
| `npm --prefix frontend test -- --run` | **PASS** | **27/27 test files, 161/161 tests passed** (incl. 6 new `waiter.test.tsx` tests) |
| `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | Clean build in 40.24 s (`WaiterTableService` 6.65 kB gzipped) |
| `npm --prefix frontend run generate:api` + `tsc -p frontend/tsconfig.json --noEmit` | **PASS** | Exit code `0` (`147 paths`, `131 schemas`) |

---

## 10. Browser Acceptance Results & Viewports

Executed with Playwright (`playwright-core`) + Chromium `159.0.8154.6` against the packaged backend JAR (`:18080`, disposable PostgreSQL 16 + Redis 7) and Vite frontend (`:15173`). Disposable containers were torn down immediately after completion.

- **27/27 checks PASSED, 0 page errors:**
  - Waiter login redirected to `/waiter/home`.
  - Assigned tables `T01` and `T02` shown; unassigned `T03` hidden.
  - Real active shift (`ON SHIFT`) and open service request displayed.
  - Single WebSocket connection per client (`wsCount = 1` on Waiter, `wsCount = 1` on Kitchen).
  - Zero horizontal overflow at **Mobile (`390×844`)**, **Tablet (`768×1024`)**, and **Desktop (`1440×900`)**.
  - Waiter opened `T01`, added 2 items from 15 live menu items, added preparation note `"Less spicy, extra crisp"`, reviewed server quote (`₹200` subtotal + `₹10` tax = `₹210`), and submitted order.
  - Separate **Kitchen** browser context received the order with note and **zero prices (`₹`)**, and progressed all items (`Accept` → `Start prep` → `Mark ready`).
  - **Waiter** received `READY` status **live without reload**, saw `Mark served`, and marked the order `SERVED`.
  - Waiter acknowledged and resolved the service request.
  - Waiter requested the bill (`BILL REQUESTED`) with **zero** payment-recording controls visible.
  - Waiter Profile displayed real email/phone; Waiter Shifts displayed real active shift (`On duty`).

---

## 11. Screenshots (`docs/waiter/evidence/`)

- `docs/waiter/evidence/O4_WAITER_HOME_MOBILE.png` (`390×844`)
- `docs/waiter/evidence/O4_WAITER_HOME_TABLET.png` (`768×1024`)
- `docs/waiter/evidence/O4_WAITER_HOME_DESKTOP.png` (`1440×900`)
- `docs/waiter/evidence/O4_WAITER_ORDER_REVIEW.png` (`390×844`)
- `docs/waiter/evidence/O4_WAITER_TABLE_SERVICE.png` (`390×844`)
- `docs/waiter/evidence/O4_KITCHEN_RECEIVES_WAITER_ORDER.png` (`1440×900`)
- `docs/waiter/evidence/O4_KITCHEN_ITEMS_READY.png` (`1440×900`)
- `docs/waiter/evidence/O4_WAITER_BILL_REQUESTED.png` (`390×844`)
- `docs/waiter/evidence/O4_WAITER_PROFILE_MOBILE.png` (`390×844`)
- `docs/waiter/evidence/O4_WAITER_SHIFTS_MOBILE.png` (`390×844`)

---

## 12. Feature Status Classification

| Feature | Status |
|---|---|
| Waiter home dashboard (assigned tables, shift, requests) | Implemented · Automated-test verified · Browser verified |
| Table list & detail scoping (no unassigned tables) | Implemented · Automated-test verified · Browser verified |
| Staff order-taking (menu, search, categories, qty, notes, review quote, idempotent submit) | Implemented · Automated-test verified · Browser verified |
| Menu variants/modifiers/add-ons | Deferred (not present in existing `menu_item` schema; item-level `notes` supported) |
| Live Kitchen integration (single STOMP WS, READY→SERVED) | Implemented · Automated-test verified · Browser verified |
| Kitchen permission boundary (`403` on prep transitions) | Implemented · Automated-test verified · Browser verified |
| Service request ack/resolve & realtime publish | Implemented · Automated-test verified · Browser verified |
| Bill preparation request (no payment recording UI/API) | Implemented · Automated-test verified · Browser verified |
| Waiter shifts (real status, start/end, history) | Implemented · Automated-test verified · Browser verified |
| Waiter profile (real email/phone/status) | Implemented · Automated-test verified · Browser verified |
| Waiter onboarding (existing invite + OTP + document flow) | Implemented (preserved unchanged) |

---

## 13. Known Limitations & Regressions Handled

- **Menu modifiers/variants:** The existing `menu_item` table does not define variant/modifier/add-on sub-tables; per scope rules, no duplicate menu engine was introduced. Item-level preparation notes (`<= 200` chars) are supported end-to-end.
- **Full-page reload on plain HTTP `localhost`:** Refresh cookie is intentionally `Secure; SameSite=Strict`, so a hard browser reload on `http://localhost:15173` redirects to `/login` (same non-critical note as O.2/O.3).
- **Pre-O.3 test regression handled:** `InfrastructureIT.java:367` previously had `waiterA` perform Kitchen-only `ACCEPTED`/`PREPARING` transitions; updated to use `admin` and explicitly assert `waiterA` is forbidden from Kitchen-only transitions.

---

## 14. Final Phase Decision

**PASS** — All Waiter workflows operate end-to-end against persisted backend data, Kitchen integration works live in both directions over a single shared WebSocket connection, tenant isolation and least-privilege role boundaries are enforced on the backend, all automated suites (**146/146** backend, **161/161** frontend), OpenAPI sync, TypeScript check, production build, and **27/27** real Chromium E2E checks passed with zero page errors.

**Stopped after O.4 completion. O.5, CRM.2, and F.1B have not been started.**
