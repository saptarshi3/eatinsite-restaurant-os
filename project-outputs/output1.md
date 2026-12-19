# Phase 0 runtime gate report

## 1. Session Information

2026-12-17; Windows PowerShell; workspace C:/Users/sapta/Desktop/infinitycorp. Task: verify Phase 0 only. Existing frontend and reference.md directory preserved. No Phase 1 implementation performed. No previous numbered output was present. Historical docs/TESTING_REPORT.md was read. Git status shows existing frontend, references, backend, docs and root scaffold as untracked; no commits or deletions performed.

## 2. Environment Verification

| Command | Status | Actual result |
| --- | --- | --- |
| java -version | BLOCKED | CommandNotFoundException |
| mvn -version | BLOCKED | CommandNotFoundException |
| docker version | BLOCKED | CommandNotFoundException |
| docker compose version | BLOCKED | CommandNotFoundException |
| node --version | PASS | v24.19.0 |
| npm.cmd --version | PASS | 11.17.0 |

Get-Command found only winget among Java/Maven/Docker/winget. Checked Program Files Java, Eclipse Adoptium, Docker and user scoop/apps locations: no installations returned. This establishes unavailable commands and no installations at those locations, not absence from every disk directory. No software installation claimed.

Windows setup: install Temurin JDK 21 (winget install --id EclipseAdoptium.Temurin.21.JDK --exact), Maven 3.9+ from the Apache Maven binary distribution, and Docker Desktop (winget install --id Docker.DockerDesktop --exact). Docker Desktop may require administrator action, WSL2/virtualization setup and reboot. Start Docker Desktop with Linux containers. Set JAVA_HOME to the actual JDK directory and add its bin plus Maven's bin directory to user PATH; Docker Desktop normally supplies its CLI PATH. Reopen PowerShell. Verify java -version, javac -version, mvn -version, docker version and docker compose version. Maven must report JDK 21. These are installation instructions, not verified installation results.

## 3. Infrastructure Report

Compose validation, container startup, health, PostgreSQL connectivity, Redis PING, MinIO readiness, required bucket existence, anonymous bucket denial and staff-object public denial: all BLOCKED by unavailable Docker. No services or buckets were created in this task. Existing Compose binds ports to 127.0.0.1, persists database/object volumes and requires credential environment variables. MinIO has no automated health or bucket initialization yet. Public/private names alone do not establish policies.

## 4. Backend Testing Report

mvn -B verify was attempted from backend: BLOCKED, command not found. Dependency resolution, Java compilation, Spring startup, Flyway execution, PostgreSQL/Redis integration tests, security restrictions and Testcontainers execution remain NOT RUN. Maven XML parsing with Python ElementTree: PASS; syntax only. Historical frontend 67 passing tests/build were not rerun; frontend was unchanged.

## 5. Foundation Security Review

Static observations only: SecurityConfig permits aggregate health and denies other routes; stateless sessions, CSRF retained, no login/JWT implementation yet. CORS is not opened. Swagger disabled. Configuration suppresses error messages/stack traces, ignores forwarded headers, disables open-in-view and sets Hibernate validation. Flyway marker migration is not business schema. Credentials are required through environment variables and ignored .env files; no populated secret was introduced. Compose Redis requires a password. Backend image uses non-root UID. Dockerfile skips tests when packaging: separate Maven verification remains mandatory.

Unverified: effective HTTP restrictions, health behaviour, dependency compatibility/vulnerabilities, image availability, storage policies, authenticated document access and runtime least-privilege DB grants. Compose database user is a development bootstrap user, not a verified least-privilege production role. No tenant queries/entities exist, so tenant isolation is not implemented or proven. Testcontainers tests cover database marker, aggregate health and anonymous GET denial; they do not verify MinIO or document policies. No security configuration was weakened.

## 6. Debugging Report

Root cause remains unavailable JDK/Maven/Docker commands. Repeated version commands and Maven verify confirm the blocker. No application failure could be reproduced without the runtime. No code/configuration fixes made on speculative grounds. Only this report was created; existing Markdown was not updated. XML parser passed on actual backend/pom.xml. Runtime retests await prerequisites.

## 7. Master Implementation Plan

Phase 0: audit, references, architecture and infrastructure/runtime gates. Phase 1: schema/shared foundations, authentication, staff onboarding, menu, tables/QR, sessions, orders, waiter requests, counter billing, realtime, hardening/pilot. Phase 2: gateway, kitchen, shifts/roles, split bills/receipts, reports, web push. Phase 3: partner reservations, deposits/policies, loyalty/recommendations, onboarding/multilingual data. Final: typed frontend integration, full security/system testing and staging/restore/rollback/pilot. Each milestone requires implementation, code review, unit/integration/build checks, debugging, reruns and recorded evidence. Do not advance past an unverified prerequisite.

