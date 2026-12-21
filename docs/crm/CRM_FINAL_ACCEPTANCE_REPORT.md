# InfinityCorp — CRM.1 Final Acceptance Report

**Date:** 2026-12-21  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged)

---

## 1. Initial Repository State

- Branch: `codex/frontend-integration`
- HEAD: `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`
- Prior report reviewed: `docs/crm/CRM_QA_AND_VERIFICATION_REPORT.md`
- All pre-existing modified/untracked files, F.1A QR ordering, and migrations `V1–V34` were preserved.
- No commits, pushes, merges, deployments, `git reset --hard`, `git clean`, or Docker volume deletions were performed. QR Phase F.1B was **not** started.

---

## 2. Files Changed in This Final Acceptance Pass

- `backend/src/main/java/com/infinitycorp/resto/crm/CrmDtos.java` — renamed `activeLoyaltyAccounts` → `customersWithPositivePointsBalance`.
- `backend/src/main/java/com/infinitycorp/resto/crm/CrmAnalyticsService.java` — renamed `activeLoyaltyAccounts` → `customersWithPositivePointsBalance` with comment explaining the schema limitation.
- `backend/src/main/java/com/infinitycorp/resto/crm/CrmGuestConsentController.java` — added explicit `guest == null` HTTP `401` guard.
- `backend/src/test/java/com/infinitycorp/resto/CrmIT.java` — updated assertion to `ov.customersWithPositivePointsBalance()`.
- `frontend/src/features/crm/types.ts` — renamed `activeLoyaltyAccounts` → `customersWithPositivePointsBalance`.
- `frontend/src/features/crm/components/OverviewTab.tsx` — updated KPI label (`Positive points & inactivity` / `with points`), noted exclusion of enrolled 0-point accounts, and added an explicit `Attribution note` distinguishing verified loyalty-attributed revenue from anonymous/non-loyalty transactions.
- `frontend/src/features/crm/CustomerDetailPage.tsx` — shortened overflowing `/api/admin/loyalty/accounts/{loyaltyAccountId}/adjustments` subtitle in the Adjust Loyalty Points card caught during visual screenshot inspection.
- `docs/crm/evidence/*.png` — 8 genuine desktop & mobile browser screenshots.
- `docs/crm/CRM_FINAL_ACCEPTANCE_REPORT.md` — this report.

*(Neither `frontend/package.json` nor `frontend/package-lock.json` was modified; `playwright-core` was installed isolated in the scratch directory using `--no-save`.)*

---

## 3. Browser Setup & Version

- Automation: `playwright-core` (isolated in scratch dir, zero repo dependency churn).
- Browser: Cached Playwright Chromium executable `C:\Users\sapta\AppData\Local\ms-playwright\chromium-1255\chrome-win64\chrome.exe`.
- Viewports tested:
  - Desktop: `1440 × 900`
  - Mobile: `390 × 844` (`isMobile: true`, `hasTouch: true`)

---

## 4. Backend & Frontend Environment Used

- **PostgreSQL 16** (disposable `--rm` Docker container `crmqa-pg` on `127.0.0.1:15432`) — Flyway migrated `V1–V34` + `db/dev/R__demo_seed.sql`.
- **Redis 7** (disposable `--rm` Docker container `crmqa-redis` on `127.0.0.1:16379`).
- **Backend:** Spring Boot 3.5.8 (`dev` profile, `-Duser.timezone=UTC`, port `18080`, `/actuator/health` = `UP`).
- **Frontend:** Vite 5.4.21 dev server on `http://localhost:5173` (matching backend `app.public-origin` so refresh cookies succeed on full reload).
- **Cleanup:** Both dev servers and both disposable Docker containers were stopped cleanly after verification.
- **Note on credentials:** Disposable QA accounts used only inside the `--rm` container; no credentials appear in screenshots or repo files.

---

## 5. Workstream A — Customer Transaction Attribution

**Finding:** `bill`, `customer_order`, and `table_session` have no `customer_profile` foreign key in `V1–V34`. Transaction attribution currently derives strictly from verified loyalty relationships:
`COALESCE(lbe.account_id, lbr.account_id, sln.account_id)` (`loyalty_bill_earning`, `loyalty_bill_redemption`, `session_loyalty_nomination`).

**Outcome:**
- No identity shortcuts (table number, QR token, anonymous session ID, name match, unverified phone similarity) are used.
- No CRM customer is auto-enrolled into loyalty to force attribution.
- Overview explicitly separates **Total restaurant revenue (all paid bills)** (`₹9,660.00`), **Identifiable customer revenue (attributed)** (`₹7,560.00`), and **Anonymous / unlinked revenue** (`₹2,100.00`), and displays an explicit **Attribution note** stating that non-loyalty CRM profiles cannot yet be attributed to bills.
- **Dependency noted (`DEFERRED`):** Non-loyalty customer-to-bill attribution requires an additive `customer_id` column and capture flow on orders/bills in a future phase.
- **Status:** `LIVE-VERIFIED` (verified attribution boundary & UI labels); non-loyalty attribution is `DEFERRED`.

