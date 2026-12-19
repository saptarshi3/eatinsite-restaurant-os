# Phase 3.3C through Phase 3.4B — backend completion

## Decision and scope

**PASS for the implemented backend assignment, through Phase 3.4B. F.1 NOT STARTED.** No frontend integration, deployment, pilot or system-wide audit was performed. External production-provider certification is NOT RUN, as distinguished below.

Inspected output13–19, both original PDFs via their existing extracted text, V1–V23, billing/payment/refund and reservation lifecycles, loyalty policy/ledger/V23 device identity, tenant/staff provisioning, menu and the prior OpenAPI export. The guide lists these Phase 3 product areas; the uploaded master brief supplies their detailed acceptance rules. Reused the existing Java 21/Spring Boot modular JDBC application, tenant principals, audit, money/GST, gateway, Redis, Flyway and Testcontainers infrastructure. No dependency, provider, secret variable or architecture replacement.

## Milestone acceptance

| Milestone | Implementation and evidence | Result |
| --- | --- | --- |
| 3.3C automatic earning | LoyaltyEarning, BillingService.settle, V24. Full authoritative settlement only; cash/counter/card and verified gateway paths share finalization. Partial, repeated, concurrent and late captures, missing nomination, tenant boundaries, void/written-off status, integer overflow and audit rollback tested | PASS |
| 3.3D redemption | LoyaltyRedemption/controller, V25–V26. Nominated V23 device plus guest token, bounded/versioned preview, whole configured units, atomic ledger/discount/audit, balance/tenant/payment restrictions, replay/concurrency/rollback/rounding tested | PASS |
| 3.3E reversals | LoyaltyReversals, V27, confirmed RefundService finalization and SessionService void/write-off hooks. Cumulative partial/full reconciliation, spent-point debt, future-credit recovery, pending/failed/unknown exclusion, replay/concurrency and rollback tested | PASS |
| 3.3F expiry | LoyaltyExpiryJob, V28. Immutable source consumption, FIFO, original UTC deadlines, non-UTC database/JVM tests, actual partial redemption, multiple lots, bounded restart-safe batches, concurrent expiry/refund, policy changes and rollback tested | PASS |
| 3.3G recommendations | MenuRecommendations/controller. Real paid-order quantities/co-orders, explicit zero-history fallback, tenant boundaries, unavailable/inactive exclusion, rolling cutoff, caching/invalidation tested | PASS |
| 3.4A tenant onboarding | TenantOnboarding/job/setup controller, PasswordLinks, V29. Existing trusted operator creation, idempotent concurrent provisioning, unique initial owner/invitation, pending delivery, one-use activation, suspended-user protection and audit rollback tested; existing staff suite retained | PASS |
| 3.4B multilingual menu | MenuLocalization/controller, V30. Explicit tenant locales, field-wise fallback, backward-compatible base reads, protected upserts/removal, canonical/invalid/disabled/duplicate locale cases, tenant FKs, cache and audit rollback tested | PASS |

## Financial and loyalty rules

Earning uses only the V23 explicit session nomination at authoritative settlement; it never accepts a phone or account from a payment request. One bill EARN is guaranteed by a database unique index and durable bill/account reference. No nomination, disabled/unconfigured programme or zero calculated points means no award. Settlement, immutable earning snapshot and audit commit together. Creating a gateway order, partial payment, uncertain/late unallocated capture or void/write-off cannot earn. Later nomination or unlink does not rewrite a settled award.

Eligible spend = max(0, subtotal_paise − discount_paise − advance_adjustment_paise). It excludes GST, service charge, invoice rounding and the full reservation advance. Excluding the full advance is deliberately conservative; no tax allocation to advances is invented. Points = floor(eligibleSpend × earnPoints / earnSpendPaise), multiplying with BigInteger and checking the exact signed-BIGINT result. Integer overflow rejects/rolls back settlement rather than committing an invalid award. Existing BillCalculator/Money/GST behavior is unchanged.

Redemption is one per OPEN bill, before payment request, pending/successful/refunded payments or payer-share allocations. Minimum is one configured redeemPoints unit. Maximum whole units are limited by current derived balance, net eligible food remaining and payable amount. Requests must use whole units, current billVersion and expected nominal value. No conversion default. The configured nominal value is appended to the existing post-GST discount, followed by the existing rupee rounding. Preview optionally takes points and reports previewValuePaise, currentPayablePaise, payableAfterPaise and actual payableReductionPaise. For example, a nominal 340-paise discount on a 10,500-paise invoice leaves 10,200 paise after established rounding: actual saving 300 paise. Zero-saving redemptions are rejected without spending points. Staff cannot overwrite a loyalty discount. Replay returns the original transaction; fresh keys cannot create a second redemption.

