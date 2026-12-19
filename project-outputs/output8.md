# MVP milestones 3–9 implementation checkpoints

## Current assignment

Continue from output7. Source: original PDFs under reference.md/ and the user milestone 3–9 specification. Preserve prior reports, migrations, data, credentials, RustFS and existing React UI. No completed milestone is claimed without executed checks.

| Milestone | Current result | Evidence |
| --- | --- | --- |
| 3 Onboarding | PASS domain/HTTP workflow; browser form NOT RUN | Real dev OTP + encrypted RustFS registration/review/approval/login and integration negatives |
| 4 Menu | PASS core workflow | Tenant/cache tests, real transformed public image and browser menu |
| 5 Tables/QR | PASS core workflow | Decode/rotation/assignment tests, real PNG and browser map |
| 6 Sessions | PASS core workflow | Parallel scans/join/expiry tests; real browser QR/session |
| 7 Orders | PASS core workflow | Concurrency/idempotency/snapshots/tenant negatives; browser order and waiter transitions |
| 8 Assistance | PASS core workflow | Deduplication/assignment/escalation tests; browser acknowledgement/resolution |
| 9 Manual billing | PASS core payment demo; IN PROGRESS full requirements | Partial CASH/CARD/invoice/receipt/cleaning verified; PAID reopen unsupported |
| Frontend operational flow | PASS exercised flow; remaining form/device checks NOT RUN | Browser order-to-payment/free and owner totals; see checkpoint below |
| Overall strict acceptance | IN PROGRESS | Required paid-reopening/accounting gap; production release not authorized |

## Milestone 3 checkpoint

Added V5 registration-proof storage and hashed restaurant invitation codes; atomic Redis OTP/cooldown/attempt limits, HMAC digests, five-minute expiry, independent signed one-time registration proofs, provider interfaces/dev SMS artifacts, Turnstile boundary, private encrypted RustFS uploads/presigned access, tenant-scoped approval/rejection/suspension and assignment termination. Shared password policy extracted from existing auth service. Real PostgreSQL/Redis onboarding test verifies invitation rotation, OTP single-use and six-failure burn, PENDING login denial, wrong-tenant review/document denial, approval/first login and suspension. `mvn -B verify` PASS (44.154 s; 4 unit + 12 integration tests). Live RustFS upload, actual TTL expiry probe, frontend onboarding and provider activation remain NOT RUN; milestone is not fully accepted yet. Continuing directly to menu management.

## Milestone 4 checkpoint

Added typed menu/category DTOs, tenant-scoped CRUD/deactivation/reactivation, price/tax/diet/spice/nutrition/allergen/prep/sort fields, image upload endpoint and availability changes. Redis menu keys include a transactional database version to prevent stale refill after committed edits. Added V6 menu_version; historical order snapshots remain unchanged. `mvn -B verify` PASS (36.478 s; 5 unit + 13 integration tests), covering cache visibility, price edits, inactive categories, cross-tenant writes and executable/oversized-file rejection. Actual RustFS photo upload and guest-menu endpoint remain pending later connected slices. Continuing to tables/QR.

## Milestone 5 checkpoint

Table CRUD/out-of-service, ZXing /t/{opaque-token} QR downloads and rotation, active waiter checks, historical assignment/reassignment and live table map are implemented. Tenant ID always comes from staff principal; detailed access helper enforces waiter assignment. Test covers decoded QR URL, rotation, one active assignment with preserved history and wrong-tenant rejection. Maven result recorded below after inspection. Continuing to guest sessions and guarded seating/freeing.

## Milestone 6 checkpoint

Separate guest JWT chain, five QR outcomes, current session/heartbeat/join-code/menu APIs, seating/hold/free guards and ShedLock-protected expiry are implemented. Eight parallel scans yield exactly one open session. Joining, wrong codes, staff/guest token isolation, idle browsing expiry and preservation of sessions containing an order are tested. First suite exposed the intended new guest error code in an old assertion; assertion now checks the correct guest-specific contract while still requiring 401. `mvn -B verify` PASS (32.525 s; 5 unit + 15 integration tests). Unpaid release will be exercised with actual order/bill creation in the following milestones. No WebSocket is claimed.

## Milestone 7 checkpoint

