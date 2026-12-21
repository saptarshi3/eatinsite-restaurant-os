# F.1B — Guest QR ordering implementation

Decision: **PASS — all F.1B acceptance checks are verified with retained sanitized evidence.** See the Final Split-Payment Browser Re-run section at the bottom for the closing verification. CRM.2 and earlier reports remain unchanged.

## Inspected starting state

- VERIFIED: branch `codex/frontend-integration`, HEAD `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`; extensive pre-existing work, empty index. Historical root handbook deletion is preserved.
- VERIFIED: backend Redis cart, pricing, order pipeline, Kitchen, session-only socket authorization, billing, development gateway and receipts already exist. QR frontend live mode currently blocks these operations and several mock-shaped DTOs disagree with backend contracts.
- VERIFIED: migrations V38/V39 implement completed CRM.2. No historical migration will be edited.
- UNKNOWN: no F.1B technical audit or implementation-plan file was located by repository filename searches. The attached approved F.1B specification supplies the implementation scope.

## Execution sequence and decisions

1. Harden order payload idempotency and payment initiation using additive V40 if required; preserve historical orders and normal Waiter behavior.
2. Connect existing QR cart, notes, quotation, order history and assistance UI to actual guest contracts. Preserve memory-only authentication; clear guest-derived state on replacement/expiry.
3. Enable only server-authorized guest realtime and connect persisted bill, sandbox checkout and public receipt flows.
4. Add proportional integration/component/security tests; synchronize actual OpenAPI and generated types; run both Maven profiles, frontend suite/typecheck/build and disposable browser acceptance.
5. Review the final diff and record only observed results, screenshots and remaining limitations.

Ruling: order-request JSON snapshots are needed to compare optional expected-price/tax fields exactly without re-reading changing menu prices. New orders will snapshot a canonical representation; historical orders will compare immutable order-item snapshots, treating omitted legacy expected-price fields as unspecified. This preserves existing data and avoids fabricating historical request data.

## Verification ledger

- New regression tests added to `PhaseTwoIT` for same-key payload equality, reordered lines and historical snapshots. First sandbox Maven run stalled at Mockito agent attachment and was interrupted through its owned command session; not a passing run. Retrying with elevated test execution for JVM instrumentation/Docker access.

## Implementation delivered

- Actual Redis cart GET/PUT/DELETE integration, quantity updates/removal, preparation notes limited to 200 characters, unavailable-item failures, no live mock fallback. The existing one-line-per-menu-item behavior is preserved.
- Server quotation renders integer-paise subtotal, GST, total and preparation estimate. It is labelled an estimate, not an invoice. Actual `PRICE_CHANGED` feedback offers explicit repricing without submitting an order. Final confirmation carries the quote's expected unit price, tax basis points and tax-inclusion flag, preventing an unnoticed tax change between quotation and placement.
- Actual order persistence, in-flight submission protection, separate order idempotency key, exact in-memory request retention after an ambiguous response, safe retry after Redis cart-version rotation, and key rotation after confirmed success. Pending ambiguous submissions pause cart editing. Definitive validation/pricing conflicts release the pending snapshot.
- Session-scoped native STOMP uses `X-Session-Token`, subscribes only to the session and the same restaurant's permitted menu topic, and re-fetches authoritative data from minimal server events. The backend exposes native WebSocket `/ws`, not SockJS. Reconnect/backoff and polling fallback reuse the QR manager; no per-page socket is introduced.
- Existing Kitchen queue and status transitions are preserved. A real Kitchen account accepted, prepared and marked the guest item ready; the open guest page updated without reload.
- Working Call Waiter sheet submits `CALL_WAITER` and `message`, displays persisted requests and suppresses duplicate submission. Backend `OPEN`/`ESCALATED` map to the UI's waiting/sent step; acknowledgment and resolution remain authoritative backend states. Service events now also notify the authorized session topic using only request IDs.
- Persisted bill, bill-request workflow, CGST/SGST, adjustments, round-off, paid amount and outstanding balance. Recognizes actual `PAYMENT_REQUESTED` status. Shows payer shares and passes the selected share to existing checkout.
- Development checkout, failed/pending/successful backend states, and Razorpay test-parameter SDK handoff reuse existing provider infrastructure. No frontend callback marks payment successful. Development simulation controls are absent from production builds; backend provider checks remain unchanged. Existing legacy GuestPayment also supplies the newly required payment idempotency header.
- Actual invoice number and settled receipt link. Known public receipt routes open in the current frontend so isolated/reverse-proxy frontend ports do not redirect to the backend's historical default frontend origin. The existing public receipt/PDF implementation is reused unchanged.
- Cart/idempotency/pending submission state is memory-only. Legacy cart storage is purged. Session/table/credential replacement clears guest query caches and guest-derived state. Stale success/error responses abort before they can mutate a replacement session; theme handling is preserved independently. Join-code validation now follows `[A-Z2-9]{6}`.
- Shared Redis rate-limit policies cover cart writes (120/minute), quotes (60/minute), orders (20/minute), payment starts (10/minute), heartbeats (30/minute), and both public receipt formats (60/minute per remote address). Session buckets include restaurant/session IDs, never credentials. Untrusted forwarding headers do not select the bucket.

