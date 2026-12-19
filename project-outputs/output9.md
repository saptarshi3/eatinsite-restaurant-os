# Realtime and Phase 2 development

## Scope and checkpoints

Read output1-output8, existing domain code/schema/OpenAPI, original PDF roadmap 23.2 and chapters 16-19. Preserve all previous reports/PDFs/applied migrations; baseline hashes captured locally. Existing workflow is retained. New work: financial revision review, chapter 17 real-time, hosted payment boundary/webhooks/refunds, kitchen/items, shifts, splits, PDF/reports and roles/frontend.

All new verification results will be recorded here. No provider credentials are assumed.

## Implementation checkpoint 1

Added V10 financial archives/review revisions, V11 shifts, V12 gateway/refund/event records and V13 payer/item allocation. Originals and issued receipts remain immutable. Paid reopening is a review workspace; proposed deltas are not tax/credit postings and do not re-open dining or transfer historic receipts. Accounting approval remains required for posting.

Implemented /ws STOMP with staff/guest CONNECT auth, exact subscription rules from chapter 17, expiry/revocation checks, forbidden client SEND, scoped topics, after-commit resto.events Redis fan-out, local fallback, lifecycle/menu/staff hints. Implemented administrator kitchen queue/item states, own/admin shifts and off-duty reassignment, owner-only manager/cashier invitations through existing password delivery. Existing roles are preserved: kitchen access is OWNER/MANAGER until a dedicated kitchen permission model is specified.

Implemented hosted Razorpay sandbox boundary, private webhook HMAC verification, durable idempotency, amount/currency checks, pending checkout reservation against counter races, reconciliation, durable partial/full refund requests with provider receipt IDs. Development adapter is explicit, profile-limited and requires a local signing secret. No real provider verification is claimed.

Implemented whole-order-line item ownership and amount splits, exact integer proportional remainder allocation, scoped payer payments, overpayment/double-item guards. Added bounded timezone-aware sales/items/waiters/reconciliation queries, CSV escaping and PDFBox receipt rendering with bundled OFL Noto Sans font/license.

Status: unit compilation checks passed through the payments/splits checkpoint; full migration/integration verification running. Frontend Phase 2 integration and final acceptance NOT RUN at this checkpoint.

Provider contracts inspected: https://razorpay.com/docs/api/orders/create/ ; https://razorpay.com/docs/webhooks/validate-test ; https://razorpay.com/docs/api/orders/fetch-payments/ ; https://razorpay.com/docs/api/refunds/create-normal/ . Sandbox keys are mandatory for the real adapter, no live-key opt-in added.

## Checkpoint 2 - core Phase 2 integration verification

Default mvn -B verify PASS (50.883 s): 6 unit + 21 integration tests, zero failures/errors/skips. New PhaseTwoIT uses real PostgreSQL/Redis and an actual STOMP connection. Checks cover concurrent paid-review creation, immutable receipt, review rollback, duplicated item allocation, split totals/tax, cashier/tenant/role denial, signed webhook mismatch/replay/out-of-order failure, reservation against overpayment, partial refund, PDF text, shift end/off-duty rejection and cross-tenant socket SUBSCRIBE denial. First run exposed a PostgreSQL reserved alias in the sales query; corrected to report_day and reran successfully. Frontend build initially found guard narrowing and ES target errors; corrected, final build pending.

## Checkpoint 3 - frontend and financial exception handling

Core Phase 2 screens now integrate actual APIs: live kitchen/items, owner reports/CSV, shifts/bulk table assignment, manager/cashier invitations, cashier workspace, item/amount payer allocations, hosted checkout/status, PDF receipt downloads, financial review proposals and online refunds. Existing demo routes/design remain. Staff and guest STOMP clients use exponential reconnect, authenticated reconnect before expiry, full-state refetch and polling fallback. Push subscription/provider boundary, opt-in UI and service worker are added; actual VAPID delivery is NOT RUN.

A late verified capture that cannot be applied to the current bill is retained separately (V15 captured_unallocated plus received amount/currency), audited through gateway-event review, excluded from applied bill balances and refundable when INR. Already issued archives remain unchanged. Razorpay failed attempts retain their hosted-order reservation to allow later attempts on the same order; a cancellation/expiry operational policy remains necessary before live use. Original-provider sandbox and VAPID credentials are not fabricated.

