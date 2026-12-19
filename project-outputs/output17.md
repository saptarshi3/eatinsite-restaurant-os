# Phase 3.2D — reservation lifecycle

## Inspection and implementation plan

Read output13-output16, V18-V20, reservation/deposit/expiry services, gateway/OnlinePayments/refunds, billing ledger/calculator, session/table services, audit/events/security/scheduling and backend guide chapter 24. Local Flyway 18-20 successful; one EXPIRED historical reservation and no deposit attempts. Preserve existing migrations, records, frontend and previous reports with pre-task hashes. No new provider or dependencies.

Plan: additive V21 for lifecycle policy, captured references, refund intents and one-time bill applications; verified/idempotent deposit settlement and late-capture review; configurable cancellation/full-before-cutoff refunds; bounded no-show worker; assigned-staff arrival via SessionService; apply captured deposit after GST at final billing only; durable refund intent and network calls outside transactions. Test with PostgreSQL/Redis and fake gateway, both Maven profiles; migrate local data without reset. Stop at 3.2D.

Policy decisions: no universal cancellation cutoff or early-arrival window is implied by the guide, so both remain NULL until explicitly configured. No-show grace defaults to the requested 15 minutes. No-show/excess policies default to REVIEW, which neither refunds nor forfeits funds automatically. Explicit FULL/REFUND choices enable queued refunds. State IN PROGRESS; verification pending.

