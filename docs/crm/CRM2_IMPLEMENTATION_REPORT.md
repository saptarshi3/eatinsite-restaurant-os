# CRM.2 implementation and verification report

## Current decision

PASS for the approved CRM.2 implementation and acceptance scope. Backend attribution, independent verification, immutable corrections, unified transaction reporting, CRM profile integration, generated contracts and isolated browser acceptance are implemented and verified. The final closure below records exact commands and results, including earlier failed attempts and retained limitations. Production SMS delivery and release approval remain outside this acceptance decision.

## Baseline and preservation

Read all 708 lines of repository-root `INFINITYCORP_CODEX_MASTER_CONTEXT.md`. Branch `codex/frontend-integration`, HEAD `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`. Initial continuation inventory was 141 modified, 48 deleted and 342 untracked files, with an empty index. V38 and the attribution foundation were present. Historical migrations V1–V38 were preserved. Existing Antigravity services, configuration, credentials and database records were untouched. All mutation verification used fresh PostgreSQL 16 and Redis 7 Testcontainers. No commit, stage, push, merge or deployment was performed.

## Foundation review and corrections

VERIFIED from source and integration tests: V38 enforces one primary customer per restaurant/session, composite tenant foreign keys for customer/session/proof/actor and unique event versions. UPDATE, DELETE and TRUNCATE on attribution history are rejected. The service locks the session and customer, checks expected version, consumes context-bound fresh proof and writes attribution/history/general audit together. Finalized or closed changes require OWNER and a reason. Conflicting legacy loyalty evidence fails closed. Same-customer retries do not create duplicate attribution events.

The continuation moves finalized-visit OWNER checks ahead of OTP delivery, strictly validates explicit opt-in, checks Redis challenge persistence before delivery, and adds no-store headers on CRM transaction responses. The independent purpose retains the existing SMS provider, AuthRateLimit, configured HMAC infrastructure, five-minute Redis expiry, five attempts, cooldown and phone/IP/session/global limits. The challenge binds restaurant, staff actor, customer, session and normalized phone. Successful verification consumes the challenge, writes proof and attribution transactionally, and updates phone verification. Loyalty and marketing consent are untouched. A SQL failure after Redis consumption requires fresh verification.

Production SMS availability remains the existing provider limitation. The non-development SmsSender fails closed when unconfigured. Browser verification used the existing development private-delivery mechanism with synthetic identities, without returning OTP values in APIs or retaining OTPs in screenshots/reports.

## Additive reporting architecture

`V39__crm_attribution_reporting.sql` adds two read views and grants to the intended runtime role. It writes no transaction/customer records and performs no historical backfill.

- `crm_resolved_session_customer` resolves explicit CRM attribution first and otherwise preserves an unambiguous legacy nomination/earning/redemption account mapped to the tenant customer profile. Multiple conflicting legacy accounts are excluded from automatic resolution. Existing loyalty records remain intact.
- `crm_visit_financials` maintains one row per resolved session, at most one bill through the existing unique session relationship, a correlated order count and payment/refund aggregates computed before joining.

All public reads apply the authenticated restaurant/customer predicate. OWNER/MANAGER remain the only CRM readers. Waiter, Cashier and Kitchen receive no new CRM access. Session choices and history/order reads are bounded to 100 rows per page.

## Financial definitions

| Metric | Formula and inclusion |
|---|---|
| Visits | Distinct resolved dining sessions, including visits whose bill was fully refunded |
| Orders | Distinct order IDs within resolved sessions; statuses remain visible in history |
| Bills | Distinct bill IDs, at most one per dining session; shares remain payment allocations |
| Bill face value | Persisted bill total, independent of tender/refund values; bill status remains visible |
| Gross captured | Allocated SUCCEEDED/REFUNDED payment face values on non-VOID bills |
| Successful refunds | SUCCEEDED refund amounts aggregated per payment and capped at captured value |
| Retained collection | Gross captured less successful refunds |
| Outstanding | Nonnegative persisted bill total less allocated gross capture on OPEN/PAYMENT_REQUESTED bills |
| Average bill value | Bill face value divided by distinct bills, existing CrmMath half-up rounding in integer paise; null when no bills |
| First/latest visit | Minimum/maximum persisted session started_at |

