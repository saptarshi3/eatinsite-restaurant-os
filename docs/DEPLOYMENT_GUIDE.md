# Development and deployment guide

Status: development scaffold only; no deployment occurred.

Prerequisites: JDK 21, Maven 3.9+, Docker Desktop with Linux containers/Compose, Node and npm. Java/Maven/Docker were not available on PATH during this session.

1. Copy .env.example to ignored .env and fill strong DB_PASSWORD, REDIS_PASSWORD, S3_KEY and S3_SECRET (MinIO secret at least 8 characters). Never commit credentials.
2. Run docker compose --env-file .env -f docker-compose.dev.yml config, then up -d. Services bind only loopback. Do not run down -v against existing volumes.
3. Export DB_PASSWORD and REDIS_PASSWORD into the backend process environment (Compose .env does not export them to PowerShell). Run mvn -B verify from backend. Integration tests require Docker and fail when it is unavailable.
4. Run mvn spring-boot:run from backend. GET http://localhost:8080/actuator/health must return UP. Verify PostgreSQL/Redis readiness independently.
5. In MinIO console on localhost:9001 create resto-public and resto-private. Keep staff documents private; public food-image serving policy is not configured yet. MinIO health/bucket automation remains pending.
6. Existing frontend: npm ci, npm test, npm run build; npm run dev for local demo. No API wiring yet.

Optional backend image: docker build -t resto-api:dev backend. Supply DB_URL, DB_USER, DB_PASSWORD, REDIS_HOST, REDIS_PORT, REDIS_PASSWORD appropriate to container networking. The Dockerfile packages code; mvn verify is a separate mandatory gate and must precede publishing.

Later activation variables: JWT_ACCESS_SECRET and JWT_SESSION_SECRET (independent base64 keys), PUBLIC_BASE_URL, CORS_ORIGINS, S3_ENDPOINT/key/secret/buckets, SMS provider credentials/template IDs, CAPTCHA secret, SMTP/mail credentials, gateway key/secret/webhook secret, push credentials and partner API keys. These consumers are not implemented yet.

Production is blocked until business/security/E2E gates pass. Add HTTPS/WSS reverse proxy, trusted-forwarding boundary, internal metrics, managed secrets, least-privilege runtime DB role separate from migrations, immutable audit permissions, backups/PITR, monitored restore and rollback drills, provider sandbox tests and real-phone pilot. Manual outage fallback: paper orders/tickets and accountant-approved spreadsheet bills, later entered by an admin. No live payments or deployment should be inferred from this scaffold.