Frontend npm test PASS: 79 tests including 12 new decimal-input boundary cases. Frontend production build PASS before the latest small role/refund/UI additions; final rerun remains pending. Default Maven suite after late-capture handling PASS; latest role-suspension changes still require final verification. A new allowed-topic socket test incorrectly assumed broker RECEIPT support; replaced with actual MESSAGE delivery assertion and retained forbidden-subscription ERROR test.

## Browser checkpoint - live kitchen and item splits

PASS: owner/waiter/guest/kitchen browser screens display Live updates connected. Customer order appears on the kitchen screen without refresh; individual ACCEPTED/PREPARING/READY/SERVED transitions update waiter/customer views. Two-item bill is 18900 paise with 900 GST. Waiter item split allocates Dal 8400 (400 tax) and Paneer 10500 (500 tax). Found and fixed a real frontend gap: an already-open guest checkout did not refresh payer allocations. Added polling of share state; payment demonstration continues from preserved allocation, without creating a duplicate order.

## Runtime payer lock defect

The actual restricted-role browser checkout returned safe generic 500. Investigation confirmed bill_share SELECT granted but no UPDATE; PostgreSQL requires UPDATE permission for SELECT FOR UPDATE. Added V16 granting UPDATE(id) only, with original V10-V15 migrations preserved. Added a Testcontainers transaction using SET LOCAL ROLE resto_runtime to exercise split checkout, signed capture, manual payer payment and final settlement under runtime privileges. Existing browser bill/allocation preserved for retry. Verification pending at this checkpoint.

Razorpay refund retry contract verified against https://razorpay.com/docs/api/refunds/normal-refunds-idempotent : use X-Refund-Idempotency with the persisted refund UUID, in addition to the provider receipt. Real sandbox execution remains NOT RUN (no keys). V17 preserves legacy duty while new registrations explicitly enter managed duty; managed off-duty staff cannot receive assignments or automatic requests. Latest dev verify PASS: 6 unit + 23 integration tests, 57.562 s.

## Architecture and API decisions

The modular monolith, Java 21/Boot 3.x/Maven, PostgreSQL/Flyway, Redis and RustFS are preserved. No new storage backend, payment data in Redis, raw card collection or browser-authoritative payment success was introduced. Original PDF topics are exact:
- /topic/restaurant.{rid}.tables, .orders, .menu: staff of that restaurant; guests may receive only their restaurant's .menu.
- /topic/restaurant.{rid}.admin and .alerts: OWNER/MANAGER only.
- /topic/waiter.{userId}: that staff identity only.
- /topic/session.{sessionId}: that validated open guest session only.
Client SEND and wildcard/foreign subscriptions are rejected. Socket credentials are removed from native headers after authentication; principal string output excludes raw tokens. Incoming/outgoing checks and a periodic close enforce expiry, revocation and closed sessions. Order placement/status, scan/seat/free/expiry, menu changes, staff pending, assistance/escalation and payment completion publish transaction events. AFTER_COMMIT serializes typed events to resto.events; every node routes hints locally. On Redis failure, local routing remains. Events never contain entire orders, passwords, tokens or financial instruments.

Paid invoices are archived as immutable receipt JSON plus original payment snapshot. Existing PAID invoices are archived at startup; new ones at settlement. Archive UPDATE/DELETE/TRUNCATE are denied by privileges and a database trigger. Paid reopening opens one concurrent-safe bill_revision with immutable revision_entry proposals, original totals/captured funds, reason and audit. Review can be referred to accounting or closed without change; it never silently rewrites a paid bill, receipt, table or tax record. This is a review/adjustment-history workflow, not invented statutory credit-note posting. The accountant must define posting treatment before any automatic monetary revision is enabled.

Payer shares are allocations within one invoice, not additional fiscal invoices. ITEM owns entire order lines once; each line's actual tax is assigned to its payer and non-item adjustments/rounding are distributed by exact integer largest remainders. AMOUNT shares must sum exactly to total; tax allocation also sums exactly. Allocation changes lock the session/bill and are blocked once payment history exists. Each payment is scoped to its share and idempotency key. Pending hosted amounts reserve both payer/global balance against counter races. Refunds preserve the original invoice and do not reopen dining.