Before quoting/spending, paused outstanding debt is collected and due earned lots expire in the same transaction. Customer-side expiry is bounded; accounts with more due lots than the configured batch return LOYALTY_EXPIRY_PENDING until the scheduled worker drains them. Closed/requested/part-paid bills are rejected. All balance changes remain immutable ledger postings, never editable balance columns.

Refunds use only confirmed SUCCEEDED payment_refund records on allocated bill payments, or an actual VOID/WRITTEN_OFF transition. Requests, failed/unknown provider outcomes, excess unallocated captures and review-only invoice revisions have no loyalty effect. Targets are cumulative floor(original earned or redeemed points × confirmed cash refunded / original bill payable), capped at the original points; full void targets all original points. Each effect references the source bill, original ledger transactions and actual refund record. Repeated or out-of-order observations cannot duplicate target increments. Existing bill refund APIs handle online captures; no speculative cash-refund API or provider refund is initiated by loyalty reconciliation.

If an earning was spent, an immutable clawback claim retains the unrecovered amount. Guarded recovery posts negative REVERSAL entries up to available balance; every later positive posting, including administrative credits and restoration, automatically repays remaining debt first. A derived outstanding-debt view is auditable. V31 prevents runtime from directly asserting repayments. Already-expired source points offset later refund earning targets, and clawbacks preferentially consume their own original earning lot; refunds and expiry cannot consume the same points twice. Redemption restoration never exceeds the original redemption. If policy is disabled, immutable compensation intents/debt remain pending because V22 forbids postings; reenabling resumes them via the bounded worker and debt is collected before customer spending. No amount is silently discarded.

Every debit receives immutable per-credit allocations. Ordinary consumption is deterministic FIFO by created_at/UUID; clawbacks first use their refunded earning source; expiry consumes only its exact source. DAYS deadlines snapshot paid_at plus expiryDays × 86,400 UTC seconds; NEVER has no deadline. Current enabled DAYS policy is required for processing. UNCONFIGURED, NEVER and disabled policies never expire points. Changing a policy does not rewrite old deadlines or retroactively give NEVER lots an expiry. Manual/restoration credits do not expire. Expiry uses REVERSAL plus source_operation=EXPIRY, not a mutable ledger or arbitrary new transaction category.

## Tenant onboarding and menu behavior

The existing --create-restaurant operator CLI/options remain the only creation authority. No unauthenticated or ordinary tenant-admin owner-claim endpoint is introduced. Canonical initial-owner email determines a server-side idempotency key; the request fingerprint detects conflicting retries. Restaurant, INVITED initial OWNER, hashed one-use password invitation, encrypted delivery outbox and audit are atomic, using existing owner/email/phone uniqueness. Retrying never activates or replaces an existing/suspended owner. Existing password setup/login/MFA and waiter/staff flows remain intact.

The delivery outbox reuses MFA_ENCRYPTION_KEY through a domain-derived AES-GCM key, random nonce and tenant/owner authenticated context. No plaintext invitation at rest or new secret variable. LinkDelivery runs outside SQL transactions; success clears ciphertext. Provider failure remains explicit PENDING. Bounded delivery claims recover stale SENDING after five minutes and may redeliver the SAME one-use invitation after a crash (at-least-once email delivery). Expired/used invitations are excluded from worker selection and cannot starve newer invitations. Setup reports owner/delivery/menu/table/MFA facts, with initialSetupComplete only for an active, MFA-ready owner and configured menu/tables; this is not a merchant/production readiness assertion.

The previous backend had no /api/session/menu/suggestions route. New recommendations rank real, non-cancelled lines on PAID bills: co-ordered batches with an optional same-tenant context dish, then paid quantity, then base menu sort/name/UUID. Maximum 12 results. Reasons are FREQUENTLY_ORDERED_TOGETHER, POPULAR_PAID_ORDERS or explicit MENU_ORDER with zero counts. Inactive categories and unavailable dishes are excluded using existing availability controls; no separate stock field or fictional sales history was added. History statistics may be up to 60 seconds stale; availability/base changes invalidate via menu version.

Translations cover actual visible category name and item name/description/allergens. No option/modifier schema exists to translate. Original content, prices, taxes, images, availability and enum identifiers remain unchanged. BCP47-compatible tags are validated/canonicalized; default must be enabled, with at most 20 enabled locales. Defaults are null/empty, not an assumed language. Fallback is requested supported locale → restaurant default → original base, independently per field. Disabled translations remain stored but are ignored. No-locale reads return the original base contract. Localized menu/ranking cache keys include tenant, menu version and locale; edits use the existing invalidation/event mechanism. No automatic translation service or external AI.

