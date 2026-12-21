# InfinityCorp O.3 — Kitchen Management System & Dedicated Kitchen Staff Role Report

**Date:** 2026-12-21  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged; no commits, pushes, merges, or deployments)  
**Scope:** O.3A–O.3I (Dedicated `KITCHEN` role, staff invitation/onboarding, routing, data-minimized Kitchen queue, item-level workflow & timestamps, real-time STOMP scoping, responsive KDS, security verification, OpenAPI v36 sync)  
**Out-of-Scope Preserved:** O.1, O.2, CRM.1, F.1A QR ordering, historical Flyway migrations `V1–V35` untouched. O.4, CRM.2, and QR Phase F.1B **not started**.

---

## 1. Initial Git State

- **Branch:** `codex/frontend-integration`
- **HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`
- **Pre-existing dirty worktree:** Preserved untouched (O.1, O.2, CRM.1, F.1A changes and evidence).

---

## 2. Existing Kitchen Capabilities Reused & Gaps Found

- Existing `/api/kitchen/orders` and `PATCH /api/kitchen/items/{id}/status` were locked to `OWNER`/`MANAGER` only — no `KITCHEN` role existed in PostgreSQL, `Role.java`, `SecurityConfig.java`, `SocketAuth.java`, or frontend routing.
- Existing `KitchenService.queue` returned `OrderDtos.Order` **including prices and tax rates** (`unitPricePaise`, `taxRateBp`), and the old 11-line `KitchenLive.tsx` rendered rupee totals and linked back to `/owner/dashboard`.
- `order_item` lacked persisted preparation lifecycle timestamps (`accepted_at`, `preparing_at`, `ready_at`, `served_at`).

---

## 3. Role Architecture & Permission Matrix

Added first-class `KITCHEN` role across:
- PostgreSQL `app_user_role_check` constraint (`V36`)
- `com.infinitycorp.resto.common.Role`
- `SecurityConfig`
- `PasswordLinks.inviteStaff`
- `SocketAuth`
- `KitchenService` / `KitchenController`
- Frontend `StaffRole`, `Login.tsx`, `LiveSession.tsx` (`StaffGate` & `LiveProvider`), `realtime.tsx`, `App.tsx`, `StaffWorkspaces.tsx`, `Team.tsx`

| Capability | Owner | Manager | Kitchen | Waiter | Cashier |
|---|---|---|---|---|---|
| Kitchen order queue (`/api/kitchen/orders`, `/metrics`) | Yes | Yes | Yes | No (`403`) | No (`403`) |
| Accept / Start prep / Mark ready | Yes | Yes | Yes | No (`403`) | No (`403`) |
| Mark item `SERVED` | Yes | Yes | No (`403`) | Existing flow | No |
| Cancel `PLACED`/`ACCEPTED` item (with reason) | Yes | Yes | Yes | Existing flow | No |
| Cancel `PREPARING` item | Yes | Yes | No (`403`) | No | No |
| Invite `KITCHEN` staff | Yes | Yes | No | No | No |
| Invite `MANAGER`/`CASHIER` | Yes | No (`403`) | No | No | No |
| `/api/bills`, `/api/orders`, `/api/tables`, `/api/reservations` | Yes | Yes | No (`403`) | Existing | Existing |
| `/api/admin/**`, CRM, dashboard, settings, staff | Yes | Existing | No (`403`) | No | No |
| WebSocket `/topic/restaurant.{rid}.orders` | Yes | Yes | Yes | Yes | Yes |
| WebSocket `.tables`, `.menu`, `.reservations`, `.admin`, `.alerts` | Yes | Yes | **No** | Existing | Existing |

---

## 4. Database Migration (`V36__kitchen_role_and_timestamps.sql`)

**File:** `backend/src/main/resources/db/migration/V36__kitchen_role_and_timestamps.sql`  
Historical migrations `V1–V35` were **never modified**.

- Safely drops existing `app_user` role check constraint and recreates `app_user_role_check` allowing `('OWNER', 'MANAGER', 'CASHIER', 'WAITER', 'KITCHEN')` without altering any existing user rows.
- Adds nullable preparation timestamps on `order_item`: `accepted_at`, `preparing_at`, `ready_at`, `served_at` (all `NULL` for historical rows; never fabricated).
- Adds index `ix_order_item_rest_status` on `order_item (restaurant_id, status)`.
- Verified fresh migration from `V1` through `V36` on both Testcontainers and the packaged JAR (`Successfully applied 37 migrations to schema "public", now at version v36`).

---

## 5. Backend API & Data Minimization

| Method | Path | Permitted Roles | Purpose |
|---|---|---|---|
| `GET` | `/api/kitchen/orders?includeCompleted=false` | `OWNER`, `MANAGER`, `KITCHEN` | Returns data-minimized `KitchenOrder[]` (zero `unitPricePaise`, `taxRateBp`, `subtotalPaise`, `totalPaise`, or customer/CRM/billing fields). Includes item-level `acceptedAt`, `preparingAt`, `readyAt`, `servedAt` and aggregate `totalItems`/`readyItems`/`pendingItems`. |
| `GET` | `/api/kitchen/metrics` | `OWNER`, `MANAGER`, `KITCHEN` | Live `KitchenMetrics`: `queuedOrders`, `acceptedOrders`, `preparingOrders`, `readyOrders`, `totalActiveOrders`, `completedToday`, genuine `averagePrepSeconds` (from non-null `preparing_at` -> `ready_at`), and `longestWaitSeconds`. |
| `PATCH` | `/api/kitchen/items/{id}/status` | `OWNER`, `MANAGER`, `KITCHEN` | Enforces exact legal transition (`PLACED` -> `ACCEPTED` -> `PREPARING` -> `READY` -> `SERVED`); denies `READY -> SERVED` for `KITCHEN` (`403`); rejects invalid jumps (`409 BAD_TRANSITION`); locks `table_session` and `order_item` `FOR UPDATE`; persists timestamps; refreshes order aggregate; audits & publishes `OrderChanged`. |
| `PATCH` | `/api/kitchen/items/{id}/cancel` | `OWNER`, `MANAGER`, `KITCHEN` | Requires non-blank reason; restricts `KITCHEN` to `PLACED`/`ACCEPTED` (`403` once `PREPARING`); guards open bill; refreshes order aggregate & bill; audits & publishes `OrderChanged`. |

`OrderService.transition(...)` also populates `accepted_at`/`preparing_at`/`ready_at`/`served_at` so timings stay consistent across Owner/Waiter and Kitchen paths.

---

## 6. Authentication, Onboarding & Realtime

- **Staff invitation:** `PasswordLinks.inviteStaff` allows `OWNER` to invite `MANAGER`, `CASHIER`, or `KITCHEN` and `MANAGER` to invite `KITCHEN` only (zero privilege escalation). `StaffWorkspaces.tsx` invite form updated accordingly.
- **Role-based landing:** `Login.tsx` routes `KITCHEN` straight to `/kitchen/orders`. `StaffGate` supports `kitchen` prop (`OWNER`, `MANAGER`, `KITCHEN`) and redirects `KITCHEN` away from admin routes back to `/kitchen/orders`.
- **Single shared WebSocket:** `realtime.tsx` subscribes `KITCHEN` **only** to `/topic/restaurant.{rid}.orders` (enforced server-side by `SocketAuth`). `LiveProvider` dispatches `infinitycorp:kitchen-refresh` for `KITCHEN` instead of polling forbidden `/api/bills` or `/api/tables`.
- **Suspension:** `StaffService.suspend` increments `token_version` and revokes refresh tokens; suspended `KITCHEN` JWTs immediately receive `401 Unauthorized`.

---

## 7. Frontend KDS (`frontend/src/features/phase2/KitchenLive.tsx`)

- Header shows restaurant name, `Kitchen display`, logged-in identity, live connection badge, `Refresh`, and `Sign out` (with `Overview` link shown **only** to `OWNER`/`MANAGER`).
- 6 KPI cards from `/api/kitchen/metrics` (`New`, `Accepted`, `Preparing`, `Ready`, `Avg prep time` displaying `"Unavailable"` when no persisted prep timestamps exist, `Longest wait`).
- Filter tabs (`All active`, `New`, `Accepted`, `Preparing`, `Ready`, `Completed`) + search by table/dish/ticket.
- FIFO order cards with multi-item progress (`1/2 ready`), special preparation/allergy notes, `Long wait` urgency highlight (`>= 15m`), persisted `Started` / prep elapsed timing, per-item transition buttons with duplicate-click protection, and reason-required cancellation modal.
- Zero prices (`₹`), zero billing/CRM/customer data rendered.

---

## 8. Files Added / Modified in O.3

### Backend
- `backend/src/main/resources/db/migration/V36__kitchen_role_and_timestamps.sql` (new)
- `backend/src/main/java/com/infinitycorp/resto/common/Role.java`
- `backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java`
- `backend/src/main/java/com/infinitycorp/resto/realtime/SocketAuth.java`
- `backend/src/main/java/com/infinitycorp/resto/auth/service/PasswordLinks.java`
- `backend/src/main/java/com/infinitycorp/resto/orders/service/KitchenService.java`
- `backend/src/main/java/com/infinitycorp/resto/orders/api/KitchenController.java`
- `backend/src/main/java/com/infinitycorp/resto/orders/service/OrderService.java`
- `backend/src/test/java/com/infinitycorp/resto/KitchenRoleAndWorkflowIT.java` (new)
- `backend/api/openapi.json` (synced v36: **146 paths**, **131 schemas**)

### Frontend & Docs
- `frontend/src/types/index.ts`
- `frontend/src/pages/auth/Login.tsx`
- `frontend/src/components/common/LiveSession.tsx`
- `frontend/src/features/phase2/realtime.tsx`
- `frontend/src/features/phase2/StaffWorkspaces.tsx`
- `frontend/src/pages/owner/Team.tsx`
- `frontend/src/App.tsx`
- `frontend/src/features/kitchen/api.ts` (new)
- `frontend/src/features/phase2/KitchenLive.tsx`
- `frontend/src/features/kitchen/kitchen.test.tsx` (new)
- `frontend/src/api/schema.d.ts` (regenerated v36)
- `docs/kitchen/O3_IMPLEMENTATION_REPORT.md` (new)
- `docs/kitchen/evidence/*.png` (new)

---

## 9. Verification Results

| Command | Result | Exact Counts |
|---|---|---|
| `mvn.cmd -B -f backend/pom.xml verify` | **PASS** (`BUILD SUCCESS`) | **145 total**: 14 Surefire + 131 Failsafe (incl. `KitchenRoleAndWorkflowIT`); 0 failures, 0 errors, 0 skipped |
| `npm --prefix frontend test -- --run` | **PASS** | **26/26 files, 155/155 tests passed** (incl. 4 new `kitchen.test.tsx`) |
| `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | Built cleanly in 25.85 s (`KitchenLive-BYA7uvz1.js` 5.00 kB gzipped) |
| `npx --prefix frontend tsc -p frontend/tsconfig.json --noEmit` (after v36 `generate:api`) | **PASS** | Exit code `0` |

### OpenAPI v36 Synchronization
- `backend/api/openapi.json`: **146 paths**, **131 schemas** (includes `/api/kitchen/metrics`, `/api/kitchen/items/{id}/cancel`, `KitchenOrder`, `KitchenItem`, `KitchenMetrics`).
- `frontend/src/api/schema.d.ts` regenerated via `npm run generate:api`.

### Disposable Live Browser Walkthrough (Chromium `159.0.8154.6`)
- Isolated ephemeral PostgreSQL 16 + Redis 7 running packaged JAR migrated to `V36`; synthetic **Meridian Bistro** data seeded; disposable containers removed afterward.
- **14/14 checks passed (`0` page errors):**
  - `KITCHEN` login redirected straight to `/kitchen/orders`.
  - Real orders loaded; allergy note visible; multi-item progress (`1/2 ready`) accurate; **zero `₹`/prices** and **zero owner nav** rendered.
  - `Accept` button transitioned T01 `PLACED -> ACCEPTED` persistently.
  - **Realtime:** OWNER placed a new order (`T01 Batch 2`) via API while Kitchen remained open — appeared live without reload with **`wsCount = 1`**!
  - `Completed` tab displayed served `T04` order.
  - Zero horizontal overflow at **Desktop (`1440×900`)**, **Tablet (`768×1024`)**, and **Mobile (`390×844`)**.

### Screenshot Evidence (`docs/kitchen/evidence/`)
- `docs/kitchen/evidence/O3_KITCHEN_DESKTOP.png`
- `docs/kitchen/evidence/O3_KITCHEN_REALTIME_ORDER.png`
- `docs/kitchen/evidence/O3_KITCHEN_TABLET.png`
- `docs/kitchen/evidence/O3_KITCHEN_MOBILE.png`

---

## 10. Capability Classification

| Capability | Status |
|---|---|
| O.3A Dedicated `KITCHEN` role & least-privilege RBAC | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.3B Kitchen staff invitation & lifecycle (invite/suspend) | `IMPLEMENTED` & `TESTED` |
| O.3C `/kitchen/orders` routing & post-login redirect | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.3D Data-minimized Kitchen order queue & filters | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.3E Item-level workflow, multi-item aggregation, cancellation rules | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.3F Persisted preparation timestamps & Kitchen metrics | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.3G Shared STOMP single-WebSocket realtime (`.orders` only) | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| O.3H Responsive KDS UI (`1440×900`, `768×1024`, `390×844`) | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| OpenAPI v36 regeneration | `IMPLEMENTED`, `TESTED` & `LIVE-VERIFIED` |
| Live SMTP email delivery for Kitchen invite link | `DEFERRED` (uses existing configured SMTP channel; tested via API contract) |

---

## 11. Known Limitations

- SMTP invitation email delivery requires runtime SMTP credentials (not enabled in disposable test container).
- Full-page reload across plain HTTP `http://localhost:15173` redirects to `/login` due to the intentional `Secure; SameSite=Strict` refresh cookie (same non-critical note as O.2).

---

## 12. Acceptance Decision

**PASS** — Dedicated `KITCHEN` role is live across PostgreSQL (`V36`), Spring Security, `SocketAuth`, staff invitations, frontend routing, and the rebuilt data-minimized responsive KDS. All backend tests (**145/145**), frontend tests (**155/155**), production build, OpenAPI v36 sync (`tsc --noEmit` exit `0`), and **14/14** live desktop/tablet/mobile browser walkthrough checks passed with zero critical or high-severity defects.

**Stopped after O.3 completion. O.4, CRM.2, and QR Phase F.1B have not been started.**