Real shared Redis cart, quote/submission/history/assisted-order/status/cancellation APIs now connect menus, sessions and bills. Orders lock the session, reprice server-side, snapshot tax mode/name/price/rate, use scoped idempotency, create the open bill and advance cart generation transactionally. V7 adds inclusive-tax snapshots, cancellation reasons, ACCEPTED item state and cart generation. Tests cover two concurrent submissions with one resulting batch, tax rounding, cart clearing, unavailable/repriced dishes, immutable historical prices, assigned waiter filtering and unpaid release denial. `mvn -B verify` PASS (38.631 s; 5 unit + 16 integration tests). BillCalculator/BillLedger are shared with milestone 9; no online payment or WebSocket delivery is implemented.

## Milestone 8 checkpoint

Guest/staff request polling, table-waiter/least-load/admin fallback assignment, transactional deduplication, acknowledgement/resolution/reassignment and ShedLock-protected escalation are implemented. Suspended waiters' outstanding requests move to admin escalation. Added V8 request message and assignment timestamp. `mvn -B verify` PASS (35.287 s; 5 unit + 17 integration tests). An unrelated generated-QR decoder intermittently failed normal detector mode; test now uses ZXing PURE_BARCODE for exact pixel-perfect generated PNGs and still verifies the decoded /t/token payload. No WebSocket delivery is claimed. Continuing to manual billing.

## Milestone 9 checkpoint

Added V9 invoice counters, unique receipt/invoice capabilities, manual references and payment idempotency. Real bill freezing/reopening-without-payments, partial CASH/CARD recording, invoice assignment, NEEDS_CLEANING, no-charge release/write-off guards and persistent public receipts are implemented. Tax math uses per-line inclusive/exclusive snapshots and SGST receives odd paisa. Local typed domain events are published; there is no WebSocket delivery. `mvn -B verify` PASS (39.274 s; 6 unit + 18 integration tests). Important conservative limit: PAID invoices cannot reopen in this MVP because safe credit-note/invoice revisions are not defined by the current schema; partial-payment write-off also requires reconciliation and is refused. These cases remain explicit pre-release business decisions rather than silent mutation of paid records. Continuing with actual frontend integration and RustFS/local smoke tests.

## Connected frontend and local smoke checkpoint

The existing React/Vite frontend is preserved. Live mode uses an OpenAPI-generated typed client and a separate non-persisted Zustand projection; demo mode remains explicit. Real UUIDs authorize table/order operations; shortened IDs are presentation only. Staff access JWTs remain in memory. Refresh uses the HttpOnly Secure SameSite cookie, is serialized across tabs, and runs before protected requests when access expires. Logout captures its authorization before route changes. Server 401 responses clear stale staff identity. Guest credentials use sessionStorage scoped to the opaque QR.

Connected owner screens: dashboard, floor/table editing, QR download/rotation, assignment, invitations, private-document review, approval/rejection/suspension, categories/menu/photo/availability and billing. Connected waiter screens: assigned tables, requests, assisted orders, status transitions, join-code lookup, partial cash/card recording, cleaning/free. Added real /t/:token and /receipt/:token flows using existing shared styles/components. Customer flow includes scan/join, menu, shared cart, quote, idempotent orders/history, assistance and bill/receipt. Online checkout is absent. Reports/settings/kitchen remain later milestones in live mode. The existing demo is preserved.

Local smoke used a separately provisioned dev restaurant and synthetic waiter/document/photo, the development SMS adapter and actual PostgreSQL/Redis/RustFS. No real SMS, identity document or payment was used. Synthetic login credentials are only in ignored .env. Secrets and document links are not included in this report.