Kitchen access uses the existing OWNER/MANAGER roles. The PDFs define four staff roles and no dedicated chef role; no cashier/waiter was given broader access merely to enable the kitchen screen. A dedicated limited kitchen role/permission remains a business decision for rollout. Manager can use existing administration, while only OWNER may invite MANAGER/CASHIER or suspend privileged staff. CASHIER sees financial workflows and cannot administer menu/staff/reports or mutate kitchen/table seating.

Existing legacy waiters retain prior operation until first shift management. New registrations are shift_managed and must start a shift before assignment; migration V17 marks existing shift participants managed. End shift closes assignment periods and redistributes active requests to an eligible waiter or admin escalation; history remains. Off-duty managed users cannot be assigned.

## New API surface

All paths below use /api, with verified principal authority and tenant IDs supplied by the server.

| Area | Contracts |
| --- | --- |
| Revisions | POST/GET /admin/bills/{id}/revisions; GET/POST /admin/revisions/{id}/entries; POST /admin/revisions/{id}/close; existing /bills/{id}/reopen supports paid review |
| Realtime | /ws, STOMP CONNECT Authorization: Bearer or X-Session-Token; exact topics above; no client publish destination |
| Checkout | POST /session/payments/start (optional amountPaise/shareId); GET /session/payments; POST /session/payments/{id}/simulate only with development provider/profile |
| Gateway | POST /webhooks/payment with X-Razorpay-Signature over exact bytes; no staff bearer substitutes for signature |
| Refunds | POST /admin/payments/{id}/refund with amountPaise/reason and Idempotency-Key; GET /admin/refunds |
| Splits | GET/POST/DELETE /bills/{id}/shares, POST /bills/{id}/shares/{share}/payments, GET /session/shares |
| Kitchen | GET /kitchen/orders; PATCH /kitchen/items/{id}/status; existing audited item cancellation with reason |
| Shifts | GET /shifts, POST /shifts/start/end; POST /admin/tables/assign-bulk; existing waiter reassignment retained |
| Roles | POST /admin/staff/invite for OWNER-led MANAGER/CASHIER private activation; existing suspend extends to privileged staff only for OWNER |
| Reports | GET /admin/reports/sales/items/waiters/reconciliation with from/to/limit/offset; Accept text/csv exports |
| Receipts | GET /public/receipts/{token}/pdf; original persistent receipt route remains |
| Push | GET /push/key; POST/DELETE /push/subscriptions, authenticated staff scope, trusted HTTPS push-provider endpoint allowlist |

## Migration inventory

V10 financial archive/revision journal; V11 staff shifts; V12 gateway-event/refund/dev-provider state; V13 payer/item allocations; V14 push subscriptions; V15 quarantined provider captures; V16 column-scoped payer row-lock permission; V17 managed duty. Only additive migrations. No Flyway repair, role drop, credential rotation, database reset or volume removal.

## Verification limits and release blockers

- No Razorpay sandbox keys or VAPID keys are available. Actual merchant sandbox checkout/refund and browser background push delivery remain NOT RUN. The real boundaries and deterministic local adapter are implemented; no live-provider success is claimed.
- Paid review proposals are unposted until tax/legal/accounting treatment is approved. Original financial records remain authoritative.
- Razorpay hosted orders retain reservation after a failed attempt because another attempt may capture the same order. Expiry/cancellation operations must be agreed before pilot; unexpected captures are quarantined and INR excess is refundable.
- Dedicated kitchen staff permission model remains unspecified; current access is OWNER/MANAGER. Do not provision a manager merely for an untrusted kitchen operator.
- Existing V2 cluster-role creation edge case remains a pre-release deployment blocker from output7, with applied history untouched.
- Dependency audit, large bundle splitting, bounded/paginated older operational list endpoints, durable notification retries/outbox, expanded browser/provider tests and multilingual font/shaping coverage remain final hardening. Current report queries are bounded; receipt rendering was tested with the bundled Noto Sans font.
- Web Push endpoint credentials stay in PostgreSQL and are never logged; only generic alert hints are sent. Development delivery artifacts are ignored and user-only. New authentication activation artifacts use the same private ACL writer; old delivery files are preserved.