## 8. Master Checklist

Historical DONE audit is represented as PASS for document inspection only; it does not certify runtime. NOT STARTED historical items map to NOT RUN below. Planned paths are not existing implementations.


### PHASE_0

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 0.1 | Repository/reference audit and architecture | PASS | docs/PROJECT_AUDIT.md; docs/ARCHITECTURE.md | Route/type/store/scanner inspection | Repository/PDF inspection, route/type/store/scanner review and frontend 67 tests/build passed | No remaining audit issue; runtime is a separate gate |
| 0.2 | Infrastructure and application bootstrap | BLOCKED | backend/; docker-compose.dev.yml | mvn verify; compose config; service readiness; MinIO buckets | Files created; execution unavailable | Java, Maven and Docker absent from PATH; runtime gate not passed |

### PHASE_1

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Core schema, tenant constraints, errors, audit, money | NOT RUN | backend common/domain/migrations | Migration, money boundaries, tenant FK negative tests | None | Implementation and verification pending |
| 1.2 | Provisioning, login, refresh, reset, revocation, MFA | NOT RUN | backend auth | Wrong token type, replay, suspension, lockout, MFA recovery | None | Implementation and verification pending |
| 1.3 | Invitation, CAPTCHA, OTP, uploads, staff review | NOT RUN | backend staff | OTP exhaustion, abuse, executable upload, cross-tenant document denial | None | Implementation and verification pending |
| 1.4 | Menu categories/options/images/cache | NOT RUN | backend menu | Tenant CRUD, validation, availability, cache invalidation | None | Implementation and verification pending |
| 1.5 | Tables, QR PNG/rotation, assignments/map | NOT RUN | backend tables | Cross-tenant UUID swap; PNG decoding; rotation audit | None | Implementation and verification pending |
| 1.6 | Scan/join, heartbeat, expiry, seat/free | NOT RUN | backend sessions | Eight parallel scans; join abuse; unpaid release; expiry/order race | None | Implementation and verification pending |
| 1.7 | Shared cart, quote, batches, history, reorder, cancellation | NOT RUN | backend orders | Duplicate submissions, key payload mismatch, stale price, unavailable dish | None | Implementation and verification pending |
| 1.8 | Waiter calls, assignment, escalation, notifications | NOT RUN | backend service/notifications | Duplicate calls, assigned-only ack, timeout escalation | None | Implementation and verification pending |
| 1.9 | Billing tax/discount/rounding/invoices/counter payments | NOT RUN | backend billing/payments | Hand calculations, concurrent payments, amount limits, audit | None | Implementation and verification pending |
| 1.10 | STOMP authorization, Redis fanout, polling | NOT RUN | backend realtime; frontend API integration | Forbidden subscriptions, expiry, two instances, reconnect | None | Implementation and verification pending |
| 1.11 | MVP hardening and pilot gate | NOT RUN | docs/SECURITY_CHECKLIST.md | Full Maven verification; negative security suite; pilot rehearsal | None | Implementation and verification pending |

### PHASE_2

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 2.1 | Hosted checkout, webhooks, refunds, reconciliation | NOT RUN | backend payments | Bad signatures, replay, wrong amounts, late events, provider failures | None | Implementation and verification pending |
| 2.2 | Kitchen queue/item states and stock-out | NOT RUN | backend kitchen; existing KitchenOrders | Cancellation restrictions, partial rejection, longest-prep estimate | None | Implementation and verification pending |
| 2.3 | Shifts, bulk reassignment, manager/cashier permissions | NOT RUN | backend staff/tables/auth | Role matrix and reassignment authorization | None | Implementation and verification pending |
| 2.4 | Split by item/amount and persistent receipts | NOT RUN | backend billing | Concurrent allocation, overpayment, closed-session receipt | None | Implementation and verification pending |
| 2.5 | Sales/items/waiters reports and exports | NOT RUN | backend reports | Tenant scope, timezone boundaries, paid-only totals | None | Implementation and verification pending |
| 2.6 | Web push and reliability | NOT RUN | backend notifications | Subscription ownership, revoked staff, reconnect/poll fallback | None | Implementation and verification pending |

### PHASE_3

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 3.1 | Partner API keys, holds, booking ranges | NOT RUN | backend reservations | Wrong tenant key, concurrent overlap, key rotation/rate limits | None | Implementation and verification pending |
| 3.2 | Deposits, expiry, arrival, adjustments, cancellations/no-show | NOT RUN | backend reservations/payments | Expiry/webhook race, exactly-once adjustment, policy tests | None | Implementation and verification pending |
| 3.3 | Loyalty and recommendations | NOT RUN | backend restaurants/menu | Tenant isolation and duplicate award prevention | None | Implementation and verification pending |
| 3.4 | Tenant onboarding and multilingual menu | NOT RUN | backend restaurants/menu | One owner, locale fallback, tenant separation | None | Implementation and verification pending |

