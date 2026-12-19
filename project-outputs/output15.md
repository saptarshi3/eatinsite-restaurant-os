# Phase 3.2B — reservation deposit policy

## Inspection and implementation plan

Read output13/output14 and current Reservations/PartnerController, V18 restaurant/reservation schema, security, Money/BillCalculator and OnlinePayments. Reservations already have nonnegative BIGINT deposit_paise default 0; restaurant has no reservation deposit policy. Latest migration V18. Reuse OWNER/MANAGER JWT admin boundary, audit and integer long paise conventions. Fixed deposit needs no multiplication, rounding or GST calculation; do not invoke billing tax/advance utilities for a policy snapshot.

Plan: V19 adds restaurant.reservation_deposit_paise default 0 with nonnegative constraint, leaving existing reservation values intact. Add tenant-scoped admin GET/PUT policy service/controller with strict integer validation and transactional audit on change. Read stored policy under a restaurant row share lock inside each successful hold-attempt transaction, insert explicit deposit snapshot and add depositPaise to hold response. Preserve partner request schema, ignoring forged deposit input as authority. Test tenant/security/input/snapshot and transaction rollback with PostgreSQL; run both Maven profiles, inspect reports, safely upgrade local DB and verify preservation. Stop at 3.2B; no payment integration.

State IN PROGRESS. Tests not run yet.


## Implementation checkpoint

Added V19__reservation_deposit_policy.sql (one nonnegative BIGINT restaurant column, default 0; no reservation backfill). ReservationDepositPolicy provides tenant-scoped read/update and a mandatory-transaction snapshot read using FOR SHARE. Updates use FOR UPDATE and record RESERVATION_DEPOSIT_POLICY_CHANGED with previous/new paise strings in the same transaction; identical writes create no duplicate change audit. Existing Hold response adds depositPaise; every successful hold attempt reads the stored policy and inserts that exact long value into deposit_paise. No request deposit input is consumed.

GET/PUT /api/admin/reservation-deposit-policy reuse the existing OWNER/MANAGER JWT security boundary. PUT body is {"depositPaise": <nonnegative JSON integer>}; null/missing/fractional/quoted/out-of-BIGINT values rejected. Zero disables required deposits. Values are exact signed-64-bit paise (0 through Long.MAX_VALUE), consistent with existing money types; no provider cap, multiplication, percentage, rounding or tax treatment is invented. Policy is fixed per reservation, independent of party size.

Four added PostgreSQL integration tests cover defaults, independent restaurant policies, immutable zero/nonzero hold snapshots, owner/manager HTTP success, anonymous/WAITER/CASHIER/partner administration denial, forged tenant/deposit payloads, invalid inputs and BIGINT boundary, database check enforcement, audit-trigger failure rollback, outer-transaction rollback and idempotent repeated policy writes. Verification pending.

## Final decision — PASS (Phase 3.2B only)

The checkpoints above describe intermediate states. Implementation and final verification are now complete. No Phase 3.2C or payment integration was started.

## API and schema contracts

