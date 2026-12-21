# InfinityCorp CRM.1 — Independent QA, Verification & Remediation Report

**Date:** 2026-12-21  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`  
**Verification Mode:** Parallel independent swarm audit (`db-identity`, `backend-qa`, `frontend-qa`) followed by targeted remediation and real Testcontainers PostgreSQL 16 + Redis 7, Maven, Vitest, TypeScript, and Vite production build verification.

> **Restrictions honored:** No commits, pushes, merges, or deployments. No `git reset`, `git clean`, or Docker volume deletion. Migrations `V1–V33` untouched. Completed F.1A QR ordering preserved. QR Phase F.1B and unrelated operational integration were **not** started.

---

## 1. Repository State (Before & After)

- **Branch / HEAD:** `codex/frontend-integration` @ `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged).
- **Pre-existing dirty/untracked state:** Preserved in full (prior frontend migration, F.1A QR ordering, table games, CRM.1 untracked files).
- **Files added during remediation:**
  - `backend/src/main/resources/db/migration/V34__decouple_customer_profile.sql`
  - `backend/src/main/java/com/infinitycorp/resto/crm/CrmGuestConsentController.java`
  - `docs/crm/CRM_QA_AND_VERIFICATION_REPORT.md` (this report)
- **Files modified during remediation:**
  - Backend:
    - `backend/src/main/java/com/infinitycorp/resto/crm/CrmDtos.java`
    - `backend/src/main/java/com/infinitycorp/resto/crm/CrmCustomerService.java`
    - `backend/src/main/java/com/infinitycorp/resto/crm/CrmAnalyticsService.java`
    - `backend/src/main/java/com/infinitycorp/resto/crm/CrmController.java`
    - `backend/src/test/java/com/infinitycorp/resto/CrmMathTest.java`
    - `backend/src/test/java/com/infinitycorp/resto/CrmIT.java`
  - Frontend (strictly inside `frontend/src/features/crm/**`):
    - `frontend/src/features/crm/types.ts`
    - `frontend/src/features/crm/format.ts`
    - `frontend/src/features/crm/api.ts`
    - `frontend/src/features/crm/components/CrmUi.tsx`
    - `frontend/src/features/crm/components/DirectoryTab.tsx`
    - `frontend/src/features/crm/components/ConsentsTab.tsx`
    - `frontend/src/features/crm/components/LoyaltyTab.tsx`
    - `frontend/src/features/crm/components/SegmentsTab.tsx`
    - `frontend/src/features/crm/CustomerDetailPage.tsx`
    - `frontend/src/features/crm/__tests__/crmApiAndFormat.test.ts`
    - `frontend/src/features/crm/__tests__/crmComponents.test.tsx`

---

## 2. Database & Migration Verification (`V33` + `V34`)

### Key Findings from V33 Audit
1. **Identity coupling (fixed in V34):** `V33__crm_foundation.sql` made `customer_profile` 1:1 with `loyalty_account` (`PRIMARY KEY (restaurant_id, loyalty_account_id)`), and `customer_marketing_consent` / `customer_consent_event` keyed directly on `loyalty_account_id`.
2. **Decision 2 schema gap (fixed in V34):** No columns or DB constraints existed for `purpose`, `evidence_ref`, `evidence_description`, `initiation_mode`, `captured_by`, or `captured_at`, nor any CHECK rejecting `OPTED_IN` with `ADMIN_MANUAL`.
3. **Immutable audit log & least-privilege grants (verified sound):**
   - `customer_consent_event` enforces `BEFORE UPDATE OR DELETE` and `BEFORE TRUNCATE` triggers (`loyalty_ledger_immutable()`).
   - `resto_runtime` holds `SELECT, INSERT, UPDATE` on `customer_profile` and `customer_marketing_consent`, and `SELECT, INSERT` only on `customer_consent_event` (no `DELETE`/`TRUNCATE`).
