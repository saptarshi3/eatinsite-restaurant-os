# Environment Manifest — InfinityCorp Resto Security Audit

**Run ID:** `run-20261219-202500`  
**Audit Date:** `2026-12-19`  
**Target Repository:** `C:\Users\sapta\Desktop\infinitycorp` (strictly read-only; zero source modifications)  
**Deliverables Path:** `C:\Users\sapta\Desktop\infinitycorp\security-audit\run-20261219-202500`

---

## 1. Runtime Profiles Tested

| Profile | Local Port | Database Container | Redis Container | Notes |
|---|---:|---|---|---|
| **Non-dev** | `http://127.0.0.1:18080` | `audit-dyn-20261219-pg` (`127.0.0.1:15432`) — `postgres:16` `--tmpfs` | `audit-dyn-20261219-redis` (`127.0.0.1:16379`) — `redis:7` | Fresh V1–V31 Flyway migration, `require-owner-mfa: true`, OpenAPI disabled (`404`), payment `/simulate` disabled (`404`), `PUBLIC_ORIGIN=http://127.0.0.1:15173`. |
| **Dev** | `http://127.0.0.1:18081` | `audit-dyn-20261219-pg-dev` (`127.0.0.1:15433`) — `postgres:16` `--tmpfs` | `audit-dyn-20261219-redis` (`127.0.0.1:16379`) — `redis:7` | Fresh V1–V31 + `R__demo_seed.sql`, dev OpenAPI anon `401`, `/simulate` enabled (`dev_gateway_order`). |

Backend JAR was built offline (`mvn -B -o -DskipTests package`, BUILD SUCCESS in 15.7s) inside a **temporary repository copy** under `%TEMP%\infinitycorp-audit-20261219-202500\dynamic\repo-copy\`. `npm audit --json` was likewise executed inside a temporary frontend copy with zero installs or fixes.

---

## 2. Isolated Docker Lifecycle (Created & Deleted)

```text
# Audit Dynamic Environment Creation Log (2026-12-19)
# Pre-existing resources NOT touched: infinitycorp-postgres-1, infinitycorp-redis-1, infinitycorp-rustfs-1, network infinitycorp_default, volumes infinitycorp_pgdata, infinitycorp_rustfsdata, 9995e2324617c2fbbdbf370e669783f81a12a3e4aab58266829d9cff0530c611

CREATED_NETWORK: audit-dyn-20261219-net-pub (e849226d74d1a704e887ba0325d08433609e25ac18fb018721fce0f7c985e142)
TEMP_NETWORK_CREATED_AND_REMOVED: audit-dyn-20261219-net (19d0e41d329d7d8521f66a7d24ca56743913d7cc7f8298d8fc6a5dee7301b91e)
CREATED_CONTAINER: audit-dyn-20261219-pg (842c4f4eca17de7a93678c59b142a39ccbaa65ab09f43404088f84e1d6df92c0) postgres:16 127.0.0.1:15432->5432 --tmpfs /var/lib/postgresql/data
CREATED_CONTAINER: audit-dyn-20261219-redis (95c26f276619dc6493af60fb4308ca8c0cd07002eed339aa0c9669fc9deae7e7) redis:7 127.0.0.1:16379->6379 --save "" --appendonly no
CREATED_CONTAINER: audit-dyn-20261219-pg-dev postgres:16 127.0.0.1:15433->5432 --tmpfs /var/lib/postgresql/data

# Cleanup executed at 2026-12-19T20:42:22.8774925+05:30
REMOVED_CONTAINER: audit-dyn-20261219-pg
REMOVED_CONTAINER: audit-dyn-20261219-pg-dev
REMOVED_CONTAINER: audit-dyn-20261219-redis
REMOVED_NETWORK: audit-dyn-20261219-net-pub

