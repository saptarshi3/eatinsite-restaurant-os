# Phase 1.1 acceptance follow-up

## Session, source scope and decision

2026-12-18, Windows PowerShell, C:/Users/sapta/Desktop/infinitycorp. Reviewed output5, current code/schema/tests and guide chapter 7.3–7.4, chapter 8 and milestone 1. Original references remain the 18-page product/security review and 68-page backend guide in reference.md/. Architecture remains Java 21 / Spring Boot 3.5.8 / Maven modular monolith, Flyway/PostgreSQL/Redis and existing RustFS S3. No frontend source or Phase 1.2 functionality changed.

**Phase 1.1: IN PROGRESS.** New tests and mappings pass, but the application still defaults to the privileged development database owner, and applied V2 still contains unconditional cluster role creation. Those requirements are not marked PASS. The original migration and output1–output5 were preserved.

## JPA mappings and schema validation

Guide chapter 7.4 requires validation against actual entity mappings, while chapter 8.6 provides shared identity/locking foundations. Without concrete mappings the prior ddl-auto validation supplied no useful evidence. Added persistence-only mappings of the 17 tables already defined in core V2, organized in each module's domain package. No new tables, business methods, repositories or endpoints were introduced. UUID associations remain explicit UUID fields, avoiding unintended relationship cascades. Bill and table-session version columns are mapped with @Version. Character token hashes explicitly use Hibernate SqlTypes.CHAR. JSON audit details explicitly use SqlTypes.JSON. Field lengths/types correspond to the existing migration.

The first startup with concrete entities failed on password_token.token_hash: database CHAR versus default String VARCHAR. Corrected both password/refresh token mappings, retaining SQL schema. Startup now validates all mapped columns. Integration test deliberately renames menu_category.name and verifies SchemaManagementException, restores it, changes sort_order to text and verifies rejection, restores it and validates again. An initial int-to-bigint drift assertion failed because Hibernate accepts that widening as compatible; incompatible text is used instead. Hibernate validation does not prove every CHECK/index/constraint or VARCHAR length; dedicated constraint tests remain complementary.

## Audit integrity and database roles

AuditService insertion was tested within a TransactionTemplate alongside a restaurant insert. Commit retains both changes. A later transaction updates restaurant name and inserts another audit row, then rolls back: restaurant value and audit count confirm both changes rolled back. There is no independent REQUIRES_NEW audit transaction.

Using SET ROLE resto_runtime on one physical PostgreSQL connection: audit INSERT succeeds; UPDATE, DELETE and TRUNCATE each fail with SQLSTATE 42501. RESET ROLE always executes in finally. These tests use disposable Testcontainers services; persistent production data was not modified.

Added backend/ops/runtime-role.sql for repeatable administrative provisioning after schema migrations. It conditionally creates a missing NOLOGIN role, rejects superuser/createdb/createrole/replication/bypassrls/login attributes and inherited memberships, grants named business-table permissions and audit SELECT/INSERT, revokes direct audit mutation permissions. Running it twice against the test database succeeds. It creates no passwords or login accounts. It must be run by an authorized administrator, and it does not override unsafe role identity. Existing object ownership or PUBLIC privileges must be assessed before deploying to an existing production cluster; this script is not a production certification.

Actual local role inspection (docker exec psql, no credentials printed): current_user/session_user = resto/resto; resto has rolsuper=true and rolcanlogin=true; resto_runtime has both false. application.yml defaults username to resto. Therefore runtime-role tests do not establish least privilege for the application's configured connection. No production login/password was invented.

**Unresolved migration issue:** applied V2__core_schema.sql contains CREATE ROLE resto_runtime. A later migration cannot make an earlier migration safe on a fresh database where that cluster-wide role already exists. The new provisioning script is repeatable after schema initialization but does not fix V2 replay in that scenario. Editing applied V2 would invalidate Flyway checksums, so no edit, automatic repair, role deletion or volume reset was attempted. Controlled migration-history remediation or an explicitly approved migration baseline transition is required. This limitation is BLOCKED for full acceptance, rather than silently rewriting applied history.

## Error and validation contracts

