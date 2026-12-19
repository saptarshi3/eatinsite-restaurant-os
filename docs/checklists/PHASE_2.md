# Phase 2 checklist

Each row is a separate subphase gate. Planned paths are not claims that features exist.

| ID | Task | Status | Files | Required tests | Actual evidence | Remaining issue |
| --- | --- | --- | --- | --- | --- | --- |
| 2.1 | Hosted checkout, webhooks, refunds, reconciliation | NOT STARTED | backend payments | Bad signatures, replay, wrong amounts, late events, provider failures | None | Implementation and verification pending |
| 2.2 | Kitchen queue/item states and stock-out | NOT STARTED | backend kitchen; existing KitchenOrders | Cancellation restrictions, partial rejection, longest-prep estimate | None | Implementation and verification pending |
| 2.3 | Shifts, bulk reassignment, manager/cashier permissions | NOT STARTED | backend staff/tables/auth | Role matrix and reassignment authorization | None | Implementation and verification pending |
| 2.4 | Split by item/amount and persistent receipts | NOT STARTED | backend billing | Concurrent allocation, overpayment, closed-session receipt | None | Implementation and verification pending |
| 2.5 | Sales/items/waiters reports and exports | NOT STARTED | backend reports | Tenant scope, timezone boundaries, paid-only totals | None | Implementation and verification pending |
| 2.6 | Web push and reliability | NOT STARTED | backend notifications | Subscription ownership, revoked staff, reconnect/poll fallback | None | Implementation and verification pending |