---

## 6. Workstream B — Active Loyalty Account Metric

**Finding:** `loyalty_account` in `V22__loyalty_foundation.sql` has **no** active/inactive account status column (`id`, `restaurant_id`, `normalized_phone`, `ledger_revision`, `created_at` only). Counting `pointsBalance > 0` as `activeLoyaltyAccounts` was misleading because enrolled 0-point accounts (e.g., Rohan Verma: `+150` earned, `-150` redeemed = `0`) were excluded.

**Outcome:**
- Renamed `activeLoyaltyAccounts` → `customersWithPositivePointsBalance` across backend DTO, analytics service, `CrmIT`, frontend TypeScript types, and `OverviewTab.tsx`.
- UI card explicitly displays **`2 with points`** (Priya `590`, Vikram `180`; excludes Rohan `0` pts and unlinked Ananya/Meera) with caption: *"Excludes enrolled 0-point accounts (no active/inactive account status in schema)."*
- **Status:** `LIVE-VERIFIED`

---

## 7. Workstream C — Customer-Initiated Consent Security

**Finding:** `CrmGuestConsentController` (`POST /api/session/crm/consents/{channel}`) validates:
1. Trusted `Origin` header (when present).
2. Signed, non-revoked, non-expired guest device cookie bound to the exact `(restaurant_id, session_id, device_id, generation)` via `LoyaltyDeviceTokens` and `LoyaltyIdentityBindings.current(...)`.
3. Non-null `device.accountId()` — which `LoyaltyIdentityBindings.complete(...)` **only** sets after a consumed, context-bound OTP phone proof (`LoyaltyOtpChallenges.Proof`). A QR token or anonymous table session alone **cannot** update consent (returns `403`).
4. Added an explicit `guest == null` HTTP `401` guard.
5. `recordGuestConsent(...)` scopes lookup to `WHERE restaurant_id = ? AND loyalty_account_id = ?` and records `initiation_mode = 'CUSTOMER_INITIATED'`, `source = 'GUEST_SESSION_VERIFIED'` (`OPTED_IN`) / `'GUEST_SELF_SERVICE'` (`OPTED_OUT`), `evidence_ref = 'session:<id>:device:<id>'`, and `captured_by = null`.

**Limitation noted:** A guest who completes OTP verification without a pre-existing `customer_profile` row receives a fail-closed `404 Customer` rather than auto-creating a profile inside the consent endpoint.
- **Status:** `TESTED` / `LIVE-VERIFIED` (unauth `401` live-verified; OTP/session invariants verified in code + `LoyaltyIdentityIT`).

---

## 8. Desktop Browser Workflow Results (`1440 × 900`)

| Workflow | Result | Status |
|---|---|---|
| Owner login + sidebar navigation to `/owner/customers` | Passed | `LIVE-VERIFIED` |
| Overview loads real backend data (`₹9,660` total / `₹7,560` attributed / `₹2,100` anon / `5` customers / `2 with points`) | Passed | `LIVE-VERIFIED` |
| Date presets (`7d`, `90d`, `30d`) | Passed | `LIVE-VERIFIED` |
| Attribution note visible | Passed | `LIVE-VERIFIED` |
| Full page reload preserves session via refresh cookie (`http://localhost:5173`) | Passed | `LIVE-VERIFIED` |
| Directory search (`Priya` filters out `Vikram Patel`) | Passed | `LIVE-VERIFIED` |
| Create CRM customer without loyalty (`+919876543299` persisted with `loyalty_account_id = NULL`, `phone_verified = false`) | Passed | `LIVE-VERIFIED` |
| Customer 360 profile (Priya Sharma: `2` visits, `₹5,985.00`, `590 pts`, unified timeline, consent evidence `PAPER_FORM` / `FORM-2026-0042`) | Passed | `LIVE-VERIFIED` |
| Loyalty tab loads real policy & account lookup | Passed | `LIVE-VERIFIED` |
| Consents tab loads evidence-backed rows & audit fields | Passed | `LIVE-VERIFIED` |
| Desktop horizontal overflow check | `false` (no overflow) | `LIVE-VERIFIED` |

*(Visual QA caught one minor text overflow in the Adjust Loyalty Points card subtitle on `CRM_CUSTOMER_360_DESKTOP.png`; fixed in `CustomerDetailPage.tsx:581`.)*

---

## 9. Mobile Browser Workflow Results (`390 × 844`)

| Screen | Horizontal Overflow | Status |
|---|---|---|
| CRM Overview (`CRM_OVERVIEW_MOBILE.png`) | `false` (clean stacking, readable KPIs & charts) | `LIVE-VERIFIED` |
| CRM Customer 360 (`CRM_CUSTOMER_360_MOBILE.png`) | `false` | `LIVE-VERIFIED` |
| CRM Marketing Consent (`CRM_CONSENT_MOBILE.png`) | `false` | `LIVE-VERIFIED` |

---

## 10. Screenshot Evidence Paths