ApiExceptionHandler now normalizes Spring MVC framework errors through handleExceptionInternal: 400 -> VALIDATION, 404 -> NOT_FOUND, other statuses -> HTTP_<status>. Generic descriptions replace exception-derived details. Existing AppException codes and STALE_DATA remain. Tests verify malformed JSON, Bean Validation failure for a missing name, malformed integer parameter, missing resource, unknown route, and generic exception redaction. The test probe controller exists only in tests. No rejected parameter value, SQL message or stack trace is returned in those tested paths.

SecurityConfig now supplies application/problem+json for access-denied/CSRF responses (403/FORBIDDEN), alongside existing 401/UNAUTHORIZED. Tests check unauthorized protected GETs and POST without CSRF. No route was opened and CSRF remains enabled. This phase has no authentication implementation; it verifies denial contracts only. Error dispatch through every servlet/container scenario and deployment reverse proxy remains outside this test coverage.

## Correlation and logging

CorrelationFilter removes MDC rid after every request, including exception paths, rather than restoring a potentially stale prior request ID. Direct filter tests verify accepted ID, empty ID, overlength ID, spaces and CRLF replacement; safe generated IDs; cleanup after ServletException; and sequential reuse of the same test thread with stale MDC state. Only the correlation key is removed, preserving unrelated MDC data. No request body, credentials or token was added to logs. Generic unexpected-error logging reports exception class rather than exception message. No live-log exhaustive scan was performed.

## Development fixtures

Default profile test confirms the fixed development restaurant does not exist. Dev profile test reexecutes the seed script twice and confirms exact tenant counts: restaurant 1, owner 1, dining tables 10, menu categories 3 and menu items 15. Owner remains INVITED with NULL password hash. password_token and refresh_token tables are empty. No OTP or provider secret schema/storage is implemented, and no such fixture data was introduced. Seed SQL and dev-only Flyway locations were preserved. Count tests query the fixed fixture tenant so unrelated test rows cannot inflate results.

## Verification results and debugging

| Command/check | Result | Actual evidence |
| --- | --- | --- |
| First expanded mvn -B verify | FAIL | Hibernate CHAR/VARCHAR mismatch; fixed mapping |
| Next expanded mvn -B verify | FAIL | int-to-bigint validation assumption; changed incompatible-type probe to text |
| Intermediate corrected suite | PASS | Seven integration tests passed |
| Final mvn -B verify | PASS | BUILD SUCCESS, 24.210 s; 3 unit tests and 8 integration tests, no failures/errors/skips |
| Final mvn -B verify '-Dspring.profiles.active=dev' | PASS | BUILD SUCCESS, 20.978 s; 3 unit tests and 8 integration tests, no failures/errors/skips |
| Surefire/Failsafe report inspection | PASS | CorrelationTest 1, ErrorContractTest 1, FoundationTest 1; InfrastructureIT 8 |
| Flyway clean migration and generated mapped schema | PASS | Testcontainers applies unchanged V1/V2, validates concrete mappings; dev also applies seed |
| Local PostgreSQL role inspection | PASS | resto is privileged owner; runtime role is NOLOGIN/non-superuser |
| git check-ignore -v .env | PASS | .gitignore:1:.env |
| Git/untracked inventory | PASS | Root entries remain untracked; git diff cannot enumerate changes relative to a tracked baseline |
| Runtime login connection least privilege | BLOCKED | Current local app still defaults to superuser resto |
| Fresh database migration with pre-existing runtime role | BLOCKED | V2 unconditional CREATE ROLE is preserved; no claim of repeatable V2 in this case |

Maven console logs are ignored under tmp/phase11-accept-default.log and tmp/phase11-accept-dev.log. Test report files under backend/target are generated artifacts. No frontend tests/build were rerun because frontend source was unchanged.

## Created and modified files

