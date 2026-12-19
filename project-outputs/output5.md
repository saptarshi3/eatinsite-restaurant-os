# Phase 1.1 implementation and verification

## Session and scope

2026-12-18, Windows PowerShell, C:/Users/sapta/Desktop/infinitycorp. Phase 1.1 only. Phase 1.2 has not begun. Source references: Backend Build Guide chapters 7 (schema, dev fixtures, validation), 8 (money, principals, errors, audit, correlation and base entity), and milestone 1 in chapter 23. Risk review sections 3–5 and C1–C10/H1/H3/H8/H10 establish tenant isolation, immutable money history and secure access. reference.md is the directory containing the original 18-page product/security PDF and 68-page backend guide. Existing frontend is React/Vite/TypeScript/Tailwind/Zustand demo code; no source changes were needed.

## Context and preflight

Outputs 1–4 and existing configuration/tests were inspected. Current source matches output4: RustFS 1.0.7, preserved pgdata/miniodata/rustfsdata volumes, pinned Boot 3.5.8, test timezone Asia/Kolkata. Outer Git entries remain untracked, so git diff cannot describe changes reliably.

Actual checks: Java 21.0.13.1; Maven 3.9.16; Docker server 29.10.2; Compose v5.8.1. Docker initially denied sandbox access; elevated read access succeeded. PostgreSQL, Redis and RustFS containers all reported healthy. .env was absent. Recovered exactly the existing five credentials from running container metadata, without printing values or rotating them, and persisted only to local .env. `git check-ignore -v .env` returned `.gitignore:1:.env`. `docker compose -f docker-compose.dev.yml config --quiet` exited 0. No volume reset or service replacement occurred. Output4 S3 compatibility evidence is historical; no new S3 object tests were performed during this phase.

## Implementation plan and decisions

Preserve applied V1 marker and introduce V2 core schema instead of editing migration history. Core tables come from guide chapter 7: restaurant, staff registration and users, password/refresh tokens, dining tables/assignments/sessions, menu categories/items, batches/items, waiter requests, bills/payments and audit. Tables for later modules are schema foundations only; no later feature endpoints or services were implemented.

Extend the guide baseline with explicit restaurant_id on child/auth records and composite tenant foreign keys. This rejects a session in B referencing a table in A even when the UUID exists. Preserve partial unique indexes for owners, open sessions, active assignments, open service requests and order idempotency. Keep integer paise and basis-point rates. Add bill optimistic version column. btree_gist is installed for the future reservation phase; no reservation model was implemented.

Shared components: overflow-safe integer money rounding (BigInteger intermediates); non-null verified-principal data types; mapped UUID base with nullable optimistic version; application exceptions and Spring MVC ProblemDetail handling; sanitized correlation IDs restored/cleared after requests; insert-only audit service; JSON anonymous security rejection. Runtime role resto_runtime is NOLOGIN with audit UPDATE/DELETE/TRUNCATE revoked. The current development bootstrap database owner remains privileged: do not describe it as production least privilege. A real production login must be provisioned separately and assigned only runtime permissions.

Development profile includes repeatable seed script only under db/dev: one restaurant, one INVITED owner without password, ten random opaque table tokens, three categories and fifteen dishes. No active login, OTP, refresh token or provider secrets are seeded. No invite is sent in this phase.

## API contracts

No business API is enabled. Existing health endpoint remains public. Protected GET requests receive HTTP 401 application/problem+json with status/title/code UNAUTHORIZED. Application exceptions return ProblemDetail with stable application code. Framework binding/validation/404 errors use Spring's ProblemDetail implementation; not every framework-generated error has an application-specific code yet. Unexpected exceptions return generic INTERNAL_ERROR without stack trace or exception message. Correlation header X-Request-Id accepts only 1–64 alphanumeric/underscore/hyphen characters; otherwise generates UUID. Unknown URLs behind security remain unauthorized; standalone MVC unknown URL was verified as JSON 404. No anonymous route was opened to satisfy a 404 test.

## Files created or modified

Created (in addition to this report and ignored .env):
- backend/src/main/java/com/infinitycorp/resto/common/ApiExceptionHandler.java
- backend/src/main/java/com/infinitycorp/resto/common/AppException.java
- backend/src/main/java/com/infinitycorp/resto/common/AuditService.java
- backend/src/main/java/com/infinitycorp/resto/common/AuthUser.java
- backend/src/main/java/com/infinitycorp/resto/common/BaseEntity.java
- backend/src/main/java/com/infinitycorp/resto/common/CorrelationFilter.java
- backend/src/main/java/com/infinitycorp/resto/common/GuestSession.java
- backend/src/main/java/com/infinitycorp/resto/common/Money.java
- backend/src/main/java/com/infinitycorp/resto/common/Role.java
- backend/src/main/resources/db/migration/V2__core_schema.sql
- backend/src/main/resources/application-dev.yml
- backend/src/main/resources/db/dev/R__demo_seed.sql
- backend/src/test/java/com/infinitycorp/resto/FoundationTest.java
- backend/src/test/java/com/infinitycorp/resto/ErrorContractTest.java

