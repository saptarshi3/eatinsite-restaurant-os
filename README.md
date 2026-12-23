# InfinityCorp — eatinsite Restaurant OS

**eatinsite** (InfinityCorp) is a multi-tenant restaurant operations SaaS platform combining Owner/Manager administration, floor & reservation management, Kitchen Display System (KDS), Waiter mobile workflows, Cashier billing & payment operations, Customer CRM & attribution, and guest QR mobile ordering on one shared backend and realtime WebSocket architecture.

---

## Product Features

- **Owner / Manager workspace (`/owner/*`)**: Operational dashboard, floor map & sections, reservations, live orders, menu management, team & shifts, billing, payments, reports, and customer CRM.
- **Guest QR ordering (`/qr/*`, `/t/:token`)**: Scan-to-order table session entry, 6-character join-code protection for occupied tables, live server-backed menu, Redis cart, server-side integer-paise quotes, order idempotency, real-time status tracking, waiter calls, split-share bill checkout, and permanent archived receipts/PDFs.
- **Kitchen Display System (`/kitchen/orders`)**: Dedicated `KITCHEN` role with data-minimized ticket queue (no prices or CRM financial history), item-level timestamps, status progression, and scoped WebSocket updates.
- **Waiter workspace (`/waiter/*`)**: Mobile-first assigned-table scope, staff order-taking through the unified order pipeline, service/bill requests, shifts, and profile.
- **Cashier workspace (`/cashier`)**: Bill lifecycle, partial/multiple counter payments (Cash, Card, UPI, Online), split-share allocations, reconciled collections KPI, and archived receipts. Refund initiation and write-offs are restricted to `OWNER`/`MANAGER`.
- **Customer CRM (`/owner/customers`)**: Identity foundation decoupled from loyalty enrollment, phone verification via independent OTP, evidence-backed marketing consent, immutable session-to-customer attribution history, and unified transaction timeline (`OWNER`/`MANAGER` only).

---

## Architecture & Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Java 21, Spring Boot 3.5.8, Spring Security (dual stateless filter chains), Spring WebSocket/STOMP, SpringDoc OpenAPI 2.8.14 |
| **Database** | PostgreSQL 16, Flyway migrations (`V1`–`V40`) |
| **Cache & Locks** | Redis 7 (rate limits, guest carts, menu caching, ShedLock) |
| **Object Storage** | RustFS (`1.0.7`, S3-compatible API on ports `9000` / `9001`) |
| **Frontend** | React 18, TypeScript 5.5, Vite 5, Tailwind CSS 3, TanStack Query 5, Zustand 4, React Router 6, Recharts, Framer Motion |
| **Realtime** | Native WebSocket STOMP (`/ws`) with tenant- and role-scoped topic authorization |
| **API Contract** | `backend/api/openapi.json` → `frontend/src/api/schema.d.ts` via `openapi-typescript` |
| **Testing** | Maven Surefire + Failsafe (JUnit 5 + Testcontainers PG16/Redis7), Vitest (with `react-dom/server` SSR assertions) |

### Core Design Principles

1. **Multi-tenant isolation**: Tenant (`restaurant_id`) is derived from authenticated server-side context, never trusted from browser payloads.
2. **Integer paise money math**: All financial values are stored and calculated in integer paise (`long`) with exact arithmetic (`Math.addExact` / `subtractExact` / `multiplyExact`). No floating-point currency math.
3. **Dual authentication boundaries**: Staff uses JWT bearer access tokens + HttpOnly refresh cookie (`Origin`-checked on refresh/logout). Guests use memory-only `X-Session-Token` headers (never persisted to `localStorage`, `sessionStorage`, cookies, or `IndexedDB`).
4. **One unified domain pipeline**: Guest QR orders, Waiter orders, Kitchen tickets, Cashier bills, and CRM reporting share the same persisted PostgreSQL tables.

---

## Repository Structure

