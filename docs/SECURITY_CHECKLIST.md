# Security checklist

All production security controls are NOT STARTED unless stated below. Phase 0 route closure is implemented but unverified.

| Control | Status | Files | Tests required | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- |
| Deny business access before auth | BLOCKED | backend config/SecurityConfig.java; InfrastructureIT.java | anonymous API/docs denied, health available | Test written, not executed | Java/Maven/Docker unavailable |
| Secrets outside source; local bind | IN PROGRESS | .gitignore; .env.example; compose | compose interpolation and exposure checks | No credential values added | runtime validation pending |
| Tenant/IDOR/role isolation | NOT STARTED | Planned module: all business modules | Cross-tenant UUID swaps and wrong waiter assignment | None | Implementation pending |
| Password/JWT/refresh/revocation/MFA | NOT STARTED | Planned module: auth | Replay, expiry, wrong token type, concurrent refresh, suspend | None | Implementation pending |
| OTP/CAPTCHA/rate limits | NOT STARTED | Planned module: staff/common | Provider rejection, code exhaustion, abuse and Redis outage | None | Implementation pending |
| QR randomness/join/rate limits | NOT STARTED | Planned module: tables/sessions | Guessing, rotation, closed token and scan concurrency | None | Implementation pending |
| CSRF/CORS/headers/HTTPS | NOT STARTED | Planned module: config/proxy | Hostile Origin, refresh CSRF, TLS and header inspection | None | Implementation pending |
| Validation and SQL injection | NOT STARTED | Planned module: all API/repositories | Oversized DTOs, unknown fields, parameterized query checks | None | Implementation pending |
| Private uploads/malware/retention | NOT STARTED | Planned module: staff/storage | Renamed executable, size limits, unauthorized read, deletion policy | None | Implementation pending |
| Payment verification/idempotency | NOT STARTED | Planned module: payments | Wrong signature/amount, duplicate/late webhook | None | Implementation pending |
| Audit integrity and access review | NOT STARTED | Planned module: common/audit | App DB user cannot update/delete audit; money actions recorded | None | Implementation pending |
| STOMP isolation/expiry | NOT STARTED | Planned module: realtime | Cross-tenant/admin topic subscriptions, revoked/expired sessions | None | Implementation pending |
| Dependencies/secrets scanning | NOT STARTED | Planned module: CI | Critical CVE and secret scans | None | Implementation pending |
| Backup/restore/fallback/privacy | NOT STARTED | Planned module: operations | Restore drill and written policy/manual fallback | None | Implementation pending |