## Migrations and privileges

| Migration | Additive change |
| --- | --- |
| V24 | Unique bill EARN index, tenant transaction key and immutable loyalty_bill_earning snapshot |
| V25 | Immutable loyalty_bill_redemption, unique per bill/key and composite tenant references |
| V26 | Row-lock-only loyalty_lock_account function; runtime needs no account UPDATE privilege |
| V27 | Immutable loyalty_refund_effect, loyalty_clawback, loyalty_clawback_recovery, loyalty_redemption_restoration; derived debt view and guarded after-credit collector; refund attempted_at and SENDING/UNKNOWN states |
| V28 | Immutable loyalty_point_consumption, source-operation ledger references, unique lot expiry, unspent-credit view and guarded allocation/try-lock functions; historical postings retained and fungible consumption backfilled |
| V29 | tenant_onboarding with owner/password-token tenant references, idempotency/fingerprint and protected invitation delivery state |
| V30 | menu_locale, menu_locale_policy, menu_category_translation, menu_item_translation with tenant FKs, uniqueness and nonblank fields |
| V31 | Revoke direct runtime INSERT on clawback recovery; only guarded collector asserts repayments |

V1–V23 and V22's balance/concurrency/immutability guard are unchanged. New SECURITY DEFINER functions have fixed pg_catalog/pg_temp search paths, qualified table references, no PUBLIC execution and only necessary explicit runtime execution. Immutable metadata/allocations cannot be updated/deleted/truncated. Runtime cannot update account revision/balance, directly insert point allocations or directly assert debt recovery. New tables have explicit runtime grants. Normal datasource remains the restricted runtime login; Flyway uses the separate migration identity.

The restricted-role test exposed a pre-existing PostgreSQL account-lock defect (FOR UPDATE requires UPDATE permission). V26 fixes it with a row-lock-only capability instead of granting edits to protected account columns; LoyaltyAccounts now uses it. The expiry/refund race also exposed an actual FK/account deadlock; corrected bill → policy → account ordering and NO KEY UPDATE key-share compatibility, retaining the concurrency assertions.

Changed bill-refund processing commits a SENDING claim before network I/O, preserves a returned provider reference before financial finalization and atomically commits confirmed financial/loyalty/audit effects. Audit failure can retry by polling the stored reference. UNKNOWN/stale SENDING recovery uses the existing original payment/receipt lookup, never blind refund resubmission. All new invitation/refund network calls run outside database locks. Reservation-deposit workflows and their existing migrations are preserved.

## API contracts

All restaurant/account/session authority comes from authenticated principals; request bodies cannot establish tenant authority. Guest redemption additionally requires the session-named signed V23 device cookie and current nomination. Mutating cookie routes validate supplied Origin; no full phone, OTP, cookie or credential is returned/logged. New admin routes require OWNER/MANAGER; partner credentials do not substitute for staff or customer identity.

| Method/path | Contract |
| --- | --- |
| GET /api/session/loyalty/redemption/preview?points=optional | Guest + nominated device; whole-unit/max preview, version, available points, nominal policy value and actual rounded invoice saving; no-store |
| POST /api/session/loyalty/redemption | Same credentials; Idempotency-Key; strict integer body {points,billVersion,expectedValuePaise}; original bill/transaction/points/value result; no-store |
| GET /api/session/menu/suggestions?itemId=optional&locale=optional | Guest; up to 12 tenant-available suggestion objects with item/reason/paidQuantity/coOrderedBatches |
| GET, PUT /api/admin/menu/locales | Own-tenant {defaultLocale,enabledLocales} |
| PUT, DELETE /api/admin/menu/translations/categories/{id}/{locale} | Own category; PUT {name} |
| PUT, DELETE /api/admin/menu/translations/items/{id}/{locale} | Own item; PUT any nonblank subset {name,description,allergens}; missing fields fall back |
| GET /api/admin/tenant/setup | Own-tenant initial setup facts; no-store |
| GET /api/session/menu?locale=optional | Existing response shape preserved; locale adds field-wise fallback |

Existing bill-refund listing may additionally report SENDING/UNKNOWN and attempted_at. Creating/recovering a provider operation is not itself loyalty payment proof. Backend OpenAPI was exported from the running application's actual /v3/api-docs; all prior paths and schema property sets remain, all seven new paths are present, new schema names avoid existing order/loyalty-policy collisions, and guest security annotations were inspected. No frontend API client was regenerated.

