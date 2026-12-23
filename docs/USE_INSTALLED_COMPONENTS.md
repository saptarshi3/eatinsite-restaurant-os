# Start with the components already installed

This is the no-Docker path for the Windows setup used with this project. If your installation paths differ, update the paths below. Do not replace an existing `.env` or database with the example values.

## Installed components

The setup this guide was checked against has:

- Java 21 and Maven 3.9+
- Node.js 24 and npm 11
- PostgreSQL 16, Windows service `postgresql-x64-16`
- Memurai, Windows service `Memurai`
- RustFS 1.0.7 at `C:\rustfs\bin\rustfs.exe`
- RustFS data at `D:\RustFS\data`

Check tool versions and service state:

```powershell
java -version
mvn -version
node --version
npm --version
Get-Service postgresql-x64-16,Memurai
```

## Start the local infrastructure

Open PowerShell in the repository:

```powershell
Set-Location 'D:\5Foron\eatinsite-restaurant-os'
```

Start PostgreSQL and Memurai if they are stopped. Service startup may require an elevated PowerShell:

```powershell
Start-Service postgresql-x64-16
Start-Service Memurai
```

Start RustFS in its own PowerShell window. This uses the credentials in the ignored `.env` file and preserves its existing data:

```powershell
$RustFsExe = 'C:\rustfs\bin\rustfs.exe'
$RustFsData = 'D:\RustFS\data'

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

Keep this window open while RustFS is in use.

## Build and start the backend

If the JAR is missing or the backend has changed, build it:

```powershell
mvn -B -f backend\pom.xml package -DskipTests
```

Load the local environment and start the backend. On the existing local database this guide was checked against, Flyway connects as the PostgreSQL `postgres` account; the application connects using the configured `DB_RUNTIME_USER`.

```powershell
Get-Content .env | Where-Object { $_ -match '^[A-Z0-9_]+=' } | ForEach-Object {
  $key, $value = $_ -split '=', 2
  $value = $value.Trim()
  if (($value.StartsWith("'") -and $value.EndsWith("'")) -or ($value.StartsWith('"') -and $value.EndsWith('"'))) {
    $value = $value.Substring(1, $value.Length - 2)
  }
  [Environment]::SetEnvironmentVariable($key, $value, 'Process')
}
$env:DB_MIGRATION_USER = 'postgres'
$env:DB_MIGRATION_PASSWORD = $env:DB_PASSWORD
$env:SPRING_PROFILES_ACTIVE = 'dev'
$env:SERVER_PORT = '18080'
java '-Duser.timezone=UTC' -jar backend\target\resto-0.1.0-SNAPSHOT.jar
```

These migration-user overrides apply only to this PowerShell process; they do not edit `.env`. Use the correct migration identity and password for a different database. For fresh database provisioning and least-privilege roles, see [DATABASE_PROVISIONING.md](../backend/ops/DATABASE_PROVISIONING.md).

## Start the frontend

In another PowerShell window:

```powershell
npm --prefix frontend run dev -- --host localhost --port 5173 --strictPort
```

Open [http://localhost:5173](http://localhost:5173). Verify the backend at [http://localhost:18080/actuator/health](http://localhost:18080/actuator/health), RustFS at [http://localhost:9000/health](http://localhost:9000/health), and the RustFS console at [http://localhost:9001](http://localhost:9001).

Keep the backend, frontend, and RustFS terminal windows open. Press `Ctrl+C` in each foreground server window to stop that server.
