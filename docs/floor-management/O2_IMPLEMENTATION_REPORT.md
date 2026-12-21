# InfinityCorp O.2 — Floor Management & Reservation Management Implementation Report

**Date:** 2026-12-21  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged; no commits, pushes, merges, or deployments)  
**Scope:** O.2A–O.2H (Floor, Section, Table, Capacity/Party Size, Waiter Assignment/Unassignment, Staff Reservations, Availability/Concurrency, Realtime Events)  
**Out-of-Scope Preserved:** CRM.1, O.1, F.1A QR ordering, V1–V34 historical migrations untouched. O.3, CRM.2, and QR Phase F.1B **not started**.

---

## 1. Initial Git State

- **Branch:** `codex/frontend-integration`
- **HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`
- **Pre-existing dirty worktree:** Preserved untouched (O.1 remediation changes, CRM.1 backend/frontend/V33–V34, F.1A QR ordering, pre-existing deletions).
- **Missing handoff files noted during inspection:** `docs/PROJECT_MASTER_STATE.md`, `docs/ACTIVE_WORKSTREAM.md`, and `docs/AGENT_HANDOFF.md` did not exist in the repository at takeover time; inspected `docs/frontend-audit/FRONTEND_FUNCTIONAL_AUDIT.md`, `docs/frontend-audit/O1_MASTER_REMEDIATION_REPORT.md`, and `docs/crm/CRM_FINAL_ACCEPTANCE_REPORT.md`.

---

## 2. Existing Capabilities Discovered & Reused

| Area | Existing Capability | Reuse Strategy |
|---|---|---|
| **Sections** | `dining_table.section VARCHAR(40)` | Retained smallest safe architecture; no unnecessary section entity table added. |
| **Table CRUD** | `GET/POST/PUT /api/admin/tables`, `PATCH out-of-service`, `rotate-qr`, `qr.png` | Extended with duplicate-number `409` handling, capacity/active-session guards, section rename, section summary, and waiter workloads. |
| **Party size** | `table_session.party_size` column existed in V2 schema | Exposed in `TableDtos.View` + added `PATCH /api/tables/{id}/party-size`. |
| **Reservations** | `reservation` table (V18, V21) with composite tenant FK `(restaurant_id, table_id)` and PostgreSQL GiST `EXCLUDE` constraint `reservation_active_overlap` (`23P01`) | Reused directly instead of building a duplicate reservation engine. |
| **Reservation lifecycle** | `ReservationLifecycle` (`/cancel`, `/arrive`, `/confirm-zero-deposit`, `noShows()` job) & `SessionService.free()` marking linked reservation `COMPLETED` | Reused and extended with staff CRUD, confirm, seat, complete, manual no-show, availability, and summary endpoints. |
| **Realtime** | Single shared `LiveProvider` / STOMP connection on `/topic/restaurant.{rid}.tables` | Reused; added `DomainEvent.ReservationChanged` routing to `.tables` and `.reservations`. |

---

## 3. Database Migration (`V35__floor_and_reservations.sql`)

**File:** `backend/src/main/resources/db/migration/V35__floor_and_reservations.sql`  
Historical migrations `V1–V34` were **never modified**.

Additive changes:
- `reservation.partner_key_id` changed to `DROP NOT NULL` so direct staff reservations can be created without a partner API key while preserving the existing composite tenant FK for partner rows.
- Added `reservation.source` (`PARTNER`, `STAFF`, `PHONE`, `WALK_IN`, `ONLINE`, default `PARTNER`), `guest_email`, `notes`, `created_by` (composite tenant FK to `app_user(restaurant_id, id)`), and `updated_at`.
- Added indexes:
  - `ix_reservation_rest_table_status` on `reservation (restaurant_id, table_id, status)`
  - `ix_reservation_rest_during` GiST on `reservation (restaurant_id, during)`
  - `ix_dining_table_rest_section` on `dining_table (restaurant_id, section)`
- Added `ck_session_party_size_positive CHECK (party_size IS NULL OR party_size BETWEEN 1 AND 50) NOT VALID` on `table_session`.

---

## 4. Backend APIs Reused & Added

### Existing APIs Reused
- `GET /api/tables`, `GET /api/admin/tables` (response `TableView` extended additively with `partySize`, `remainingSeats`, `nextReservationId`, `nextReservationAt`, `nextReservationPartySize`, `nextReservationStatus`, `nextReservationGuestName`; `nextReservationGuestName` hidden from `CASHIER`)
- `POST /api/admin/tables`, `PUT /api/admin/tables/{id}`
- `PATCH /api/admin/tables/{id}/out-of-service`
- `POST /api/admin/tables/{id}/rotate-qr`, `GET /api/admin/tables/{id}/qr.png`
- `PUT /api/admin/tables/{id}/waiter`, `POST /api/admin/waiters/{id}/reassign`
- `POST /api/tables/{id}/seat`, `POST /api/tables/{id}/free`
- `POST /api/reservations/{id}/cancel`, `POST /api/reservations/{id}/arrive`, `POST /api/reservations/{id}/confirm-zero-deposit`

### New APIs Added

| Method | Path | Role | Purpose |
|---|---|---|---|
| `GET` | `/api/tables/sections`, `/api/admin/tables/sections` | Authenticated staff | Tenant-scoped section-wise table counts, total capacity, occupied/available counts, outstanding paise |
| `PUT` | `/api/admin/tables/sections/rename` | `OWNER`, `MANAGER` | Rename section across restaurant tables; audited |
| `GET` | `/api/tables/waiter-workloads`, `/api/admin/tables/waiter-workloads` | Authenticated staff | Active waiter workload, shift status, assigned table count & numbers |
| `DELETE` | `/api/admin/tables/{id}/waiter` | `OWNER`, `MANAGER` | Safe waiter unassignment without closing active session; audited |
| `PATCH` | `/api/tables/{id}/party-size` | `OWNER`, `MANAGER`, `WAITER` | Update active session party size (1–table capacity); audited |
| `GET` | `/api/reservations/summary` | `OWNER`, `MANAGER`, `WAITER` | Daily KPIs in restaurant timezone (`total`, `upcoming`, `expectedSoon`, `arrived`, `completed`, `cancelled`, `noShow`, `held`, capacity) |
| `GET` | `/api/reservations/availability` | `OWNER`, `MANAGER`, `WAITER` | Authoritative backend available-table lookup using `during && tstzrange`, capacity, section, and `out_of_service` |
| `GET` | `/api/reservations` | `OWNER`, `MANAGER`, `WAITER` (waiter scoped to assigned tables) | Bounded list with `from`, `to`, `status`, `tableId`, `search`, `limit` (max 200) |
| `GET` | `/api/reservations/{id}` | `OWNER`, `MANAGER`, `WAITER` (waiter scoped) | Single reservation view (tenant-scoped) |
| `POST` | `/api/reservations` | `OWNER`, `MANAGER` | Create reservation with auto-table selection or explicit table; DB GiST overlap guard |
| `PUT` | `/api/reservations/{id}` | `OWNER`, `MANAGER` | Edit held/confirmed reservation; revalidates capacity, `out_of_service`, and overlap |
| `POST` | `/api/reservations/{id}/confirm` | `OWNER`, `MANAGER` | Confirm zero-deposit held reservation |
| `POST` | `/api/reservations/{id}/seat` | `OWNER`, `MANAGER`, `WAITER` | Seat confirmed reservation inside arrival window and link `table_session.reservation_id` |
| `POST` | `/api/reservations/{id}/complete` | `OWNER`, `MANAGER` | Complete arrived reservation after session is closed |
| `POST` | `/api/reservations/{id}/no-show` | `OWNER`, `MANAGER` | Manual no-show guarded by restaurant `reservation_no_show_grace_minutes` |

---

## 5. Availability, Concurrency & Security

- **Database-level concurrency protection:** PostgreSQL GiST exclusion constraint `reservation_active_overlap` prevents overlapping `HELD`/`CONFIRMED`/`ARRIVED` reservations on the same table (`SQLState 23P01` mapped to `409 CONFLICT`).
- **Active-session guards:** Cannot reduce table capacity below currently seated `party_size` (`409 CAPACITY_BELOW_PARTY_SIZE`). Cannot mark an `OCCUPIED`, `PAYMENT_PENDING`, or `NEEDS_CLEANING` table out of service (`409 TABLE_BUSY`).
- **Duplicate table guard:** Unique violation (`23505`) mapped cleanly to `409 DUPLICATE_TABLE_NUMBER`.
- **Multi-tenant isolation:** Every query and mutation uses explicit `restaurant_id = ?` predicates derived from authenticated `AuthUser`; cross-tenant UUIDs return `404`.
- **Role enforcement:** `CASHIER` is denied `/api/reservations/**` (`403`) and does not receive `nextReservationGuestName` on `GET /api/tables`. `WAITER` can view only assigned-table reservations and cannot create/edit/confirm/complete/no-show/rename/unassign.

---

## 6. Realtime Integration

- Added `DomainEvent.ReservationChanged(UUID restaurantId, UUID reservationId, UUID tableId)`.
- `EventBridge` routes `ReservationChanged` to both `/topic/restaurant.{rid}.tables` and `/topic/restaurant.{rid}.reservations`.
- `SocketAuth` authorizes `/topic/restaurant.{rid}.reservations` for authenticated staff in that restaurant.
- Frontend continues to use the **single shared `LiveProvider` STOMP connection** (no second WebSocket created). Both Floor and Reservations refresh reactively when `updatedAt` changes.

---

## 7. Frontend Changes

| File | Summary |
|---|---|
| `frontend/src/types/index.ts` | Extended `DiningTable` with `sessionStatus`, `remainingSeats`, and `nextReservation*` fields. |
| `frontend/src/api/client.ts` | Added `unassign`, `renameSection`, `tableSections`, `waiterWorkloads`, `updatePartySize`. |
| `frontend/src/features/reservations/api.ts` | Typed client for all `/api/reservations*` endpoints. |
| `frontend/src/store/useProductStore.ts` | Exposed live `partySize`, `remainingSeats`, `nextReservation*`; wired `assignWaiter(id, null)` -> `api.unassign` and `setGuestCount` -> `api.updatePartySize`. |
| `frontend/src/components/floor/TableBlueprint.tsx` | Never shows `0/N` for occupied tables when `partySize` is null (displays `?/N`). |
| `frontend/src/pages/owner/Floor.tsx` | Added custom table number & new section input, rename section modal, section capacity display, `"Guest count not recorded"` state, remaining seats / occupancy % card, update guest count modal, waiter workload counts, unassign waiter button, out-of-service toggle, and upcoming reservation card linking to `/owner/reservations`. |
| `frontend/src/pages/owner/Reservations.tsx` | New Owner Reservations workspace with summary KPI cards, `Today` / `Tomorrow` / `Next 7 days` / `Custom` filters, status/search filters, table list, detail panel, create/edit modal with live backend availability check, and lifecycle actions (`Confirm`, `Seat`, `Complete`, `No-show`, `Cancel`). |
| `frontend/src/App.tsx` | Added lazy route `/owner/reservations` under `OwnerLayout`. |
| `frontend/src/layouts/OwnerLayout.tsx` | Added `Reservations` nav item under `Operations`. |
| `frontend/src/features/reservations/reservations.test.tsx` | 4 Vitest component tests covering Reservations live/demo views and `TableBlueprint` party-size display. |

---

## 8. Files Added / Modified in O.2

### Backend
- `backend/src/main/resources/db/migration/V35__floor_and_reservations.sql` (new)
- `backend/src/main/java/com/infinitycorp/resto/realtime/DomainEvent.java`
- `backend/src/main/java/com/infinitycorp/resto/realtime/EventBridge.java`
- `backend/src/main/java/com/infinitycorp/resto/realtime/SocketAuth.java`
- `backend/src/main/java/com/infinitycorp/resto/tables/api/TableDtos.java`
- `backend/src/main/java/com/infinitycorp/resto/tables/api/TableController.java`
- `backend/src/main/java/com/infinitycorp/resto/tables/service/TableService.java`
- `backend/src/main/java/com/infinitycorp/resto/sessions/api/SessionController.java`
- `backend/src/main/java/com/infinitycorp/resto/sessions/service/SessionService.java`
- `backend/src/main/java/com/infinitycorp/resto/partner/ReservationLifecycle.java`
- `backend/src/main/java/com/infinitycorp/resto/partner/StaffReservationService.java` (new)
- `backend/src/main/java/com/infinitycorp/resto/partner/StaffReservationController.java` (new)
- `backend/src/test/java/com/infinitycorp/resto/FloorAndReservationsIT.java` (new)

### Frontend & Docs
- `frontend/src/types/index.ts`
- `frontend/src/api/client.ts`
- `frontend/src/features/reservations/api.ts` (new)
- `frontend/src/features/reservations/reservations.test.tsx` (new)
- `frontend/src/store/useProductStore.ts`
- `frontend/src/components/floor/TableBlueprint.tsx`
- `frontend/src/pages/owner/Floor.tsx`
- `frontend/src/pages/owner/Reservations.tsx` (new)
- `frontend/src/App.tsx`
- `frontend/src/layouts/OwnerLayout.tsx`
- `docs/floor-management/O2_IMPLEMENTATION_REPORT.md` (new)

---

## 9. Test Verification Results

| Command | Result | Exact Counts |
|---|---|---|
| `mvn -B -f backend/pom.xml verify` | **PASS** (`BUILD SUCCESS`) | **144 total**: 14 Surefire + 130 Failsafe; 0 failures, 0 errors, 0 skipped |
| `npm --prefix frontend test -- --run` | **PASS** | **25/25 files, 151/151 tests passed** |
| `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | Built cleanly in 24.82 s (`Reservations-CFmIldzv.js` 6.08 kB gzipped) |

### Backend Failsafe Breakdown

| Suite | Tests | Failures / Errors / Skipped |
|---|---:|---|
| `CrmIT` | 1 | 0 / 0 / 0 |
| `FloorAndReservationsIT` (new O.2) | 1 | 0 / 0 / 0 |
| `InfrastructureIT` | 23 | 0 / 0 / 0 |
| `LoyaltyIdentityIT` | 10 | 0 / 0 / 0 |
| `LoyaltyIT` | 9 | 0 / 0 / 0 |
| `LoyaltyLifecycleIT` | 29 | 0 / 0 / 0 |
| `PartnerReservationsIT` | 32 | 0 / 0 / 0 |
| `PhaseTwoIT` | 8 | 0 / 0 / 0 |
| `SecurityRemediationIT` | 6 | 0 / 0 / 0 |
| `SessionSecurityIT` | 2 | 0 / 0 / 0 |
| `TenantMenuIT` | 9 | 0 / 0 / 0 |

`FloorAndReservationsIT` specifically verified: fresh V1–V35 Flyway migration on PostgreSQL 16 + Redis 7, table creation, duplicate table `409`, section rename & summary, cross-tenant section rename `404`, waiter assign & workload count, seating, party-size update by waiter, capacity reduction guard `409`, out-of-service guard `409`, waiter unassignment preserving active session & party size, reservation create/confirm/edit/cancel, availability exclusion, overlap conflict `409`, early no-show `409`, cashier `403`, waiter create `403`, cross-tenant `404`, and **concurrent 2-thread reservation race returning exactly `[201, 409]`**.

---

## 10. Capability Classification

| Capability | Status |
|---|---|
| O.2A Section rename, summaries, custom section creation | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.2B Table CRUD, duplicate rejection, capacity & out-of-service guards | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.2C Live `partySize`, `remainingSeats`, update endpoint, unrecorded display | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.2D Waiter assignment, workload counts, safe unassignment | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.2E Staff reservation APIs & `/owner/reservations` UI | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.2F Backend availability & GiST concurrent overlap protection | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.2G Shared STOMP `ReservationChanged` event routing | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.2H Responsive desktop/tablet/mobile browser screenshots | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| Partner reservations (existing V18–V21) | `TESTED` (32/32 `PartnerReservationsIT` pass) |
| CRM.1 & F.1A regressions | `TESTED` (all existing backend/frontend tests pass) |
| OpenAPI schema regeneration (`npm run generate:api`) | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| Hard browser reload across plain HTTP `localhost` with `Secure` refresh cookie | `NOT VERIFIED` (refresh cookie is intentionally `Secure; SameSite=Strict`; requires HTTPS termination in local/prod browser session) |

---

## 11. Final Acceptance Verification (2026-12-21)

### 11.1 OpenAPI Synchronization
- Authenticated as disposable `OWNER` against the live backend (`:18080`) and fetched `/v3/api-docs`.
- Updated `backend/api/openapi.json` (**144 paths**, **128 schemas**; **0 removed paths**, **24 added paths** covering O.2 Floor/Table/Reservation APIs and CRM.1 endpoints).
- Regenerated `frontend/src/api/schema.d.ts` via `npm --prefix frontend run generate:api` (`node scripts/generate-api.mjs`).
- Confirmed generated O.2 contracts are present: `ReservationView`, `ReservationSummary`, `ReservationAvailableTable`, `ReservationCreateRequest`, `ReservationUpdateRequest`, `SessionPartySize`, `TableSectionRename`, `TableSectionSummary`, `WaiterWorkload`.
- **Compatibility fix:** Springdoc omits `required` on Java record properties unless annotated, so `DashboardSummary` fields became optional in the regenerated schema. Updated `frontend/src/pages/owner/Dashboard.tsx` with safe nullish-coalescing guards (`?? []`, `?? 0`, `?? ""`) without weakening backend OpenAPI contracts. `tsc -p frontend/tsconfig.json --noEmit` exited `0`.

### 11.2 Disposable Live Environment
- Isolated ephemeral containers: `o2-disposable-pg` (`postgres:16`, `127.0.0.1:55432`) and `o2-disposable-redis` (`redis:7`, `127.0.0.1:56379`).
- Flyway verified through **`V35__floor_and_reservations.sql`** (`success = t`).
- Synthetic restaurant seeded: **Meridian Bistro** (`Asia/Kolkata`), 9 dining tables across 3 real sections (`Main Hall`, `Patio`, `Private Dining`), 5 synthetic staff accounts, 2 active sessions (T1 `party_size = 3`, T2 `party_size = NULL`), 7 reservations spanning `HELD`, `CONFIRMED`, `COMPLETED`, `CANCELLED`.
- Backend (`:18080`, `/actuator/health` -> `200 UP`) and Vite frontend (`:15173`) connected solely to the disposable DB/Redis.
- Both disposable containers were removed after verification; existing project containers (`infinitycorp-postgres-1`, `infinitycorp-redis-1`, `infinitycorp-rustfs-1`) and volumes (`infinitycorp_pgdata`, `infinitycorp_rustfsdata`) remained untouched.

### 11.3 Live Browser Walkthrough & Visual Defects Fixed
- **Browser:** Playwright Chromium `159.0.8154.6` (headless)
- **Viewports verified:** Desktop `1440×900`, Tablet `768×1024`, Mobile `390×844`
- **Defects discovered via live screenshots and fixed:**
  1. **Floor blueprint overlap (`frontend/src/pages/owner/Floor.tsx`):** Wide 8-seat/10-seat tables (`T08`, `T09`) inside `Private Dining` overlapped and extended past the card border under the rigid `grid-cols-4` layout. Switched to `flex flex-wrap items-center justify-center gap-x-3 gap-y-3 py-1` and re-captured verified screenshots.
  2. **Mobile Reservations table clipping (`frontend/src/pages/owner/Reservations.tsx`):** At `390×844`, table columns clipped horizontally inside `overflow-x-auto`. Added a dedicated stacked card list (`md:hidden`) while preserving the full 6-column table on tablet/desktop (`hidden md:block`) and re-captured verified screenshots.
- **Desktop (`1440×900`) results:** Zero horizontal overflow (`scrollWidth = 1440`); `Main Hall`, `Patio`, `Private Dining` sections loaded; Table 1 showed `3/4`; Table 2 showed explicit `"Guest count not recorded · 6 seats total"` and `?/6` (no fake zero); Reservations KPI cards, `Today` / `Tomorrow` / `Next 7 days` filters, and detail panel (`Vikram Sen`) all verified.
- **Tablet (`768×1024`) results:** Zero horizontal overflow on `/owner/floor` (`768/768`) and `/owner/reservations` (`768/768`).
- **Mobile (`390×844`) results:** Zero horizontal overflow on `/owner/floor` (`390/390`) and `/owner/reservations` (`390/390`); stacked reservation cards readable with clean spacing.
- **Page errors:** `0`.

### 11.4 Live API Guard, Concurrency & Realtime Results
- `POST /api/admin/tables` duplicate number -> `409 Conflict`
- `PUT /api/admin/tables/{t1}` capacity below seated party size (`3`) -> `409 Conflict`
- `PATCH /api/admin/tables/{t1}/out-of-service` on occupied table -> `409 Conflict`
- `POST /api/reservations/{id}/no-show` before grace window ends -> `409 Conflict`
- `DELETE /api/admin/tables/{t1}/waiter` -> `200 OK`, `waiterId = null`, active `OCCUPIED` session and `partySize = 3` preserved
- **Live concurrent booking race** (two simultaneous `POST /api/reservations` targeting T6 overlapping window) -> **`[201, 409]`** (exact GiST `reservation_active_overlap` protection)
- **Realtime:** Single shared `LiveProvider` STOMP WebSocket (`ws://localhost:15173/ws`, `wsCount = 1` across `/owner/dashboard` -> `/owner/floor` -> `/owner/reservations`); API-created reservation (`Realtime Smoke Guest`) appeared live on `/owner/reservations` without manual reload (`seenWithoutReload = true`).

### 11.5 Genuine Screenshot Evidence (`docs/floor-management/evidence/`)
- `docs/floor-management/evidence/O2_FLOOR_DESKTOP.png`
- `docs/floor-management/evidence/O2_FLOOR_TABLET.png`
- `docs/floor-management/evidence/O2_FLOOR_MOBILE.png`
- `docs/floor-management/evidence/O2_RESERVATIONS_DESKTOP.png`
- `docs/floor-management/evidence/O2_RESERVATIONS_TABLET.png`
- `docs/floor-management/evidence/O2_RESERVATIONS_MOBILE.png`
- `docs/floor-management/evidence/O2_RESERVATION_DETAIL.png`
- `docs/floor-management/evidence/O2_TABLE_DETAIL_PARTY_SIZE.png`

### 11.6 Final Regression Results
| Command | Result | Exact Counts |
|---|---|---|
| `mvn.cmd -B -f backend/pom.xml verify` | **PASS** (`BUILD SUCCESS`) | **144 total**: 14 Surefire + 130 Failsafe; 0 failures, 0 errors, 0 skipped |
| `npm --prefix frontend test -- --run` | **PASS** | **25/25 files, 151/151 tests passed** |
| `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | Built cleanly in 31.68 s (`Reservations-Bdci4c4e.js` 6.21 kB gzipped, `Floor-DVp2a8JO.js` 8.67 kB gzipped) |

### 11.7 Final Git State & Limitations
- **Branch:** `codex/frontend-integration`
- **HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (no commits, pushes, merges, or deployments)
- **Files modified in this final acceptance pass:** `backend/api/openapi.json`, `frontend/src/api/schema.d.ts`, `frontend/src/pages/owner/Dashboard.tsx`, `frontend/src/pages/owner/Floor.tsx`, `frontend/src/pages/owner/Reservations.tsx`, `docs/floor-management/O2_IMPLEMENTATION_REPORT.md`, `docs/floor-management/evidence/*.png`
- **Remaining non-critical limitation:** Full-page browser reload on plain HTTP `http://localhost:15173` redirects to `/login` because the backend intentionally marks the refresh cookie `Secure; SameSite=Strict`. Authoritative persistence on reload was verified via API and backend tests; HTTPS local proxy testing is deferred outside O.2 scope.

---

## 12. Acceptance Decision

**PASS** — Both remaining acceptance conditions are completed, live desktop/tablet/mobile browser workflows and all 8 genuine screenshots are verified, frontend OpenAPI types (`frontend/src/api/schema.d.ts`) are synchronized with the running V35 backend, visual defects found during inspection were fixed and re-verified, concurrency (`[201, 409]`) and realtime STOMP updates (`wsCount = 1`) passed live, and all regression suites are green (**144/144** backend, **151/151** frontend, `tsc -b && vite build` clean) with no critical or high-severity defects remaining.

**Stopped after O.2 final acceptance. O.3, CRM.2, and QR Phase F.1B have not been started.**