```text
infinitycorp/
├── backend/                  # Spring Boot 3.5.8 / Java 21 API & Flyway migrations (V1–V40)
│   ├── api/openapi.json      # Authoritative exported OpenAPI contract
│   ├── ops/                  # Database provisioning SQL & least-privilege runtime role scripts
│   └── src/main/resources/db/migration/
├── frontend/                 # React 18 + Vite 5 + TypeScript application
│   ├── src/features/         # CRM, QR ordering, Kitchen, Waiter, Billing, Reservations, Live
│   ├── src/pages/            # Owner, Kitchen, Waiter, Auth, DemoGate
│   └── scripts/              # OpenAPI type generation script
├── docs/                     # Phase reports (O.1–O.5, F.0, F.1A, F.1B, CRM.1, CRM.2, QA)
├── security-audit/           # Backend remediation reports & verification evidence
├── docker-compose.dev.yml    # Local PostgreSQL 16, Redis 7, RustFS 1.0.7
├── .env.example              # Environment variable template
├── CONTRIBUTING.md           # Developer onboarding & PR checklist
└── INFINITYCORP_CODEX_MASTER_CONTEXT.md
```

---

## Prerequisites

- **Java 21** (Eclipse Temurin / OpenJDK 21)
- **Maven 3.9+**
- **Node.js 24+** (or 20+ LTS) and **npm 11+**
- **Docker Desktop** with WSL2 / Linux containers (required for local infra & backend integration tests)

---

## Local Development Setup

For step-by-step Windows instructions, see [fresh setup](docs/SETUP_FROM_SCRATCH.md), [using the components already installed](docs/USE_INSTALLED_COMPONENTS.md), and [restarting after setup](docs/RERUN_AFTER_SETUP.md).

### 1. Configure Environment Variables

Copy `.env.example` to `.env` (gitignored) and populate strong local values for `DB_PASSWORD`, `REDIS_PASSWORD`, `RUSTFS_ACCESS_KEY`, `RUSTFS_SECRET_KEY`, and `RUSTFS_SSE_S3_MASTER_KEY`, plus the backend runtime/auth keys (`DB_RUNTIME_PASSWORD`, `DB_MIGRATION_USER`, `DB_MIGRATION_PASSWORD`, `JWT_ACCESS_SECRET`, `MFA_ENCRYPTION_KEY`). Never commit `.env` or secrets.

### 2. Start Local Infrastructure (Docker Compose)

```powershell
docker compose --env-file .env -f docker-compose.dev.yml up -d
docker ps
```

Services bind strictly to loopback:
- **PostgreSQL 16**: `127.0.0.1:5432` (database `resto`)
- **Redis 7**: `127.0.0.1:6379`
- **RustFS S3 API / Console**: `127.0.0.1:9000` / `http://127.0.0.1:9001`

> Never run `docker compose down -v` against an existing volume unless you intentionally want to destroy local data.

### 3. Build & Start the Spring Boot Backend

Load `.env` into your PowerShell session (without printing secrets), activate the `dev` profile, and start the backend on port `18080`:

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

Verify health:
```powershell
curl http://127.0.0.1:18080/actuator/health
# Expected: {"status":"UP","groups":["liveness","readiness"]}
```

### 4. Start the React Frontend

```powershell
npm --prefix frontend install
npm --prefix frontend run dev -- --host localhost --port 5173 --strictPort
```

