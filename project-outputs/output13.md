# Phase 3.1 — partner authentication and reservation holds

## Current state and implementation plan

Backend-only authorization from the uploaded Phase 3.1 brief supersedes prior prohibition on starting Phase 3.1. Frontend preserved by a 254-file SHA256 baseline after saving interrupted work to output12. Existing source has real JWT staff authentication, active-role/token-version checks, OWNER/MANAGER admin security, explicit tenant principals, transactional audit and safe ProblemDetail infrastructure. The brief's historical claim that staff auth is absent is stale. Existing V1 is a marker; V2 adds btree_gist, composite tenant keys and resto_runtime privileges. Local history V1-V17 and dev repeatable all successful. Do not edit prior migrations; use V18. Existing Java 21/Boot 3.5.8/Maven PostgreSQL/Redis Testcontainers conventions retained.

Plan: implement one-time partner secrets and hash-only lifecycle behind actual staff admin; separate partner filter chain and Redis limits; V18 reservation ranges/composite constraints; availability and per-candidate REQUIRES_NEW hold transactions with synchronous expired-hold reclamation; meaningful PostgreSQL/HTTP concurrency/security tests; default and dev verification; local upgrade without data reset; final security/preservation review. No payment/arrival/scheduled expiry or Phase 3.2.

Decisions: X-Partner-Key header; opaque UUID identifier plus 256-bit random secret; SHA256 of random secret only; rotation replaces secret on same integration and invalidates previous credentials; no credential cache. Scopes AVAILABILITY_READ and HOLD_CREATE. Explicit offset timestamps mandatory, UTC response; default booking duration 120 minutes, default hold lifetime 15 minutes; configurable bounds. Availability is a snapshot, exclusion constraint is final authority. Restaurant identity exclusively from verified key. HTTP tests must confirm mixed staff/guest identities cannot substitute. Status IN PROGRESS; results not yet run.


## Implementation checkpoint

Created V18__partner_reservation_holds.sql and partner package: PartnerPrincipal, PartnerKeys, PartnerSecurity, Reservations, PartnerController. No existing SecurityConfig relaxation; separate order-0 chain covers only /api/partner. Admin endpoints remain under existing OWNER/MANAGER JWT rules. API secret record redacts toString; responses containing one-time secret have Cache-Control no-store. Listing omits hash/secret. Last-used writes have a one-minute conditional update. Redis limiter is shared infrastructure with distinct partner buckets, hashed key/IP bucket identifiers and remoteAddr only; forwarded headers remain disabled.

V18 adds partner_key metadata and reservation.during TSTZRANGE, composite restaurant/table/key/session foreign keys, finite nonempty [start,end) checks, positive party size and active HELD/CONFIRMED/ARRIVED GiST exclusion. Runtime receives SELECT/INSERT/UPDATE only on new tables. No historical migration edited. Only HELD creation and synchronous HELD→EXPIRED reclamation implemented; later statuses are schema-compatible values only.

Initial full verify PASS 1:54 min, 6 unit plus 30 integration tests; new PartnerReservationsIT had 6 passing tests. An additional HTTP admin/validation test has since been added and awaits final rerun. PostgreSQL container migration V18 succeeded from a clean schema. Final dev/default suites, local upgrade and actual-runtime HTTP verification still pending. Do not infer acceptance from this checkpoint.