The views and summary query aggregate each financial grain separately. Pending, failed and captured-unallocated payments are excluded. Amounts remain integer paise. Historical CRM.1 paid-bill KPIs and segment rules retain their existing definitions, with explicit labels distinguishing them from the new visit-level profile metrics. No financial record is rewritten during attribution or correction.

## API contracts

All routes below require OWNER/MANAGER unless the finalized OWNER rule applies. Tenant identity is derived from verified staff authentication.

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/admin/crm/sessions/{sessionId}/verification` | Send independent customer OTP after explicit opt-in |
| POST | `/api/admin/crm/sessions/{sessionId}/verification/complete` | Consume proof and save version-checked attribution/correction |
| GET | `/api/admin/crm/attribution-sessions` | Bounded session choices, current attribution/version and finalized flag |
| GET | `/api/admin/crm/customers/{id}/transactions` | Paginated session/bill financial history and attribution source |
| GET | `/api/admin/crm/customers/{id}/transaction-summary` | Full-customer distinct counts and reconciled totals |
| GET | `/api/admin/crm/customers/{id}/orders` | Bounded persisted order history |
| GET | `/api/admin/crm/customers/{id}/attribution-history` | Immutable events involving current or previous customer |

Existing `/customers/{id}/timeline` now includes persisted order and attribution/correction events alongside legacy paid-bill, loyalty and consent history. Stable ordering uses timestamps and IDs. Order events are derived from the same resolved relationship. Correction events remain visible for the previous customer after reassignment.

Exported OpenAPI from the actual authenticated Springdoc endpoint in a disposable application. `npm --prefix frontend run generate:api` regenerated schema types. Current contract has 154 paths and 140 schemas. New CRM interface uses generated schemas for requests, visits, summaries, sessions, orders and history. The checked-in OpenAPI is pretty-printed for review. Regeneration touches broader generated contract content from the actual current backend.

## Frontend behavior

Existing `/owner/customers/:id` now contains the CustomerTransactions panel. It loads the summary, paginated visits/orders/correction history and paginated eligible session choices. The customer must explicitly agree to OTP delivery. Verification and saving are one flow with errors, retries and version-conflict feedback. OWNER can correct finalized attribution with a required reason and fresh OTP. The manager UI disables finalized choices. Existing profile identity badges refresh after completion.

Financial values, denominators and legacy definitions are labeled. Loading, genuine empty history, unavailable response and conflict errors are separate states. An API failure never falls back to mock transactions. Buttons prevent concurrent submissions. OTP values remain transient component state and are cleared on completion or session change. Customer profile grid sizing was corrected after live mobile overflow measurement.

## Changed files in this continuation

Modified existing foundation/source:
- `backend/src/main/java/com/infinitycorp/resto/crm/CrmVerificationController.java`
- `backend/src/main/java/com/infinitycorp/resto/crm/CrmTransactionController.java`
- `backend/src/main/java/com/infinitycorp/resto/crm/CrmCustomerService.java`
- `backend/src/test/java/com/infinitycorp/resto/CrmAttributionIT.java`
- `backend/src/test/java/com/infinitycorp/resto/CrmIT.java`
- `backend/api/openapi.json`
- `frontend/src/api/schema.d.ts`
- `frontend/src/features/crm/CustomerDetailPage.tsx`
- `frontend/src/features/crm/components/OverviewTab.tsx`
- `docs/crm/CRM2_IMPLEMENTATION_REPORT.md`

Created:
- `backend/src/main/resources/db/migration/V39__crm_attribution_reporting.sql`
- `backend/src/test/java/com/infinitycorp/resto/CrmBrowserAcceptanceHarness.java`
- `frontend/src/features/crm/CustomerTransactions.tsx`
- `frontend/src/features/crm/__tests__/customerTransactions.test.tsx`
- `docs/crm/evidence/crm2/CRM2_PROFILE_1440.jpg`
- `docs/crm/evidence/crm2/CRM2_PROFILE_768.jpg`
- `docs/crm/evidence/crm2/CRM2_PROFILE_390.jpg`
- `docs/crm/evidence/crm2/CRM2_CORRECTION.jpg`
- `docs/crm/evidence/crm2/CRM2_MANAGER_FINALIZED_DISABLED.jpg`
- `docs/crm/evidence/crm2/responsive.json`
- `docs/crm/evidence/crm2/api-results.json`
- `docs/crm/evidence/crm2/timeline-results.json`
- `docs/crm/evidence/crm2/CRM2_UNIFIED_TIMELINE.jpg`

The original V38 migration and CrmAttributionService remain unchanged in this continuation. Temporary ignored test logs and acceptance state are operational artifacts.

## Tests executed

Historical foundation run: 153 backend tests in each default/development profile and 165 frontend tests passed before this continuation.

Continuation results already inspected:

| Command | Actual result |
|---|---|
| `mvn -B -f backend/pom.xml verify '-Dit.test=CrmIT#authenticatedApiContractIncludesCrmAttribution,CrmAttributionIT' '-Dcrm2.openapi.export=…/backend/api/openapi.json'` | BUILD SUCCESS; 14 unit + 7 integration; actual authenticated contract exported |
| `mvn -B -f backend/pom.xml verify '-Dit.test=CrmAttributionIT'` | BUILD SUCCESS; 14 unit + 8 integration at that step |
| `npm --prefix frontend run generate:api` | Exit 0 |
| `npm --prefix frontend test` | 167 passed, 29 files |
| `npm --prefix frontend run build` | TypeScript and Vite PASS; final build 27.94 seconds |
| Opt-in `CrmBrowserAcceptanceHarness#serveFixture` with `-Dcrm2.browser=true` | BUILD SUCCESS; isolated backend served genuine browser workflow and exited on owned completion signal |