## Database and contract changes

V40 adds nullable `customer_order.request_payload` and `guest_checkout_request`. Historical orders are not backfilled or repriced. Checkout replay keys are unique per restaurant/session and reference payment, session and optional share through composite tenant foreign keys. Runtime grants on the new table are SELECT/INSERT only. No historical migration, existing database or volume was edited/reset.

Order replay compares canonical complete request JSON, sorted by whole line while retaining duplicate lines and optional expectations. Same key plus different request returns `409 IDEMPOTENCY_CONFLICT`. Historical rows without request JSON compare saved order-item snapshots; omitted historical expectations remain unspecified because their original presence cannot be reconstructed.

`POST /api/session/payments/start` now requires `Idempotency-Key` (8–64 characters). Replays compare requested amount and share, and return the original checkout even after failure/settlement. A second key can alias the existing pending checkout without another gateway order. Session locking serializes concurrent requests. Existing bill/payment engines and webhook verification are unchanged.

The authenticated running application's OpenAPI was exported and frontend types regenerated: **154 paths, 140 schemas**, CRM.2 transaction-summary contract retained, payment-start header present. No new product endpoint or dependency was introduced.

## Actual automated verification

| Command/check | Observed result |
|---|---|
| Initial order regression | Expected RED: one payload-mismatch assertion failed; legacy test exposed missing snapshot column. `tmp/f1b-order-red-elevated.log` |
| Order snapshot verification | PASS: 14 unit + 2 selected integration tests. `tmp/f1b-order-green.log` |
| Order/checkout idempotency | PASS: 14 unit + 3 selected integration tests. `tmp/f1b-idempotency-green.log` |
| Complete PhaseTwoIT including live HTTP journey | PASS: 14 unit + 13 integration tests. `tmp/f1b-backend-focused.log` |
| `mvn -B -f backend/pom.xml verify` | PASS: **14 Surefire + 150 Failsafe = 164**, zero failures/errors/skips. Finished 21 December 2026, 19:04:32 +05:30. `tmp/f1b-verify-default.log` |
| `mvn -B -f backend/pom.xml verify '-Dspring.profiles.active=dev'` | PASS: **14 Surefire + 150 Failsafe = 164**, zero failures/errors/skips. Finished 21 December 2026, 19:24:49 +05:30. `tmp/f1b-verify-dev.log` |
| Actual guest socket negative test | PASS: CONNECT succeeds, staff-topic SUBSCRIBE and client SEND receive ERROR frames. 14 unit + 1 selected integration. `tmp/f1b-guest-socket-negative.log` |
| Final additional security/privilege tests | PASS: **15 unit + 2 selected integration**, zero failures/errors/skips; finished 19:27:44 +05:30. `tmp/f1b-security-final.log`. New unit test checks every rate policy; integration tests exercise runtime checkout replay privileges and actual socket rejection. These tests were added after the complete suites; they are not included in the 164 counts. |
| Browser fixture Maven command | PASS: 14 unit + 1 opt-in harness test. Completed normally at 19:19:04 +05:30. `tmp/f1b-browser.log` |
| Final frontend regression | PASS: **193 tests, 33 files**, zero failures; `npm --prefix frontend test`, 19:26:54 +05:30. `tmp/f1b-ui-final-review.log`. Includes final quote-snapshot and pending-retry behavior. |
| Final TypeScript + production build | PASS: `npm --prefix frontend run build` (`tsc -b && vite build`), Vite 15.47 seconds. `tmp/f1b-build-final-review.log`. |
| OpenAPI/type generation | PASS: actual Springdoc export, `npm --prefix frontend run generate:api`, 154 paths/140 schemas and existing CRM.2 path retained. |
| Flyway | Full suites and browser harness successfully migrated fresh disposable PostgreSQL 16 through V40. Shared development data was never migrated by this task. |

