# Phase 3.3A — loyalty foundation

## Inspection and plan

Read output13-output17 and current restaurant/session/order/billing/audit/security/normalization implementations. Local Flyway V21 successful; customer_order exists but there are no customer loyalty/account/ledger tables. QR tokens identify a dining session, not a verified customer phone. Reuse existing OWNER/MANAGER /api/admin boundary, explicit tenant predicates/composite foreign keys, AuditService and staff E.164 canonicalization. Do not expose a customer phone lookup or bind a QR session to a loyalty identity without identity verification. No Phase 3.2 rewrite.

Plan: V22 adds disabled/unconfigured tenant policy, unique canonical phone accounts, immutable signed integer transaction ledger and derived balance view. Only manual administrative adjustment is exposed. EARN/REDEMPTION/REVERSAL are schema types for future phases, not automatic workflows. Policy stores explicit earning and redemption ratio pairs and an explicit expiry mode; no default conversion, percentage, ratio or expiry period. Enabled policy requires complete values. No earning/redemption/refund/expiry hooks, scheduler, frontend change or new dependency.

Balance is SUM of immutable deltas, not an editable column. A narrowly scoped trigger serializes accounts using a protected revision token (not a balance), checks policy and balance limits, and rejects negative/overflow balances. Runtime cannot edit that token or mutate ledger rows. Trigger function is SECURITY DEFINER solely for the protected revision write, has a fixed search path with pg_catalog first and pg_temp last, fully qualified table references and no direct PUBLIC/runtime EXECUTE grant. Existing [PostgreSQL function-security guidance](https://www.postgresql.org/docs/16/sql-createfunction.html) and [transaction isolation semantics](https://www.postgresql.org/docs/16/transaction-iso.html) informed this boundary; actual runtime/negative tests verify it.

State IN PROGRESS; verification pending. Preserve prior reports, frontend, PDFs, .env and V1-V21 against pre-task hashes. Stop at 3.3A.

## Implementation and contracts

All routes are under `/api/admin/loyalty` and reuse the existing active OWNER/MANAGER JWT boundary plus service-level checks. Partner keys and QR guest tokens cannot substitute for staff authentication. No security configuration was broadened, and no customer-facing endpoint exists. Phone knowledge alone is not proof of customer identity; this phase deliberately creates no guest-to-account binding.

| Method/path | Contract |
| --- | --- |
| GET /policy | `{enabled,earnSpendPaise,earnPoints,redeemPoints,redeemValuePaise,expiryMode,expiryDays}`; absent row reads false/null/null/null/null/UNCONFIGURED/null |
| PUT /policy | Same fields. enabled and expiryMode required; supplied ratio values must be positive BIGINT integers. Enabling requires all four values and an explicit NEVER or DAYS choice. DAYS requires positive integer expiryDays; other modes prohibit expiryDays. Disabled draft configuration may be partial. Returns the policy and records audit transactionally |
| POST /accounts | `{phone}` (1-64 characters, explicit international E.164 with existing whitespace/parenthesis/hyphen normalization). Idempotent find-or-create in authenticated restaurant. Returns `{id,pointsBalance,createdAt}` without echoing the phone |
| GET /accounts/{id} | Tenant-scoped account/current derived balance; foreign or missing UUID -> 404 |
| GET /accounts/{id}/transactions | Most recent 100 immutable entries, newest timestamp/UUID first. Balance always uses the complete ledger, not this bounded history |
| POST /accounts/{id}/adjustments | Idempotency-Key of 1-100 ASCII letters/digits or ._:-; body `{pointsDelta,reason,orderId?,billId?}`. Nonzero exact signed BIGINT integer and nonblank reason <=300 required. Returns original immutable entry on exact replay; mismatched account/delta/reason/references -> 409 IDEMPOTENCY_CONFLICT |

Successful responses use HTTP 200 and Cache-Control no-store. Points/ratio/expiry integer parsing rejects fractions, quoted numbers and overflow. Zero adjustment or invalid fields -> 400; disabled/unconfigured program -> 409 LOYALTY_DISABLED; negative/overflow resulting balance -> 409 INVALID_LOYALTY_BALANCE; invalid phone -> existing 400 INVALID_PHONE. Missing/invalid staff credentials -> 401; disallowed staff -> 403. Tenant authority never comes from body fields. Optional order/bill IDs are tenant-validated and composite-FK constrained; if both are supplied they must refer to the same dining session. These references are administrative context, not automatic earning/redemption.

Ratios are stored as explicit integer pairs: earnPoints per earnSpendPaise, and redeemValuePaise per redeemPoints. No calculation, rounding, earning percentage or conversion rate is executed in this phase. NEVER is an explicit administrator choice, not a default. DAYS stores a period but creates no expiry job or automatic ledger operation. Enabling is a configuration-readiness flag and permits manual adjustments; it does not activate a later-phase earning/redemption engine. An idempotent replay remains a read of the original entry after disabling; new changes are blocked. Account preparation and historical reads are allowed while disabled.

## Data, concurrency and audit decisions

V22 is additive: loyalty_policy, loyalty_account, loyalty_transaction, a derived loyalty_account_balance view, per-account ledger index and guards. Canonical phone uniqueness is restaurant-scoped. Ledger types EARN, REDEMPTION, ADJUSTMENT and REVERSAL, signed BIGINT deltas, nonzero/sign checks, transaction timestamps and optional composite tenant order/bill/actor/account references are stored. ADJUSTMENT requires an actor. No API accepts a transaction type; the only posting operation hardcodes ADJUSTMENT. Schema-only tests exercise the other types without implementing product workflows.

Current balance is the exact sum of all deltas, constrained to 0..Long.MAX_VALUE. There is no balance column or balance-edit route. Runtime cannot update accounts or their concurrency revision, mutate/delete/truncate ledger rows, or update the aggregate view. Normal privileged UPDATE/DELETE/TRUNCATE also hit immutable-ledger triggers; this is not a claim a database superuser cannot change schema or disable triggers.

Posting takes a tenant/idempotency advisory transaction lock, then a shared policy lock and account row lock. A unique restaurant/key constraint backs duplicate protection. The insert trigger checks active policy and changes the protected account revision before summing/checking deltas. This serializes direct SQL writers too; at Repeatable Read a stale writer fails with 40001 instead of spending a stale balance. The revision is not cached points and cannot bypass the ledger. Trigger SQL is fixed and schema-qualified, cannot be directly executed by runtime, and never interpolates request data.

Manual insertion and AuditService.log(LOYALTY_POINTS_ADJUSTED) share one application transaction. Audit details contain only transaction UUID and signed points delta, not phone, free-text reason, credential or idempotency header. The immutable ledger keeps the reason/actor/reference for authorized review. Policy writes use LOYALTY_POLICY_CHANGED in the same transaction. Forced audit failure and outer rollback tests verify both ledger/balance and configuration roll back.

## Verification checkpoint

The first targeted command failed at test compilation because wildcard Testcontainers imports made @Container ambiguous. Replaced the wildcard with explicit PostgreSQLContainer/GenericContainer imports. No test was bypassed. Rerun `mvn -B '-Dit.test=LoyaltyIT' verify` PASS: 7 unit + 9 loyalty integration tests, zero failures/errors/skips; 1:45, finished 2026-12-19 12:53:23 +05:30. Both complete required Maven profiles are now running; final evidence follows below.

Initial full default verification PASS: 71 tests, 2:46, finished 12:57:25 +05:30. Final function review explicitly placed pg_temp last in the trigger search path. The following development run used that final migration and passed; the default profile is repeated against the same final SQL rather than treating the older run as final evidence. No existing migration was changed; V22 had not yet been applied to the persistent local database.

## Files created/changed and remaining scope

Created: backend/src/main/resources/db/migration/V22__loyalty_foundation.sql; backend/src/main/java/com/infinitycorp/resto/loyalty/LoyaltyJson.java, LoyaltyPolicy.java, LoyaltyAccounts.java, LoyaltyController.java; backend/src/test/java/com/infinitycorp/resto/LoyaltyIT.java; project-outputs/output18.md. Backend API export backend/api/openapi.json will be refreshed from the running app. No existing Java class, dependency, security chain or Phase 3.2 implementation was edited.

This is a foundation/admin correction API, not customer authentication or a points marketing program. Phone ownership/consent and customer-to-session identity must be specified before customer access or automatic earning. No conversion, earning, bill redemption, refund reversal, expiry execution, tier, recommendation, UI/client generation or Phase 3.3B is implemented. Ratios/expiry configuration must not be interpreted as an already running earning/redemption/expiry engine. No points rule is backfilled into restaurants or existing bills.

The balance view sums the complete ledger on each read. High-volume performance has not been benchmarked; no mutable balance cache or Redis consistency mechanism is introduced. History endpoint is bounded to the most recent 100 entries and has no pagination in this phase. Runtime role protections and ordinary immutable triggers do not protect against a database superuser altering schema/disabling triggers. Existing Phase 3.2 operational/provider limitations remain in output17.

## Final verification — PASS, Phase 3.3A only

Earlier IN PROGRESS/checkpoint wording is superseded by these completed results. No main/test/migration source changed after the final successful runs.

| Check | Actual result |
| --- | --- |
| Final `mvn -B verify` from backend | BUILD SUCCESS; 2:05; finished 2026-12-19 13:03:02 +05:30; tmp/phase33a-final-default.log |
| `mvn -B verify '-Dspring.profiles.active=dev'` from backend | BUILD SUCCESS; 2:38; finished 2026-12-19 13:00:09 +05:30; tmp/phase33a-dev.log; includes final V22 search path |
| Surefire XML, both profiles | 7 tests; BillingMathTest 1, CorrelationTest 1, ErrorContractTest 1, FoundationTest 2, PaymentConfigurationTest 1, UploadTest 1; zero failures/errors/skips |
| Failsafe XML, both profiles | 64 tests; InfrastructureIT 18, LoyaltyIT 9, PartnerReservationsIT 31, PhaseTwoIT 6; zero failures/errors/skips |
| Total per final command | 71 tests, not 71 new tests; logs and XML inspected |
| Clean schema | PASS: PostgreSQL 16 Testcontainers migrated through V22; new runtime trigger/constraints execute successfully, not merely SQL parsing |
| Persistent local migration | PASS: packaged dev app applied V22 once; Flyway history version 22 success=true, previous history validates; no repair, reset, drop or volume deletion |
| Actual application identity | resto_app; existing runtime read/write/audit-denial startup checks PASS |
| Actual local HTTP | Owner GET returns disabled/unconfigured policy and no-store; anonymous denied 401; enabling without ratios rejected 400; invalid phone rejected 400; repeated GET unchanged |
| Actual runtime privileges | Policy SELECT/INSERT/UPDATE; accounts and ledger SELECT/INSERT only; balance view SELECT only. DELETE/TRUNCATE false for all four; accounts/ledger UPDATE false. SET LOCAL ROLE resto_app successfully reads view |
| Guard metadata | SECURITY DEFINER true; fixed search_path=pg_catalog, pg_temp; direct resto_app EXECUTE false |
| Existing data | PASS: complete canonical row hashes/counts unchanged for 22 existing business/financial tables, including reservation/deposit/refund/application/payment records |
| New persistent loyalty data | Policy/account/transaction row counts all zero; no real business rates or customer balances introduced |
| Source/files | PASS: all previous main/test Java source, V1-V21, output1-output17, original PDFs, frontend inventory/content and .env unchanged; only existing backend/api/openapi.json refreshed |
| Secrets | .env still ignored at .gitignore line 1; configured password/secret/encryption-key value scan PASS for new source, API export and report |

The temporary loopback dev backend was started for migration/HTTP/identity checks, then stopped to restore the initially stopped backend state. No existing frontend/service was stopped. Backend-only OpenAPI export includes the new admin paths and staffBearer security; existing reservation Hold depositPaise and existing Request amountPaise schemas remain intact. No frontend API client was regenerated. Existing scheduler-selection and temporary Testcontainers Redis shutdown warnings did not fail tests.

## Acceptance evidence

| Requirement | Implementation and actual evidence | Result |
| --- | --- | --- |
| Tenant account isolation and phone uniqueness | loyalty_account composite/phone keys; formatted/canonical concurrent create yields one ID per restaurant, same phone in another restaurant yields independent ID; foreign reads/history denied | PASS |
| Transaction idempotency | UNIQUE restaurant/key plus advisory lock and payload comparison; repeated/concurrent adjustments create one entry/audit; reused key with different amount/account rejected | PASS |
| Immutable ledger and non-editable balances | Runtime and ordinary privileged UPDATE/DELETE/TRUNCATE attempts fail; account revision/view updates denied; derived SUM unchanged | PASS |
| Correct signed integer balances | +100,-25,+5 ->80; overdraw/zero/overflow rejected; Long.MAX_VALUE retained exactly; schema types/sign checks and native-role postings verified | PASS |
| Concurrency | Two competing -80 debits from 100 yield one success; duplicate +5 returns one ID; Repeatable Read stale writer rejected 40001 and balance stays correct | PASS |
| Policy defaults and validation | Disabled/null ratios/UNCONFIGURED expiry; incomplete enabling, nonpositive ratios and contradictory expiry rejected; explicit DAYS/NEVER accepted; disabled blocks new changes | PASS |
| Administrative authorization | Actual OWNER/MANAGER JWT workflow; WAITER/CASHIER 403, anonymous/partner/guest credentials 401; forged restaurant/balance fields cannot change tenant or override derived balance | PASS |
| Integer request validation | Fractional, quoted, missing, zero and overflowing deltas return safe 400; no SQL/stack details in responses | PASS |
| Order/bill references | Valid own-session references retained; foreign tenant and mismatched-session references rejected; direct foreign-tenant FK insertion fails | PASS |
| Audit atomicity | Forced adjustment and policy audit failures roll back ledger/balance/config; outer transaction rollback removes points and audit together | PASS |
| Completed Phase 3.2 remains intact | All 31 reservation/payment lifecycle tests and 6 existing product/bill tests pass; old source/data hashes unchanged | PASS |
| No later-phase behavior | Only ADJUSTMENT posting API; no order/bill/refund/session hooks or scheduler added, no earning/redemption/reversal engine or frontend change | PASS |

Nine new PostgreSQL/Redis integration methods run with the existing Testcontainers conventions. Fixture ratios/expiry values are synthetic test inputs, not application defaults or persisted restaurant policy. Schema-only EARN/REDEMPTION/REVERSAL fixture inserts verify the storage model; no production API or automatic workflow exposes those operations.

Security review covered authenticated tenant authority, object/reference scoping, role guards, SQL parameter binding, canonical phone privacy, immutable ledger privileges, trigger execution boundary/search path, concurrent balance limits, integer overflow and transactional audit. Phone values are not echoed in account responses or written to audit details; Identify.toString is redacted. No credential or personal phone value was printed by verification helpers. No customer-facing phone lookup or unsupported claim of phone ownership was introduced.

Final changed-file inventory: six new source/test/migration files listed above, new output18.md, and refreshed backend/api/openapi.json. Existing repository roots remain untracked, so Git alone cannot provide a trusted diff baseline; pre-task hashes and explicit file inventories verified preservation. Ignored test logs, hashes and verification helpers are under tmp; no separate Markdown plan/checklist/report was created. No commit, credential rotation or system configuration change was made.

STOP: Phase 3.3A foundation complete for the verified scope. Automatic loyalty earning, bill redemption, refund-related reversal and Phase 3.3B remain NOT IMPLEMENTED and were not started.
