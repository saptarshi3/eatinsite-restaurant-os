# Phase 1 checklist

Each row is a separate subphase gate. Planned paths are not claims that features exist.

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1 | Core schema, tenant constraints, errors, audit, money | NOT STARTED | backend common/domain/migrations | Migration, money boundaries, tenant FK negative tests | None | Implementation and verification pending |
| 1.2 | Provisioning, login, refresh, reset, revocation, MFA | NOT STARTED | backend auth | Wrong token type, replay, suspension, lockout, MFA recovery | None | Implementation and verification pending |
| 1.3 | Invitation, CAPTCHA, OTP, uploads, staff review | NOT STARTED | backend staff | OTP exhaustion, abuse, executable upload, cross-tenant document denial | None | Implementation and verification pending |
| 1.4 | Menu categories/options/images/cache | NOT STARTED | backend menu | Tenant CRUD, validation, availability, cache invalidation | None | Implementation and verification pending |
| 1.5 | Tables, QR PNG/rotation, assignments/map | NOT STARTED | backend tables | Cross-tenant UUID swap; PNG decoding; rotation audit | None | Implementation and verification pending |
| 1.6 | Scan/join, heartbeat, expiry, seat/free | NOT STARTED | backend sessions | Eight parallel scans; join abuse; unpaid release; expiry/order race | None | Implementation and verification pending |
| 1.7 | Shared cart, quote, batches, history, reorder, cancellation | NOT STARTED | backend orders | Duplicate submissions, key payload mismatch, stale price, unavailable dish | None | Implementation and verification pending |
| 1.8 | Waiter calls, assignment, escalation, notifications | NOT STARTED | backend service/notifications | Duplicate calls, assigned-only ack, timeout escalation | None | Implementation and verification pending |
| 1.9 | Billing tax/discount/rounding/invoices/counter payments | NOT STARTED | backend billing/payments | Hand calculations, concurrent payments, amount limits, audit | None | Implementation and verification pending |
| 1.10 | STOMP authorization, Redis fanout, polling | NOT STARTED | backend realtime; frontend API integration | Forbidden subscriptions, expiry, two instances, reconnect | None | Implementation and verification pending |
| 1.11 | MVP hardening and pilot gate | NOT STARTED | docs/SECURITY_CHECKLIST.md | Full Maven verification; negative security suite; pilot rehearsal | None | Implementation and verification pending |
