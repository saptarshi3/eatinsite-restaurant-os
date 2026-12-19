# InfinityCorp Resto — Security Audit Deliverables (`run-20261219-202500`)

**Date:** 2026-12-19  
**Target:** `C:\Users\sapta\Desktop\infinitycorp` (strictly read-only audit; zero modifications to target code, configs, git state, or existing Docker resources)  
**Verdict:** **NOT PRODUCTION-READY** — 7 `Confirmed` High backend/DB release blockers (`SEC-001`–`SEC-007`) and 1 High frontend integration gate (`SEC-010`) remain open.

---

## Deliverable Overview

| File | Description |
|---|---|
| `Security_Audit_Report.pdf` | Publication-grade 20-section security audit report with inline SVG charts, all 68 detailed findings (`SEC-001`–`SEC-068`), OWASP/CWE mapping, coverage matrices, Flyway V1–V31 review, dependency/supply-chain review, frontend review, and prioritized remediation roadmap. |
| `findings.json` | Canonical machine-readable JSON containing audit metadata, reconciliation summary, and all 68 verified findings (`SEC-001`–`SEC-068`, 25 schema keys each). |
| `coverage-matrix.csv` | Unified CSV combining Category A–O coverage rows (`row_type=CATEGORY`, 15 rows) and all Endpoint coverage rows (`row_type=ENDPOINT`, 141 rows). |
| `environment-manifest.md` | Exact runtime profiles tested, isolated Docker lifecycle log, tool execution matrix, baseline exclusions, and pre-audit Git/Docker snapshots. |
| `evidence-index.md` | Complete index mapping every finding (`SEC-001`–`SEC-068`) to static files/lines, dynamic test IDs, PoC scripts, migrations review, redacted secrets scan, and SHA-256 baseline verification. |
| `poc/` | Sanitized, loopback-guarded dynamic PoC scripts (`run_dynamic_nondev.py`, `run_dynamic_dev.py`, `README.md`) requiring `--disposable` or `AUDIT_ALLOW_DISPOSABLE=1`. |

---

## Safe Rerun Instructions (Disposable Isolated Environment)

1. **Copy the repo to temp** so the workspace stays untouched:
   ```powershell
   $work = "$env:TEMP\infinitycorp-audit-rerun"
   robocopy "C:\Users\sapta\Desktop\infinitycorp" "$work\repo-copy" /E /XD .git node_modules target dist .auth-outbox .private-delivery security-audit
   ```
2. **Build backend offline** in the temp copy:
   ```powershell
   Push-Location "$work\repo-copy\backend"
   mvn -B -o -DskipTests package
   Pop-Location
   ```
3. **Start disposable Docker containers** (unique names, loopback-only ports, `--tmpfs` storage, no persistence):
   ```powershell
   docker network create audit-dyn-rerun-net
   docker run -d --name audit-dyn-rerun-pg --network audit-dyn-rerun-net -p 127.0.0.1:15432:5432 --tmpfs /var/lib/postgresql/data -e POSTGRES_USER=audit_migrator -e POSTGRES_PASSWORD=<disposable-pg-pw> -e POSTGRES_DB=audit_app_nondev postgres:16
   docker run -d --name audit-dyn-rerun-redis --network audit-dyn-rerun-net -p 127.0.0.1:16379:6379 redis:7 redis-server --requirepass <disposable-redis-pw> --save "" --appendonly no
   ```
4. **Launch backend JAR** against `127.0.0.1:15432` and `127.0.0.1:16379` on port `18080` with synthetic placeholder secrets (`MFA_ENCRYPTION_KEY`, `JWT_ACCESS_SECRET`, `JWT_SESSION_SECRET`, `OTP_HMAC_SECRET`, `PAYMENT_WEBHOOK_SECRET`), `SPRING_PROFILES_ACTIVE` unset (non-dev) or `dev` (on `:18081` with a second disposable DB).
5. **Run PoC scripts** with explicit disposable opt-in:
   ```powershell
   $env:AUDIT_ALLOW_DISPOSABLE = "1"
   python poc\run_dynamic_nondev.py --disposable
   ```
6. **Always clean up** disposable containers, network, and any anonymous volumes:
   ```powershell
   docker rm -f audit-dyn-rerun-pg audit-dyn-rerun-redis
   docker network rm audit-dyn-rerun-net
   ```

---

## Disclaimer & Limitations

- This was a **read-only, audit-only assessment**. No application code, database schema, configuration, or dependency was modified or remediated.
- Local isolated testing **cannot certify production infrastructure**, TLS termination proxies, reverse-proxy headers, firewall/WAF rules, live payment/SMS/email/CAPTCHA providers (Razorpay live, Cloudflare Turnstile, SMTP, SMS gateway), live S3/RustFS bucket policies, or browser runtime behavior of `frontend/dist/`.
- Zero real secrets, prefixes, JWTs, or PII appear in any deliverable; all secret references are marked `[REDACTED]`.
- Several external scanners (`semgrep`, `gitleaks`, `trufflehog`, `trivy`, `zap`, `spotbugs`, `k6`, OWASP Dependency-Check) were not installed locally and are explicitly marked `NOT TESTED` in `environment-manifest.md`.