## Tests and actual results

Milestones were verified in order before proceeding: C six IT; C/D eleven; E plus existing PhaseTwoIT twenty-three; F plus unchanged LoyaltyIT thirty; G twenty-three; A plus InfrastructureIT twenty-one; B combined thirty-one; financial review thirty-six. Seven existing unit tests ran with each. Initial failed attempts (ambiguous Container imports, missing runtime row-lock permission, expiry/refund deadlock) were corrected and rerun, not skipped or assertion-weakened.

The exact requested commands were first run from backend and passed 117 tests each. After adding the final real-clock acceptance test, equivalent POM-targeted full reruns from the repository root produced the final results below; production source was unchanged between these runs.

| Final command | Actual result | Duration / finish |
| --- | --- | --- |
| mvn -B -f backend/pom.xml verify | PASS: 118 tests, 0 failures, 0 errors, 0 skipped | 02:36 min; 2026-12-19T14:46:35+05:30 |
| mvn -B -f backend/pom.xml verify '-Dspring.profiles.active=dev' | PASS: 118 tests, 0 failures, 0 errors, 0 skipped | 02:29 min; 2026-12-19T14:49:43+05:30 |

Inspected Surefire and Failsafe XML for both final runs: seven unit tests and 111 integration tests. Breakdown: InfrastructureIT 18, LoyaltyIdentityIT 10, LoyaltyIT 9, LoyaltyLifecycleIT 29, PartnerReservationsIT 31, PhaseTwoIT 6, TenantMenuIT 8. Fake gateway and fake delivery only at external boundaries; real PostgreSQL/Redis Testcontainers, real migrations, constraints, roles and transactions. New security/negative tests include actual guest/device HTTP separation, cross-tenant references, denied/disabled/past-due/closed states, integer/rounding failures, duplicate/concurrent requests, forced audit rollback, unknown provider recovery and immutable ledger permissions. Actual partial redemption followed by a real expiry deadline is tested with Pacific/Auckland SQL timezone; test JVM uses Asia/Kolkata and snapshots use UTC instants.

Clean disposable databases applied V1–V31 through Flyway. Expected negative-SQL errors, existing multiple-TaskScheduler warnings and closed-container Redis/Hikari/scheduled-task teardown warnings were inspected; no test failure/skip was hidden. These local tests do not certify live SMS, SMTP, merchant settlement, production deployment or load performance.

## Local migration, preservation and runtime evidence

Before edits: Flyway 23:true; PostgreSQL, Redis and RustFS healthy; docker compose -f docker-compose.dev.yml config --quiet succeeded; .env ignored by .gitignore line1. Ignored baseline manifests record 683 file hashes and the initial 25 business-table content/count hashes. Before upgrade, extended snapshots recorded 35 original-column business/financial/menu/staff/device tables and every pre-existing Flyway-history row. Hashes contain no printed secret/record contents.

Normal packaged backend startup safely upgraded the existing persistent database from V23 through V31, with latest history 31:true and successful Hibernate/startup/health. No repair, edited prior migration, role drop, data deletion, database reset or volume recreation. Previous Flyway history is byte-equivalent under canonical row hashing. All 35 original-column table content/count snapshots match after upgrade and HTTP checks, including base menu/staff and verified identities. New columns were excluded from old-row projections solely to compare original fields accurately; their additive schema/constraints were separately verified.

The actual application datasource verified restricted runtime identity, reads, authorized audit INSERT, and denied audit UPDATE/DELETE/TRUNCATE plus migration-history UPDATE. It appended the existing RUNTIME_VERIFIED operational audit event. Direct login checks independently verified no superuser/create-role/create-database/bypass-RLS privileges, inherited resto_runtime, denied audit mutations, no account/ledger updates, no direct allocation inserts or clawback-recovery inserts. Migration credentials remained separate. Actual HTTP admin/menu/setup/default-locale reads and anonymous/staff-without-guest denial checks passed. No real OTP, customer identity, loyalty policy, checkout, refund or onboarding tenant was created locally.

All 482 baseline frontend files are unchanged; no frontend source/client/style/asset edits or frontend work. Original reports1–19, PDFs/reference.md directory, V1–V23, existing dev migration/seed content, .env and dependency/build files remain unchanged. No baseline file is missing. Git roots remain untracked as before, so these claims use SHA256/file inventories and database snapshots, not a misleading tracked diff. The temporary loopback verification backend was stopped; PostgreSQL/Redis/RustFS and volumes were retained. No storage mutation or credential rotation.

