# Phase 3.2C — reservation deposit checkout initiation

## Inspection and plan

Read output13-output15, Reservations, OnlinePayments, ConfiguredGateway/PaymentGateway, partner security, schema and test conventions. Reuse PaymentGateway.create and its provider-supported checkout parameters; do not change bill checkout/settlement. V20 adds a separate tenant-bound deposit attempt table. Existing HOLD_CREATE scope authorizes initiation; no new arbitrary scope is introduced. Reject request fields, use stored reservation deposit only, require Idempotency-Key, verify active HELD/unexpired status and positive deposit. Persist intent before external call, then persist PENDING result and audit transactionally; uncertain calls fail closed without automatic retries. No confirmation, hold extension, settlement, webhook handling or frontend changes.

State IN PROGRESS. Verification not run yet. A separate committed intent is necessary because database rollback cannot undo an external order. One attempt per reservation prevents a new key bypassing uncertainty. In-progress/uncertain attempts require reconciliation before replacement; that workflow is outside this phase.

## Implemented contract and transaction decisions

`POST /api/partner/reservations/{reservationId}/deposit-checkout` uses the existing X-Partner-Key authentication chain and HOLD_CREATE scope. It requires an Idempotency-Key of 1-100 ASCII letters/digits or `._:-`. No request body is needed; an empty object is allowed, but any fields (including amount/merchant identity) are rejected with HTTP 400 VALIDATION. Amount comes exclusively from the tenant-scoped reservation snapshot, not current restaurant policy. Restaurant authority comes exclusively from the verified principal. Other keys within the same restaurant may initiate/replay a checkout when they have HOLD_CREATE; foreign restaurant IDs yield 404.

HTTP 200, Cache-Control no-store, returns `{paymentId,gatewayOrderId,provider,publicKey,amountPaise,currency}`. These are the existing gateway's provider-supported checkout parameters, not a newly invented hosted URL. Only a public checkout key is persisted/returned; no provider secret or guest information is sent by this service. Currency is INR. Gateway-returned amount/currency/references are checked before persistence.

V20 creates reservation_deposit_payment with composite tenant foreign keys to reservation and partner_key, positive BIGINT paise, INR constraint, unique restaurant/idempotency key, unique restaurant/reservation and unique provider/order reference. Runtime receives SELECT/INSERT/UPDATE, no DELETE/TRUNCATE. Normal bill payment tables and code are untouched. SUCCEEDED is accepted as a database status solely so already-paid attempts can be rejected; this phase contains no code that transitions to it.

The first short REQUIRES_NEW transaction locks/rechecks the active partner key, obtains a transaction advisory lock for the restaurant/idempotency key, locks the tenant reservation and checks HELD, current database-time expiry and positive stored amount. It commits an INITIATING attempt before the external call. Concurrent requests cannot claim a second order. An existing PENDING attempt with the same key returns its stored original parameters. Key reuse for another reservation conflicts; changing the key cannot bypass an existing attempt. Active/unexpired checks take precedence over replay.

Gateway creation reuses PaymentGateway.create(attempt UUID, snapshot paise). A failure or invalid response marks the durable attempt UNKNOWN and returns safe HTTP 503 PAYMENT_UNAVAILABLE without exposing provider exception text. A second short transaction stores a validated result as PENDING together with RESERVATION_DEPOSIT_CHECKOUT_CREATED audit (reservation/payment UUIDs only). Audit failure rolls that transaction back; the previously committed intent remains INITIATING, blocking automatic duplicate calls. A process crash has the same fail-closed behavior. This deliberately differs from wrapping a nontransactional external side effect in one rollbackable database transaction.

Reservation status, hold deadline and dining sessions are never written. After a provider response is persisted, a fresh active/unexpired check rejects a hold that expired during the call; its order stays recorded as PENDING for later handling, without declaring money received. Gateway order creation never confirms a reservation or succeeds a payment.