4. **Indexes added in V34:**
   - `ix_customer_profile_updated`, `ix_customer_profile_email`, `ix_consent_event_customer`
   - `ix_bill_rest_status_paid`, `ix_payment_rest_bill_status`, `ix_payment_refund_rest_payment_status`
   - `ix_lbe_rest_account_created`, `ix_lbr_rest_account_created`

### Real PostgreSQL Bug Caught & Fixed During Verification
On the first Flyway + Testcontainers PostgreSQL 16 run of `V34__decouple_customer_profile.sql`, PostgreSQL rejected the migration with:
```
PSQLException: ERROR: column "loyalty_account_id" is in a primary key
```
Both `customer_profile` and `customer_marketing_consent` ran `ALTER COLUMN loyalty_account_id DROP NOT NULL` before dropping the old primary key constraint. Moving `DROP CONSTRAINT customer_profile_pkey` and `DROP CONSTRAINT customer_marketing_consent_pkey` ahead of `DROP NOT NULL` resolved the failure cleanly.

### Migration Evidence
- **Fresh DB + full history (`V1–V34`):** **PASSED** via Testcontainers PostgreSQL 16 (`CrmIT` and `LoyaltyIdentityIT`).
- **Backfill safety:** Existing `customer_profile` UUIDs preserved (`id = loyalty_account_id`), missing `customer_profile` rows backfilled from `loyalty_account`, `customer_consent_event.customer_id` populated atomically with `consent_event_no_mutation` disabled and immediately re-enabled inside the migration transaction.
- **Legacy `OPTED_IN` safety:** Decision 2 CHECK constraints added with `NOT VALID` so all future invalid writes are blocked without breaking any pre-existing historical rows or fabricating evidence.

---

## 3. Customer Identity & Marketing Consent Security

### Decision 1 — Decoupled Customer Identity
- `customer_profile` now has its own UUID primary key (`id`), tenant-scoped uniqueness `(restaurant_id, id)` and `(restaurant_id, normalized_phone)` (with E.164 check `^\+[1-9][0-9]{7,14}$`), `phone_verified` (default `false`), `phone_verified_at`, `phone_verification_method`, and optional nullable `loyalty_account_id` (unique per restaurant when non-null).
- `POST /api/admin/crm/customers` normalizes phone via `OnboardingService.normalize` and **no longer calls `LoyaltyAccounts.identify(...)`**. Newly created CRM customers start with `loyaltyAccountId = null`, `loyaltyEnrolled = false`, `phoneVerified = false`.
- Explicit linking/enrolment is available via `POST /api/admin/crm/customers/{id}/loyalty/enrol` (idempotent when already linked to the same account, HTTP `409` on conflicting link, tenant-scoped).
- Frontend (`DirectoryTab.tsx`, `CustomerDetailPage.tsx`) shows `PhoneVerificationBadge` and `LoyaltyEnrolmentBadge`, provides an explicit **Enrol in Loyalty** button, only loads loyalty transactions when enrolled, and isolates loyalty fetch errors so the 360° profile still renders.
- Existing `loyalty_account` rows, balances, and ledger history are preserved (`LoyaltyIdentityIT`: 10/10 passed).

### Decision 2 — Evidence-Backed Marketing Consent
- **Blocked `ADMIN_MANUAL` opt-ins:** Backend (`CrmCustomerService.updateConsent`) and DB (`V34` CHECK constraint) reject `OPTED_IN` when `source` is blank or `ADMIN_MANUAL` (HTTP `400`).
- **Required opt-in evidence:** `OPTED_IN` via admin requires non-blank `source`, `purpose`, `capturedAt`, and at least one of `evidenceRef` / `evidenceDescription`. Records `initiation_mode = STAFF_CAPTURED`, `captured_by = u.userId()`, and `captured_at` on both `customer_marketing_consent` and immutable `customer_consent_event`.
- **Immediate withdrawal:** `OPTED_OUT` succeeds immediately without requiring evidence (defaults source to `ADMIN_WITHDRAWAL`), sets `revoked_at`, and appends an immutable audit event.
- **`UNSET` cleanup:** Transitioning to `UNSET` now clears stale `consented_at`. Absent/unknown consent is never treated as granted.
- **Customer-initiated workflow:** Added `CrmGuestConsentController` (`POST /api/session/crm/consents/{channel}`) reusing existing authenticated guest-session + device-cookie + `Origin` verification (`initiation_mode = CUSTOMER_INITIATED`, `captured_by = null`).
- **Frontend UI:** Removed one-click / hardcoded `ADMIN_MANUAL` `OPTED_IN` toggles from both `CustomerDetailPage.tsx` and `ConsentsTab.tsx`. Added `ConsentOptInModal` (excludes `ADMIN_MANUAL`, requires source, purpose, evidence ref or description, and capture timestamp; renders server errors inside the modal). Displays source, purpose, evidence, initiation mode, captured timestamp, and actor.