## Operational limits and remaining backlog

- Configure the existing real SMS/SMTP adapters, owner MFA and approved merchant environment before real customer use. Production SMS remains fail-closed in the existing non-dev adapter; current gateway restrictions remain. Live external-provider certification: NOT RUN.
- Programme activation/ratios/expiry and menu languages remain explicit tenant choices, never silently enabled. Paused compensation intents resume after reenabling; accounts with large due-lot backlogs must wait for bounded processing. Default loyalty expiry/reconciliation batch=100 (1–1000), interval=60000ms (minimum1000), using app.loyalty.expiry-* and app.loyalty.reconciliation-* properties.
- Recommendation history defaults to 90 rolling days (app.menu.recommendation-lookback-days, 1–365); history ranking TTL60s and maximum12 suggestions. Localized menu cache TTL6h is version-invalidated. Production-scale query/load benchmarking: NOT RUN.
- Invitation worker processes at most50 per tick (app.tenants.invitation-interval-ms default60000), retries delivery after one minute and stale SENDING after five. Crash redelivery can duplicate the same one-use email. Expired initial-owner invitations are not automatically rotated; a trusted reissue/recovery procedure remains operational work.
- Unknown refund recovery depends on the existing provider lookup window. If no conclusive match is found, retain UNKNOWN/reserved funds for merchant review; never assume refund success or resubmit. Existing paid-invoice revisions remain review-only, not accounting voids or refund proof. No new cash-refund API or advance-GST policy is invented.
- The previously documented V2 pre-existing-role deployment edge remains a PRE-RELEASE BLOCKER for applicable fresh-cluster deployments; applied V2/history were preserved. Existing unrelated checkout/provider hardening and scheduler teardown warnings were not turned into a system-wide audit.

No required backend milestone is left unimplemented. These explicit provider/operational limitations are not claimed as verified production behavior. **Stop here: Phase3.4B complete for this backend assignment; F.1 and frontend API integration NOT STARTED.**

## Complete changed-file inventory

Modified existing files (9):

- backend/src/main/java/com/infinitycorp/resto/auth/service/PasswordLinks.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/PaymentReconciliation.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/RefundService.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/LoyaltyAccounts.java
- backend/src/main/java/com/infinitycorp/resto/menu/service/MenuService.java
- backend/src/main/java/com/infinitycorp/resto/sessions/api/SessionController.java
- backend/src/main/java/com/infinitycorp/resto/sessions/service/SessionService.java
- backend/api/openapi.json

Created files (24):

- backend/src/main/java/com/infinitycorp/resto/loyalty/LoyaltyEarning.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/LoyaltyExpiryJob.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/LoyaltyReconciliationJob.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/LoyaltyRedemption.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/LoyaltyReversals.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/identity/LoyaltyRedemptionController.java
- backend/src/main/java/com/infinitycorp/resto/menu/api/MenuLocalizationController.java
- backend/src/main/java/com/infinitycorp/resto/menu/api/MenuRecommendationController.java
- backend/src/main/java/com/infinitycorp/resto/menu/service/MenuLocalization.java
- backend/src/main/java/com/infinitycorp/resto/menu/service/MenuRecommendations.java
- backend/src/main/java/com/infinitycorp/resto/restaurants/TenantOnboarding.java
- backend/src/main/java/com/infinitycorp/resto/restaurants/TenantOnboardingJob.java
- backend/src/main/java/com/infinitycorp/resto/restaurants/TenantSetupController.java
- backend/src/main/resources/db/migration/V24__loyalty_bill_earning.sql
- backend/src/main/resources/db/migration/V25__loyalty_bill_redemption.sql
- backend/src/main/resources/db/migration/V26__loyalty_account_lock.sql
- backend/src/main/resources/db/migration/V27__loyalty_refund_effects.sql
- backend/src/main/resources/db/migration/V28__loyalty_point_consumption.sql
- backend/src/main/resources/db/migration/V29__tenant_onboarding.sql
- backend/src/main/resources/db/migration/V30__menu_localization.sql
- backend/src/main/resources/db/migration/V31__loyalty_recovery_privileges.sql
- backend/src/test/java/com/infinitycorp/resto/LoyaltyLifecycleIT.java
- backend/src/test/java/com/infinitycorp/resto/TenantMenuIT.java
- project-outputs/output20.md

Ignored tmp helpers, test logs and machine-readable hash/result manifests support these checks; no separate narrative report/checklist/handoff Markdown was created.