- PASS: HTTP OTP send/verify, PENDING registration, generic 401 pending login denial, owner document review, approval and first waiter login. Waiter admin-staff access returns 403.
- PASS: real RustFS PDF upload; signed GET returns original bytes and AES256 server-side-encryption header; expiry is 300 seconds; anonymous object GET is denied with 403.
- PASS: real category/dish/photo upload. PNG 1600x800 with test metadata becomes public JPEG 1200x600, no EXIF or test metadata. Downloaded QR PNG decodes to the actual opaque table route.
- PASS: browser owner login and cookie restoration.
- PASS: browser QR opens BROWSING; live menu/photo/cart/server quote show 10000 paise + 500 paise GST. Submit creates a batch, clears cart and moves to OCCUPIED.
- PASS: approved waiter browser login sees assigned order and performs ACCEPTED/PREPARING/READY/SERVED; assistance acknowledgement/resolution persist.
- PASS: customer requests bill; PAYMENT_PENDING locks ordering. Waiter records 5000 paise CASH, sees 5500 due, then records 5500 CARD. PAID invoice and NEEDS_CLEANING follow.
- PASS: browser cleaning/free returns table ready. Receipt persists after closure. Owner refresh shows one order, 10500 paise collected and zero tables in use. These were observed before later development hot reload re-scanned the QR.
- PASS: waiter browser logout and reload return sign-in; another stale tab is denied further API access. Frontend now clears stale identity on 401.
- NOT RUN: full onboarding form through browser, physical camera scanning, real Turnstile/SMS/SMTP, wall-clock five-minute OTP wait, exhaustive device/browser matrix. HTTP onboarding and automated Redis expiration checks are separate evidence.

One in-app browser console showed a Vite hot-reload WebSocket failure after the process interruption; normal HTTP operations completed. No application WebSocket/STOMP support is claimed. No Playwright setup existed; no new harness was installed. Actual browser controls exercised the operational workflow.

## Acceptance decision and source requirement gap

Roadmap 23.1 assigns milestones 3-9 to chapters 10-16.1/16.2/16.3/16.6. Their core demos now work: onboarding/first login, cached menu/photos, QR/map, parallel sessions/expiry, idempotent assigned orders, assistance/escalation and GST/manual billing/unpaid-release guards.

Chapter 16.2 additionally states that administrators may reopen PAID bills with written reason and audit. Current code deliberately refuses PAID reopening and reopening after successful payments. Reopening PAYMENT_REQUESTED before any successful payment is implemented. The source does not specify credit/revision accounting that preserves issued invoices/receipts; the one-bill-per-session schema has no revision model. This requirement remains incomplete. Do not mutate past financial documents to fake support.

Decision: core milestone 3-9 demo workflow PASS; full strict acceptance IN PROGRESS because PAID administrator reopening is not implemented. Production release is not authorized. Milestone 10 transport and later phases have not started.

## Security and transaction review

Tenant authority comes from verified principals. Queries scope restaurant IDs; waiter detail/write paths enforce assignment. CASHIER cannot place/status-change orders or seat/free tables. Guest/registration tokens have independent purpose claims. OTP HMAC, cooldown, rate/attempt limits use Redis atomically and fail closed. Private documents have random keys, encryption and audited administrator views. Public images are decoded/re-encoded with byte/pixel limits and random replacements.

Session locks serialize orders, billing and payments. Idempotency is scoped; a payment key reused for another method/amount conflicts. Immutable order snapshots drive integer billing. Quote consent detects unit-price, tax-rate and inclusive-mode changes. Invoice counters are atomic per restaurant/financial year. Partial payments cannot permit unpaid release or silent write-off. Suspension revokes auth, ends assignments and escalates requests. Safe ProblemDetail errors avoid internal/SQL/provider details.

Local boot runs RuntimeDatabaseCheck on the actual datasource: restricted resto_app, authorized read/write/audit INSERT, denial of audit UPDATE/DELETE/TRUNCATE and Flyway-history mutation. Migration credentials remain separate. V1-V4 are unchanged; V5-V9 are additive. No reset, role drop, repair or destructive data cleanup occurred. V2 existing-cluster role creation remains the pre-release blocker recorded in output7.

## API and database contracts

backend/api/openapi.json is exported from the authenticated running dev application: 64 paths. npm run generate:api creates frontend/src/api/schema.d.ts. Multipart binary fields map to Blob; domain DTO schema names are unique.