Errors: invalid/missing Idempotency-Key -> 400 INVALID_IDEMPOTENCY_KEY; invalid body fields -> 400 VALIDATION; missing/invalid partner credentials -> existing 401; missing scope -> 403; foreign/unknown reservation -> 404 NOT_FOUND; non-HELD or expired -> 409 RESERVATION_NOT_PAYABLE; zero -> 409 DEPOSIT_DISABLED; paid attempt -> 409 DEPOSIT_ALREADY_PAID; key reused on another reservation -> 409 IDEMPOTENCY_CONFLICT; different key on existing attempt -> 409 DEPOSIT_CHECKOUT_EXISTS; in-progress/uncertain attempt -> 409 DEPOSIT_CHECKOUT_UNCERTAIN. During an in-flight first request, concurrent duplicates may receive 409; after completion they reuse the original response. No automatic replacement/retry/reconciliation endpoint was added.

## Verification checkpoint

Initial default full verify passed with 6 unit + 44 integration tests, zero failures/errors/skips (BUILD SUCCESS, 1:50, finished 2026-12-18 21:23:24 +05:30). That run preceded the last audit/late-expiry test, missing-configuration unit test and final source review changes. It is not the final acceptance evidence. Both requested final commands are being rerun; final results will be recorded below.

The first expanded default run found one failure in the existing expiry batch test: the new slow-provider test left its deliberately due HELD fixture behind, so the global worker found an extra row. Checkout assertions themselves passed. Corrected the new test to drain that due fixture via existing synchronous availability reclamation, keeping the older expiry assertions unchanged. Both requested commands were restarted after this test-only fix. No application expiry behavior was changed to accommodate tests.

## Final verification and decision — PASS, Phase 3.2C only

The earlier IN PROGRESS checkpoints are superseded by these completed results. No source changes followed the final successful suites.

| Verification | Actual result |
| --- | --- |
| `mvn -B verify` from backend | BUILD SUCCESS; 1:31; finished 2026-12-18 21:27:18 +05:30 |
| `mvn -B verify '-Dspring.profiles.active=dev'` from backend | BUILD SUCCESS; reported elapsed 09:29 h; finished 2026-12-19 06:56:46 +05:30 |
| Surefire reports | 7 tests: BillingMathTest 1, CorrelationTest 1, ErrorContractTest 1, FoundationTest 2, PaymentConfigurationTest 1, UploadTest 1; zero failures/errors/skips |
| Failsafe reports | 45 tests: InfrastructureIT 18, PartnerReservationsIT 21, PhaseTwoIT 6; zero failures/errors/skips |
| Total per final command | 52 tests, not 52 new tests; both Maven logs and final XML inspected |
| Existing local database | Packaged app applied V20 successfully without reset; second instance validated schema current; Flyway version 20 success=true |
| Runtime identity/privileges | Both loopback backends 18080/18081 started as resto_app; existing read/write/audit-denial boot checks PASS. New table SELECT/INSERT/UPDATE available, DELETE/TRUNCATE denied |
| Actual local API/contract | Authenticated existing policy reads passed, negative policy update rejected without change; new checkout path and Idempotency-Key present in exported OpenAPI; anonymous checkout denied 401 |
| Provider call in persistent environment | NOT RUN deliberately: zero reservation_deposit_payment rows locally; no real/sandbox provider checkout claimed. Automated checkout tests use a fake PaymentGateway |
| Existing data preservation | PASS: complete ordered-row hashes unchanged for restaurant, dining_table, reservation, customer_order, bill, table_session and payment before/after migration and local checks |
| File preservation | PASS: frontend file inventory/content, output1-output15, both original PDFs, V1-V19, .env and existing main source unchanged against pre-task SHA256 baseline |
| Credential handling | .env remains ignored at .gitignore line 1; configured password/secret-value scan passed for changed/new source, exported API and this report |

The development run's unusually long elapsed time is reported as emitted by Maven, including a large wall-clock gap; it is not a performance result. It still completed all assertions with zero failures. Existing Redis shutdown/reconnect warnings and connection validation warnings were inspected; they did not fail tests. No assumption about the reason for the gap is needed for the acceptance decision. Final logs are ignored local artifacts tmp/phase32c-final-default.log and tmp/phase32c-final-dev.log; XML reports are under backend/target/surefire-reports and failsafe-reports.

## Focused acceptance checklist

