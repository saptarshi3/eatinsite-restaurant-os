# Contributing to InfinityCorp (eatinsite Restaurant OS)

Welcome to the InfinityCorp engineering team. This guide covers everything you need to set up the repository, understand core architectural invariants, add features safely, and verify pull requests.

---

## 1. Prerequisites

- **Java 21** (Eclipse Temurin / OpenJDK 21)
- **Maven 3.9+**
- **Node.js 24+** (or 20+ LTS) and **npm 11+**
- **Docker Desktop** with Linux containers / WSL2

---

## 2. First-Time Local Setup

1. **Copy environment template** (never commit `.env` or secrets):
   ```powershell
   Copy-Item .env.example .env
   ```
   Fill strong local values for `DB_PASSWORD`, `REDIS_PASSWORD`, `RUSTFS_ACCESS_KEY`, `RUSTFS_SECRET_KEY`, and `RUSTFS_SSE_S3_MASTER_KEY`, plus the backend runtime/auth keys (`DB_RUNTIME_PASSWORD`, `DB_MIGRATION_USER`, `DB_MIGRATION_PASSWORD`, `JWT_ACCESS_SECRET`, `MFA_ENCRYPTION_KEY`).

2. **Start local infrastructure** (PostgreSQL 16, Redis 7, RustFS 1.0.7):
   ```powershell
   docker compose --env-file .env -f docker-compose.dev.yml up -d
   ```
   Wait until all three containers report `healthy` in `docker ps`.

3. **Load `.env` into your backend shell** (without printing secrets) and start Spring Boot:
   ```powershell
   Get-Content .env | Where-Object { $_ -match '^[A-Z0-9_]+=' } | ForEach-Object {
     $k, $v = $_ -split '=', 2; $v = $v.Trim()
     if (($v.StartsWith("'") -and $v.EndsWith("'")) -or ($v.StartsWith('"') -and $v.EndsWith('"'))) {
       $v = $v.Substring(1, $v.Length - 2)
     }
     [Environment]::SetEnvironmentVariable($k, $v, 'Process')
   }
   $env:SPRING_PROFILES_ACTIVE = "dev"
   $env:SERVER_PORT = "18080"
   mvn -B -f backend/pom.xml package -DskipTests
   java "-Duser.timezone=UTC" -jar backend/target/resto-0.1.0-SNAPSHOT.jar
   ```
   Confirm `http://127.0.0.1:18080/actuator/health` returns `{"status":"UP",...}`.

4. **Install frontend dependencies and start Vite**:
   ```powershell
   npm --prefix frontend install
   npm --prefix frontend run dev -- --host localhost --port 5173 --strictPort
   ```
   Always browse via **`http://localhost:5173`** (not `127.0.0.1`) so cookie `Origin` checks pass.

---

## 3. Running Automated Checks

| Check | Command | Notes |
|---|---|---|
| Frontend unit/component tests | `npm --prefix frontend test` | Vitest (`vitest run`) |
| Frontend typecheck + prod build | `npm --prefix frontend run build` | `tsc -b && vite build` |
| Backend unit + integration tests | `mvn -B -f backend/pom.xml verify` | Requires Docker Desktop for Testcontainers |
| Backend dev-profile verification | `mvn -B -f backend/pom.xml verify "-Dspring.profiles.active=dev"` | Verifies `dev` payment/demo profile paths |
| Regenerate frontend API types | `npm --prefix frontend run generate:api` | Reads `backend/api/openapi.json` |

---

## 4. Non-Negotiable Architecture Rules

### Multi-Tenancy & Authorization
- Always derive `restaurant_id` from the authenticated principal (`AuthUser` or `GuestSession`), never from request parameters or body fields.
- Scope every query, mutation, aggregate, event broadcast, and object-storage key to `restaurant_id`.
- Preserve the dual stateless security filter chains in `SecurityConfig.java`:
  - Chain 1 (`/api/session/**`): `ROLE_GUEST` via `X-Session-Token`.
  - Chain 2 (staff): JWT bearer via `StaffAuthenticationFilter`; `/api/auth/refresh` and `/api/auth/logout` enforce exact `Origin` matching; default is `anyRequest().denyAll()`.