Surefire/Failsafe XML files were inspected. Totals above use the classes actually executed by each command, not a sum of stale XML files left by earlier independent tests/harnesses. Full suites cover existing CRM.1/CRM.2, O.1–O.5, reservation, loyalty, security and F.1A backend regressions. Expected security-test errors and container teardown reconnect warnings occur in logs; they are not hidden as clean output. An initial sandbox test attempt stalled at JVM instrumentation and was interrupted through its owned command session; elevated disposable testing resolved that environment issue.

Frontend tests cover live DTOs, exact paise quotations, quote expectations, ambiguous retry, session clearing, live STOMP headers/topics/deduplication, minimal event invalidation, and SSR component rendering for Entry, JoinCodeInput, ItemDetail, Cart, Review, Orders, Bill, PaymentStatus, ReceiptCard, AppShell and CallWaiterSheet. SSR tests complement the real browser; they do not claim DOM interaction coverage. Earlier test failures included the deliberate RED cases, a nullability type mismatch corrected by normalizing wire nulls to generated optional values, and SSR fixture/label assertions corrected against actual rendering.

## Actual browser acceptance

The opt-in `F1bBrowserAcceptanceHarness` owns fresh PostgreSQL 16/Redis 7 containers and a random backend port. Its JDBC port was asserted to match its own container and differ from 5432. An owned Vite instance on port 15187 proxied that backend. No Antigravity service was stopped, restarted or reconfigured. The initial Vite launch occurred before fixture readiness and was stopped through its own session; it was restarted only after the isolated state file existed.

Observed journey: occupied QR join → real menu → dish details and “No salt” → add/update/remove Redis lines → ₹210 quote → actual price change → visible conflict → explicit fresh ₹259.25 quote → persisted guest order → real Kitchen ticket and transitions → guest Ready to Serve without reload → persisted waiter request → bill request → final ₹259 bill after -₹0.25 round-off → pending development checkout → verified failure → new attempt → verified capture → zero due → real archived invoice and PDF → isolated session closed → expiry dialog → reload requires scanning again.

`F1B_PERSISTENCE.json` retains sanitized database evidence: **one order, one failed payment, one successful payment, 25,900 paise paid, zero due, zero loyalty accounts and zero CRM attributions**. The public receipt capability URL was removed before retention. The real downloaded PDF has `%PDF` signature and is 9,984 bytes. Invoice `INV/2026-27/000001`, CGST 617 paise, SGST 618 paise, round-off -25 paise, final 25,900 paise agree with the issued receipt.