## Final verification and acceptance checkpoint

This section supersedes pending results in earlier checkpoints. Milestone 10 and the Phase 2 product features from backend guide 23.2 are implemented locally. Overall Phase 2 acceptance remains **IN PROGRESS** for external provider/background-push verification and the explicitly identified pre-release decisions below. No Phase 3 reservation/deposit work was started.

Final backend commands, after kitchen cancellation aggregation and reconciliation corrections:

| Command | Actual result |
| --- | --- |
| `mvn -B verify` | PASS, 1:00 min, finished 2026-12-18 13:33:33 +05:30; 6 unit and 24 integration tests, zero failures/errors/skips |
| `mvn -B verify '-Dspring.profiles.active=dev'` | PASS, 43.141 s, finished 2026-12-18 13:34:18 +05:30; 6 unit and 24 integration tests, zero failures/errors/skips |

Inspected Surefire XML (BillingMathTest 1, CorrelationTest 1, ErrorContractTest 1, FoundationTest 2, UploadTest 1) and Failsafe XML (InfrastructureIT 18, PhaseTwoIT 6). Actual result is 30 tests per Maven run, not 30 new tests. Logs remain ignored under tmp/phase2-final-default.log and tmp/phase2-final-dev.log. Testcontainer shutdown produces Redis reconnect warnings; these did not cause skipped or failed tests. Existing scheduler selection warning remains hardening work.

PhaseTwoIT covers: kitchen role/transition denial; per-item split duplicate rejection and exact tax/amount sums; overpayment and counter-reservation rejection; concurrent paid review creation; proposal rollback and original receipt invariance; archive deletion denial; PDF content; wrong HMAC; amount mismatch; duplicate capture; late failure after success; partial refund authorization/idempotency; report role and tenant denial; late capture quarantine/refund; actual resto_runtime payer locking and settlement; off-duty assignment denial/history; push endpoint SSRF rejection; exact guest/staff topic checks; real STOMP CONNECT, authorized MESSAGE and foreign SUBSCRIBE rejection. A sixth regression proves cancellation of the remaining PLACED line moves the batch to READY, and cancelling all lines removes it from the kitchen queue.

Final fixes found through execution: V16 provides column-only UPDATE(id) needed for PostgreSQL payer row locking; active-item aggregate is shared by kitchen transitions and item cancellation; reconciliation excludes quarantined captures from applied funds; paid split bills retain receipt access; owner ledger now exposes paid invoice review/refund history; guest payer allocations refresh while checkout is open. Reports display INR and restaurant-local timestamps; CSV preserves integer paise.

### Actual local demonstration

PASS: owner sign-in, waiter sign-in, guest QR session, two-item guest order, kitchen live visibility without refresh, item ACCEPTED/PREPARING/READY/SERVED transitions, waiter live state, guest payment request, item split, development-provider verified capture and cashier cash settlement. Invoice INV/2026-27/000002 totals 18900 paise including 900 GST. Payer Dal 8400 includes 400 tax; payer Paneer 10500 includes 500 tax. The latter paid through the explicitly labelled deterministic development checkout; cashier recorded 8400 CASH for the former. No real money moved. Bill became PAID and table became NEEDS_CLEANING. Existing invoice INV/2026-27/000001 remained unchanged; total owner sales/collections are 29400 paise across two paid invoices.

PASS: owner opened the paid invoice from Billing, supplied a written review reason, recorded a proposed -500 paise entry and referred it to ACCOUNTING_REVIEW_REQUIRED. UI explicitly shows Not posted. Original paid bill and receipt remain 18900 paise and PAID. This demonstrates financial review history, not a statutory monetary adjustment.

PASS: persistent receipt page, browser Download PDF receipt returned C:/Users/sapta/Downloads/receipt.pdf (9922 bytes). Earlier unbounded browser download observation expired; it was not counted as success. The later bounded link download succeeded. Independent HTTP verification returned 200/application-pdf with attachment filename, parsed invoice/GST/189.00 and rendered one page. Visually inspected tmp/pdfs/phase2-receipt.png: readable lines, totals and GST breakdown, no clipping. Receipt remains invariant after review.