Design references reviewed: [Razorpay webhook signatures and duplicate delivery](https://razorpay.com/docs/webhooks), [PostgreSQL queue locking](https://www.postgresql.org/docs/current/sql-select.htm), [provider refund idempotency](https://github.com/razorpay/markdown-docs/blob/master/api/refunds/normal-refunds-idempotent.md). No signature algorithm is changed; reuse existing gateway verification of raw bytes. External refund intent is committed before network calls, uncertain responses require review rather than blind retry.

## Implementation and API contracts

- POST `/api/webhooks/reservation-deposit`: raw bytes, X-Razorpay-Signature, no JWT; verify before parsing, maximum accepted payload 65536 bytes. Known stored provider/order required. Successful processing returns 200 with no payment/guest data. Bad signature 401, malformed event 400, unknown deposit order 404, mismatched amount/currency/reference 409. Existing POST `/api/webhooks/payment` also routes known deposit orders to the same settlement service; normal bill events retain their existing handler. Frontend redirects are never consulted.
- GET/PUT `/api/admin/reservation-lifecycle-policy`: OWNER/MANAGER JWT. PUT `{cancellationCutoffMinutes,arrivalEarlyMinutes,noShowGraceMinutes,noShowRefund,excessPolicy}`. Cutoff 0-525600 minutes, early window 0-1440, no-show grace 1-1440, modes REVIEW/FULL and REVIEW/REFUND respectively. Integer-only numeric input; null required settings/invalid enums fail validation. A read before configuration returns null cutoff/early window, grace 15 and REVIEW modes. Settings are tenant-scoped and audited; migration does not guess cancellation/arrival choices.
- POST `/api/partner/reservations/{id}/cancel`: X-Partner-Key + HOLD_CREATE, own restaurant. POST `/api/reservations/{id}/cancel`: OWNER/MANAGER JWT. Body `{reason}` nonblank, <=300 characters. Only HELD/CONFIRMED allowed; repeats and final states return 409. Missing cancellation policy returns 409 RESERVATION_POLICY_REQUIRED. Stores timestamp/reason; audit deliberately omits free-text reason to avoid logging personal information. The original deposit amount is untouched. Cutoff uses the reservation start and database UTC time; eligibility is snapshotted at cancellation, so later policy edits do not reverse it.
- POST `/api/admin/reservations/{id}/deposit-refund`: OWNER/MANAGER JWT, Idempotency-Key (1-100 ASCII letters/digits or ._:-), body `{amountPaise}` positive integer. Explicit administrator resolution is available for cancelled/no-show/expired/completed or excess-review cases. Amount must equal the remaining captured deposit after any bill allocation. Rejects missing capture, excessive/incorrect amount and cross-tenant IDs. Returns `{id,amount_paise,status,provider_ref}`; this is the separate refund status, never reservation status. Existing automatic intent is reused, and manual request keys are recorded as aliases with tenant uniqueness.
- POST `/api/admin/reservation-deposit-refunds/{id}/reconcile`: OWNER/MANAGER JWT. Read-only provider lookup by captured payment and durable receipt UUID for UNKNOWN or SENDING older than five minutes. No client-supplied provider reference/amount is accepted as evidence. Returns the refund projection; an absent/mismatched provider result stays UNKNOWN. Never creates a replacement refund. Provider lookup extension reuses the existing configured gateway HTTP client and [payment-specific refund endpoint](https://github.com/razorpay/markdown-docs/blob/master/api/refunds.md).
- POST `/api/reservations/{id}/arrive`: OWNER/MANAGER or assigned WAITER JWT; CASHIER/other roles denied. CONFIRMED only, within [start-earlyWindow, start+grace] and before booking end. Missing early-window configuration fails safely. Duplicate arrival returns the original open session. Any already open session, even a browsing/reserved one, prevents a conflicting new arrival session. Uses SessionService.seat, source WAITER, reservation_id link and existing events.
- POST `/api/partner/reservations/{id}/confirm-zero-deposit` (HOLD_CREATE) and `/api/reservations/{id}/confirm-zero-deposit` (OWNER/MANAGER): explicitly confirm an active zero-deposit hold without inventing a payment. Idempotent for an already confirmed zero-deposit reservation; positive deposits cannot use this path. This closes the disabled-deposit lifecycle without relaxing arrival's CONFIRMED prerequisite.

## Transactions, state and money

Settlement locks reservation then deposit payment, checks exact stored amount, INR, payment reference and provider/order binding, then atomically claims the provider payment reference, marks SUCCEEDED, confirms only an unexpired HELD reservation and inserts audits/event deduplication. Shared gateway_capture prevents a reference funding both a bill and a deposit; existing normal payment references are backfilled, and normal captured/unallocated payment paths claim the same registry. No new card/merchant credentials are accepted. Malformed fractional/overflow provider amounts are rejected rather than truncated.

Late captures are recorded as verified SUCCEEDED, but never revive EXPIRED/CANCELLED/NO_SHOW reservations or create sessions. A still-HELD but deadline-past row transitions to EXPIRED with the existing expiry audit. Review reason and deposit_resolution record the unresolved funds. Cancelled/no-show reservations with a previously snapshotted full-refund entitlement may queue that refund; expiry alone always requires review. Failed provider attempts leave checkout pending/reviewed; they are not captures and cannot fund bills.

Cancellation before cutoff queues the full captured deposit; after cutoff no automatic refund is issued and captured money is flagged REVIEW. No-show defaults to REVIEW, not forfeiture; explicit FULL queues a refund. Confirmed no-shows use configured grace, bounded configurable batches and FOR UPDATE SKIP LOCKED. Cancellation, arrival, no-show, expiry and settlement serialize on the reservation row; no network call is made while holding that row. Normal table closure transitions linked ARRIVED reservations to COMPLETED.

Refund intent READY is committed with its triggering cancellation/no-show/bill transaction. A worker commits SENDING before a gateway call, then records PENDING/SUCCEEDED/FAILED with audit in another short transaction. Failures/mismatches become UNKNOWN; no duplicate creation is attempted. Pending refunds poll the stored reference. Public process/request/recover methods suspend caller transactions, so a surrounding transaction cannot accidentally enclose a network call. Finalization follows reservation -> deposit -> refund lock order, including reconciliation. A verified successful refund marks deposit_resolution RESOLVED without changing reservation status. Stale/uncertain intents have an administrator provider-evidence reconciliation path. Automatic worker processes up to 100 READY/PENDING intents per tick; unknown/stale reconciliation is explicit.

Final billing first computes existing immutable order price/tax snapshots and GST, then applies a captured, non-review, unrefunded reservation deposit once via advance_adjustment_paise. Pending/failed-attempt/late-review deposits are ineligible. Application is frozen only when requesting the final bill, not while previewing an open bill. A unique payment application and unique reservation-session link prevent consumption by a second bill/session; allocation and bill freeze are atomic under session/bill/reservation/payment locks. Deposit is capped at the payable amount before final rounding; due never becomes negative. Excess is stored separately and flagged for review, or queued for refund under explicit REFUND policy. Issued invoice tax snapshots remain unchanged. Existing bill totals and PDF already display a separate Advance line; no frontend change is necessary or made. Reopening/writing off an unpaid bill with an allocated deposit requires reconciliation rather than silently releasing/reusing the credit.

Operational properties: app.partner.booking.no-show-interval-ms (default 60000, minimum 1000), no-show-batch-size (default 100, 1-1000), refund-interval-ms (default 60000). Existing unpaid hold expiry settings/logic remain unchanged. Test intervals are one hour and no-show batches two for deterministic tests.

## Verification checkpoints

Compile PASS. Initial default verify PASS: 60 tests total, finished 2026-12-19 08:01:38 +05:30. Expanded intermediate default/dev verifies PASS: 62 tests each, finished 08:05:45 / 08:07:38. Those preceded the last finalization-lock/resolution and negative-case review changes; acceptance reruns are in progress and will be recorded below. No claim of provider sandbox success is made.

A subsequent acceptance run exposed one real concurrency failure in the existing concurrentHoldsCommitOnlyNonOverlappingTables test: PostgreSQL 40P01 during competing GiST exclusion checks. No lifecycle assertion failed. Corrected the per-candidate dining_table lock from FOR SHARE to FOR UPDATE in Reservations, serializing insertion attempts for the same physical table before checking overlap. Existing exclusion constraints, transaction-per-attempt and 23P01 fallback remain intact; no deadlock is ignored or labelled a successful hold. The new webhook was also added to the existing OpenAPI signature-security customization. Final default/dev runs after these corrections are recorded below.

## Database and changed files

V21 is the only new migration. Adds explicit restaurant policy columns (no guessed cutoff/arrival setting), cancellation metadata/resolution and deposit capture metadata; unique reservation-session links and gateway payment references; immutable cross-module gateway_capture ownership; deposit event deduplication; separate durable refunds/manual idempotency aliases; unique bill/deposit applications with preserved excess. Event/payment/refund/application/request-alias relationships use composite tenant keys. The polymorphic capture registry stores kind/record UUID ownership metadata, validated by the service rather than a polymorphic foreign key. Global provider/reference uniqueness is deliberate anti-reuse protection. Existing normal gateway captures are backfilled into the ownership registry; no old payment/reservation amounts or statuses are rewritten by migration. Runtime receives only required SELECT/INSERT and, for refund state, UPDATE. Prior migrations and range/exclusion constraints remain unchanged.

Created:

- backend/src/main/resources/db/migration/V21__reservation_lifecycle.sql
- backend/src/main/java/com/infinitycorp/resto/billing/service/GatewayCaptures.java
- backend/src/main/java/com/infinitycorp/resto/partner/ReservationLifecyclePolicy.java
- backend/src/main/java/com/infinitycorp/resto/partner/ReservationDepositSettlement.java
- backend/src/main/java/com/infinitycorp/resto/partner/ReservationRefunds.java
- backend/src/main/java/com/infinitycorp/resto/partner/ReservationLifecycle.java
- backend/src/main/java/com/infinitycorp/resto/partner/ReservationLifecycleController.java
- backend/src/main/java/com/infinitycorp/resto/partner/ReservationDepositAdjustment.java
- project-outputs/output17.md

Modified:

- backend/src/main/java/com/infinitycorp/resto/billing/gateway/PaymentGateway.java — optional refund status/receipt lookup capabilities, reused abstraction.
- backend/src/main/java/com/infinitycorp/resto/billing/gateway/ConfiguredGateway.java — implement those read-only capabilities with existing HTTP client; reject overflowing webhook amounts.
- backend/src/main/java/com/infinitycorp/resto/billing/service/OnlinePayments.java — shared webhook routing and shared capture-reference ownership for normal bill payments/review captures.
- backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java — freeze/apply deposit after GST, protect allocated credits from unpaid reopen.
- backend/src/main/java/com/infinitycorp/resto/sessions/service/SessionService.java — prevent unpaid allocated-credit write-off and complete linked reservation when freeing the session.
- backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java — exact new signed webhook permission/CSRF exemption and authenticated reservation staff route.
- backend/src/main/java/com/infinitycorp/resto/config/OpenApiConfig.java — new webhook signature security contract.
- backend/src/main/java/com/infinitycorp/resto/partner/ReservationDepositCheckout.java — suspend outer transactions around existing durable-intent/network flow.
- backend/src/main/java/com/infinitycorp/resto/partner/Reservations.java — exclusive candidate-table lock to fix the observed concurrent GiST insert deadlock.
- backend/src/test/java/com/infinitycorp/resto/PartnerReservationsIT.java — ten lifecycle integration methods and deterministic new scheduler settings; all prior tests retained.
- backend/api/openapi.json — actual running-backend contract export, verification pending at this checkpoint.

BillCalculator, BillLedger, Money, ReceiptPdf, existing bill RefundService, existing unpaid-expiry worker, original deposit policy, dependencies and frontend are not rewritten. Existing receipt Advance line and integer/GST utilities are reused. Git roots remain untracked as before; explicit inventories and hashes, not an unavailable tracked diff baseline, identify changes. No commit/reset/deletion performed.

## Limits and remaining work

No actual Razorpay sandbox payment/refund was initiated. Local default configuration remains intentionally unconfigured for cancellation/early arrival, and REVIEW for no-show/excess; an OWNER/MANAGER must choose those policies before using affected operations. Automated tests exercise configured workflows with real PostgreSQL/Redis and a fake gateway using the existing actual raw-body signature verifier/parser.

An unknown/stale refund is never blindly recreated. Recovery verifies the original payment and receipt UUID against up to 100 provider refunds; a missing result stays UNKNOWN and requires merchant review rather than being treated as proof of failure. Provider-specific pagination beyond that bounded recovery window is not implemented. The development gateway has no persisted refund-receipt lookup, so uncertain development-only simulated refunds also require explicit review. A provider-declared FAILED refund remains recorded for operator resolution; this phase does not automatically create a replacement intent.

Inherited Phase 3.2C INITIATING/UNKNOWN checkout intents that lost their gateway order reference still require merchant-assisted order/receipt recovery; this phase does not guess an order ID or accept one from an unverified redirect. Stored-order deposit settlement is implemented and verified; orphan-order automatic reconciliation is not claimed. Historical Phase 3.1 pre-release role-initialization/deployment issues remain in output13. No production readiness, cloud provisioning or production-provider success is claimed.

No-show/expiry throughput at production volume, broad servlet edge-case hardening and UI integration are not benchmarked/implemented here. Refund after-cutoff/excess review is a recorded liability, not forfeiture. No additional advance-GST treatment or advance tax invoice is invented; existing invoice snapshots and post-GST adjustment are preserved. No Phase 3.3, loyalty, multilingual or onboarding/frontend work is authorized by this implementation.

## Final verification and acceptance

**Phase 3.2D local functional acceptance: PASS for the implemented lifecycle and tests below. Production/provider rollout is not certified; limitations above remain explicit. STOP at Phase 3.2D.** Earlier IN PROGRESS/verification-pending checkpoints are superseded by these results.

| Check | Actual result |
| --- | --- |
| Final default `mvn -B verify` from backend | BUILD SUCCESS; 1:43; finished 2026-12-19 08:18:09 +05:30; tmp/phase32d-finalized-default.log |
| Final development verify | BUILD SUCCESS; 1:56; finished 2026-12-19 08:15:35 +05:30; tmp/phase32d-release-dev.log. Invoked from repository root as `mvn -B -f backend/pom.xml verify '-Dspring.profiles.active=dev'`, equivalent to the requested command from backend |
| Final Surefire XML, each profile | 7 tests, zero failures/errors/skips: BillingMath 1, Correlation 1, ErrorContract 1, Foundation 2, PaymentConfiguration 1, Upload 1 |
| Final Failsafe XML, each profile | 55 tests, zero failures/errors/skips: InfrastructureIT 18, PartnerReservationsIT 31, PhaseTwoIT 6 |
| Total per profile | 62 tests; ten new lifecycle integration methods, all prior tests retained. Both logs and XML inspected |
| Clean PostgreSQL migration | PASS: fresh PostgreSQL 16 Testcontainers migrated V1-V21 (plus existing dev repeatable where applicable); no clean-schema migration errors in either suite |
| Persistent local upgrade | PASS: V21 applied successfully once; second backend validated schema current. Flyway version 21 success=true; no repair/reset/drop/volume change |
| Actual runtime | Both packaged dev instances restored on loopback 18080/18081; identity resto_app and existing read/write/audit-denial boot checks PASS |
| New runtime table privileges | Verified separately under resto_app: capture/event/application/request alias SELECT+INSERT only; refund SELECT+INSERT+UPDATE; DELETE/TRUNCATE false for all five. SET LOCAL ROLE resto_app confirmed current_user and successful refund/application reads; no real payment/refund record inserted |
| Actual local HTTP and contract | PASS: policy defaults null/null/15/REVIEW/REVIEW; invalid policy rejected without change; invalid signature 401; correctly signed malformed raw JSON safely 400 INVALID_WEBHOOK without SQL/stack/secret details; anonymous staff actions 401; actual owner arrival on historical EXPIRED reservation safely 409. OpenAPI export includes signature security, not staff bearer, on the new webhook |
| Persistent provider transaction | NOT RUN: no real/sandbox order, capture or refund claimed. Positive signed settlement/arrival/refund flows run on isolated Testcontainers/fake provider only |
| Existing records | PASS: original columns and row identities unchanged in restaurant, dining_table, reservation, customer_order, bill, table_session and payment; comparisons deliberately exclude only newly added columns |
| File preservation | PASS: frontend inventory/content, output1-output16, original PDFs, V1-V20 and .env match pre-task SHA256 baseline |
| Secret handling | PASS: .env remains ignored (.gitignore line 1); configured password/secret/encryption-key scan passed across changed/new source, API and report. No credentials printed in commands/reports |

The final development run recompiled all 128 main sources after the last cancellation/refund audit identity edits. Final default verification followed it without further main/test source changes. The earlier observed hold deadlock is recorded above, not hidden as a pass. Final default/dev both passed the concurrent hold case with exclusive candidate-table locking. Expected forced audit-failure logs, existing scheduler-selection and temporary Redis shutdown warnings did not fail the suites. No later source change followed the final checks.

| Required behavior | Evidence/result |
| --- | --- |
| Signed settlement, invalid signature, malformed/mismatched amount/currency/order | Actual existing HMAC raw-body verifier/parser delegated by fake gateway; negative signed events rejected and valid capture confirms. PASS |
| Successful duplicate event/reference isolation | One confirmation audit; repeated capture unchanged; reused reference across two deposits rejected; shared BILL/DEPOSIT ownership guard tested. PASS |
| Expiry race/late success | Concurrent worker/capture retains EXPIRED, records SUCCEEDED+review and no session; audit failure rolls capture/confirmation back together. PASS |
| Cancellation cutoff/duplicates/tenant and role | Config required; before-cutoff queues full refund, after-cutoff queues none; duplicate cancellation rejected; foreign restaurant and waiter cancellation denied. Original deposit snapshot untouched. PASS |
| Refund success/failure/idempotency/incorrect amount | One external refund on repeated request; success recorded separately; provider exception/mismatched amount stays UNKNOWN; pending poll and provider receipt reconciliation tested; no transaction active inside fake network refund call. PASS |
| Arrival session/authorization/window/conflict | Assigned waiter/admin concurrent arrivals return same session, WAITER source and OCCUPIED state; unconfirmed, early, foreign/unassigned and existing open session rejected. PASS |
| No-show grace/status/concurrency | Recent confirmed retained; overdue confirmed transitions once; explicitly overdue ARRIVED fixture retained; two workers and cancellation race produce one final transition/audit. REVIEW/FULL policy cases tested. PASS |
| Bill advance, failed/pending/late exclusion, excess and GST | Captured deposit applied once after GST; pending, failed-attempt and late-review captures excluded; second valid bill cannot reuse same deposit; excess preserved/refund-queued only when configured; tax remains 500 on 10000 base; partial deposit leaves correct 9500 final balance and ordinary cash payment succeeds. PASS |
| Existing functionality | Previous bill gateway/webhook/refund tests and restricted-role payment tests remain green; original hold/deposit/expiry/security cases retained. PASS |

Staff cancellation audits retain actor identity; partner cancellation audits retain partner-key UUID, never its secret. Explicit manual refund authorizations retain their staff actor in the intent transaction. All capture/refund/state audits are transactional with the database change they describe. Network operations occur between committed short transactions; a database rollback is never represented as undoing a gateway side effect.

Ignored local verification artifacts live under tmp (baseline hashes, helper scripts and Maven/startup logs); no separate Markdown report/checklist was created. Previous outputs and reference documents were not changed. Backend OpenAPI was exported without regenerating frontend clients. No frontend/Figma change, production deployment, Phase 3.3 or unrelated feature was started.