Requested viewport overrides were desktop 1440×900, tablet 768×1024 and mobile 390×844. Recorded document client/scroll widths match at all three; screenshots are retained (full-page capture excludes browser scrollbar area). Initial resize attempts affected the other owned Kitchen tab; those observations were replaced after closing that tab and repeating on the guest tab. Evidence is in `F1B_RESPONSIVE.json`.

The live browser exposed a React/Framer Motion toast ref warning; ToastItem now forwards its ref. The full journey was not restarted solely to prove absence of that warning after the fix, so a completely clean final console remains NOT VERIFIED. Browser hot reload during the assistance contract fix cleared the in-memory guest credential, requiring a real rejoin; persisted orders/requests remained available after reauthentication.

## Short acceptance checklist

| Subphase/gate | Result and evidence |
|---|---|
| F1B-A Redis cart and notes | PASS — contract/integration tests; browser add, quantity update and removal with notes |
| F1B-B authoritative quote/conflict | PASS — backend HTTP and browser conflict/repricing; final tax-expectation handoff automated-test verified |
| F1B-C order persistence/idempotency | PASS — identical/reordered/mismatched/legacy/concurrent tests; real persisted browser order; ambiguous-response handling automated-test verified |
| F1B-D Kitchen and guest tracking | PASS — real Kitchen UI transitions and guest session realtime; guest topic/header tests and actual forbidden-frame negative test |
| Assistance | PASS — real request persisted and waiting status visible; adapter fix verified by component/contract tests and browser |
| F1B-E bill/development checkout | PASS for development provider — real pending/failed/successful payment and reconciliation. Razorpay test-network execution NOT VERIFIED |
| F1B-F archived receipt/PDF/expiry | PASS for actual workflow — public receipt, downloaded PDF, expiry dialog and scan-again after reload |
| Responsive layout | PASS for observed settled-bill screen at all three sizes; no horizontal overflow. Every screen at every size NOT VERIFIED |
| Memory-only state boundary | Automated-test verified and reload behavior browser verified. Direct browser storage enumeration NOT VERIFIED |
| Direct actual browser header/subscription inspection | NOT VERIFIED — API/client tests and server behavior support the boundary; no retained DevTools/header trace |
| Final clean browser console | NOT VERIFIED — identified toast warning fixed, fresh complete console sweep not retained |
| Historical migrations, CRM.2, existing services/data | Preserved; V40 additive, existing suites passed; no commits/push/merge/deployment |

## Remaining limitations and closure backlog

1. **Direct browser storage/header evidence:** the available browser evaluation facade does not expose Local Storage/Session Storage; `Object.keys(localStorage)` returned a TypeError because the facade value is unavailable. No storage values were dumped. The available tab capabilities also do not expose a network-header recorder. Therefore no claim is made about directly enumerating Local Storage, Session Storage, cookies, IndexedDB, or inspecting live STOMP/HTTP headers. Close with a supported browser DevTools inspection and sanitized key/header-presence evidence. Automated tests plus successful reload isolation are not substituted for this evidence.
2. **Razorpay:** test SDK handoff is implemented using the existing loader and only `rzp_test_` parameters; no external Razorpay transaction was attempted. Existing development provider was used, including its signed backend event path. Production gateway payments remain excluded. A provider order created remotely immediately before a process/transaction failure can still become an orphaned remote order; this change serializes and deduplicates committed checkout requests but does not claim distributed exactly-once creation across that external failure window.
3. **Cart model:** one Redis line per dish, one preparation note per dish; last accepted update replaces that note. No structured modifiers/variants/add-ons or new cart architecture.
4. **Browser depth:** forced connection-loss/reconnect, split-share checkout, invalid/expired receipt UI and ambiguous transport retry were not separately browser exercised. Relevant automated checks are reported individually, not marked browser PASS.
5. **Runtime scope:** no production/local application credential change was made. New runtime-table privileges are separately checked under `SET LOCAL ROLE resto_runtime`; production deployment and production least privilege are not certified by disposable tests.
6. **Existing unrelated work:** repository-wide `git diff --check` reports pre-existing CRCRLF/trailing whitespace in unrelated WaiterOnboarding changes. Those files were left untouched; the scoped F1B tracked-file check is clean apart from Git line-ending notices. No dependency upgrade or existing audit-remediation claim is part of this task.