Modified: backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java; backend/src/main/resources/application.yml (correlation log pattern); backend/src/test/java/com/infinitycorp/resto/InfrastructureIT.java. Build-generated backend/target and ignored tmp logs were updated. Existing frontend source, Compose, pom.xml, V1, original references, and output1–output4 were preserved.

## Testing and debugging

- First `mvn -B verify`: FAIL. V1/V2 successfully applied and application started. A fixture used a 36-character UUID phone where varchar(20) is required. Corrected fixture to a shorter unique string; schema restriction preserved.
- Final default `mvn -B verify`: PASS, BUILD SUCCESS, 21.484 seconds. Surefire: FoundationTest 1, ErrorContractTest 1; Failsafe InfrastructureIT 4; zero failures/errors/skips.
- Development verification initial command failed due to PowerShell parsing an unquoted dotted Maven property. Quoted property and reran.
- `mvn -B verify '-Dspring.profiles.active=dev'`: PASS, BUILD SUCCESS, 24.560 seconds; two unit tests, four integration tests, zero failures/errors/skips. Repeatable dev migration applied on clean Testcontainers PostgreSQL.
- Tests check money half-up boundaries, inclusive tax, maximum long and overflow rejection, negative input, safe generic errors, JSON 404, partial owner/open-session constraints, cross-tenant session link rejection, runtime audit privileges, correlation header, aggregate PostgreSQL/Redis health and closed business routes.
- Local `java -Duser.timezone=UTC -jar target/resto-0.1.0-SNAPSHOT.jar --server.port=18080`: log confirms V1/V2 applied to persistent local database and application started. Sandbox curl returned code 000 (no HTTP response), so local HTTP probe is NOT RUN successfully; no claim of HTTP health success from that probe. Process stopped with Ctrl-C. MockMvc health did pass in the integration suite.
- Frontend checks not repeated because no frontend source changed. Previous 67-test/build evidence remains historical.

## Phase 1.1 checklist and limits

| Subphase / requirement | Location | Verification | Actual result |
| --- | --- | --- | --- |
| 1.1a Core guide schema and migration sequencing | V2__core_schema.sql, V1 preserved | Testcontainers clean migration; local persistent DB startup | PASS |
| 1.1b Tenant links and critical uniqueness | Composite FKs/partial indexes; InfrastructureIT | Reject wrong tenant table; duplicate owner/open session | PASS |
| 1.1c Development-only seed fixtures | application-dev.yml; db/dev | Full dev profile verify | PASS |
| 1.1d Hibernate schema validation configuration | application.yml; BaseEntity | Application starts with ddl-auto validate | PASS (no concrete business entities exist yet) |
| 1.1e Integer money math | Money; FoundationTest | Inclusive/exclusive rounding, overflow, negative inputs | PASS |
| 1.1f Principal tenant types and base entity | common principals/BaseEntity | Compilation; full suite | PASS (real authentication belongs to 1.2) |
| 1.1g Safe error contract | ApiExceptionHandler; SecurityConfig; ErrorContractTest | Generic error redaction, 404 JSON and denied routes | PASS with framework-code limitation above |
| 1.1h Audit foundation and DB role | AuditService; V2 | Compilation and DB privilege checks | PASS for role grants; runtime-login enforcement NOT RUN |
| 1.1i Correlation and logging | CorrelationFilter; application.yml | Safe header echoed; full suite | PASS; invalid-header/MDC/thread-reuse cases NOT RUN |
| 1.1j Full verification and review | backend test reports | Default and dev Maven suites | PASS |
| 1.1k Full JPA mappings and schema drift proof | Future module entities | Concrete entity validation tests | NOT RUN |

## Security review and known remaining work

No secrets appear in this report. .env is ignored. JWT/login, uploads, gateway, reservations and frontend integration remain future scope. No claims of complete tenant authorization are made before authenticated query implementations exist. Composite constraints prevent inconsistent links, but do not restrict arbitrary reads by the development owner. Production runtime login provisioning and actual role-based audit insertion/deletion negative execution are still needed. Role creation currently assumes resto_runtime does not already exist in the PostgreSQL cluster; migration will fail safely on a pre-existing conflicting role rather than modifying it. Future migrations must account for separately provisioned roles/multiple databases in one cluster.

Additional verification required before closing all Phase 1.1 acceptance details: concrete JPA mapping/schema drift checks (current validation has no mapped business entities), broader input-validation/security error contracts, invalid correlation and MDC cleanup tests, audit insertion/rollback tests, fixture counts and rerun-idempotence assertions. Authenticated tenant queries and real user/session principal creation belong to later phases. Full security audit has not been performed.

## Status and next-session handoff

Phase 1.1 implementation is substantially present and both applicable Maven suites pass, but acceptance remains IN PROGRESS because the remaining foundation verification above is not complete. Do not start Phase 1.2. Continue Phase 1.1 by closing the listed mapping, audit and error-contract verification gaps, then rerun mvn -B verify (default and dev), review all changed files, and update the next numbered output. No automatic authorization for Phase 1.2 is asserted by this report. Preserve this report and previous outputs unchanged.
