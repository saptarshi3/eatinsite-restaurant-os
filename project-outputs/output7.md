# Runtime database security and Phase 1.2 staff authentication

## Outcome and scope

2026-12-18, C:/Users/sapta/Desktop/infinitycorp. Read output6 and the guide's chapter 9/milestone 2. The source documents remain the original backend build guide and product/security review in reference.md/. This session followed the revised priority: fix the actual runtime database account, defer the existing-cluster V2 edge case, and build working staff authentication. No frontend redesign or Phase 1.3 staff-registration implementation was performed.

**Critical runtime security fix: PASS. Phase 1.2 authentication backend: implemented and verified for local development.** Production activation remains subject to the explicit pre-release items below; no live SMTP or production security certification is claimed. The V2 deployment edge case does not block continued product development.

## 1. Actual runtime database identity

Inspected persistent Flyway history before changes: versions 1 and 2 were successful. Existing volumes, databases, records, applied migration checksums and existing passwords were preserved.

Provisioned a separate LOGIN role `resto_app` with NOSUPERUSER/NOCREATEDB/NOCREATEROLE/NOREPLICATION/NOBYPASSRLS, inheriting `resto_runtime`. Generated only its new password and new application signing/encryption secrets; stored those values exclusively in ignored local .env. Original Compose/admin and RustFS credentials were recovered/preserved, not rotated.

Spring's primary datasource now uses DB_RUNTIME_USER / DB_RUNTIME_PASSWORD, default username resto_app. Flyway uses its own connection configured through DB_MIGRATION_USER / DB_MIGRATION_PASSWORD and DB_URL. The existing administrative resto identity is used by Flyway migration operations, not normal JPA/JDBC services. Administrative credentials remain privileged; this is separation of application query access, not a claim that the migration administrator is least privileged. For production, use a separate controlled migration process and omit administrative secrets from the long-running application environment.

Final review found V2 had granted runtime access to Flyway metadata through its broad table grant. Revoked access immediately and added additive V4__restrict_runtime_metadata.sql to revoke ALL on flyway_schema_history/schema_marker. The repeatable administrative ops script now does the same. Normal business-table permissions remain intact.

**Actual application verification:** started the packaged Spring Boot application with the ignored .env, bound to 127.0.0.1:18080, with app.runtime.verify=true. RuntimeDatabaseCheck used the primary application DataSource without SET ROLE. It reported identity resto_app, read restaurant data, committed an audit INSERT and received SQLSTATE 42501 for audit UPDATE/DELETE/TRUNCATE and Flyway-history UPDATE. Savepoints ensure an unexpectedly allowed mutation would be rolled back and fail the check. Health returned HTTP 200/UP. A subsequent complete authentication flow ran through this same restricted datasource.

Post-verification has_table_privilege checks returned false for resto_app audit DELETE and Flyway-history UPDATE. Git confirmed .env is ignored. No credential or token value is included here.

## 2. V2 migration decision

V2's unconditional CREATE ROLE resto_runtime remains unchanged. Existing successful V1/V2 history and data were preserved; no repair, role deletion, database drop or volume reset was run. New work uses additive V3/V4 migrations. Final local history shows V1–V4 and the development repeatable seed all successful.

**PRE-RELEASE BLOCKER:** installing into another database in a cluster where resto_runtime already exists will fail at V2. An additive later migration cannot alter an earlier CREATE ROLE operation. A controlled baseline/migration-history strategy is required before that deployment scenario. The existing development database works, so this issue is deferred from the product-development path as explicitly authorized. backend/ops/runtime-role.sql remains safe to rerun after schema initialization; it does not solve V2 replay on such a fresh database.

## 3. Phase 1.2 functionality implemented

Guide milestone 2/chapter 9 defines provisioning, login, refresh, revocation and roles. Phone OTP, waiter registration/document uploads and approval are milestone 3 (our Phase 1.3), and remain next. Guest session creation/token issuance belongs with the later QR/session slice; no guest token is accepted as a staff credential.