## Files changed by F.1B

Backend:

- `backend/src/main/resources/db/migration/V40__guest_request_idempotency.sql` — additive order snapshots/checkout replay storage.
- `backend/src/main/java/com/infinitycorp/resto/orders/service/OrderService.java` — payload equality and legacy replay.
- `backend/src/main/java/com/infinitycorp/resto/billing/service/OnlinePayments.java` — checkout replay/aliasing under session lock.
- `backend/src/main/java/com/infinitycorp/resto/billing/api/OnlinePaymentController.java` — required idempotency header.
- `backend/src/main/java/com/infinitycorp/resto/config/GuestRequestLimits.java` — shared guest/public receipt limit policies.
- `backend/src/main/java/com/infinitycorp/resto/realtime/EventBridge.java` — minimal authorized service-request session notification.
- `backend/src/test/java/com/infinitycorp/resto/PhaseTwoIT.java` — workflow, concurrency, idempotency, HTTP, limits, socket and runtime-role checks.
- `backend/src/test/java/com/infinitycorp/resto/GuestRequestLimitsTest.java` — all limit policies and remote-address selection.
- `backend/src/test/java/com/infinitycorp/resto/F1bBrowserAcceptanceHarness.java` — opt-in disposable browser fixture/contract export.
- `backend/api/openapi.json` — actual generated contract.

Frontend (all under `frontend/src/`):

- `api/schema.d.ts` — regenerated API types.
- `features/phase2/GuestPayment.tsx` — reuse/export existing SDK loader, supply payment idempotency keys.
- `features/qr-ordering/api/client.ts`, `api/endpoints.ts`, `api/schemas.ts`, `api/liveContract.ts`, `api/liveContract.test.ts`, `api/liveOrdering.ts`, `api/liveOrdering.test.ts` — actual live DTOs, safe endpoint allowlist, exact request snapshots, service/bill/payment mapping and tests.
- `features/qr-ordering/types/api.ts` — UI adapter metadata for canonical live price, quote request and checkout/invoice fields.
- `features/qr-ordering/store/cartStore.ts`, `store/sessionStore.ts`, `app/queryClient.ts` — memory-only guest-derived state and synchronous cache isolation.
- `features/qr-ordering/app/AppShell.tsx`, `components/layout/BottomNav.tsx` — enable connected routes/cart/assistance/realtime.
- `features/qr-ordering/lib/wsManager.ts`, `lib/wsManager.test.ts`, `hooks/useOnlineStatus.ts`, `hooks/useOnlineStatus.test.ts`, `hooks/useVisibilityHeartbeat.ts` — native guest connection, reconnect and heartbeat.
- `features/qr-ordering/features/menu/menuHelpers.ts`, `menu/SessionLockBanner.tsx`, `menu/useMenuAndCart.ts`, `menu/MenuPage.tsx`, `menu/ItemDetailPage.tsx` — real cart, accurate locks, supported notes and atomic item editing.
- `features/qr-ordering/features/cart/ReviewPage.tsx`, `cart/CartPage.tsx`, `cart/cartUtils.ts`, `cart/PriceChangeNotice.tsx` — server estimate, explicit repricing and safe confirmation.
- `features/qr-ordering/features/session/JoinCodeInput.tsx` — exact join alphabet.
- `features/qr-ordering/features/service/CallWaiterSheet.tsx`, `service/CallWaiterSheet.test.tsx` — supported notes and component checks.
- `features/qr-ordering/features/bill/BillPage.tsx`, `bill/ReceiptCard.tsx`, `bill/PaymentMethodSheet.tsx`, `bill/PaymentStatusPage.tsx`, `bill/paymentAdapter.ts` — real bill/shares/checkout/status/receipt.
- `features/qr-ordering/components/ui/Toast.tsx` — ref forwarding for the observed browser warning.
- `features/qr-ordering/features/liveJourney.test.tsx` — component acceptance checks.