- Authenticated OWNER/MANAGER GET `/api/admin/reservation-deposit-policy` returns HTTP 200 with `{"depositPaise":0}` (or the restaurant's configured value).
- OWNER/MANAGER PUT at the same path accepts `{"depositPaise":12345}` and returns HTTP 200 with the resulting policy. Tenant comes exclusively from the authenticated principal; a supplied restaurantId cannot select another tenant. Zero disables the deposit requirement for future holds.
- Missing/null, negative, fractional, quoted and out-of-range amounts return the existing safe HTTP 400 validation contract. Anonymous/partner-only administration returns 401; authenticated disallowed staff returns 403. Service authorization also enforces the admin role.
- Existing POST `/api/partner/reservations` request contract is unchanged. Successful HTTP 201 Hold responses now include `depositPaise`. Unknown partner-supplied deposit fields cannot override the stored policy. The hold remains HELD; the amount is a requirement snapshot, not payment evidence.
- V19 adds `restaurant.reservation_deposit_paise BIGINT NOT NULL DEFAULT 0 CHECK (... >= 0)`. Existing `reservation.deposit_paise` is reused without backfill. Updates never recalculate historical reservations.
- Policy updates lock the restaurant FOR UPDATE. Hold snapshot reads use FOR SHARE inside the actual hold transaction, retaining the lock until insertion/audit commit. These locks serialize policy changes with snapshots. There is no separate automated policy-update-versus-hold race test; sequential immutable snapshots and existing booking concurrency tests passed.
- Audit action `RESERVATION_DEPOSIT_POLICY_CHANGED` records only previous/new integer paise values and existing actor/restaurant identifiers. Configuration and audit share one transaction. Repeating the identical setting makes no change and emits no additional change audit.
- OpenAPI was exported from the authenticated running backend to `backend/api/openapi.json`. Explicit schema names ReservationDepositPolicy/ReservationDepositPolicyUpdate avoid collision with the pre-existing generic Request schema used for refund amounts. A regression assertion verifies the existing amountPaise schema is preserved.

## Actual verification results

Final commands ran from `backend` after the last source/test changes:

| Command/check | Actual result |
| --- | --- |
| `mvn -B verify` | PASS / BUILD SUCCESS; 1:27; finished 2026-12-18 20:01:05 +05:30 |
| `mvn -B verify '-Dspring.profiles.active=dev'` | PASS / BUILD SUCCESS; 1:17; finished 2026-12-18 20:02:24 +05:30 |
| Surefire XML inspection | PASS: BillingMathTest 1, CorrelationTest 1, ErrorContractTest 1, FoundationTest 2, UploadTest 1; 6 total, zero failures/errors/skips |
| Failsafe XML inspection | PASS: InfrastructureIT 18, PartnerReservationsIT 16, PhaseTwoIT 6; 40 total, zero failures/errors/skips |
| New deposit cases | PASS: four PostgreSQL Testcontainers test methods within PartnerReservationsIT, including security and transactional failure cases |
| Existing local database upgrade | PASS: packaged application applied V19 successfully; second instance found schema current; Flyway history version 19 success=true |
| Local column verification | PASS: bigint, NOT NULL, default 0; no local restaurant policy changed from zero |
| Packaged application on loopback 18080/18081 | PASS: both started under dev profile; runtime identity resto_app; existing runtime read/write and audit-denial checks PASS |
| Actual local API smoke | PASS: owner JWT GET returns zero; anonymous GET denied; authenticated negative PUT rejected and policy unchanged; updated OpenAPI accessible |
| Existing local reservation deposits | PASS: ordered reservation ID/deposit snapshots identical before/after migration and smoke checks |
| Preservation | PASS: SHA256 baseline unchanged for existing frontend files, output1-output14, original PDFs, V1-V18 and .env; frontend file inventory unchanged |
| Secret storage | PASS: `git check-ignore -v .env` resolves to .gitignore line 1; no credentials added to this report or source |

Both final Maven runs executed 46 tests each. Maven logs are ignored local artifacts `tmp/phase32b-default.log` and `tmp/phase32b-dev.log`; final XML reports are under backend/target/surefire-reports and failsafe-reports. Expected forced-failure test logs and existing shutdown warnings did not produce test failures. Successful local configuration writes and new bookings were exercised in disposable PostgreSQL Testcontainers, not by altering existing restaurant policy/data in the persistent development database.

## Short acceptance checklist

| Requirement | Implementation/evidence | Result |
| --- | --- | --- |
| Disabled by default; fixed integer INR paise | V19, policy service, default and integer-boundary tests | PASS |
| Independent tenant settings | Principal-scoped queries; two-restaurant and forged restaurantId tests | PASS |
| OWNER/MANAGER only; partner cannot administer | Existing security boundary plus service guard; real HTTP JWT/partner negative tests | PASS |
| Partner cannot control calculated deposit | Stored policy snapshot inside Reservations.hold; forged deposit request test | PASS |
| Return snapshot; preserve existing amounts after updates | Hold.depositPaise and explicit INSERT; zero/nonzero historic snapshot tests and local baseline | PASS |
| Reject invalid/negative amounts | Strict integer deserializer, validation, service guard, DB check; malformed and overflow tests | PASS |
| Configuration audit and atomic rollback | Existing AuditService; forced audit DB failure and outer rollback tests | PASS |
| Preserve existing booking/expiry workflows | All existing reservation/expiry tests included in both full Maven runs | PASS |
| Backend only, no payment lifecycle work | Changed-file review and preservation hashes | PASS |

## Files created or changed

1. `backend/src/main/resources/db/migration/V19__reservation_deposit_policy.sql` — new restaurant policy column only.
2. `backend/src/main/java/com/infinitycorp/resto/partner/ReservationDepositPolicy.java` — tenant-scoped policy, authorization, locked snapshot and transactional change audit.
3. `backend/src/main/java/com/infinitycorp/resto/partner/ReservationDepositPolicyController.java` — GET/PUT contract and strict integer input validation.
4. `backend/src/main/java/com/infinitycorp/resto/partner/Reservations.java` — inject policy, snapshot during hold insertion and return depositPaise.
5. `backend/src/test/java/com/infinitycorp/resto/PartnerReservationsIT.java` — four deposit tests and API schema regression assertion.
6. `backend/api/openapi.json` — actual backend API contract export; no frontend client regeneration.
7. `project-outputs/output15.md` — plan, implementation and final evidence.

Ignored local helpers/baselines/logs under tmp supported verification; no separate report/checklist files were created. Git inventory still shows the repository roots as untracked (the pre-existing state), so a conventional tracked diff is unavailable. Explicit source review and preservation baselines were used; nothing was committed, deleted or reset.

## Security review and remaining limitations

Reviewed authorization at HTTP/service boundaries, tenant binding, parameterized SQL, exact integer amounts, snapshot transaction boundaries, audit atomicity and safe invalid-input responses. No provider credentials, guest details, passwords or tokens were added to policy audits. Runtime credentials and existing volumes were preserved. Existing migrations, payment/billing implementation, synchronous/automated expiry, frontend and previous reports remain intact.

The accepted range is nonnegative signed BIGINT paise, matching existing Java long/database money storage. Any later payment-provider transaction limits must be validated by that integration before checkout; no provider limits or GST rules are invented here. Policy-vs-hold lock contention/load has not been benchmarked. No checkout, payment webhook, deposit confirmation, advance-GST treatment, refunds/cancellation, arrival/session creation, no-show handling or frontend policy UI exists in this change. Historical Phase 3.1 deployment limitations remain documented in output13.

STOP: Phase 3.2B complete. Later payment integration remains outside this task and requires a separate instruction.