---

## 4. Analytics & Financial Formulas Verified

All monetary calculations use `BIGINT` paise and `BigInteger`/`BigDecimal` (`HALF_UP`); no floating-point arithmetic is used.

| Metric | Formula |
|---|---|
| `totalIdentifiableCustomers` | `COUNT(customer_profile)` for tenant |
| `newCustomers` | `COUNT(customer_profile WHERE created_at IN [from 00:00 tz, to+1 00:00 tz))` |
| `returningCustomers` | Distinct attributed accounts with net-positive paid bill in range AND first net-positive `paid_at < rangeStart` |
| `newCustomersFromVisits` | Distinct attributed accounts whose first net-positive `paid_at` falls in `[rangeStart, rangeEnd)` (exposed on `CrmOverview`) |
| `repeatCustomerRateBp` | `ratioBp(returningCustomers, returningCustomers + newCustomersFromVisits)` (0–10000, `HALF_UP`) |
| `totalRestaurantRevenuePaise` | `SUM(GREATEST(0, bill_payments - bill_refunds))` for `bill.status='PAID' AND paid_at IN [rangeStart, rangeEnd)` |
| `attributedCustomerRevenuePaise` | Same sum where `COALESCE(lbe.account_id, lbr.account_id, sln.account_id) IS NOT NULL` |
| `anonymousRevenuePaise` | `MAX(0, totalRestaurantRevenuePaise - attributedCustomerRevenuePaise)` |
| `attributedBillCount` | `COUNT(paid_bills WHERE account_id IS NOT NULL AND net_paise > 0)` in range (100%-refunded bills excluded) |
| `averageOrderValuePaise` | `averagePaise(attributedCustomerRevenuePaise, attributedBillCount)` (`HALF_UP` integer paise) |
| `averageVisitsPerCustomer` | `ratioDecimal(attributedBillCount, returningCustomers + newCustomersFromVisits)` (2dp `HALF_UP`) |
| `activeLoyaltyAccounts` | `COUNT(customers WHERE pointsBalance > 0)` |
| `loyaltyPointsIssued` | `SUM(points_delta)` for `transaction_type='EARN' AND points_delta > 0` in range |
| `loyaltyPointsRedeemed` | `SUM(-points_delta)` for `transaction_type='REDEMPTION' AND points_delta < 0` in range |
| `inactiveCustomers` | `COUNT(customers)` where `lastVisitAt IS NULL` OR `daysSince(lastVisitAt, now, tz) > inactiveDays` |
| `retentionRateBp` | `priorCohort > 0 ? ratioBp(retainedCohort, priorCohort) : null` |
| `topCustomers` | Top 10 by `totalSpendPaise DESC, visits DESC, id ASC` |

**Fixes applied:**
- Fixed `vipSpendPaise` type inconsistency (`Integer` → `Long`) in `CrmController.java` (`/customers`) and `CrmCustomerService.java`.
- Excluded 100%-refunded `PAID` bills (`net_paise == 0`) from visit counts, `attributedBillCount`, `returningCustomers`, `newCustomersFromVisits`, and `averageOrderValuePaise`.
- Split payments, failed/pending/unallocated payments, failed/pending refunds, and `VOID`/`WRITTEN_OFF`/`OPEN` bills verified excluded/pre-aggregated without fan-out.