- Role guards in the frontend (`<StaffGate>`, `<AssignedTableGate>`) are UX controls only—enforce every rule on the backend.

### Money & Financial Calculations
- Canonical unit is **integer paise** (`long` in Java, integer `number` in TS).
- Never use `float`, `double`, or floating-point arithmetic for prices, taxes, discounts, payments, refunds, or balances.
- Use `Math.addExact`, `Math.subtractExact`, and `Math.multiplyExact` (see `BillCalculator.java` and `CrmMath.java`).
- Never overwrite or delete original `payment` records to represent refunds; write immutable `payment_refund` records bounded by remaining captured funds.
- Keep `Idempotency-Key` enforcement on all order creation, payment recording, checkout initiation, and refund endpoints.

### Guest Session Architecture
- Guest credentials (`X-Session-Token`) live **strictly in memory** (`useSessionStore`). Never persist guest tokens in `localStorage`, `sessionStorage`, cookies, or `IndexedDB`.
- When switching table/session/restaurant, synchronously clear guest query caches and cart state.
- Dev-only Demo Table entry (`GET /api/public/t/dev-demo-target`) is `@Profile("dev")` and only resolves an existing table's real `qr_token`; it must never bypass session validation or appear in production builds.

### Realtime WebSockets
- Use the shared native STOMP `/ws` architecture—do not open per-page sockets.
- `SocketAuth.java` rejects client `SEND` frames; clients mutate state over REST and re-fetch authoritative state after minimal server notifications.
- `KITCHEN` may subscribe only to `/topic/restaurant.<id>.orders`. Guests may subscribe only to `/topic/session.<id>` and `/topic/restaurant.<id>.menu`.

### Database Migrations (Flyway)
- Migrations live in `backend/src/main/resources/db/migration/` (`V1` through `V40` currently).
- **Never edit an already-applied migration (`V1`–`V40`).** Always add a new additive migration (e.g. `V41__your_feature.sql`).
- Preserve composite tenant foreign keys (`restaurant_id` included) and least-privilege `resto_runtime` grants (`backend/ops/runtime-role.sql`).
- Keep `backend/ops/fresh-install-schema.sql` aligned when performing major baseline refreshes.

---

## 5. How to Add a New Feature Safely

1. Search existing services, controllers, hooks, and components before creating anything new—do not build parallel engines.
2. Add an additive Flyway migration (`V41__...sql`) only if the schema genuinely needs a change, with tenant-scoped constraints and proper `resto_runtime` grants.
3. Implement backend logic in the appropriate package under `backend/src/main/java/com/infinitycorp/resto/` with server-side validation, role checks, tenant scoping, and idempotency where applicable.
4. Update `backend/api/openapi.json` from the authenticated Springdoc endpoint and run `npm --prefix frontend run generate:api`.
5. Build the frontend against the generated schema types (`frontend/src/api/schema.d.ts`) with proper loading, empty, error, and disabled-during-submit states.
6. Write unit + integration tests (including negative role/tenant tests) and verify responsive layouts (`1440×900`, `768×1024`, `390×844`).

---

## 6. Pull Request Checklist

- [ ] No historical Flyway migrations (`V1`–`V40`) modified.
- [ ] All queries, mutations, aggregates, and socket topics are tenant- and role-scoped.
- [ ] All financial calculations use exact integer paise (no floats/doubles).
- [ ] No secrets, `.env` files, or credentials committed.
- [ ] `backend/api/openapi.json` and `frontend/src/api/schema.d.ts` updated if API contracts changed.
- [ ] `npm --prefix frontend test` passes.
- [ ] `npm --prefix frontend run build` passes (`tsc -b && vite build`).
- [ ] `mvn -B -f backend/pom.xml verify` passes (default and `dev` profiles if touching dev/payment/demo paths).
- [ ] `git diff --check` is clean and unrelated work is preserved.