| Area | Main contracts |
| --- | --- |
| Staff | POST admin invite-code/rotate; staff otp/send, otp/verify; multipart staff/register with X-Registration-Token and document; admin staff list/pending/summary/document/approve/reject/suspend |
| Menu | Admin menu-categories and menu-items CRUD, item availability/image, staff /api/menu, guest /api/session/menu |
| Tables | Admin table creation/edit/state, QR PNG/rotate, waiter assignment/reassignment; /api/tables map, summary/seat/free |
| Session | Public /api/public/t/{token} and join; /api/session current/heartbeat/join-code/menu; X-Session-Token authentication |
| Orders | Guest cart GET/PUT/DELETE, quote/place/history; staff lists/status/item cancellation/assisted order; Idempotency-Key required on submission |
| Requests | Guest create/list; staff/admin list, ack/resolve, admin assignment; polling |
| Billing | Guest bill/read/request; staff bills/read/request/reopen/payments/write-off/history; public receipt. CASH/CARD enum, positive integer paise and Idempotency-Key. No gateway checkout. |

OrderLine supports optional expectedUnitPricePaise, expectedTaxRateBp and expectedPricesIncludeTax; changed consent returns PRICE_CHANGED.

| Migration | Purpose |
| --- | --- |
| V5__staff_invitation.sql | Invitation hash, one-time registration proof and runtime grants |
| V6__menu_cache_version.sql | Transactional cache coherence |
| V7__order_snapshots.sql | Inclusive-tax snapshots, cancellation reasons, ACCEPTED item status and cart generation |
| V8__service_request_details.sql | Request message and last assignment timestamp |
| V9__manual_billing.sql | Invoice counters, invoice/receipt uniqueness and payment reference/idempotency |

## Remaining issues

1. Required acceptance gap: PAID admin reopening needs explicit credit/revision accounting preserving issued receipts/invoices/payments.
2. Pre-release: existing-cluster V2 role creation handling, preserving applied migration history.
3. Real SMS/Turnstile/SMTP activation requires provider configuration. Development adapters are not production integrations.
4. Final hardening: document retention/orphan cleanup/malware policy; pagination/bounded operational list reads; dependency advisory remediation; chunk splitting; automated UI and wider device coverage.
5. npm reported 8 advisories (4 moderate, 1 high, 3 critical). No force upgrade; old/new dependency attribution remains unverified.
6. Browser-specific checks still NOT RUN: complete onboarding/upload/approval form, second-phone join and physical QR camera. Their domain paths have HTTP/integration evidence.
7. Shifts/activity feed/advanced reports are not live features here. No production readiness or multi-instance real-time claim.



## Final verification results

| Command/check | Actual result |
| --- | --- |
| Backend mvn -B verify | PASS, final 40.570 s; 6 unit + 18 PostgreSQL/Redis integration tests; zero failures/errors/skips |
| Backend mvn -B verify '-Dspring.profiles.active=dev' | PASS, final 32.424 s; same 6 unit + 18 integration tests; zero failures/errors/skips |
| Surefire/Failsafe XML inspection | PASS: BillingMathTest 1, CorrelationTest 1, ErrorContractTest 1, FoundationTest 2, UploadTest 1, InfrastructureIT 18 |
| Frontend npm run generate:api | PASS; generated from actual dev OpenAPI with multipart Blob fields and quote tax-consent fields |
| Frontend npm test | PASS; 7 files/67 existing table-games tests. These do not claim automated coverage of the new operational UI. |
| Frontend npm run build | PASS; TypeScript and Vite production bundle. Warning: main JS about 1.126 MB before gzip; splitting deferred. |
| Frontend lint | NOT RUN: no lint script is defined in package.json |
| python tmp/mvp_local_smoke.py | PASS after aligning pending-login expectation with generic 401 contract; real PostgreSQL/Redis/RustFS paths |
| Actual browser controls | PASS for login, ordering, assistance, status updates, bill request, partial CASH/CARD, invoice/receipt, cleaning/free, dashboard and logout |
| git check-ignore -v .env | PASS: root .gitignore line 1 |
| docker compose -f docker-compose.dev.yml config --quiet | PASS |
| Compose readiness after interruption | PASS: existing PostgreSQL/Redis/RustFS healthy; same volumes, no reset |

Additional final integration assertions exercise actual Redis OTP expiration with an accelerated TTL (the original configured TTL is checked at 290-300 seconds), tenant menu-cache eviction and reconstruction from PostgreSQL, and tax-rate/inclusion-mode consent rejection. No wall-clock five-minute wait is claimed. Early smoke execution expected 403 for PENDING login but received the intentionally generic 401 BAD_CREDENTIALS; the test expectation was corrected and the complete HTTP smoke rerun passed.

