# First-time setup on Windows

This guide is for a local development setup, not a production deployment. Choose either Docker for the infrastructure or install the infrastructure services natively. The frontend and Spring Boot backend run on the host in both cases.

## 1. Install the development tools

Install these tools and make sure they are available in PowerShell:

- Git
- Java JDK 21
- Maven 3.9 or newer
- Node.js 24 or newer and npm 11 or newer

Choose one infrastructure option:

### Option A: Docker Desktop

Install Docker Desktop with Linux containers enabled. Docker Compose will run PostgreSQL 16, Redis 7, and RustFS 1.0.7.

### Option B: native Windows services

Install and start:

- PostgreSQL 16
- Memurai (Redis-compatible), or another Redis-compatible server
- RustFS 1.0.7 Windows executable

Keep the services bound to the local machine. The expected ports are PostgreSQL `5432`, Redis-compatible service `6379`, RustFS API `9000`, and RustFS console `9001`.

## 2. Get the project and create local configuration

From PowerShell:

```powershell
git clone <repository-url> eatinsite-restaurant-os
Set-Location .\eatinsite-restaurant-os
Copy-Item .env.example .env
```

Edit `.env` locally. Set strong, unique values for the database and application secrets, RustFS access/secret keys, and `RUSTFS_SSE_S3_MASTER_KEY`. Set `JWT_SESSION_SECRET` to a server-only random value of at least 32 characters; it signs guest QR sessions. Do not commit or share `.env`.

For a quick, disposable local setup, use the local database administrator as both the Flyway migration user and the application runtime user:

| Infrastructure | Database | `DB_MIGRATION_USER` / `DB_RUNTIME_USER` | Password values |
|---|---|---|---|
| Docker Compose | `resto` | `resto` | Set `DB_PASSWORD`, `DB_MIGRATION_PASSWORD`, and `DB_RUNTIME_PASSWORD` to the same local value |
| Native PostgreSQL | `resto` | `postgres` | Set `DB_MIGRATION_PASSWORD` and `DB_RUNTIME_PASSWORD` to the PostgreSQL administrator password; `DB_PASSWORD` is Compose-only |

This quick-start uses a privileged database account and is only suitable for a local development database. For a least-privilege app account, follow [DATABASE_PROVISIONING.md](../backend/ops/DATABASE_PROVISIONING.md) and configure the runtime and migration identities separately.

For Docker, set a non-empty `REDIS_PASSWORD`; Compose configures Redis to require it. For native Memurai, set `REDIS_PASSWORD` to the password configured on that service, or leave it empty if Memurai is passwordless.

## 3. Start infrastructure

### Docker Compose

Start Docker Desktop, then run:

```powershell
docker compose --env-file .env -f docker-compose.dev.yml up -d
docker compose --env-file .env -f docker-compose.dev.yml ps
```

The Compose file creates the `resto` database and keeps data in named volumes.

### Native services

Start PostgreSQL and Memurai from Windows Services or an elevated PowerShell. PostgreSQL must have a database named `resto`; create it once if needed.

With PostgreSQL's `bin` directory on `PATH`, create the database using the local administrator account:

```powershell
createdb -h 127.0.0.1 -p 5432 -U postgres -W resto
```

Enter the administrator password at the prompt. Alternatively, create the database named `resto` in pgAdmin. Do not run this step against an existing database.

Start RustFS in its own PowerShell window. Adjust these paths to the locations where RustFS and its data directory were installed:

```powershell
$RustFsExe = 'C:\rustfs\bin\rustfs.exe'
$RustFsData = 'D:\RustFS\data'

if (-not (Test-Path $RustFsExe)) { throw "RustFS executable not found: $RustFsExe" }
New-Item -ItemType Directory -Force -Path $RustFsData | Out-Null

# Load the three RustFS secrets from .env without printing them.
Get-Content .env | Where-Object { $_ -match '^(RUSTFS_ACCESS_KEY|RUSTFS_SECRET_KEY|RUSTFS_SSE_S3_MASTER_KEY)=' } | ForEach-Object {
  $key, $value = $_ -split '=', 2
  $value = $value.Trim()
  if (($value.StartsWith("'") -and $value.EndsWith("'")) -or ($value.StartsWith('"') -and $value.EndsWith('"'))) {
    $value = $value.Substring(1, $value.Length - 2)
  }
  [Environment]::SetEnvironmentVariable($key, $value, 'Process')
}
$env:RUSTFS_ADDRESS = '127.0.0.1:9000'
$env:RUSTFS_CONSOLE_ENABLE = 'true'
$env:RUSTFS_CONSOLE_ADDRESS = '127.0.0.1:9001'
& $RustFsExe server $RustFsData
```

Do not delete or replace the RustFS data directory when restarting.

## 4. Install dependencies and build

From the repository root:

```powershell
npm --prefix frontend ci
mvn -B -f backend\pom.xml package -DskipTests
npm --prefix frontend run build
```

## 5. Start the application

In a PowerShell window for the backend, load `.env` into that process and start Spring Boot:

```powershell
Get-Content .env | Where-Object { $_ -match '^[A-Z0-9_]+=' } | ForEach-Object {
  $key, $value = $_ -split '=', 2
  $value = $value.Trim()
  if (($value.StartsWith("'") -and $value.EndsWith("'")) -or ($value.StartsWith('"') -and $value.EndsWith('"'))) {
    $value = $value.Substring(1, $value.Length - 2)
  }
  [Environment]::SetEnvironmentVariable($key, $value, 'Process')
}
$env:SPRING_PROFILES_ACTIVE = 'dev'
$env:SERVER_PORT = '18080'
java '-Duser.timezone=UTC' -jar backend\target\resto-0.1.0-SNAPSHOT.jar
```

In a second PowerShell window, start the frontend:

```powershell
npm --prefix frontend run dev -- --host localhost --port 5173 --strictPort
```

Open [http://localhost:5173](http://localhost:5173). Check backend health at [http://localhost:18080/actuator/health](http://localhost:18080/actuator/health). The first backend start applies Flyway migrations automatically.

If you use storage features, create the `resto-private` and `resto-public` buckets in the RustFS console if they do not already exist. Do not expose private objects publicly.

For repeat starts and stop instructions, see [RERUN_AFTER_SETUP.md](RERUN_AFTER_SETUP.md).