| Requirement | Evidence | Result |
| --- | --- | --- |
| Stored reservation deposit reaches gateway exactly | Fake verifies 12345 paise; response and separate row match | PASS |
| Reject external amount/merchant authority | Actual HTTP forged amount and merchant body fields return 400 before gateway call | PASS |
| Partner authentication, scope and tenant isolation | Anonymous 401, read-only scope 403, foreign restaurant 404; tenant-bound SQL/composite FKs reviewed | PASS |
| Idempotent replay and concurrent duplicate protection | Same result on replay; concurrent request cannot create a second order; different-key bypass and key reuse across reservations rejected | PASS |
| Expired, zero and already-paid rejection | Zero, past deadline, CONFIRMED reservation and seeded SUCCEEDED attempt rejected with no gateway interactions | PASS |
| Provider failure is not a successful payment | Fake exception produces safe error and UNKNOWN attempt, no checkout audit; repeat does not call provider again | PASS |
| Missing configuration fails safely | PaymentConfigurationTest invokes actual ConfiguredGateway without credentials; 503 before any database order write | PASS |
| Audit/database atomicity after external side effect | Forced audit trigger failure leaves no PENDING result/audit; durable INITIATING intent blocks a duplicate call | PASS |
| No confirmation, deadline extension or session creation | Held status/deadline/session count assertions; slow response past expiry rejected while retaining provider order as PENDING | PASS |
| Bill payments isolated | Bill payment count unchanged by deposit initiation; existing PhaseTwoIT bill checkout/payment cases pass with the real configured development gateway | PASS |

Five checkout integration test methods were added to PartnerReservationsIT using PostgreSQL 16/Redis 7 Testcontainers and a Mockito fake for the existing PaymentGateway bean. Existing reservation/deposit-policy/expiry tests remain included. The separate PhaseTwoIT application context continues to use its existing configured gateway; the fake does not replace it globally. One unit test checks actual missing gateway configuration.

## Files changed or created

1. backend/src/main/resources/db/migration/V20__reservation_deposit_checkout.sql — additive separate payment-attempt schema and restricted runtime grants.
2. backend/src/main/java/com/infinitycorp/resto/partner/ReservationDepositCheckout.java — validation, durable idempotency claim, existing gateway invocation, safe result persistence and audit.
3. backend/src/main/java/com/infinitycorp/resto/partner/ReservationDepositCheckoutController.java — specified partner endpoint, no body-field authority, no-store checkout response.
4. backend/src/test/java/com/infinitycorp/resto/PartnerReservationsIT.java — five checkout cases and fake gateway scoped to this test context.
5. backend/src/test/java/com/infinitycorp/resto/PaymentConfigurationTest.java — actual missing-configuration failure test.
6. backend/api/openapi.json — exported from the running authenticated backend; no frontend generation.
7. project-outputs/output16.md — consolidated implementation plan, contract, decisions, actual verification and handoff.

Ignored verification helpers/baselines/logs remain under tmp. Prior main files including Reservations.java, OnlinePayments, ConfiguredGateway, expiry code and security configuration are byte-identical to baseline; dependencies and prior migrations are unchanged. Git status was inspected: the pre-existing repository roots remain untracked, so there is no trustworthy tracked diff baseline. Explicit source inventories and SHA256 comparisons identified this run's changes. No commit, reset, deletion, volume reset or credential rotation was performed.

## Security review, limitations and remaining work

Reviewed parameter binding, tenant predicates/composite FKs, active-key/scope checks, idempotency locks/uniqueness, persisted integer amount authority, safe error text and audit payloads. No provider secret, personal guest data, raw request body or partner key is logged or included in audit details by the new code. The checkout response contains only the provider public key, never its secret. The original payment provider and abstraction are reused without changing existing bill settlement/webhook/reconciliation behavior.

Successful intent creation does not make a reservation payable indefinitely. Expired holds cannot replay checkout; the deadline is not extended. A provider order may remain PENDING after expiry or after a response was lost; a gateway order is not proof of received money. Network/process/database failure after an external side effect can leave INITIATING/UNKNOWN requiring manual provider review by receipt UUID. No automatic retry, replacement, recovery/reconciliation, or deletion is safe without separately specified provider evidence and policy; one attempt per reservation deliberately blocks those bypasses. Production provider configuration and real hosted checkout execution were not verified in this task; existing gateway configuration restrictions remain unchanged.

No deposit webhook verification, settlement, reservation confirmation, payment success transition, hold-expiry policy change, refund/cancellation, arrival/session creation, GST advance adjustment or frontend work was implemented. These remain separately authorized future work. STOP after Phase 3.2C; Phase 3.2D/webhook integration NOT STARTED.
