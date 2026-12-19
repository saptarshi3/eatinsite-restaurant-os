# Phase 3.2A — automated unpaid hold expiry

## Inspected state and implementation plan

Read output13, Reservations, V18, AuditService, SchedulingConfig and PaymentReconciliation. Existing V18 has the required status/expiry columns and runtime SELECT/UPDATE rights; no migration or dependency is necessary. Spring scheduling already enabled; existing jobs also use Redis ShedLock, but row-level PostgreSQL locking is appropriate for independent bounded expiry workers and safe overlap with synchronous reclamation.

Plan: scheduled one-batch-per-tick service, configurable interval/batch, PostgreSQL UTC instants and FOR UPDATE SKIP LOCKED, atomic conditional HELD-to-EXPIRED update with per-row transactional audit. Preserve synchronous reclamation unchanged. Add PostgreSQL integration cases for status predicates, batching, idempotency, competing jobs, synchronous races and forced audit failure rollback. Run default/dev Maven verify and inspect reports. Preserve frontend, migrations, previous outputs, PDFs and .env using a new SHA256 baseline. Stop at 3.2A; no payment or later lifecycle work.

Status IN PROGRESS; verification NOT RUN yet.


## Implementation checkpoint

Added ReservationHoldExpiry service with existing Spring @Scheduled and @Transactional(REQUIRES_NEW). One tick handles at most app.partner.booking.expiry-batch-size (default 100, allowed 1-1000); app.partner.booking.expiry-interval-ms controls fixed delay and initial delay (default 60000ms, minimum 1000ms). A single CTE selects due HELD row IDs in expiry/UUID order, LIMIT/FOR UPDATE SKIP LOCKED, then conditionally updates only still-due HELD rows and returns their UUID/restaurant UUID. Each actual transition uses the existing RESERVATION_HOLD_EXPIRED audit action and empty details map within the same transaction. TIMESTAMPTZ/CURRENT_TIMESTAMP use absolute database instants; no local wall-clock conversion. No guest columns are read into the job or audit.

Reservations.java synchronous reclamation remains byte-for-byte unchanged. Its atomic UPDATE/RETURNING status predicate coordinates correctly with the scheduled row locks: it waits/rechecks rows changed by a worker and audits only rows it actually transitions. No Redis global job lock is added: independent workers can share the queue using PostgreSQL row ownership rather than serializing the entire system.

Extended PartnerReservationsIT with five expiry tests: 2-row configured batching/status exclusions/idempotency/audit data; two concurrent workers; explicit independently locked-row skipping with completion timeout; concurrent synchronous reclamation; and a forced PostgreSQL audit-trigger failure that rolls the whole batch back before a successful retry. The test interval is 1 hour to prevent background ticks racing deterministic fixture setup; calls use the real transactional service proxy. All run on PostgreSQL 16, no H2.

First default `mvn -B verify` PASS, 3:29 min, finished 2026-12-18 19:37:52 +05:30. PartnerReservationsIT 12/12 passed. Dev profile and final report inspection remain pending. No source changes after default verification.


## Final verification and decision

**Phase 3.2A: PASS locally. STOP; Phase 3.2B and later work NOT STARTED.**

| Verification | Actual result |
| --- | --- |
| `mvn -B verify` | PASS, 3:29 min, finished 2026-12-18 19:37:52 +05:30 |
| `mvn -B verify '-Dspring.profiles.active=dev'` | PASS, 1:45 min, finished 2026-12-18 19:40:22 +05:30 |
| Surefire XML | 6 tests, zero failures/errors/skips |
| Failsafe XML | 36 tests, zero failures/errors/skips: InfrastructureIT 18, PartnerReservationsIT 12, PhaseTwoIT 6 |
| Total per Maven command | 42 tests; five new expiry integration cases, not 42 new tests |
| Existing development database timer | Before startup: 1 due HELD, 0 expiry audit. Actual scheduled tick under resto_app: 1 EXPIRED, 1 expiry audit. Later ticks: still 1 audit, details empty JSON object |
| File preservation | SHA256 baseline PASS for all existing frontend files, earlier output reports, both original PDFs, all V1-V18 migrations and .env. No added frontend files |

Actual timer smoke used a temporary CLI-only 1000ms interval on the existing dev database. No reservation timestamps were manually edited and no synthetic reservation was inserted for the timer check: the due synthetic hold from Phase 3.1 was correctly reclaimed. The packaged app's runtime identity/privilege check passed as resto_app. The temporary fast instance was stopped; both default-interval local backend instances were restored on loopback 18080/18081. No API contract exports or frontend client generation were performed. Original reservation row remains present as EXPIRED, with its existing data preserved. Repeated timer observations did not create another audit.

Reviewed the expiry query, transaction boundary and synchronous counterpart for races: workers claim rows with database locks until update and all audits commit; other workers skip locked rows, while the existing synchronous UPDATE rechecks status after waiting. Only UPDATE RETURNING rows generate audit entries. A failure in any audit insert rolls the whole batch back; the next invocation can retry. No personal fields are read by the job; only reservation and tenant UUIDs enter the fixed audit action with empty details. No new HTTP endpoint, privilege, schema, dependency, payment or reservation lifecycle transition was introduced beyond HELD to EXPIRED.

## Files changed

- backend/src/main/java/com/infinitycorp/resto/partner/ReservationHoldExpiry.java — new scheduled, bounded transactional worker.
- backend/src/test/java/com/infinitycorp/resto/PartnerReservationsIT.java — five PostgreSQL expiry cases and isolated batch/interval test configuration.
- project-outputs/output14.md — implementation plan, evidence and handoff.

Ignored verification artifacts: tmp/phase32a-preservation.json, tmp/phase32a-default.log, tmp/phase32a-dev.log, tmp/phase32a_server.py and local startup/scheduled-smoke logs. No other source changes are attributed to this run. Reservations.java and AuditService remain unchanged; no migration or dependency changes. Test reports were inspected, not inferred from command exit alone.

## Acceptance checklist

- PASS: due HELD transitions to EXPIRED; unexpired HELD retained.
- PASS: CONFIRMED, ARRIVED and CANCELLED fixture rows retained, despite past hold expiry.
- PASS: configurable two-row test batches; repeated executions drain remaining rows and then do nothing, without duplicate audits.
- PASS: concurrent workers expire distinct rows exactly once; independently locked row skipped until its owner releases it.
- PASS: synchronous/scheduled race produces four expired rows and exactly four audit entries.
- PASS: forced database audit failure rolls back both selected status transitions and audit inserts; retry then succeeds.
- PASS: actual scheduled invocation, UTC database-instant comparisons, restricted runtime permissions and no audit personal details.
- PASS: frontend, existing reports, migrations, PDFs and secrets unchanged; no reset or data deletion.

## Limits and remaining Phase 3.2 work

Each tick processes one batch; large backlogs drain over later ticks or additional instances. Fixed delay is measured after completion, with the same configured initial delay. Runtime failures roll back and are surfaced through the existing Spring scheduler error handling; a later tick retries. The existing scheduler-selection warning and temporary Testcontainers Redis shutdown warnings remain; neither caused test failures. Performance at production reservation volumes was not benchmarked, and no speculative index migration was added.

Payment/deposit checkout, reservation payment webhooks, payment reconciliation, arrival/session creation, cancellation/refunds, no-show processing and final-bill advance adjustments remain unimplemented here. Any Phase 3.2B work requires its own instruction and business/payment policy; this task authorizes no continuation. Existing Phase 3.1 pre-release deployment issues remain in output13. Preserve this worker and its tests as the expiry foundation for later work.
