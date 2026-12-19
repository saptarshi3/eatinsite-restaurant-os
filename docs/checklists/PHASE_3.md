# Phase 3 checklist

Each row is a separate subphase gate. Planned paths are not claims that features exist.

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 3.1 | Partner API keys, holds, booking ranges | NOT STARTED | backend reservations | Wrong tenant key, concurrent overlap, key rotation/rate limits | None | Implementation and verification pending |
| 3.2 | Deposits, expiry, arrival, adjustments, cancellations/no-show | NOT STARTED | backend reservations/payments | Expiry/webhook race, exactly-once adjustment, policy tests | None | Implementation and verification pending |
| 3.3 | Loyalty and recommendations | NOT STARTED | backend restaurants/menu | Tenant isolation and duplicate award prevention | None | Implementation and verification pending |
| 3.4 | Tenant onboarding and multilingual menu | NOT STARTED | backend restaurants/menu | One owner, locale fallback, tenant separation | None | Implementation and verification pending |