# Verification: remaining audit-dyn containers/networks = NONE
# Pre-existing containers still running:
infinitycorp-rustfs-1 | Up 27 hours (healthy) | 127.0.0.1:9000-9001->9000-9001/tcp
infinitycorp-postgres-1 | Up 27 hours (healthy) | 127.0.0.1:5432->5432/tcp
infinitycorp-redis-1 | Up 27 hours (healthy) | 127.0.0.1:6379->6379/tcp
REMOVED_TEMP_ANON_VOLUME: b1d75ff348c29bd4f753af38b9ff123f3637fca799e03754deac2bd700f789ae (created 2026-12-19T14:57:06Z by audit-dyn-20261219-redis)
```

**Pre-existing resources untouched:** `infinitycorp-postgres-1`, `infinitycorp-redis-1`, `infinitycorp-rustfs-1`, network `infinitycorp_default`, volumes `infinitycorp_pgdata`, `infinitycorp_rustfsdata`, and `9995e232...`.

---

## 3. Tool Execution Matrix

| Tool | Version | Status | Outcome |
|---|---|---|---|
| `docker` | `29.10.2 (Engine) / 4.103.0 (Desktop)` | **RAN** | Isolated containers created on unique network/ports (15432, 15433, 16379), verified, and completely removed; baseline untouched. |
| `java` | `OpenJDK 21.0.13.1 (Temurin)` | **RAN** | Both non-dev (18080) and dev (18081) isolated instances started cleanly against disposable DB/Redis. |
| `maven` | `Apache Maven 3.9.16 (C:\Users\sapta\tools\apache-maven-3.9.16\bin\mvn.cmd)` | **RAN** | BUILD SUCCESS (15.7s) offline using local .m2 cache; zero changes to original repo. |
| `node / npm` | `node v24.19.0 / npm 11.17.0` | **RAN** | Exit 1 (vulnerabilities found): 8 vulnerable packages (3 critical, 1 high, 4 moderate). No npm audit fix or install run. |
| `python` | `Python 3.11.9 (requests installed; cryptography not installed)` | **RAN** | Executed 96 bounded dynamic HTTP, WebSocket (stdlib RFC6455+STOMP), DB, Redis, and SCA checks against loopback isolated env. |
| `git` | `2.54.0.windows.1` | **AVAILABLE** | Available; baseline/history scans performed by baseline-recon and db-infra-secrets-auditor. |
| `semgrep` | `n/a` | **NOT TESTED** | Binary and Python module not installed locally. |
| `gitleaks` | `n/a` | **NOT TESTED** | Binary not installed locally (custom read-only redacted secret scan run by db-infra-secrets-auditor). |
| `trufflehog` | `n/a` | **NOT TESTED** | Binary not installed locally. |
| `trivy` | `n/a` | **NOT TESTED** | Binary not installed locally. |
| `owasp zap` | `n/a` | **NOT TESTED** | Binary not installed locally. |
| `spotbugs` | `n/a` | **NOT TESTED** | Binary not installed locally. |
| `k6` | `n/a` | **NOT TESTED** | Binary not installed locally (bounded concurrency <=8 clients run via Python ThreadPoolExecutor). |
| `owasp dependency-check` | `n/a` | **NOT TESTED** | Binary not installed locally (173 backend JARs inventoried by db-infra-secrets-auditor; npm audit run on frontend lockfile). |
| `psql / redis-cli (host)` | `n/a` | **NOT TESTED** | Not installed on host; invoked inside isolated disposable Docker containers via docker exec. |

---

## 4. SHA-256 Baseline Exclusions

```text
RepoRoot=C:\Users\sapta\Desktop\infinitycorp
TimestampUtc=2026-12-19T14:56:09.3511036Z
TotalHashedFiles=879
ExcludedDirectoryReasons:
  .git (355 files) - Git internal object/index metadata (no commits yet on main)
  frontend\.git (227 files) - Nested git repository internal metadata
  backend\target (380 files) - Maven compiled build output
  frontend\node_modules (12519 files) - Installed npm dependencies
  frontend\dist (51 files) - Vite production build bundle
```

---

## 5. Pre-Audit Git Snapshot (`recon/git-baseline.txt`)

```text
REPO_ROOT=C:\Users\sapta\Desktop\infinitycorp
TIMESTAMP=2026-12-19T14:56:30.3171901Z
=== git status --short --branch ===
## No commits yet on main
?? .env.example
?? .gitignore
?? README.md
?? SYSTEM_ARCHITECTURE_AND_API_HANDBOOK.pdf
?? backend/
?? docker-compose.dev.yml
?? docs/
?? frontend/
?? project-outputs/
?? reference.md/