Created persistence mappings:
- backend/src/main/java/com/infinitycorp/resto/auth/domain/PasswordToken.java
- backend/src/main/java/com/infinitycorp/resto/auth/domain/RefreshToken.java
- backend/src/main/java/com/infinitycorp/resto/billing/domain/Bill.java
- backend/src/main/java/com/infinitycorp/resto/billing/domain/Payment.java
- backend/src/main/java/com/infinitycorp/resto/common/domain/AuditLog.java
- backend/src/main/java/com/infinitycorp/resto/menu/domain/MenuCategory.java
- backend/src/main/java/com/infinitycorp/resto/menu/domain/MenuItem.java
- backend/src/main/java/com/infinitycorp/resto/orders/domain/CustomerOrder.java
- backend/src/main/java/com/infinitycorp/resto/orders/domain/OrderItem.java
- backend/src/main/java/com/infinitycorp/resto/restaurants/domain/Restaurant.java
- backend/src/main/java/com/infinitycorp/resto/service/domain/ServiceRequest.java
- backend/src/main/java/com/infinitycorp/resto/sessions/domain/TableSession.java
- backend/src/main/java/com/infinitycorp/resto/staff/domain/AppUser.java
- backend/src/main/java/com/infinitycorp/resto/staff/domain/StaffRegistration.java
- backend/src/main/java/com/infinitycorp/resto/tables/domain/DiningTable.java
- backend/src/main/java/com/infinitycorp/resto/tables/domain/WaiterAssignment.java

Also created backend/ops/runtime-role.sql and backend/src/test/java/com/infinitycorp/resto/CorrelationTest.java.

Modified backend/src/main/java/com/infinitycorp/resto/common/ApiExceptionHandler.java, common/CorrelationFilter.java, config/SecurityConfig.java; backend/src/test/java/com/infinitycorp/resto/ErrorContractTest.java and InfrastructureIT.java. This output6.md is the only new Markdown report. Existing references, V1/V2 SQL, frontend and previous numbered outputs remain unchanged. Build outputs/ignored verification logs were regenerated.

## Updated Phase 1.1 acceptance checklist

| Requirement | Implementation | Verification method | Result |
| --- | --- | --- | --- |
| Guide core schema, tenant IDs and critical partial uniqueness | Existing V2; InfrastructureIT | Flyway plus wrong-tenant/owner/open-session constraints | PASS |
| Real JPA schema validation | 17 core entity mappings | Startup validation, missing-column and incompatible-type negative tests | PASS |
| Integer paise/shared principal/base types | Existing common utilities | FoundationTest and compilation | PASS within foundation scope |
| Safe error/validation/unauthorized contracts | Handler and SecurityConfig | Malformed bodies/parameters, missing routes, 401 and CSRF 403 | PASS for tested framework paths |
| Audit insertion and transaction rollback | AuditService | Commit/rollback with business update | PASS |
| Intended role audit mutation denial | resto_runtime; ops SQL | INSERT succeeds; UPDATE/DELETE/TRUNCATE fail 42501 | PASS under SET ROLE |
| Repeatable post-schema role initialization | ops/runtime-role.sql | Execute twice against safe existing role | PASS; unsafe-role rejection branches not separately executed |
| V2 fresh install when role already exists | Applied V2 history | Static review of unconditional CREATE ROLE | BLOCKED |
| Actual application least-privilege connection | application.yml default role resto | Inspected role and configured username | BLOCKED |
| Correlation validation/cleanup/thread reuse | CorrelationFilter | Safe/unsafe values and exceptions on reused thread | PASS |
| Dev fixture counts/repeatability/isolation/secrets | Existing db/dev seed | Default absence, dev counts after two reexecutions | PASS |
| Complete default/dev suite and final review | Surefire/Failsafe | Both required Maven commands inspected | PASS |

## Final decision and exact next task

**IN PROGRESS. Do not start Phase 1.2.** Close the role/provisioning boundary before granting acceptance: agree a controlled way to remediate applied V2's cluster role initialization without silently repairing history; separate migration owner from the application runtime login; provision that login securely without exposing credentials; connect the application with the intended runtime privileges and rerun audit denial/health/startup checks. Existing local credentials and volumes must be preserved. Repeatable provisioning also needs explicit unsafe-role rejection tests before production use. Then rerun both Maven commands and review acceptance in the next numbered report. No production security or full tenant authorization claim is made by these foundation tests.