The application was restarted from the final verified JAR after tests. Backend helper binds 127.0.0.1:18080; frontend Vite binds 127.0.0.1:5173 with /api proxy. Use http://localhost:5173/login for the trusted browser Origin. Both are development servers and may stop when the host session exits.

## Changed/created file inventory

The outer repository contents are untracked. Git cannot provide a reliable before/after diff; no commit was created. The list below records implementation scope. Original reference PDFs and output1-output7 were not edited.

- .env.example
- .gitignore
- backend/api/openapi.json
- backend/src/main/resources/application.yml
- backend/pom.xml
- backend/src/main/java/com/infinitycorp/resto/auth/api/AuthController.java
- backend/src/main/java/com/infinitycorp/resto/auth/repo/AuthRepository.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/AuthRateLimit.java
- backend/src/main/java/com/infinitycorp/resto/auth/service/AuthService.java
- backend/src/main/java/com/infinitycorp/resto/billing/api/BillingController.java
- backend/src/main/java/com/infinitycorp/resto/billing/api/BillingDtos.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/BillCalculator.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/BillLedger.java
- backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java
- backend/src/main/java/com/infinitycorp/resto/common/ApiExceptionHandler.java
- backend/src/main/java/com/infinitycorp/resto/common/PasswordPolicy.java
- backend/src/main/java/com/infinitycorp/resto/common/PrivateArtifacts.java
- backend/src/main/java/com/infinitycorp/resto/common/StorageService.java
- backend/src/main/java/com/infinitycorp/resto/config/OpenApiConfig.java
- backend/src/main/java/com/infinitycorp/resto/config/SchedulingConfig.java
- backend/src/main/java/com/infinitycorp/resto/config/SecurityConfig.java
- backend/src/main/java/com/infinitycorp/resto/menu/api/MenuController.java
- backend/src/main/java/com/infinitycorp/resto/menu/api/MenuDtos.java
- backend/src/main/java/com/infinitycorp/resto/menu/service/MenuService.java
- backend/src/main/java/com/infinitycorp/resto/orders/api/OrderController.java
- backend/src/main/java/com/infinitycorp/resto/orders/api/OrderDtos.java
- backend/src/main/java/com/infinitycorp/resto/orders/service/CartService.java
- backend/src/main/java/com/infinitycorp/resto/orders/service/OrderService.java
- backend/src/main/java/com/infinitycorp/resto/orders/service/PricingService.java
- backend/src/main/java/com/infinitycorp/resto/realtime/DomainEvent.java
- backend/src/main/java/com/infinitycorp/resto/service/api/ServiceDtos.java
- backend/src/main/java/com/infinitycorp/resto/service/api/ServiceRequestController.java
- backend/src/main/java/com/infinitycorp/resto/service/service/CustomerHelpService.java
- backend/src/main/java/com/infinitycorp/resto/service/service/RequestEscalationJob.java
- backend/src/main/java/com/infinitycorp/resto/service/service/ServiceRequestService.java
- backend/src/main/java/com/infinitycorp/resto/sessions/api/SessionController.java
- backend/src/main/java/com/infinitycorp/resto/sessions/service/BrowsingExpiryJob.java
- backend/src/main/java/com/infinitycorp/resto/sessions/service/GuestAuthenticationFilter.java
- backend/src/main/java/com/infinitycorp/resto/sessions/service/GuestTokens.java
- backend/src/main/java/com/infinitycorp/resto/sessions/service/QrScanFacade.java
- backend/src/main/java/com/infinitycorp/resto/sessions/service/SessionService.java
- backend/src/main/java/com/infinitycorp/resto/staff/api/StaffController.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/CaptchaVerifier.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/DevCaptcha.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/DevSms.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/OnboardingService.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/SmsSender.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/StaffService.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/TurnstileCaptcha.java
- backend/src/main/java/com/infinitycorp/resto/staff/service/UnavailableSms.java
- backend/src/main/java/com/infinitycorp/resto/tables/api/TableController.java
- backend/src/main/java/com/infinitycorp/resto/tables/api/TableDtos.java
- backend/src/main/java/com/infinitycorp/resto/tables/service/TableService.java
- backend/src/main/java/com/infinitycorp/resto/tables/service/TableSummaryService.java
- backend/src/main/resources/db/migration/V5__staff_invitation.sql
- backend/src/main/resources/db/migration/V6__menu_cache_version.sql
- backend/src/main/resources/db/migration/V7__order_snapshots.sql
- backend/src/main/resources/db/migration/V8__service_request_details.sql
- backend/src/main/resources/db/migration/V9__manual_billing.sql
- backend/src/test/java/com/infinitycorp/resto/BillingMathTest.java
- backend/src/test/java/com/infinitycorp/resto/InfrastructureIT.java
- backend/src/test/java/com/infinitycorp/resto/UploadTest.java
- frontend/package-lock.json
- frontend/package.json
- frontend/scripts/generate-api.mjs
- frontend/src/App.tsx
- frontend/src/api/client.ts
- frontend/src/api/schema.d.ts
- frontend/src/components/common/LiveSession.tsx
- frontend/src/features/live/LiveDining.tsx
- frontend/src/features/live/LiveReceipt.tsx
- frontend/src/features/live/LiveTools.tsx
- frontend/src/features/qr-ordering/pages/QrEntryPage.tsx
- frontend/src/layouts/MobileShell.tsx
- frontend/src/layouts/OwnerLayout.tsx
- frontend/src/main.tsx
- frontend/src/pages/auth/DemoGate.tsx
- frontend/src/pages/auth/Login.tsx
- frontend/src/pages/guest/GuestOrders.tsx
- frontend/src/pages/owner/Billing.tsx
- frontend/src/pages/owner/Dashboard.tsx
- frontend/src/pages/owner/Floor.tsx
- frontend/src/pages/owner/Menu.tsx
- frontend/src/pages/owner/Orders.tsx
- frontend/src/pages/owner/Reports.tsx
- frontend/src/pages/owner/Settings.tsx
- frontend/src/pages/owner/Team.tsx
- frontend/src/pages/waiter/WaiterHome.tsx
- frontend/src/pages/waiter/WaiterOnboarding.tsx
- frontend/src/pages/waiter/WaiterProfile.tsx
- frontend/src/pages/waiter/WaiterRequests.tsx
- frontend/src/pages/waiter/WaiterTableService.tsx
- frontend/src/pages/waiter/WaiterTables.tsx
- frontend/src/store/useProductStore.ts
- frontend/src/types/index.ts
- frontend/src/utils/format.ts
- frontend/src/vite-env.d.ts
- frontend/vite.config.ts

