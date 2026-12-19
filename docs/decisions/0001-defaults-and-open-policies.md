# Decisions and unresolved policies

Accepted from user/reference: modular monolith, Java 21, Boot 3.x, PostgreSQL, multi-tenancy immediately, existing UI preserved, counter payments Phase 1, online payments Phase 2, reservations Phase 3. Package renamed to com.infinitycorp.resto. Spring Boot 3.5.8 and springdoc 2.8.14 are initial pinned candidates, not dependency-audited releases.

Use backend guide chapter 13 derivation of display status rather than duplicating table/session status. A BROWSING session can join without code; an occupied session requires six-character code unless resuming. No first-order approval by default. Defaults: browsing timeout 10 minutes, request escalation 90 seconds; configurable per restaurant.

Phase 0 retains CSRF protection and exposes only aggregate health. JWT/header and refresh-cookie security chains will be implemented together. Forwarded headers are ignored until a trusted proxy boundary exists. Swagger stays disabled until authenticated development access is configured.

Do not copy reference snippet bugs: retry unique violations outside rolled-back transactions; lock refresh rotation; avoid cached revocation races; use exact/overflow-safe money arithmetic; lock sessions consistently for orders, expiry and payment settlement. Never log OTPs or invite tokens, including development.

Reservation suggested defaults for later implementation: 120 minute configurable slots, 15 minute unpaid hold, 20 minute grace. Cancellation cutoff N, refund policy, excess deposit treatment and accountant-approved GST configuration remain unresolved and must not be silently activated. Document retention, admin MFA recovery, gateway/provider selection, deployment domains and secrets remain open. No live money integration is configured.