---

## 5. Automated Verification Results

| Suite / Command | Result | Totals |
|---|---|---|
| `mvn -f backend/pom.xml "-Dtest=CrmMathTest,CrmIT" test` | **PASS** | `8` run, `0` failures, `0` errors, `0` skipped (`CrmIT`: 1, `CrmMathTest`: 7) |
| `mvn -f backend/pom.xml "-Dtest=LoyaltyIdentityIT" test` | **PASS** | `10` run, `0` failures, `0` errors, `0` skipped |
| `mvn -f backend/pom.xml test` (all unit tests) | **PASS** | `14` run, `0` failures, `0` errors, `0` skipped |
| `npm --prefix frontend test -- --run` (full Vitest suite) | **PASS** | `19/19` test files, `132/132` tests passed (includes `18` CRM tests) |
| `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | Exit `0`, built in `10.89s` |

---

## 6. Browser Verification Status

- **Playwright / `@playwright/test`:** **Not installed** in `frontend/node_modules`, Python, or global Node resolution.
- A cached Chromium binary exists at `C:\Users\sapta\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe`, so automated browser verification can be run once Playwright is installed.
- **No screenshots were captured or fabricated.** Interactive browser checks for Overview, Directory, Customer 360, Loyalty, and Consents remain **NOT LIVE-VERIFIED**.

---

## 7. Status Matrix

| Area | Status | Notes |
|---|---|---|
| V34 decoupled identity & optional loyalty FK | **TESTED** | Verified via Flyway V1–V34 on Testcontainers PostgreSQL 16 (`CrmIT`, `LoyaltyIdentityIT`). |
| Decision 2 evidence-backed marketing consent (DB + backend + guest endpoint + UI) | **TESTED** | Verified via `CrmIT` (rejection of `ADMIN_MANUAL`, missing fields, valid opt-in, immediate opt-out, immutability) and Vitest component tests. |
| `vipSpendPaise` `Long` consistency & 100%-refunded bill exclusion | **TESTED** | Covered in `CrmMathTest` and `CrmIT`. |
| CRM API RBAC (401 unauth, 403 waiter/cashier, 404 cross-tenant) | **TESTED** | Covered in `CrmIT`. |
| Frontend CRM unit/component tests, TypeScript check & production build | **TESTED** | `132/132` Vitest tests, `tsc -b && vite build` exit `0`. |
| Live desktop/mobile browser walkthrough & screenshots | **NOT LIVE-VERIFIED** | Playwright not installed in workspace. |
| SQL pushdown pagination / search for large tenants | **DEFERRED** | Current in-memory filtering works for small/medium datasets. |
| `VALIDATE CONSTRAINT` on V34 `OPTED_IN` CHECK constraints | **DEFERRED** | Run after operator review of any pre-existing legacy `ADMIN_MANUAL` rows in deployed DBs. |
| `ADJUSTMENT`/`REVERSAL` inclusion in `loyaltyPointsIssued`/`Redeemed` | **DEFERRED** | Current totals count `EARN` and `REDEMPTION` only. |

---

## 8. Remaining Issues & Acceptance Verdict

**CRM.1 Verdict:** **Ready for acceptance at the code, migration, API, and automated test level**, pending a live browser walkthrough (with Playwright or manual QA against a local running stack) to close out the `NOT LIVE-VERIFIED` UI workflows and capture screenshots.

**Follow-up items (non-blocking for CRM.1):**
1. Install Playwright (or run manual QA) to live-verify desktop & mobile UI workflows and capture the 5 screenshots.
2. Run remaining non-CRM backend `*IT.java` suites if full-system CI regression beyond `CrmIT` + `LoyaltyIdentityIT` is required.
3. Operator review of any historical `ADMIN_MANUAL` `OPTED_IN` rows in existing environments before running `VALIDATE CONSTRAINT`.
4. Add SQL pushdown pagination/search before large-tenant production scale.
5. Keep QR Phase F.1B and unrelated operational integration paused until explicitly authorized.