PASS: owner reports show two paid bills, subtotal 28000, GST 1400, total 29400, timezone Asia/Kolkata. Reconciliation shows the verified online and cash records. Report currency presentation was checked again after final formatting correction (see final frontend verification entry). Full browser demonstrations of bulk shift reassignment, CSV downloads and refunds were NOT RUN; their server/service paths have the automated evidence stated above, and role activation/kitchen access have HTTP smoke evidence. Do not infer those extra browser checks from the core demonstration.

PASS: `node tmp/phase2_cross.mjs` connected authenticated STOMP to instance B (18081), placed an order on instance A (18080), and received its committed event through Redis. Repeated on the final packaged application. Synthetic verification orders were cancelled and test table freed through normal APIs; historical rows remain. No DELETE/reset was used.

### Infrastructure and preservation

After resume Docker Desktop was stopped. Started the installed application and ran `docker compose -f docker-compose.dev.yml start --wait`, using the existing containers/volumes. PostgreSQL, Redis and RustFS are running healthy; compose config --quiet succeeds. Initial restart attempts before PostgreSQL became available failed with connection refused; they were retried after service health, not misreported as application success.

Both actual packaged backends boot with runtime verification: current_user resto_app, non-superuser; required read and audit INSERT pass; audit UPDATE/DELETE/TRUNCATE and Flyway history mutation denied. Database inspection: resto_app LOGIN without superuser/createdb/createrole; resto_runtime NOLOGIN without those flags. Flyway V1-V17 and the development repeatable migration are successful. This is local runtime evidence, not a claim of production deployment verification. Existing V2 history was preserved, no repair or role drops.

`git check-ignore -v .env` PASS, .gitignore line 1. Credentials are kept only in ignored local configuration and private activation artifacts. No secret values or receipt capability tokens are included here. SHA256 preservation baseline confirms output1-output8, both original PDFs and V1-V9 unchanged. New V10-V17 were never edited after application. Repository has no tracked baseline: Git status lists existing project roots as untracked, so there is no trustworthy commit diff and no commit was made.

### Short scope/acceptance checklist

| Requirement | Implementation/evidence | Result |
| --- | --- | --- |
| Paid review with reason, authority, immutable original, history, concurrency/rollback | FinancialHistory, V10; PhaseTwoIT and browser | PASS for review-only workflow; accounting posting BLOCKED pending policy |
| Milestone 10 exact authenticated tenant/guest topics, after-commit Redis and reconnect/refetch | SocketAuth/WebSocketConfig/EventBridge/realtime.tsx; STOMP integration and two-instance smoke | PASS locally |
| Hosted provider boundary, signed/idempotent events, amount/currency, pending reservations, refunds/reconciliation | ConfiguredGateway/OnlinePayments/RefundService, V12/V15; negative/payment tests | PASS local adapter; actual Razorpay sandbox NOT RUN |
| Kitchen queue/item lifecycle, cancellations/prep times and restricted access | KitchenService/KitchenLive; automated and live browser | PASS locally |
| Shifts, active status, bulk assignment/reassignment/history, request reassignment | ShiftService, V11/V17; assignment/off-duty tests and HTTP own shift | PASS implemented; bulk browser exercise NOT RUN |
| Item/amount payer allocation, tax, partial settlement, no duplicate/overpay | SplitService/V13/V16; runtime-role tests and real mixed split browser | PASS locally |
| Persistent PDF receipt | ReceiptPdf/archive and public download; PDF parsing/render/browser download | PASS locally |
| Sales/item/waiter/reconciliation reports, dates/timezone, limits/admin access | ReportService/ReportsLive; integration and owner browser | PASS locally |
| Manager/cashier workflows and restricted staff access | owner invite/activation, SecurityConfig and CashierLive; HTTP and integration/browsers | PASS locally |
| Waiter Web Push | private subscriptions, VAPID boundary, opt-in/service worker, SSRF test | Implemented; actual background delivery NOT RUN, VAPID unavailable |
| Existing React/demo, RustFS/storage and data preserved | existing routes retained, additive screens/schema, frontend suites and SHA checks | PASS for inspected preservation/build/tests; full demo browser regression NOT RUN |

### Security review and remaining work