Documentation/evidence:

- This report.
- `docs/frontend-migration/evidence/f1b/`: `F1B_QR_ENTRY.jpg`, `F1B_LIVE_MENU_DESKTOP.jpg`, `F1B_CART_QUOTE.jpg`, `F1B_PRICE_CHANGED.jpg`, `F1B_REVIEW.jpg`, `F1B_ORDER_PLACED.jpg`, `F1B_KITCHEN_TICKET.jpg`, `F1B_ORDER_READY_LIVE.jpg`, `F1B_ASSISTANCE.jpg`, `F1B_BILL.jpg`, `F1B_PAYMENT_PENDING.jpg`, `F1B_PAYMENT_FAILED.jpg`, `F1B_PAYMENT_CONFIRMED.jpg`, `F1B_SETTLED_BILL.jpg`, `F1B_PUBLIC_RECEIPT.jpg`, `F1B_RECEIPT.pdf`, `F1B_BILL_1440.jpg`, `F1B_BILL_768.jpg`, `F1B_BILL_390.jpg`, `F1B_RESPONSIVE.json`, `F1B_PERSISTENCE.json`, `F1B_EXPIRED_SESSION.jpg`.

All screenshots are genuine captures of the running disposable application, not mockups. Synthetic fixture artifacts/logs in ignored `tmp/` are not production credentials or tracked deployment configuration.

## Final state and stop boundary

Final inspected Git inventory: **144 modified, 48 deleted, 388 untracked files** using `--untracked-files=all`; staged diff is empty. Branch/HEAD are unchanged. All 48 deletions predate this task. The root handbook deletion remains untouched. Historical V1–V32 tracked migration diffs are empty; V33–V39 and the master context were not edited by this task. No package/lockfile, Compose, environment secret or shared database was changed.

A final presence check of numbered outputs 1–19 found `project-outputs/output10.md` absent. No numbered output was created, restored, changed or deleted by F.1B; the task-specific report is this file.

The browser harness finished successfully through its completion signal and Testcontainers lifecycle. Only the owned Vite session was stopped. Antigravity processes/containers were left alone. A fresh complete browser sweep after the final quote-expectation handoff and late-response guard is NOT VERIFIED; those final changes passed automated tests/build and do not retrospectively change what the earlier browser run proved.

Final decision: **PARTIAL**. The real guest ordering/Kitchen/assistance/development-payment/receipt workflow works with retained evidence. Remaining direct browser storage/header evidence, a final clean-console sweep and the browser-depth limitations are explicit above. Production release is not approved. Stop after F.1B; no subsequent phase is authorized or started.

## Final Acceptance Closure Pass (2026-12-21)

Decision: **PASS** — 8 of 8 isolated Chromium acceptance checks pass unconditionally (see the closing split-payment re-run below).

### Minimal code changes applied
- `frontend/src/features/qr-ordering/features/bill/PaymentMethodSheet.tsx` — shows the selected payer share's remaining balance in the sheet description and `Pay` button (falling back to `bill.balanceDue` when no shares exist or in mock mode); disables `Pay` while shares load/error or when shares exist without an unpaid selection; sets `staleTime: 0, refetchOnMount: 'always'` on the `['payment-shares', bill.billId]` query.
- `frontend/src/features/qr-ordering/features/bill/PaymentMethodSheet.test.tsx` (new) — 6 focused tests covering partially paid share balance display, disabled states (loading, error, unselected, fully paid), and fallback to `bill.balanceDue`.
- `frontend/src/features/qr-ordering/features/bill/PaymentStatusPage.tsx` — invalidates `['payment-shares']` alongside `['bill']` and `['session']` when payment reaches `SUCCEEDED`.
- `backend/src/test/java/com/infinitycorp/resto/F1bBrowserAcceptanceHarness.java` — test-only `"split"` command delegating to `SplitService.allocate` for two payer shares summing exactly to the bill total, writing sanitized share metadata to `../tmp/f1b-browser-shares.json` and including `shares` in `"assert"`.