Open **`http://localhost:5173`** (use `localhost`, not `127.0.0.1`, to match the backend's trusted development `Origin` for refresh/logout cookies).

---

## Accessing Roles & the Development Demo Table

| Role / Experience | URL | Notes |
|---|---|---|
| **Demo Gate / Role Entry** | `http://localhost:5173/demo` | Dev-only (`import.meta.env.DEV`). Redirects to `/login` in production builds. |
| **Guest Demo Table (Real Backend)** | `http://localhost:5173/demo` → **Enter Demo Table** (or `/qr` → **Enter Demo Table**) | Calls `@Profile("dev")` `GET /api/public/t/dev-demo-target`, obtains the real table `qr_token`, and enters the genuine `/qr/t/:token` backend session flow. |
| **Staff Login** | `http://localhost:5173/login` | Uses local staff credentials from your environment/database. |
| **Owner / Manager** | `/owner/dashboard`, `/owner/menu`, `/owner/floor`, `/owner/reservations`, `/owner/orders`, `/owner/billing`, `/owner/payments`, `/owner/reports`, `/owner/customers`, `/owner/team`, `/owner/shifts` | Requires `OWNER` or `MANAGER` role. |
| **Kitchen Display System** | `/kitchen/orders` | Requires `KITCHEN`, `OWNER`, or `MANAGER`. |
| **Cashier Workspace** | `/cashier` | Requires `CASHIER`, `OWNER`, or `MANAGER`. |
| **Waiter Mobile** | `/waiter/home`, `/waiter/tables`, `/waiter/requests`, `/waiter/shifts`, `/waiter/profile` | Assigned-table scope enforced by backend. |

---

## Running Tests & Builds

```powershell
# Frontend unit/component tests (Vitest)
npm --prefix frontend test

# Frontend TypeScript check + production build
npm --prefix frontend run build

# Backend unit + integration tests (requires Docker Desktop for Testcontainers)
mvn -B -f backend/pom.xml verify

# Backend dev-profile verification
mvn -B -f backend/pom.xml verify "-Dspring.profiles.active=dev"
```

---

## API Contracts

The backend exports OpenAPI to `backend/api/openapi.json`. Whenever backend controllers or DTOs change:

1. Re-export `backend/api/openapi.json` from the authenticated running Springdoc endpoint (or test harness).
2. Regenerate frontend TypeScript schema types:
   ```powershell
   npm --prefix frontend run generate:api
   ```
3. Run `npm --prefix frontend test` and `npm --prefix frontend run build`.

---

## Troubleshooting

- **PostgreSQL rejects JVM timezone (`Asia/Calcutta`)**: Start the backend JAR with `java "-Duser.timezone=UTC" -jar ...`.
- **Docker Engine not found**: Start Docker Desktop and wait for WSL2 engine initialization before running Compose or `mvn verify`.
- **`Table not found` on guest QR**: Ensure you enter through `http://localhost:5173/demo` → **Enter Demo Table** with the backend running under `SPRING_PROFILES_ACTIVE=dev`. Do not navigate directly to mock paths like `/qr/the-garden-table/T08`.
- **Hard reload redirects to `/login`**: Always browse via `http://localhost:5173` (not `127.0.0.1`) so the trusted `Origin` matches the backend configuration.
- **No `KITCHEN` account in older local DB**: Local databases created before V36 do not automatically seed a `KITCHEN` staff user; create one via Owner Team Management or a supported local dev setup.
- **Fresh install schema snapshot**: `backend/ops/fresh-install-schema.sql` currently reflects baseline `V32`; fresh installs baseline at `32` and apply `V33`–`V40` automatically via Flyway.

---

## Further Reading

- [CONTRIBUTING.md](CONTRIBUTING.md) — developer onboarding, architecture rules, and PR checklist
- [INFINITYCORP_CODEX_MASTER_CONTEXT.md](INFINITYCORP_CODEX_MASTER_CONTEXT.md) — master operating contract & milestone status
- [docs/billing/O5_IMPLEMENTATION_REPORT.md](docs/billing/O5_IMPLEMENTATION_REPORT.md)
- [docs/crm/CRM2_IMPLEMENTATION_REPORT.md](docs/crm/CRM2_IMPLEMENTATION_REPORT.md)
- [docs/frontend-migration/F1B_IMPLEMENTATION_REPORT.md](docs/frontend-migration/F1B_IMPLEMENTATION_REPORT.md)
- [backend/ops/DATABASE_PROVISIONING.md](backend/ops/DATABASE_PROVISIONING.md)