Tenant IDs and role authority come from validated principals; subscription rules forbid wildcard/cross-tenant/other-session access, and clients cannot publish STOMP messages. Billing locks serialize allocation/payment/cancellation changes; only signed raw provider events apply online funds. Pending hosted amounts reserve balance; replay and out-of-order tests pass. Quarantined captures never satisfy invoice debt and are separately reconciled/refundable where currency matches. Refund requests persist idempotency before provider operations, including Razorpay X-Refund-Idempotency. Immutable receipt/revision/audit controls retain original records. No card numbers, CVV or browser-authoritative success enter this application. Push endpoints have an HTTPS provider allowlist; credentials are not logged, payloads are generic and opt-in is explicit.

Production blockers: actual Razorpay sandbox checkout/refund/reconciliation with merchant credentials; VAPID background delivery on supported devices; accountant-approved posting/credit treatment; hosted-order reservation expiry/cancellation policy; existing-cluster V2 role-creation deployment plan. Dedicated limited kitchen permissions remain unspecified, so OWNER/MANAGER only; never grant broad manager authority to an untrusted kitchen operator. No automatic production rollout is authorized by this report.

Hardening backlog: dependency/security scan, route bundle splitting, bounded historical kitchen/operational reads (queue response currently limited to 200 after loading historic orders), durable notification retries/outbox, scheduler bean selection warning, expanded browser forms/devices and provider contract fixtures, multilingual receipt shaping/font coverage, legacy demo location caption. Keep these separate from critical authentication, tenant and financial correctness.

Exact next work: supply merchant sandbox and VAPID credentials privately, run and record the external scenarios above; exercise shift bulk assignment/refund/CSV UI; finalize accounting/hosted-order operational policy and controlled V2 deployment remediation. Continue from the current code, migrations and data. Do not reimplement Phase 2 or start reservations as a substitute for outstanding acceptance evidence.

## Changed and created file inventory

Inventory for this run (project roots are still untracked; timestamps/source review used to separate earlier implementation):

