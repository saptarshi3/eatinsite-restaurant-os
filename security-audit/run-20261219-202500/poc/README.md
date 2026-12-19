# Sanitized Reproducible PoC Scripts

> **Warning:** Run these scripts **only** against freshly created, disposable, loopback-bound local test containers (`postgres:16 --tmpfs`, `redis:7`, and a temp build of the backend JAR). Never run them against production, staging, shared dev databases, or remote hosts.

## Safety Guard

Both scripts enforce a mandatory startup guard before making any network or subprocess call:
1. Requires explicit opt-in via `--disposable` CLI flag **or** `AUDIT_ALLOW_DISPOSABLE=1`.
2. Refuses any `AUDIT_BASE_URL` whose hostname is not loopback (`127.0.0.1`, `localhost`, or `::1`).
3. Contains zero real secrets, prefixes, JWTs, or API keys — all credentials use environment variables with `[REDACTED]-disposable-*` placeholders.

## Scripts

| Script | Profile | Default Target | Coverage |
|---|---|---|---|
| `run_dynamic_nondev.py` | Non-dev (`:18080`) | `http://127.0.0.1:18080` | Auth/MFA/JWT/Origin/CSRF, guest session hijack (`SEC-001`), table free while payment pending (`SEC-002`), Redis locale/itemId cardinality (`SEC-003`), invite/CAPTCHA OTP exhaustion (`SEC-004`), partner reservation cross-key mutation (`SEC-005`), IDOR sweep (21 checks), concurrency races, WebSocket `/ws`, Tika uploads, security headers, reports CSV/PDF. |
| `run_dynamic_dev.py` | Dev (`:18081`) | `http://127.0.0.1:18081` | Dev profile OpenAPI anon check, payment `/simulate` dev behavior (`SEC-044`), partner reservation cross-key confirmation (`SEC-005`), targeted dev-mode checks. |

## Safe Execution Example

```powershell
# After starting disposable postgres:16 (--tmpfs), redis:7, and temp JAR on 127.0.0.1:18080:
$env:AUDIT_ALLOW_DISPOSABLE = "1"
$env:AUDIT_BASE_URL = "http://127.0.0.1:18080"
$env:AUDIT_PG_CONTAINER = "audit-dyn-rerun-pg"
$env:AUDIT_REDIS_CONTAINER = "audit-dyn-rerun-redis"
$env:AUDIT_REDIS_PW = "<your-disposable-redis-password>"
$env:AUDIT_WEBHOOK_SECRET = "<your-disposable-32b-webhook-secret>"
$env:AUDIT_OUT_DIR = "$env:TEMP\infinitycorp-audit-rerun"
python poc\run_dynamic_nondev.py --disposable
```

See `../README.md` for full disposable Docker setup and cleanup steps.