The final suite adds runtime-role read/write, immutable history privilege, HTTP role validation, legacy preservation/conflict and exact monetary rounding tests. Actual final default/development results are appended below. No pending command is treated as passing.

## Browser acceptance evidence

Actual application tested through the in-app browser using synthetic OWNER and MANAGER accounts. Disposable backend used a random port (57306 in this run), separate frontend used loopback 15186, PostgreSQL/Redis used Testcontainers ports. Sandbox networking initially prevented access to the owned frontend. Restarting only that owned test frontend with the approved tool elevation resolved access. No Antigravity service was touched.

Observed workflow:
1. OWNER logged in, opened existing CRM directory and synthetic non-loyalty customer.
2. Selected the persisted session and supplied a reason because the fixture bill was settled.
3. Sent a genuine development OTP through existing SmsSender. Read the synthetic private delivery without logging its contents.
4. Verified in the browser and saved attribution. Profile showed 1 visit, 2 orders, 1 bill, ₹500 face/gross, ₹100 refunds, ₹400 retained and ₹0 outstanding.
5. Opened the replacement customer, requested fresh verification and corrected the finalized attribution as OWNER with a mandatory reason.
6. Profile displayed Phone verified, No loyalty and the version-1 immutable correction.
7. MANAGER logged in independently; finalized session choice was disabled.
8. Authenticated API reconciliation confirmed original current visits 0, replacement current visits 1, both immutable events preserved, unchanged financial totals, no loyalty enrollment and unchanged consent states.

All records were synthetic. The settled bill/order/refund fixture was provisioned directly in the disposable test database before browser use. Payment gateway settlement and the full waiter-to-payment journey were covered by existing regression tests; they were not repeated as browser mutations in this CRM.2 run.

| Viewport | Actual client width | Scroll width | Result |
|---|---:|---:|---|
| 1440×900 | 1430 | 1430 | No horizontal overflow |
| 768×1024 | 758 | 758 | No horizontal overflow |
| 390×844 | 380 | 380 | No horizontal overflow after grid correction |