Transaction design checked against PostgreSQL range/exclusion documentation (https://www.postgresql.org/docs/current/rangetypes.html) and Spring REQUIRES_NEW semantics (https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html). Each insertion transaction completes before returning success; only SQLSTATE 23P01 is retried, and the failed transaction is already rolled back. Audit is in the same insertion transaction. Revocation is rechecked under a key row share lock during holds/availability, so administrative revocation serializes against an in-flight hold. Rotation replaces hash without changing scopes/integration identity; requests authenticated before rotation may complete, but all subsequent authentication checks the replacement hash. No credential cache.


## HTTP contracts and configuration

| Method/path | Authentication | Request/result |
| --- | --- | --- |
| POST /api/admin/partner-keys | active OWNER/MANAGER JWT | label (1-100), nonempty scopes subset; 201 {id,prefix,secret}, no-store; full credential returned once |
| GET /api/admin/partner-keys | active OWNER/MANAGER JWT | own restaurant metadata only, no hash/secret; scopes serialized as strings |
| POST /api/admin/partner-keys/{id}/rotate | active OWNER/MANAGER JWT | 200 replacement one-time credential, no-store; old secret invalid immediately for new authentication |
| DELETE /api/admin/partner-keys/{id} | active OWNER/MANAGER JWT | 204 idempotent own-key revocation; foreign/unknown IDs 404 |
| GET /api/partner/availability | X-Partner-Key + AVAILABILITY_READ | startAt/endAt with explicit offset, partySize 1-50; own suitable tableId/tableNumber/capacity list |
| POST /api/partner/reservations | X-Partner-Key + HOLD_CREATE | guestName, E.164 guestPhone, partySize, offset startAt, optional durationMinutes and optional tableId; 201 committed {id,tableId,tableNumber,startAt,endAt,status,holdExpiresAt} |

Offset timestamps normalize to UTC Instants in responses. No guest details are echoed in hold responses or audit payloads. Request restaurantId fields are ignored as authority; all SQL uses principal restaurantId. Explicit foreign tableId fails scoped lookup. Returned availability is a snapshot, not a promise that bypasses the exclusion constraint.

Properties (no new secrets): app.partner.rate.key-limit=120, invalid-ip-limit=30, window-seconds=60 (under app.partner.rate); app.partner.booking.hold-minutes=15, default-duration-minutes=120, max-duration-minutes=240, max-days-ahead=365. Hold TTL must be 1-60 minutes; booking maximum <=1440 minutes and future horizon <=730 days. Invalid configuration fails startup. No trusted proxy is configured; server.forward-headers-strategy remains none, and the limiter uses request remote address only.

Error contracts: missing header UNAUTHORIZED/401; malformed/unknown/wrong/revoked credential INVALID_PARTNER_KEY/401 with the same safe detail; missing scope FORBIDDEN/403; binding/body validation VALIDATION/400; invalid semantic range INVALID_BOOKING_RANGE/400; invalid party INVALID_PARTY_SIZE/400; exhausted candidates NO_TABLE/409; foreign table/key NOT_FOUND/404; rate bucket exhausted RATE_LIMITED/429. Unhandled DB errors pass through existing safe generic handler, never raw SQL. No reservation-read endpoint exists, so RESERVATION_NOT_FOUND is not invented as an unused API.

## Preservation observation

The initial frontend baseline captured 254 files. A later read-only hash check detected changes in six files (LiveDining.tsx, LiveReceipt.tsx, recipely.css, OrderTimeline.tsx, QrShell.tsx, WelcomePage.tsx). This backend execution issued no frontend edits after the baseline. Treat these as concurrent external changes; preserve them, do not revert or regenerate frontend artifacts. The phase can assert zero frontend writes by this implementation, but cannot assert the whole workspace frontend stayed byte-identical. This is recorded rather than falsely marking preservation PASS.


## Final automated verification

After final input validation/authentication error handling changes:

- `mvn -B verify`: PASS, 1:34 min, finished 2026-12-18 19:19:46 +05:30.
- `mvn -B verify '-Dspring.profiles.active=dev'`: PASS, 1:49 min, finished 2026-12-18 19:21:39 +05:30.
- Each run: 6 unit + 31 integration tests, zero failures/errors/skips. Surefire/Failsafe XML inspected. InfrastructureIT 18, PhaseTwoIT 6, PartnerReservationsIT 7. Existing 6 unit tests remain green. New partner suite explicitly uses dev profile with isolated PostgreSQL 16/Redis 7 containers; test rate window is 3 seconds, production default remains 60 seconds.

New test evidence: valid/invalid/rotated/revoked keys; hash-only row and captured-log secret absence; redacted issued-record string; safe admin list and no-store one-time responses; unauthenticated admin denial and waiter service denial; actual JWT HTTP admin create/list/rotate/revoke; partner scope denial; staff JWT cannot substitute for partner key; query/body restaurant forgery stays in authenticated tenant; cross-tenant table and key identifiers denied; direct composite FK enforcement; direct GiST overlap rejection; half-open adjacent bookings; smallest suitable allocation; capacity rejection; invalid/reversed/empty ranges and party sizes; fractional JSON party size rejected rather than silently truncated; local timestamps without an offset rejected; synchronous expiry and audit; 4 concurrent requests for 2 tables yield 2 distinct committed holds and 2 NO_TABLE responses, with zero active overlap pairs; key/IP rate limits and recovery; role-scoped key writes; forced audit failure rolls back reservation insert; key/audit creation rollback.

Security review also added safe 503 PARTNER_UNAVAILABLE for database authentication failures before MVC advice, Retry-After for 429 responses, null-scope validation, and PostgreSQL microsecond normalization so returned booking instants match stored ranges. No production-configured secret was hardcoded. Redis outages use the existing fail-closed authentication limiter. Exhaustive infrastructure-failure injection is not claimed.

Maven logs remain ignored under tmp/phase31-final-default.log and tmp/phase31-final-dev.log. Expected Redis reconnect warnings after temporary container shutdown and the existing scheduler-bean warning did not cause test failures. No further main-source changes after these final suites.


## Existing-database upgrade and actual runtime evidence

PASS: packaged app startup applied V18 to the existing local database without resetting volumes or deleting records. Flyway version 18 is successful; prior applied history validates. Direct database inspection confirms reservation_active_overlap covers restaurant_id/table_id/during with HELD/CONFIRMED/ARRIVED, and both partner/table tenant foreign keys exist. table_session.reservation_id is nullable with its composite tenant FK. No old migration edited.

PASS: actual datasource boot check reports resto_app and denies audit UPDATE/DELETE/TRUNCATE and Flyway history mutation. Both resto_app and resto_runtime remain non-superuser without createdb/createrole. New runtime grants on partner_key and reservation are SELECT, INSERT, UPDATE; no DELETE/TRUNCATE grants added. Migration credentials stayed separate through existing configuration.

PASS: `python tmp/phase31_local_smoke.py` used actual owner login and HTTP key administration through the running application, checked metadata omission of credentials, read availability, and sent concurrent requests for the same table/range. Exactly one committed HELD response (201) and one safe NO_TABLE conflict (409). Verified returned UTC start and approximately 15-minute TTL. Rotating the newly created test key invalidated its old secret; replacement authenticated; revocation invalidated replacement. No secret was printed or saved. Additional actual-runtime requests for missing, malformed and unknown credentials returned the expected safe 401 codes. The generated local test key is revoked. One new synthetic hold remains recorded; its TTL expires after 15 minutes, with status reclaimed synchronously on the next relevant availability/hold call. No scheduled expiry worker is claimed.

Existing row counts before/after upgrade and smoke are unchanged: restaurant 4, dining_table 13, app_user 8, customer_order 5, bill 5, table_session 6. Only new partner/reservation records and legitimate audit/auth events were added. Existing invoice/order/session data preserved. Existing PostgreSQL/Redis/RustFS services healthy; compose config --quiet PASS. Both local dev backends restored after Maven verification; backend API contract exported without generating or modifying the frontend client.

Configured secret-value scan across backend source/API contracts and all project outputs PASS; captured-log tests also verify generated partner secrets are absent. This is evidence for configured logging, not a claim arbitrary future debug/proxy logging cannot disclose headers. .env remains ignored (git check-ignore -v: .gitignore line 1), with no new environment secret requirement. Historical output1-output8/PDF/V1-V9 SHA baseline PASS; V10-V17 source was left untouched and Flyway validation agrees with existing history. All earlier reports preserved except the explicit appended interrupted frontend handoff in output12 before backend implementation.

## Files created or modified by Phase 3.1

- backend/src/main/java/com/infinitycorp/resto/partner/PartnerPrincipal.java — new verified integration identity/scopes.
- backend/src/main/java/com/infinitycorp/resto/partner/PartnerKeys.java — new secure key lifecycle, metadata/authentication and transactional audit.
- backend/src/main/java/com/infinitycorp/resto/partner/PartnerSecurity.java — new isolated partner chain, Redis limits and safe filter errors.
- backend/src/main/java/com/infinitycorp/resto/partner/Reservations.java — new validation, availability, expiry reclamation and isolated committed hold attempts.
- backend/src/main/java/com/infinitycorp/resto/partner/PartnerController.java — new guarded admin/partner APIs and strict integer body validation.
- backend/src/main/java/com/infinitycorp/resto/config/OpenApiConfig.java — partner header security scheme/contracts.
- backend/src/main/resources/db/migration/V18__partner_reservation_holds.sql — additive key/reservation schema and future session FK.
- backend/src/test/java/com/infinitycorp/resto/PartnerReservationsIT.java — 7 PostgreSQL/Redis/HTTP/security/concurrency integration tests.
- backend/api/openapi.json — regenerated backend contract only.
- project-outputs/output13.md — plan, verification and handoff consolidated here.

Ignored local artifacts: tmp/phase31_local_smoke.py, frontend preservation baseline, compile/default/dev Maven logs. No new standalone plan/checklist/report Markdown. No pom/dependency or existing SecurityConfig changes. Git status was inspected: the entire pre-existing project remains untracked at its roots, so there is no trustworthy tracked diff or commit baseline. No commit created. No frontend file write was issued by this phase; the six concurrent modifications described above are retained and cannot be attributed to this backend run.

## Acceptance checklist

| Phase 3.1 criterion | Actual evidence | Result |
| --- | --- | --- |
| Staff-dependent admin boundary | source audit, actual JWT HTTP lifecycle, anonymous denial and waiter service denial | PASS locally |
| Random one-time, hash-only scoped keys and safe metadata | key/log/row tests, no-store responses, local HTTP | PASS |
| Rotation/revocation/audit/rollback | automated and actual-runtime lifecycle, audit count/rollback | PASS |
| Separate partner principal/header and no staff substitution | isolated chain and HTTP security tests | PASS |
| Tenant authority, forged IDs and composite FKs | HTTP tenant tests plus direct FK rejection | PASS |
| Redis key and failed-source-IP limits, recovery | real Redis tests, configurable fixed windows, remoteAddr source | PASS |
| TSTZRANGE finite half-open model and active overlap constraint | clean migrations, direct PostgreSQL rejection, local catalog inspection | PASS |
| Best-fit capacity/range validation | automatic smallest table, capacity, reverse/empty/fractional/offset tests | PASS |
| Committed concurrent holds and safe fallback | 4 service requests/2 tables; actual runtime same-table 201+409; no overlap pairs | PASS |
| Synchronous expiry and transactional integrity | expired-row reclamation/audit, forced audit-failure rollback | PASS |
| Default/dev regression suites and existing DB upgrade | 37 tests per command; V18 local success; stable business row counts | PASS |
| No backend implementation beyond holds | no deposit/arrival/worker/lifecycle endpoints; status compatibility only | PASS |
| This run leaves frontend source alone | zero frontend writes in this phase | PASS for actions taken; workspace byte-identity check FAIL due concurrent external edits |

## Decision, limits and Phase 3.2 handoff

**Phase 3.1 backend decision: PASS for the implemented local acceptance scope. Phase 3.2: NOT STARTED.** No known critical backend acceptance gap remains from this brief. Production deployment is not claimed. Frontend byte-preservation cannot be marked PASS globally because external changes were detected; this run did not alter or revert them.

Limits: availability is a snapshot and may race; the database constraint governs committed holds. Retries exhaust the initial suitable candidate set, not an unbounded polling loop. Reservation holds do not inspect or create live dining sessions, take deposits or notify a booking website of payment. Expiry is synchronous only. Duration/horizon/TTL are deployment configuration because no restaurant-specific booking policy fields existed; initial default duration is 120 minutes and hold TTL 15. Fixed-window rate limits are tested on Redis; trusted-proxy/HTTPS deployment configuration remains an operational responsibility, with forwarded headers deliberately untrusted here. Reservation/key metadata retention and production data access policy need rollout decisions. Existing pre-release V2 role-initialization edge case and prior Phase 2 external-provider gaps remain from earlier reports.

Exact next authorized implementation boundary is complete: stop here. A future Phase 3.2 brief should define reservation deposit amounts/tax handling, merchant sandbox configuration, cancellation/expiry policy and idempotency before adding hosted deposit checkout and signed webhook confirmation. Reuse reservation UUID/tenant range constraints and the existing payment-gateway boundary; do not reset schema/data or silently enable CONFIRMED/ARRIVED transitions. Full scheduled expiry/reconciliation and arrival/session creation remain later work as specified by their own phase instructions.