- .env.example
- backend/api/openapi.json
- backend/pom.xml
- backend/src/main/java/com/infinitycorp/resto/auth/service/AuthService.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/DevelopmentLinkDelivery.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/PasswordLinks.java
- backend/src/main/java/com/infinitycorp/resto/billing/api/BillingDtos.java
- backend/src/main/java/com/infinitycorp/resto/billing/api/OnlinePaymentController.java
- backend/src/main/java/com/infinitycorp/resto/billing/api/ReceiptPdfController.java
- backend/src/main/java/com/infinitycorp/resto/billing/api/RefundController.java
- backend/src/main/java/com/infinitycorp/resto/billing/api/RevisionController.java
- backend/src/main/java/com/infinitycorp/resto/billing/api/SplitController.java
- backend/src/main/java/com/infinitycorp/resto/billing/gateway/ConfiguredGateway.java
- backend/src/main/java/com/infinitycorp/resto/billing/gateway/PaymentGateway.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/FinancialHistory.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/InvoiceArchiveRunner.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/OnlinePayments.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/PaymentReconciliation.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/ReceiptPdf.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/RefundService.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/SplitService.java
- backend/src/main/java/com/infinitycorp/resto/common/AuditService.java
- backend/src/main/java/com/infinitycorp/resto/config/OpenApiConfig.java
- backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java
- backend/src/main/java/com/infinitycorp/resto/config/WebSocketConfig.java
- backend/src/main/java/com/infinitycorp/resto/menu/service/MenuService.java
- backend/src/main/java/com/infinitycorp/resto/orders/api/KitchenController.java
- backend/src/main/java/com/infinitycorp/resto/orders/service/KitchenService.java
- backend/src/main/java/com/infinitycorp/resto/orders/service/OrderService.java
- backend/src/main/java/com/infinitycorp/resto/realtime/DomainEvent.java
- backend/src/main/java/com/infinitycorp/resto/realtime/EventBridge.java
- backend/src/main/java/com/infinitycorp/resto/realtime/PushController.java
- backend/src/main/java/com/infinitycorp/resto/realtime/PushDelivery.java
- backend/src/main/java/com/infinitycorp/resto/realtime/SocketAuth.java
- backend/src/main/java/com/infinitycorp/resto/reports/ReportController.java
- backend/src/main/java/com/infinitycorp/resto/reports/ReportService.java
- backend/src/main/java/com/infinitycorp/resto/service/service/ServiceRequestService.java
- backend/src/main/java/com/infinitycorp/resto/sessions/service/SessionService.java
- backend/src/main/java/com/infinitycorp/resto/staff/api/RoleController.java
- backend/src/main/java/com/infinitycorp/resto/staff/api/ShiftController.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/ShiftService.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/StaffService.java
- backend/src/main/java/com/infinitycorp/resto/tables/service/TableService.java
- backend/src/main/resources/db/migration/V10__financial_revisions.sql
- backend/src/main/resources/db/migration/V11__shifts_and_roles.sql
- backend/src/main/resources/db/migration/V12__payment_gateway.sql
- backend/src/main/resources/db/migration/V13__bill_shares.sql
- backend/src/main/resources/db/migration/V14__web_push.sql
- backend/src/main/resources/db/migration/V15__unallocated_captures.sql
- backend/src/main/resources/db/migration/V16__payer_lock_privilege.sql
- backend/src/main/resources/db/migration/V17__managed_waiter_duty.sql
- backend/src/main/resources/fonts/NotoSans-LICENSE.txt
- backend/src/main/resources/fonts/NotoSans-Regular.ttf
- backend/src/test/java/com/infinitycorp/resto/InfrastructureIT.java
- backend/src/test/java/com/infinitycorp/resto/PhaseTwoIT.java
- frontend/package-lock.json
- frontend/package.json
- frontend/public/service-worker.js
- frontend/src/App.tsx
- frontend/src/api/client.ts
- frontend/src/api/schema.d.ts
- frontend/src/components/common/LiveSession.tsx
- frontend/src/features/live/LiveDining.tsx
- frontend/src/features/live/LiveReceipt.tsx
- frontend/src/features/live/LiveTools.tsx
- frontend/src/features/phase2/GuestPayment.tsx
- frontend/src/features/phase2/KitchenLive.tsx
- frontend/src/features/phase2/PushOptIn.tsx
- frontend/src/features/phase2/RefundPanel.tsx
- frontend/src/features/phase2/ReportsLive.tsx
- frontend/src/features/phase2/SplitPanel.tsx
- frontend/src/features/phase2/StaffWorkspaces.tsx
- frontend/src/features/phase2/api.ts
- frontend/src/features/phase2/money.test.ts
- frontend/src/features/phase2/money.ts
- frontend/src/features/phase2/realtime.tsx
- frontend/src/layouts/OwnerLayout.tsx
- frontend/src/pages/auth/Login.tsx
- frontend/src/pages/owner/Billing.tsx
- frontend/src/pages/owner/Team.tsx
- frontend/src/pages/waiter/WaiterProfile.tsx
- frontend/src/store/useProductStore.ts
- frontend/src/types/index.ts
- project-outputs/output9.md

Local-only ignored artifacts: .env additions (development webhook signing secret and synthetic role credentials), private activation/push delivery files, tmp/phase2_prepare.py, tmp/phase2_cross.mjs, tmp/phase2_receipt_check.py, temporary browser fixture IDs, preservation hashes, PDFs/render/logs. Existing data/credentials and prior reports retained. No separate report or checklist Markdown created.

## Final frontend and preservation result

`npm run generate:api` PASS using the running application export; OpenAPI contains 87 paths and generated frontend schema is current. `npm test -- --run` PASS, 79/79 across 8 files (17:50:23 +05:30). `npm run build` PASS, TypeScript and Vite, 2310 modules, 13.88 s; JS bundle about 1.175 MB and only the existing size warning. Final browser reload confirms INR display: subtotal ₹280.00, GST ₹14.00, total ₹294.00, Asia/Kolkata. No backend source changes followed the final default/dev Maven suites.

Configured local secret-value scan across application source, API contracts and project outputs PASS (no matching secret values); this is a targeted check, not an exhaustive security audit. Historical SHA256 preservation PASS again. Surefire XML totals 6/0/0/0; Failsafe 24/0/0/0 (tests/failures/errors/skips). Final .env remains ignored. Services are left running locally: frontend localhost:5173, restricted runtime backends 18080/18081, existing PostgreSQL/Redis/RustFS healthy. Final status remains Phase 2 IN PROGRESS for the explicitly unverified external/policy requirements; no deferred criterion is marked PASS.
