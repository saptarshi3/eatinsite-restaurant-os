# Restart the project after first setup

Use this guide after dependencies are installed and the database has completed its first migration. It covers both Docker Compose infrastructure and native Windows services. Do not recreate the database or delete persisted data just to restart the app.

## Start with Docker infrastructure

1. Start Docker Desktop.
2. From the repository root, start the existing services:

   ```powershell
   docker compose --env-file .env -f docker-compose.dev.yml up -d
   docker compose --env-file .env -f docker-compose.dev.yml ps
   ```

3. If the backend JAR is missing or backend code changed, build it:

   ```powershell
   mvn -B -f backend\pom.xml package -DskipTests
   ```

4. In a backend PowerShell window, load `.env` into the process and start the API:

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

5. In another window, run the frontend:

   ```powershell
   npm --prefix frontend run dev -- --host localhost --port 5173 --strictPort
   ```

## Start with native PostgreSQL, Memurai, and RustFS

1. Start PostgreSQL and Memurai if they are stopped. Adjust service names if your installation uses different names:

   ```powershell
   Start-Service postgresql-x64-16
   Start-Service Memurai
   ```

2. If RustFS is not already running, start it in its own PowerShell window. Update executable and data paths as needed. Do not clear the data directory.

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

3. Run the backend and frontend using steps 3–5 in the Docker section. `.env` must contain the correct native database and Redis-compatible service credentials. If you use a different local database, set its actual Flyway migration account in the backend process environment.

## Verify the services

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend health: [http://localhost:18080/actuator/health](http://localhost:18080/actuator/health) should report `UP`
- RustFS health: [http://localhost:9000/health](http://localhost:9000/health)
- RustFS console: [http://localhost:9001](http://localhost:9001)

Use `localhost` for the frontend so the browser origin matches the development cookie configuration.

## Stop services safely

- Press `Ctrl+C` in the frontend and backend terminal windows.
- Press `Ctrl+C` in the RustFS window if you started it in the foreground.
- For Docker infrastructure, use `docker compose --env-file .env -f docker-compose.dev.yml stop`.
- PostgreSQL and Memurai may remain running as Windows services, or be stopped from Services/PowerShell.

Do not use `docker compose down -v` to stop the project; `-v` deletes the database and object-storage volumes.