=== git log -n 5 --oneline ===
git : fatal: your current branch 'main' does not have any commits yet
At line:8 char:12
+ $lines += (git log -n 5 --oneline 2>&1 | Out-String)
+            ~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (fatal: your cur...any commits yet:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 

=== frontend/.git status --short --branch ===
## main...freebuff/main
 M package-lock.json
 M package.json
 M src/App.tsx
 M src/data/seed.ts
 M src/index.css
 M src/layouts/MobileShell.tsx
 M src/layouts/OwnerLayout.tsx
 M src/main.tsx
 M src/pages/auth/DemoGate.tsx
 M src/pages/auth/Login.tsx
 M src/pages/guest/GuestOrders.tsx
 M src/pages/owner/Billing.tsx
 M src/pages/owner/Dashboard.tsx
 M src/pages/owner/Floor.tsx
 M src/pages/owner/Menu.tsx
 M src/pages/owner/Orders.tsx
 M src/pages/owner/Reports.tsx
 M src/pages/owner/Settings.tsx
 M src/pages/owner/Team.tsx
 M src/pages/waiter/WaiterHome.tsx
 M src/pages/waiter/WaiterOnboarding.tsx
 M src/pages/waiter/WaiterProfile.tsx
 M src/pages/waiter/WaiterRequests.tsx
 M src/pages/waiter/WaiterTableService.tsx
 M src/pages/waiter/WaiterTables.tsx
 M src/store/useStore.ts
 M src/types/index.ts
 M src/utils/format.ts
 M tailwind.config.js
 M vite.config.ts
?? .impeccable/
?? PRODUCT.md
?? public/
?? scripts/
?? src/api/
?? src/components/common/LiveSession.tsx
?? src/features/live/
?? src/features/phase2/
?? src/features/qr-ordering/
?? src/store/useProductStore.ts
?? src/vite-env.d.ts

=== frontend/.git log -n 5 --oneline ===
0ac06aa Add Table Games and finish the restaurant OS interface
40c2a12 Initial commit: Restaurant OS frontend (TableFlow)

=== security-audit check ===
NOT_FOUND
```

---

## 6. Pre-Audit Docker Snapshot (`recon/docker-baseline.txt`)

```text
TIMESTAMP=2026-12-19T20:25:59.5138197+05:30
=== docker version ===
Client: Docker Engine - Community
 Version:           29.10.2
 API version:       1.57
 Go version:        go1.27.5
 Git commit:        57d3ebd
 Built:             Thu Dec 10 20:28:42 2026
 OS/Arch:           windows/amd64
 Context:           desktop-linux

Server: Docker Desktop 4.103.0 (249122)
 Engine:
  Version:          29.10.2
  API version:      1.57 (minimum version 1.40)
  Go version:       go1.27.5
  Git commit:       d47b472
  Built:            Thu Dec 10 20:26:38 2026
  OS/Arch:          linux/amd64
  Experimental:     false
 containerd:
  Version:          v2.4.2
  GitCommit:        b7a25261e029d68978bbf290df0a62fc819b3c51
 runc:
  Version:          1.5.3
  GitCommit:        v1.5.3-0-g46365c62
 docker-init:
  Version:          0.19.0
  GitCommit:        de40ad0

=== docker ps -a ===
CONTAINER ID                                                       IMAGE                 COMMAND                                                                              CREATED        STATUS                  PORTS                                NAMES
eecb51e9b4f3b30c70d38868201264dadc78d43228229b4c66508c95a8966d6d   rustfs/rustfs:1.0.7   "/etc/rustfs/entrypoint.sh /data"                                                    44 hours ago   Up 27 hours (healthy)   127.0.0.1:9000-9001->9000-9001/tcp   infinitycorp-rustfs-1
8d55c9d23b27973a13ea47401b3ec0f2b5afb5333a9ccaea2f1515f2e7694c92   postgres:16           "docker-entrypoint.sh postgres"                                                      44 hours ago   Up 27 hours (healthy)   127.0.0.1:5432->5432/tcp             infinitycorp-postgres-1
f3372128b5635c7f7c19f3c3527360af67fb10fbe64bfbd5b0898019051b563d   redis:7               "docker-entrypoint.sh sh -c 'exec redis-server --requirepass \"$REDIS_PASSWORD\"'"   44 hours ago   Up 27 hours (healthy)   127.0.0.1:6379->6379/tcp             infinitycorp-redis-1

=== docker network ls ===
NETWORK ID                                                         NAME                   DRIVER    SCOPE
53359b9dce600fa80c025958007a5d32fb236d8e94a3c161f49b842945fd9c83   bridge                 bridge    local
b68fb7c5adc5ab23fd8db46f3a25c5a5bfed68c6c4f88ccf8f0ae2c28d32c26b   host                   host      local
479f32052d0b4795cd2d77b303c81365302cd1be5deb444501c4aa50f9f6ac9f   infinitycorp_default   bridge    local
98f3eb96206c361def518bfb0745ed31f2c7e5b7af6e56f99733ad738dab42d3   none                   null      local

=== docker volume ls ===
DRIVER    VOLUME NAME
local     9995e2324617c2fbbdbf370e669783f81a12a3e4aab58266829d9cff0530c611
local     infinitycorp_pgdata
local     infinitycorp_rustfsdata

=== docker images ===
REPOSITORY            TAG       IMAGE ID                                                                  CREATED         SIZE
amazon/aws-cli        latest    sha256:8e55a5c3781f1955396e0192a05385a2f654796a17f77dee5180ea34a7dac315   2 days ago      676MB
postgres              16        sha256:a58e0deb74f7f4e9241cabc21dc18b9ba9d1e6d311fe099edbfd52fc8692c811   3 days ago      702MB
rustfs/rustfs         1.0.7     sha256:69bd3c4d8d79b74723bfd68c9fbd9085155d4d4b44a5a136d87502f3075cc68c   3 weeks ago     502MB
redis                 7         sha256:6b645a37f49b0546582468706b32e71a8b7fbb5ba4583d0f9e27a8004716b738   3 weeks ago     170MB
testcontainers/ryuk   0.12.0    sha256:dd3f023a6ed7015b3f95a49ccd65a2daf0c56e681422c12952b19a810dfa6298   18 months ago   29MB
```