### PHASE_FINAL

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| F.1 | Typed API client and existing screen integration | NOT RUN | frontend/src API adapter (planned) | Playwright QR-to-payment, waiter onboarding, free table, browser camera | None | Implementation and verification pending |
| F.2 | Full system/security/load audit | NOT RUN | docs/TESTING_REPORT.md | Maven verify; frontend tests/build; E2E; load; dependency scan | None | Implementation and verification pending |
| F.3 | Deployment, rollback, restore, monitoring, pilot | NOT RUN | docs/DEPLOYMENT_GUIDE.md | Staging HTTPS/WSS, restore drill, rollback, restaurant phone pilot | None | Implementation and verification pending |

## 9. Outstanding Issues

All runtime prerequisites except Node/npm remain blocked. All infrastructure/service/storage/runtime security checks remain unverified. Business/security modules remain unimplemented. Dependency and image compatibility need resolution in the real build. No authenticated document upload endpoint exists; a storage-policy probe will validate infrastructure only, not future application authorization.

## 10. Final Gate Decision

BLOCKED. Java 21, Maven, Docker/Compose, reachable services, bucket/privacy checks and mvn verify have not passed. No Phase 1 work is authorized by this gate decision.

## 11. Next Session Handoff

Install/enable the tools described above. Copy .env.example to .env only if absent and populate strong credentials without printing them. Run docker compose --env-file .env -f docker-compose.dev.yml config --quiet; then up -d and ps. Verify PostgreSQL using pg_isready and SELECT 1; verify authenticated Redis PING. Check MinIO readiness, create resto-public/resto-private with authenticated MinIO client, verify bucket policy and PUT/GET a harmless private probe object; anonymous GET must fail. Do not expose staff documents or alter existing volumes.

Export DB_PASSWORD/REDIS_PASSWORD to the backend process environment. In backend run mvn -B verify; inspect Failsafe reports and fix/retest failures. Start Spring Boot and check /actuator/health plus denied API/docs routes. Record each actual result in the next numbered output. Keep the gate blocked until every required check passes. Only after PASS, document the next task as Phase 1.1 — PostgreSQL business schema, Flyway migrations and shared backend foundations; do not start it during this task.


## 12. Follow-up: installation attempt (2026-12-17)

User approved attempting installs, with a requirement to pause before administrator prompts or system PATH/system changes. A user-scope winget install was attempted:

```powershell
winget install --id EclipseAdoptium.Temurin.21.JDK --exact --scope user --accept-source-agreements --accept-package-agreements
```

Result: BLOCKED before package resolution. Windows reported it could not access/start `C:\Users\sapta\AppData\Local\Microsoft\WindowsApps\winget.exe`. No installation occurred. Docker/Maven install commands were not attempted. `Get-Command` still finds only winget; Java, Maven, Docker remain absent. Node v24.19.0 and npm 11.17.0 verified again. `%LOCALAPPDATA%\Programs` resolved inside the restricted Codex sandbox path and did not exist; do not treat it as the host user's install folder. User PATH was read for diagnosis only and not modified.

Exact install options once running in a normal user PowerShell: `winget install --id EclipseAdoptium.Temurin.21.JDK --exact --scope user`; `winget install --id Docker.DockerDesktop --exact` (Docker Desktop commonly requires administrator approval and WSL2 setup; pause at UAC); Maven user install via download/unpack from Apache Maven releases to a user-owned directory, then configure `MAVEN_HOME` and user PATH. Set `JAVA_HOME` to the detected JDK install directory and add `%JAVA_HOME%\bin` and `%MAVEN_HOME%\bin` to user PATH through Windows Settings > System > About > Advanced system settings > Environment Variables > User variables > Path > New. This is an explicit user-level PATH change and requires user confirmation before execution. Do not use `setx PATH` because it can truncate or corrupt PATH. Verify in a newly opened PowerShell: `java -version`, `javac -version`, `mvn -version` (must show Java 21 and Maven >=3.9), `docker version`, `docker compose version`.

To unblock this session, the user must run the installation in host PowerShell or enable winget/system package access for Codex. Docker Desktop installation/WSL2 changes may require admin approval; request it at that point. No infrastructure work can proceed until verified tools and running Docker engine are available. Gate stays BLOCKED; Phase 1.1 remains prohibited.