*(Decision on receipts confirmed by product owner: archived receipts remain permanently accessible; invalid/unknown tokens return 404. No receipt TTL or new migration was introduced. V38/V39, V40, and CRM.2 remain unchanged.)*

### Isolated Chromium acceptance evidence (`docs/frontend-migration/evidence/f1b/`)
Executed against fresh Testcontainers PostgreSQL 16 + Redis 7 (`F1bBrowserAcceptanceHarness` on random backend port) and a separate Vite dev server on `127.0.0.1:15187` using `playwright-core` + Chromium 1255 (`tmp/pw/run_f1b_qa.mjs`). Only the owned Vite process and harness containers were stopped/destroyed; Antigravity-managed services and existing databases were untouched.

| Check | Result | Evidence |
|---|---|---|
| 1. Guest credential storage boundary | **PASS** — `localStorage`, `sessionStorage`, `cookies`, and `IndexedDB` all empty both when authenticated and after order placement (0 unexpected keys). | `F1B_STORAGE_AUDIT.json` |
| 2. HTTP & STOMP auth headers + subscriptions | **PASS** — 75/75 `/api/session*` requests carried `X-Session-Token` and no `Authorization`; STOMP `CONNECT` carried `x-session-token` only (no `Authorization`); `SUBSCRIBE` frames targeted only `/topic/session.<UUID>` and `/topic/restaurant.<UUID>.menu` (`unexpectedDestinations: []`). | `F1B_HEADERS_WS_AUDIT.json` |
| 3. Clean console sweep after Toast ref fix | **PASS** — `toastSeenOnAdd: true`, `pageErrorCount: 0`, `consoleErrorCount: 0`, `refWarningCount: 0` (only 4 React Router v7 future-flag opt-in warnings; expected 404/aborted-route negative test errors separated). Synthetic QR path redacted. | `F1B_CONSOLE_SWEEP.json` |
| 4. Forced connection loss, reconnect & resync | **PASS** — Order sync status transitioned `Live` → `Offline` → `Live` and resynced backend `READY` state without page reload (`resyncedReadyWithoutReload: true`). | `F1B_RESILIENCE_AUDIT.json` |
| 5. Ambiguous order POST retry | **PASS** — Aborted first `POST /api/session/orders`, confirmed pending/error banner (`pendingBannerVisible: true`), retried with identical `Idempotency-Key` (`sameIdempotencyKey: true`) and payload (`samePayload: true`), resulting in `dbOrderCount: 1`. | `F1B_RESILIENCE_AUDIT.json` |
| 6. Split-payment checkout | **PASS** — Initial run verified `payDisabledNoSelection: true` and DB settlement, and uncovered stale `['payment-shares']` cache (`payerAOptionDisabledAfterCapture: false`). Fixed in `PaymentMethodSheet.tsx` and `PaymentStatusPage.tsx` and re-verified in isolated Chromium (`F1B_SPLIT_RERUN.json`): `payerAOptionDisabledAfterCapture: true`, `payerBOptionEnabledAfterCapture: true`, both shares showed `Pay ₹52.50` / `Amount due: ₹52.50`, both settled (`paidPaise: 5250`, `reservedPaise: 0`), bill `PAID` (`totalPaise: 10500`, `paidPaise: 10500`, `duePaise: 0`), 0 console/page errors. | `F1B_SPLIT_PERSISTENCE.json`, `F1B_SPLIT_RERUN.json` |
| 7. Invalid receipt token 404 | **PASS** — `/receipt/nonexistent-invalid-token` received HTTP `404` and rendered `role="alert"` with `"Receipt not found"`. | `F1B_RECEIPT_INVALID.json` |
| 8. Responsive sweep (12 states × 3 viewports) | **PASS** — `totalChecks: 36`, `overflowCount: 0` across Entry, Menu, Item Detail, Cart, Review, Orders, Call Waiter Sheet, Unsettled Bill, Payment Sheet (with shares), Payment Status, Settled Bill, and Public Receipt at `390×844`, `768×1024`, and `1440×900`. | `F1B_RESPONSIVE_FULL.json` |

