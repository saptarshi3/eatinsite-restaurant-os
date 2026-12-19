# Phase 0 Runtime Gate Report (Update 2)

## 1. Session Information

- **Date**: 2026-12-17
- **Workspace**: `C:/Users/sapta/Desktop/infinitycorp`
- **Scope**: Phase 0 environment, Docker Desktop/Compose infrastructure, and backend Maven verification (`mvn -B verify`).
- **Constraints honored**: No Phase 1.1 implementation started, no application features or `pom.xml` modified, and no separate report or checklist files created.
- **Previous output**: [output1.md](file:///C:/Users/sapta/Desktop/infinitycorp/project-outputs/output1.md) (Phase 0.1 audit/architecture PASS; Phase 0.2 BLOCKED on missing Java/Maven/Docker).

## 2. Environment Verification

All required local toolchain prerequisites are now installed and verified:

| Command | Status | Observed Output |
| --- | --- | --- |
| `wsl --status` | PASS | `Default Distribution: docker-desktop` / `Default Version: 2` |
| `wsl --version` | PASS | `WSL version: 3.0.5.0`, `Kernel version: 6.18.58.1-1`, `WSLg version: 1.0.79`, `MSRDC version: 1.2.7391`, `Direct3D version: 1.611.1-81528511`, `DXCore version: 10.0.26100.1-240331-1435.ge-release`, `Windows version: 10.0.26300.10251` |
| `java -version` | PASS | `openjdk version "21.0.13.1" 2026-11-17 LTS`, `OpenJDK Runtime Environment Temurin-21.0.13.1+2 (build 21.0.13.1+2-LTS)`, `OpenJDK 64-Bit Server VM Temurin-21.0.13.1+2 (build 21.0.13.1+2-LTS, mixed mode, sharing)` |
| `javac -version` | PASS | `javac 21.0.13.1` |
| `mvn -version` | PASS | `Apache Maven 3.9.16 (2bdd9fddda4b155ebf8000e807eb73fd829a51d5)`, `Maven home: C:\Users\sapta\tools\apache-maven-3.9.16`, `Java version: 21.0.13.1, vendor: Eclipse Adoptium`, `OS name: "windows 11", version: "10.0", arch: "amd64", family: "windows"` |
| `node --version` | PASS | `v24.19.0` |
| `npm --version` | PASS | `11.17.0` |

## 3. Infrastructure Report

### Docker Desktop & Engine

| Check | Status | Observed Output |
| --- | --- | --- |
| `Get-Process -Name "*docker*"` | PASS | `Docker Desktop`, `com.docker.backend`, `com.docker.build`, `docker-agent` running (`Responding: True`) |
| `docker version` | PASS | Client `29.10.2` (API `1.57`, `windows/amd64`, Context `desktop-linux`); Server `Docker Desktop 4.103.0 (249122)`, Engine `29.10.2` (API `1.57`, `linux/amd64`), containerd `v2.4.2`, runc `1.5.3`, docker-init `0.19.0` |
| `docker compose version` | PASS | `Docker Compose version v5.8.1` |
| `docker context ls` | PASS | `desktop-linux *` (`npipe:////./pipe/dockerDesktopLinuxEngine`), `default` (`npipe:////./pipe/docker_engine`) |

### Docker Compose (`docker-compose.dev.yml`)

- `.env` status: `Test-Path .env` -> `False` (writing `.env` timed out on permission prompt; `DB_PASSWORD`, `REDIS_PASSWORD`, `S3_KEY`, and `S3_SECRET` were supplied via PowerShell process environment for the Compose session).

| Check | Status | Exit Code | Observed Output |
| --- | --- | --- | --- |
| `docker compose -f docker-compose.dev.yml config --quiet` | PASS | `0` | Valid Compose configuration |
| `docker compose -f docker-compose.dev.yml up -d` | FAIL | `1` | `Error response from daemon: pull access denied for minio/minio, repository does not exist or may require 'docker login'` on `minio/minio:RELEASE.2025-04-22T22-12-26Z` |
| `docker pull minio/minio:RELEASE.2025-04-22T22-12-26Z` | FAIL | `1` | Same pull access denied error |
| `docker compose -f docker-compose.dev.yml up -d postgres redis` | PASS | `0` | Started `postgres` and `redis` |
| `docker compose -f docker-compose.dev.yml ps` | PASS (partial) | `0` | `infinitycorp-postgres-1` (`postgres:16`, `Up 11 seconds (healthy)`, `127.0.0.1:5432->5432/tcp`); `infinitycorp-redis-1` (`redis:7`, `Up 11 seconds (healthy)`, `127.0.0.1:6379->6379/tcp`) |
| `docker exec infinitycorp-postgres-1 pg_isready -U resto -d resto` | PASS | `0` | `/var/run/postgresql:5432 - accepting connections` |
| `docker exec infinitycorp-redis-1 sh -c 'REDISCLI_AUTH="$REDIS_PASSWORD" redis-cli ping'` | PASS | `0` | `PONG` |
| MinIO readiness, bucket creation (`resto-public`, `resto-private`), and anonymous/public-access denial checks | BLOCKED / NOT RUN | — | Blocked by `minio/minio:RELEASE.2025-04-22T22-12-26Z` image pull failure |

## 4. Backend Testing Report

- **Working directory**: `C:\Users\sapta\Desktop\infinitycorp\backend` (contains `pom.xml`)
- **Command**: `mvn -B verify` (sandboxed run failed with `UnauthorizedAccessException: Access is denied`; executed outside sandbox)
- **Exit code**: `1` (`BUILD FAILURE`, Total time: `01:04 min`)
- **Compile & Package phases**: PASS
  - `resources:3.3.1:resources`, `compiler:3.14.1:compile`, `resources:3.3.1:testResources`, `compiler:3.14.1:testCompile` (1 test source file, Java 21), `surefire:3.5.4:test` (no unit test reports generated), `jar:3.4.2:jar`, and `spring-boot:3.5.8:repackage` all completed.
- **Integration Test phase (`failsafe:3.5.4:integration-test` / `failsafe:3.5.4:verify`)**: FAIL
  - Testcontainers `1.21.3` connected to Docker Desktop `29.10.2` (`npipe:////./pipe/docker_engine`), pulled/started `testcontainers/ryuk:0.12.0`, and started `redis:7` and `postgres:16` (`jdbc:postgresql://localhost:54067/test?loggerLevel=OFF`).
  - `com.infinitycorp.resto.InfrastructureIT`: **Tests run: 2, Failures: 0, Errors: 2, Skipped: 0** (`Time elapsed: 13.98 s`):
    - `InfrastructureIT.businessAndDocumentationRoutesAreClosed` -> `ERROR` (`IllegalStateException: Failed to load ApplicationContext`)
    - `InfrastructureIT.infrastructureIsHealthyAndMigrationApplied` -> `ERROR` (`IllegalStateException: ApplicationContext failure threshold (1) exceeded`)
  - Failsafe report: `C:\Users\sapta\Desktop\infinitycorp\backend\target\failsafe-reports\com.infinitycorp.resto.InfrastructureIT.txt`

## 5. Root Causes & Blockers

1. **Backend Integration Test Failure (`Asia/Calcutta` TimeZone)**:
   - `BeanCreationException` (`entityManagerFactory` -> `flywayInitializer`) -> `FlywaySqlException: Unable to obtain connection from database: FATAL: invalid value for parameter "TimeZone": "Asia/Calcutta"` (`org.postgresql.util.PSQLException`, SQL State `22023`, Error Code `0`).
   - Windows/JVM default timezone `Asia/Calcutta` is rejected by PostgreSQL 16 when the JDBC driver sends it as the session `TimeZone` parameter (PostgreSQL expects `Asia/Kolkata` or `UTC`).
2. **MinIO Image Pull Blocked**:
   - `docker compose -f docker-compose.dev.yml up -d` and `docker pull minio/minio:RELEASE.2025-04-22T22-12-26Z` fail with `pull access denied for minio/minio, repository does not exist or may require 'docker login'`.
   - As a result, MinIO startup, bucket creation (`resto-public`, `resto-private`), and object-storage access-policy checks could not run.
3. **`.env` File Not Created**:
   - `Test-Path .env` is `False` because creating `.env` timed out on a permission prompt; Compose required credentials passed via PowerShell process environment variables.

## 6. Master Checklist

### PHASE_0

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 0.1 | Repository/reference audit and architecture | PASS | `docs/PROJECT_AUDIT.md`; `docs/ARCHITECTURE.md` | Route/type/store/scanner inspection | Carried forward from [output1.md](file:///C:/Users/sapta/Desktop/infinitycorp/project-outputs/output1.md): repository/PDF inspection, route/type/store/scanner review, and frontend 67 tests/build passed | None |
| 0.2 | Infrastructure and application bootstrap | BLOCKED / FAIL | `backend/`; `docker-compose.dev.yml` | `mvn -B verify`; `compose config`; service readiness; MinIO buckets/policies | Toolchain (WSL2, JDK 21, Maven 3.9.16, Node 24, npm 11), Docker Desktop (`desktop-linux`), `compose config`, PostgreSQL 16 (`pg_isready`), and Redis 7 (`PING`) PASS; `mvn -B verify` compiles/packages but `InfrastructureIT` fails (2 errors: `TimeZone` `Asia/Calcutta`); MinIO image pull fails (`pull access denied`) | Fix PostgreSQL/JVM `TimeZone` (`UTC` or `Asia/Kolkata`) for `mvn -B verify`; resolve MinIO image source/credentials and verify buckets/policies; create `.env` |

### PHASE_1

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Core schema, tenant constraints, errors, audit, money | NOT RUN | `backend` common/domain/migrations | Migration, money boundaries, tenant FK negative tests | None | Blocked on Phase 0.2 gate |
| 1.2 | Provisioning, login, refresh, reset, revocation, MFA | NOT RUN | `backend` auth | Wrong token type, replay, suspension, lockout, MFA recovery | None | Blocked on Phase 0.2 gate |
| 1.3 | Invitation, CAPTCHA, OTP, uploads, staff review | NOT RUN | `backend` staff | OTP exhaustion, abuse, executable upload, cross-tenant document denial | None | Blocked on Phase 0.2 gate |
| 1.4 | Menu categories/options/images/cache | NOT RUN | `backend` menu | Tenant CRUD, validation, availability, cache invalidation | None | Blocked on Phase 0.2 gate |
| 1.5 | Tables, QR PNG/rotation, assignments/map | NOT RUN | `backend` tables | Cross-tenant UUID swap; PNG decoding; rotation audit | None | Blocked on Phase 0.2 gate |
| 1.6 | Scan/join, heartbeat, expiry, seat/free | NOT RUN | `backend` sessions | Eight parallel scans; join abuse; unpaid release; expiry/order race | None | Blocked on Phase 0.2 gate |
| 1.7 | Shared cart, quote, batches, history, reorder, cancellation | NOT RUN | `backend` orders | Duplicate submissions, key payload mismatch, stale price, unavailable dish | None | Blocked on Phase 0.2 gate |
| 1.8 | Waiter calls, assignment, escalation, notifications | NOT RUN | `backend` service/notifications | Duplicate calls, assigned-only ack, timeout escalation | None | Blocked on Phase 0.2 gate |
| 1.9 | Billing tax/discount/rounding/invoices/counter payments | NOT RUN | `backend` billing/payments | Hand calculations, concurrent payments, amount limits, audit | None | Blocked on Phase 0.2 gate |
| 1.10 | STOMP authorization, Redis fanout, polling | NOT RUN | `backend` realtime; `frontend` API integration | Forbidden subscriptions, expiry, two instances, reconnect | None | Blocked on Phase 0.2 gate |
| 1.11 | MVP hardening and pilot gate | NOT RUN | `docs/SECURITY_CHECKLIST.md` | Full Maven verification; negative security suite; pilot rehearsal | None | Blocked on Phase 0.2 gate |

### PHASE_2, PHASE_3, PHASE_FINAL

- Phases 2 (`2.1`–`2.6`), 3 (`3.1`–`3.4`), and Final (`F.1`–`F.3`) remain **NOT RUN**, pending Phase 0.2 completion and Phase 1 execution.

## 7. Final Gate Decision

**BLOCKED**. Although local toolchain prerequisites (WSL2, Temurin JDK 21, Maven 3.9.16, Node 24, npm 11), Docker Desktop/Engine (`desktop-linux`), PostgreSQL 16, and Redis 7 are operational, Phase 0.2 has not passed because:
1. `mvn -B verify` fails in `InfrastructureIT` with `FATAL: invalid value for parameter "TimeZone": "Asia/Calcutta"`.
2. MinIO (`minio/minio:RELEASE.2025-04-22T22-12-26Z`) cannot be pulled (`pull access denied`), leaving MinIO readiness, bucket creation, and storage access-policy checks unverified.

**No Phase 1.1 work is authorized until Phase 0.2 passes completely.**

## 8. Next Steps

1. **Fix PostgreSQL / JVM Timezone for Backend Tests & Runtime**:
   - Configure `-Duser.timezone=UTC` (or `Asia/Kolkata`) in Maven Surefire/Failsafe / Spring Boot configuration or JDBC URL options so PostgreSQL 16 accepts the session timezone, then rerun `mvn -B verify` from `backend/` and confirm `InfrastructureIT` passes (`Tests run: 2, Failures: 0, Errors: 0`).
2. **Resolve MinIO Image & Verify Object Storage**:
   - Update `docker-compose.dev.yml` to a valid, pullable MinIO image/tag (or S3-compatible local service / authenticated registry), start the full stack, and verify MinIO readiness, `resto-public` and `resto-private` bucket creation, private probe object PUT/GET, and anonymous GET denial.
3. **Create `.env` from `.env.example`**:
   - Populate local `.env` with strong dev credentials (without committing or printing secrets) and re-verify `docker compose --env-file .env -f docker-compose.dev.yml up -d` and `ps`.
4. **Re-run Phase 0 Gate Verification**:
   - Record passing results for all Phase 0.2 checks before authorizing Phase 1.1 (PostgreSQL business schema, Flyway migrations, and shared backend foundations).