All screenshots captured from the real running application in Chromium:
- `docs/crm/evidence/CRM_OVERVIEW_DESKTOP.png` (`275,065` bytes)
- `docs/crm/evidence/CRM_DIRECTORY_DESKTOP.png` (`163,692` bytes)
- `docs/crm/evidence/CRM_CUSTOMER_360_DESKTOP.png` (`288,923` bytes)
- `docs/crm/evidence/CRM_LOYALTY_DESKTOP.png` (`113,892` bytes)
- `docs/crm/evidence/CRM_CONSENT_DESKTOP.png` (`273,980` bytes)
- `docs/crm/evidence/CRM_OVERVIEW_MOBILE.png` (`241,687` bytes)
- `docs/crm/evidence/CRM_CUSTOMER_360_MOBILE.png` (`251,807` bytes)
- `docs/crm/evidence/CRM_CONSENT_MOBILE.png` (`168,778` bytes)

---

## 11. API & Authorization Results (Live HTTP Against `127.0.0.1:18080`)

| Endpoint / Scenario | HTTP Status | Result |
|---|---|---|
| `GET /api/admin/crm/overview` (unauthenticated) | `401` | Pass |
| `POST /api/session/crm/consents/WHATSAPP` (no guest session) | `401` | Pass |
| `GET /api/admin/crm/overview` (`WAITER`) | `403` | Pass |
| `GET /api/admin/crm/overview` (`MANAGER`) | `200` | Pass |
| `GET /api/admin/crm/customers/{priyaId}` (other restaurant owner) | `404` | Pass |
| `PUT /api/admin/crm/customers/{priyaId}/consents/WHATSAPP` (`OPTED_IN` + `ADMIN_MANUAL`) | `400` | Pass |
| `PUT /api/admin/crm/customers/{priyaId}/consents/WHATSAPP` (`OPTED_IN` missing evidence) | `400` | Pass |
| `GET /api/admin/crm/customers?vipSpendPaise=3000000000` (`Long` > `Integer.MAX_VALUE`) | `200` | Pass |

**Failed browser network requests:** Only the expected pre-login `401 /api/auth/refresh` on initial `/login` load (desktop & mobile). Zero CRM 4xx/5xx errors during authenticated walkthrough.

---

## 12. Automated Test Counts & Outcomes

| Suite | Result | Counts |
|---|---|---|
| `mvn -f backend/pom.xml "-Dtest=CrmMathTest,CrmIT" test` | **PASS** | `8` run, `0` failures, `0` errors, `0` skipped (`CrmIT`: 1, `CrmMathTest`: 7) |
| `mvn -f backend/pom.xml "-Dtest=LoyaltyIdentityIT" test` | **PASS** | `10` run, `0` failures, `0` errors, `0` skipped |
| `mvn -f backend/pom.xml test` (all unit tests) | **PASS** | `14` run, `0` failures, `0` errors, `0` skipped |
| `npm --prefix frontend test -- --run` (full Vitest suite) | **PASS** | `19/19` files, `132/132` tests passed |
| `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | Exit `0` |

---

## 13. Regression Results

All 8 owner navigation routes loaded with live content and zero CRM-related errors:
- `/owner/dashboard` — `OK`
- `/owner/floor` — `OK`
- `/owner/orders` — `OK`
- `/owner/menu` — `OK`
- `/owner/billing` — `OK`
- `/owner/payments` — `OK`
- `/owner/team` — `OK`
- `/owner/reports` — `OK`

F.1A QR ordering automated contract tests (`liveContract.test.ts` 16/16, `sessionStore.test.ts` 1/1) passed. QR Phase F.1B was **not** started.

---

## 14. Remaining Defects & Limitations

- **`DEFERRED`:** Non-loyalty customer-to-bill transaction attribution requires a future additive `customer_id` link on orders/bills.
- **`DEFERRED`:** `VALIDATE CONSTRAINT` on V34 `OPTED_IN` CHECK constraints should run after operator review of any pre-existing historical `ADMIN_MANUAL` rows in deployed DBs.
- **`DEFERRED`:** SQL pushdown pagination/search for very large customer directories.
- **`DEFERRED`:** Auto-provisioning a `customer_profile` row when an OTP-verified guest uses `POST /api/session/crm/consents/{channel}` without an existing profile (currently fails closed with `404`).
- **Known local-dev note:** Accessing Vite via `http://127.0.0.1:5173` instead of `http://localhost:5173` triggers a `403` on `/api/auth/refresh` because default `app.public-origin` is `http://localhost:5173`.
- **Minor console warning:** Browser emitted `Permissions policy violation: unload is not allowed in this document.` (non-CRM global header/dependency behavior).

---

## 15. Final Acceptance Decision

**PASS** — CRM.1 backend, frontend, decoupled identity (`V34`), evidence-backed consent enforcement, `customersWithPositivePointsBalance` metric accuracy, attribution transparency, financial calculations, API/RBAC isolation, and real Chromium desktop (`1440×900`) & mobile (`390×844`) browser workflows have all been verified with **no critical or high-priority defects outstanding**.