Six real browser JPEGs are retained in `evidence/crm2/`. No OTP or authorization header is captured. Full-page screenshots show synthetic contact details only. Browser console errors observed in the owner correction view: zero. The first mobile pass found overflow from the existing profile grid; corrected measurements and screenshots replace that failed pass.

A final renewed disposable fixture also browser-verified the current unified timeline with four actual persisted events (ATTRIBUTION, BILL, ORDER, ORDER). Its screenshot is retained as CRM2_UNIFIED_TIMELINE.jpg and its sanitized API reconciliation as timeline-results.json. Forced reconnect, load testing, production SMS delivery and every pagination boundary were not browser tested.

## Limitations and boundaries

- CRM.1 legacy overview/directory/segment KPIs deliberately retain paid-bill/loyalty definitions. New profile summary includes independent attribution and distinct visits. A future approved KPI migration can consolidate those definitions explicitly.
- Conflicting loyalty evidence blocks reassignment. No automatic legacy conflict correction/backfill is provided.
- Production SMS remains subject to the existing configured provider. Production release is unapproved.
- Attribution correction never rewrites loyalty earning/redemption history, payments, refunds or archived invoices.
- Existing QA-001/QA-002/QA-004 remain outside scope.
- F.1B, unrelated billing/loyalty changes, deployment and Git publication were not performed.

## Final regression progression

The first complete run exposed three CrmIT errors caused by the opt-in browser harness inheriting the parent's containers while also matching default Failsafe discovery. The parent context then pointed to the harness database after its lifecycle ended (`CannotGetJdbcConnectionException`, connection refused). The browser harness was renamed to `CrmBrowserAcceptanceHarness`, excluded from ordinary default discovery by the established naming convention. Its one stale generated class was removed. The failed command was stopped and rerun. This was a test lifecycle correction, with no change to production configuration or existing services.

The corrected default `mvn -B -f backend/pom.xml verify` passed 159 tests (14 unit + 145 integration), zero failures/errors/skips, BUILD SUCCESS at 14:34:46 +05:30 on 21 December 2026. Log `tmp/crm2-complete-verify-fixed.log`. The final paid-bill timeline SQL integration and its explicit BILL assertion were then included in the development-profile full run. No financial KPI definition was changed by that timeline update. Final development command results follow when complete.

`npm --prefix frontend test` passed 167 tests in 29 files, and `npm --prefix frontend run build` passed TypeScript/Vite. Logs `tmp/crm2-complete-ui-tests.log` and `tmp/crm2-complete-ui-build.log`. OpenAPI/generated frontend path sets have zero differences. The generated contract contains 154 paths and 140 schemas. Historical tracked migration diff is empty.

## Final closure — 21 December 2026

### Verified command outcomes

| Verification | Actual evidence |
|---|---|
| Full default Maven | 159 passed (14 Surefire + 145 Failsafe), zero failures/errors/skips; BUILD SUCCESS, 14:34:46 +05:30; `tmp/crm2-complete-verify-fixed.log` |
| Full development-profile Maven | 159 passed (14 Surefire + 145 Failsafe), zero failures/errors/skips; BUILD SUCCESS, 14:39:53 +05:30; `tmp/crm2-complete-dev-verify.log` |
| Focused CRM.2 integration | Latest dedicated CrmAttributionIT XML records 10 passed, zero failures/errors/skips, including concurrent winner, expired proof, immutable history, runtime-role execution, legacy conflict, financial aggregation, OTP context binding/cooldown/replay/TTL and no loyalty enrollment |
| Contract export | Actual authenticated Springdoc export completed, including explicit OpenAPI 3.1 null types; 154 paths, 140 schemas |
| Generated type synchronization | `npm --prefix frontend run generate:api` exited 0; checked-in/generated path sets match exactly; nullable bill IDs and average bill value have generated null unions |
| Final frontend Vitest | 167 passed, 29 files; zero failures; `tmp/crm2-contract-final-ui-tests.log`, 14:42:20 +05:30 |
| Final TypeScript and production build | `npm --prefix frontend run build` passed (`tsc -b && vite build`), 25.66 s Vite build; `tmp/crm2-contract-final-ui-build.log` |
| Final browser fixture closure | `mvn -B -f backend/pom.xml verify '-Dit.test=CrmBrowserAcceptanceHarness#serveFixture' '-Dcrm2.browser=true'` BUILD SUCCESS, 14 unit + 1 opt-in fixture test, zero failures/errors/skips; 18:33:29 +05:30; `tmp/crm2-resume-browser.log` |
| Current source review | Relevant `git diff --check` passed; only Git line-ending notices. V1–V38 preserved; V39 additive. No staged changes. |