- Spring Data JPA staff repository uses a pessimistic lock for identifier login. Identifier uniqueness follows the guide's global email/phone constraints; tenant identity is obtained from the matched account. Service responses expose DTOs, not JPA entities.
- Internal --create-restaurant command provisions one tenant and an INVITED owner, stores only a hash of a random 256-bit invite token, and delivers a one-time 48-hour password link. Inputs validate restaurant/owner names, email and E.164 phone.
- Set-password consumes one-time links, bcrypt-hashes passwords at cost 12, activates invited accounts, increments token_version and revokes old password/refresh tokens transactionally. Password policy includes length, letter/number/symbol and bcrypt's 72-byte bound. Reset does not reactivate suspended staff.
- Single email/phone login endpoint supports active staff roles, generic credential rejection, five-failure account lockout for 15 minutes, bcrypt dummy verification for unknown users and Redis IP limits that fail closed on Redis access failure.
- Staff JWTs are signed, purpose/issuer checked and expire after 15 minutes. Each authenticated request checks current database role, restaurant, status and token_version. This avoids stale revocation caches and provides immediate logout-all/password-reset/suspension revocation.
- Refresh values are random 256-bit capabilities stored only as SHA-256 hashes. Rotation locks the database token row and marks the old token used. Reuse revokes its family. Suspended/revoked/expired tokens are refused. The access-token lifetime remains the bound for family-only revocation; logout-all/reset/enrollment increment token_version immediately.
- Refresh cookies use HttpOnly, Secure, SameSite=Strict, path /api/auth and 14-day lifetime. Refresh/logout require the exact trusted Origin (app.public-origin, default http://localhost:5173). Auth endpoints use bearer/explicit-cookie protection; CSRF remains enabled for other routes. No permissive wildcard CORS was added.
- Admin paths and development OpenAPI routes require OWNER/MANAGER. Me/logout require authenticated staff. Unknown business paths remain closed. Login/password DTOs use Bean Validation and existing generic ProblemDetail errors.
- Owner MFA supports RFC 6238 six-digit TOTP, 30-second steps with one-step clock tolerance, AES-256-GCM encrypted seeds, and atomic last-used-step replay rejection. Enrollment revokes prior sessions and writes an audit event. Owner MFA is required by default; only the explicit dev configuration disables the enrollment prerequisite for demo workflows. Once enrolled, even development login requires the code. Runtime MFA encryption uses its independent MFA_ENCRYPTION_KEY.
- Trusted CLI --enroll-owner-mfa --email=... writes an authenticator enrollment URI to an ignored local outbox rather than logs. It refuses silent reenrollment/rotation. Operational recovery and secure enrollment-file handling must be finalized before production.
- Login failures/successes, password changes, logout and MFA enrollment produce audit records without credential/token payloads. Spring's unused generated-user auto-configuration is disabled to avoid logging a generated password.

## 4. Password delivery boundary

DevelopmentLinkDelivery writes private local delivery artifacts under the ignored backend/.auth-outbox directory. It sends no external email. SMTP implementation uses configurable MAIL_HOST/PORT/USERNAME/PASSWORD/FROM and PUBLIC_BASE_URL, required STARTTLS, server identity checking and network timeouts. No real SMTP credentials were available and no email was sent to anyone.

Without SMTP configuration outside dev, forgot-password returns a uniform 503 DELIVERY_UNAVAILABLE before account lookup. With a configured provider it returns 202 for known/unknown accounts; send failures are logged generically and do not expose account details in the HTTP response. Provider delivery is not falsely claimed successful. Live delivery and production timing/availability review remain activation checks. Password-link transaction tests replace the delivery boundary with a mock and verify hashed one-time links, resets and old-password rejection.

## 5. REST contracts and API documentation

| Endpoint | Access / payload | Result |
| --- | --- | --- |
| POST /api/auth/login | Public; identifier, password, optional six-digit otp | 200 accessToken/role/name/restaurantId and refresh cookie; generic 401 on failure |
| POST /api/auth/refresh | Refresh cookie and exact Origin | 200 rotated access/cookie; 401 invalid/replayed/expired; 403 hostile/missing Origin |
| POST /api/auth/logout?all=true | Staff bearer and exact Origin; all defaults false | 204; current refresh family revoked, or all devices/version revoked |
| GET /api/auth/me | Staff bearer | userId, restaurantId, role and name |
| POST /api/auth/set-password | Public; token and newPassword | 204; 400 invalid/used/expired link or weak password |
| POST /api/auth/forgot-password | Public; identifier | 202 when delivery configured; uniform 503 when unavailable; rate limits apply |

Login example: {"identifier":"owner@example.invalid","password":"<your password>","otp":"<six digits if enrolled>"}. Set-password example: {"token":"<private delivered token>","newPassword":"<new password>"}. These placeholders are not working credentials.

Generated Springdoc is enabled only in dev and protected by staff authorization. Verified GET /v3/api-docs with an authenticated owner and saved the actual response to backend/api/openapi.json. Verified it includes login and forgot-password paths. Bearer security metadata is included for authenticated controller methods. backend/api contains Bruno login/me/refresh requests with variables and no credentials. Full policy/error documentation and richer collection coverage can be expanded with subsequent features.

Operator startup: load ignored .env into process environment without printing it; run `java -Duser.timezone=UTC -jar target/resto-0.1.0-SNAPSHOT.jar --spring.profiles.active=dev --server.address=127.0.0.1`. Provision using --create-restaurant --name=... --owner-name=... --email=... --phone=.... Retrieve the private development link locally; do not paste it into shared logs. For owner MFA, run the trusted enrollment command with configured encryption key and import the private URI into an authenticator. Production owners cannot log in until enrolled. Hosted browser use requires HTTPS for the Secure cookie; the local verification harness passed the cookie explicitly over loopback HTTP.

## 6. Actual verification

| Check | Result / evidence |
| --- | --- |
| Initial authentication compile | FAIL: wrong DataAccessException package; corrected to org.springframework.dao |
| Windows rebuild while operational probe was running | FAIL: jar file lock; stopped only that probe and reran successfully |
| Final mvn -B verify | PASS: BUILD SUCCESS, 30.250 s; Surefire 4 tests and Failsafe 10 tests; no failures/errors/skips |
| Final mvn -B verify '-Dspring.profiles.active=dev' | PASS: BUILD SUCCESS, 27.688 s; same 14 tests; no failures/errors/skips |
| Authentication lifecycle negative tests | PASS: consumed password link, wrong/old password, replayed refresh/family rejection, immediate suspension/logout-all, malformed JWT and hostile refresh Origin |
| Owner provisioning/reset/MFA tests | PASS: hashed invite, reset, old-password refusal, mandatory owner enrollment check, encrypted seed roundtrip, missing OTP denial, successful OTP and replay denial; known TOTP vector passes |
| HTTP login contract | PASS: bearer response; Secure/HttpOnly cookie; no refreshRaw field in JSON |
| Restricted local app startup/read/write/audit and migration-history denial | PASS through actual primary DataSource as resto_app |
| Local product HTTP slice | PASS: CLI invite -> set-password -> login -> me -> refresh -> logout-all -> old bearer rejected |
| Local development OpenAPI | PASS: authenticated response and saved snapshot |
| Live SMTP, production HTTPS/browser integration | NOT RUN: no provider credentials/deployment supplied |

Surefire/Failsafe reports were read from backend/target. Final logs are ignored under tmp/product-auth-default.log and tmp/product-auth-dev.log. The local HTTP probe ran twice (second run also captured OpenAPI). Its two newly created verification owners were suspended and their refresh tokens revoked after testing; database query confirmed SUSPENDED count 2. Existing restaurant data was not deleted. Testcontainers tests use disposable services. Operational probe processes were stopped. Previous frontend test evidence was not rerun or relabeled because no frontend source changed.

## 7. Changed and created files

Created authentication implementation files:
- backend/src/main/java/com/infinitycorp/resto/auth/api/AuthController.java
- backend/src/main/java/com/infinitycorp/resto/auth/repo/AuthRepository.java
- backend/src/main/java/com/infinitycorp/resto/auth/repo/StaffJpaRepository.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/AuthRateLimit.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/AuthService.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/DevelopmentLinkDelivery.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/LinkDelivery.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/PasswordLinks.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/ProvisionRunner.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/SmtpLinkDelivery.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/StaffAuthenticationFilter.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/StaffJwt.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/StaffMfa.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/Tokens.java

Also created:
- backend/src/main/java/com/infinitycorp/resto/config/RuntimeDatabaseCheck.java
- backend/src/main/resources/db/migration/V3__staff_mfa.sql
- backend/src/main/resources/db/migration/V4__restrict_runtime_metadata.sql
- backend/api/bruno.json, login.bru, me.bru, refresh.bru, openapi.json
- project-outputs/output7.md

Modified:
- backend/src/main/resources/application.yml (separate runtime and migration datasource identities)
- backend/src/main/resources/application-dev.yml (protected dev docs and explicit demo MFA policy)
- backend/src/main/java/com/infinitycorp/resto/RestoApplication.java (disable unused generated-user authentication)
- backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java
- backend/src/main/java/com/infinitycorp/resto/staff/domain/AppUser.java (MFA mappings and repository getters)
- backend/ops/runtime-role.sql (deny migration-metadata access)
- backend/pom.xml (JJWT and SMTP dependencies)
- backend/src/test/java/com/infinitycorp/resto/InfrastructureIT.java and FoundationTest.java
- .gitignore and .env.example; ignored .env stores new runtime/JWT/MFA values without changing existing secrets

Ignored tmp verification scripts/logs and backend/target artifacts were generated. All outer repository entries are still untracked, so git diff does not represent the full change inventory. Frontend sources, Compose, original references, applied V1/V2 and output1–output6 were preserved.

## 8. Short checklist and next work

| Task | Status |
| --- | --- |
| Actual restricted runtime datasource; separate migration identity | PASS |
| Actual runtime authorized write and audit/history mutation denial | PASS |
| Preserve migration history/data; defer existing-cluster role collision | PASS for current dev path; PRE-RELEASE BLOCKER for affected deployments |
| Staff auth provisioning/login/token lifecycle/roles | PASS for tested development workflows |
| Owner MFA implementation and secure production default | PASS for tested enrollment/login/replay boundary |
| Both Maven profiles plus actual local product API flow | PASS |
| React integration | NOT RUN; existing mock frontend preserved, consistent with backend milestone sequencing |
| Live SMTP and production rollout | BLOCKED pending provider/deployment configuration |

Next product task: **Phase 1.3 — restaurant invitation, CAPTCHA/phone OTP, waiter registration with private documents, approval/rejection and suspension APIs**, using the existing RustFS integration boundary and verified auth principal. Keep moving through the product roadmap.

Pre-release backlog: resolve V2's pre-existing-cluster-role install path; configure/test SMTP and HTTPS; formalize owner MFA enrollment/recovery and private-outbox access/retention; production key backup/rotation; isolate the privileged migration process from production runtime secret delivery. Broader servlet/logging/static-analysis polish stays in final hardening. No live payment, waiter-onboarding, guest-session or deployment success is implied by this report.