### Post-fix verification
- `mvn -B -f backend/pom.xml test-compile`: **PASS** (exit 0).
- `npm --prefix frontend test`: **PASS** — **34 test files, 199 tests passed** (includes 6 new `PaymentMethodSheet.test.tsx` tests).
- `npm --prefix frontend run build` (`tsc -b && vite build`): **PASS** (exit 0, 2968 modules transformed, built in 21.38s).
- OpenAPI (`backend/api/openapi.json`): **154 paths, 140 schemas** (freshly re-exported during harness startup).
- CRM.2 & migrations: `git diff --stat` on `V38*`, `V39*`, and `backend/src/main/java/com/infinitycorp/resto/crm/` is empty; `V40` preserved untouched.
- Note on `F1bBrowserAcceptanceHarness` exit code: `serveGuestFixture` ran all commands (`ready`, `split`, `assert`) and exited cleanly after `tmp/f1b-browser-done`, tearing down its disposable containers; 2 inherited `PhaseTwoIT` WebSocket tests errored with handshake 403 because the harness overrides `app.public-origin` to `http://127.0.0.1:15187`.

### Final split-payment browser re-run (2026-12-21T14:49:35Z)
- Script: `tmp/pw/run_f1b_split_rerun.mjs` against isolated `F1bBrowserAcceptanceHarness#serveGuestFixture` (Testcontainers PostgreSQL 16 + Redis 7, random backend port `53721`) and owned Vite dev server on `127.0.0.1:15187`.
- Evidence: `docs/frontend-migration/evidence/f1b/F1B_SPLIT_RERUN.json` (sanitized; zero credentials or tokens).
- Verified assertions:
  - `sharesFetchCount: 2` — fetch 1 returned both shares unpaid (`0 / 5250`); fetch 2 (triggered automatically after Payer A capture when reopening `PaymentMethodSheet`) returned Payer A `5250 / 5250` and Payer B `0 / 5250`.
  - `payDisabledNoSelection: true`
  - `payerAPayButtonText: "Pay ₹52.50"`, `payerASheetHasExpectedAmount: true`
  - `payerAOptionDisabledAfterCapture: true`
  - `payerBOptionEnabledAfterCapture: true`
  - `payerBPayButtonText: "Pay ₹52.50"`, `payerBSheetHasExpectedAmount: true`
  - `checkSettledVisible: true`
  - DB state: `bill.status = "PAID"`, `totalPaise = 10500`, `paidPaise = 10500`, `duePaise = 0`, `hasReceiptUrl = true`; Payer A and Payer B both `amountPaise = 5250`, `paidPaise = 5250`, `reservedPaise = 0`; `paymentCountPersisted = 2` (`["SUCCEEDED", "SUCCEEDED"]`); `orderCountPersisted = 1`.
  - Errors: `consoleErrorCount = 0`, `pageErrorCount = 0`.
- Cleanup: owned Vite stopped and `tmp/f1b-browser-done` written so Testcontainers tore down its disposable containers. Antigravity-managed services, CRM.2, `V38`/`V39`, `V40`, and existing databases were untouched.

Final F.1B decision: **PASS**. No remaining blockers for F.1B acceptance. (Razorpay live/test-network checkout remains outside the development-provider acceptance scope as noted earlier.)