The final full development run covers the paid-bill unified-timeline SQL and its explicit assertion. The subsequent source change was limited to OpenAPI nullable-field annotations. That annotated application compiled, served the actual contract and completed the renewed browser fixture. Generated contracts then passed the complete frontend suite and build. Successful full suites were retained as evidence instead of unnecessarily rerunning unchanged business behavior during screenshot/report closure.

An earlier combined contract/browser command ended with a failed acceptance completion-signal assertion after the usage/approval interruption prevented saving its screenshot and closing its harness. The actual API-export test passed within that command. This failed command is retained as a failed attempt in `tmp/crm2-final-browser-contract.log`; it is not represented as a passing Maven run. The renewed fixture above completed the pending screenshot and received its completion signal normally. No approval control was bypassed.

Surefire/Failsafe XML files were inspected. Stale reports from earlier standalone runs or the excluded harness are not added to the full-run counts. The full-run command logs establish 14 + 145. The newest opt-in harness XML establishes its separate one-test acceptance closure.

### Acceptance matrix

| Requirement | Classification and result |
|---|---|
| Tenant-scoped primary session attribution and concurrency | Implemented; automated-test verified; PASS |
| Independent OTP context, expiration setting and single-use completion | Implemented; automated-test verified; browser verified; PASS |
| No automatic loyalty enrollment or consent mutation | Automated-test verified; browser/API verified; PASS |
| OWNER/MANAGER initial workflow and OWNER-only finalized corrections | Implemented; automated-test verified; browser verified; PASS |
| Immutable history and correction rollback | Automated-test verified; correction history browser/API verified; PASS |
| Session, order, bill and financial aggregation without fan-out | Implemented; automated-test verified; browser/API verified; PASS |
| Existing CRM profile, transaction panel and unified timeline | Implemented; automated-test verified; browser verified; PASS |
| OpenAPI and generated TypeScript contracts | Actual export and regeneration verified; frontend compilation verified; PASS |
| Desktop/tablet/mobile layout | Browser verified, zero horizontal overflow at all three requested sizes; PASS |
| CRM.1 legacy definitions and O.1–O.5/F.1A preservation | Full regression verified; legacy overview/segment definitions retained; PASS |
| Production SMS delivery, load/forced reconnect testing | Deferred / not verified as documented |
| F.1B and unrelated product phases | Not implemented in this task |

### Final Git and environment state

Branch and HEAD remain `codex/frontend-integration` and `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`. Final inventory is 141 modified, 48 deleted and 355 untracked files, with an empty index. All 48 deletions predate CRM.2. The continuation started with 342 untracked files and added 13 source/test/evidence files listed above. The screenshot-closure resume started at 354 and added the pending unified-timeline JPEG only, plus updating this report and renewing ignored fixture artifacts.

Only owned test frontend processes were stopped through their recorded command sessions. Disposable backend fixtures exited via their completion signal and Testcontainers lifecycle. Antigravity-managed servers, existing PostgreSQL/Redis/RustFS data, environment secrets, historical reports and prior source work were preserved. No source, migration or configuration changed during the final screenshot-closure resume. No commit, push, merge, deployment or F.1B work occurred.

Final decision — PASS for CRM.2. The legacy-KPI and production-SMS limitations above remain explicit. Stop at CRM.2.