Also updated this output8.md. Local-only ignored changes: .env configuration and synthetic test credentials, private SMS artifacts and tmp smoke/server scripts/logs. No values are included in the inventory. No separate report/checklist/handoff Markdown was created.

## Final browser and database inspection

PASS: category creation and availability toggle persist after browser reload; dish price update to 12000 paise persists through the existing editor. Existing PAID invoice and receipt still total 10500 paise after that edit. PASS: owner logout while switching to demo revokes the actual session; refreshing another owner tab clears its stale identity and shows sign-in. The empty synthetic BROWSING session created by development hot reload was closed through the normal guarded free API after confirming it contained no orders. No database rows/volumes were deleted.

Live database inspection: Flyway versions 1-9 plus the development repeatable migration are successful; resto_app is LOGIN without superuser/createdb/createrole, and resto_runtime is NOLOGIN without those elevated flags. Boot's actual datasource verification passed again. Full production database privilege review remains distinct from this local evidence.

Final small frontend correction hides demo-only colour/caption controls in live menu editing and replaces the hardcoded demo location in the live workspace. Previous demos retain those controls.

Final verification after hiding demo-only editor fields: npm run build PASS (TypeScript + Vite, bundle-size warning only). No further backend changes followed the final successful default/development suites.

Exact next implementation task: resolve the chapter 16.2 PAID reopen gap through a documented invoice/credit revision policy and additive data model, then implement manager-only reason/audit and transaction/security tests. Until then keep PAID reopening denied. Complete remaining browser form/device checks and provider activation before release; do not silently mark them PASS. Milestone 10 transport is still unimplemented.
