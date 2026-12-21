# InfinityCorp O.5 — Complete Billing & Payment Operations Implementation Report

**Date:** 2026-12-21  
**Repository:** `C:\Users\sapta\Desktop\infinitycorp`  
**Branch:** `codex/frontend-integration`  
**HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged; no commits, pushes, merges, or deployments)  
**Previous Phase:** O.4 — Complete Waiter Application (PASS)  
**Database Baseline:** Flyway `V37__billing_refund_settlement.sql` (additive; `V1–V36` untouched)

---

## 1. Executive Summary

O.5 completes the restaurant's end-to-end operational billing, payment, refund, receipt, and cashier workflow on top of the existing `BillingService`, `BillLedger`, `BillCalculator`, `SplitService`, `RefundService`, `ReceiptPdf`, and `DashboardService` infrastructure — **with zero duplicate engines created**.

Key outcomes:
- **Additive Flyway `V37__billing_refund_settlement.sql`:** Added nullable `payment_refund.settled_at` (resolving the O.1 deferred refund settlement timestamp without fabricating values for historical, pending, or failed rows) and optional `bill.discount_reason` for audited manager/owner discounts.
- **Manual `UPI_QR` counter payments:** Extended `BillingDtos.Method` (`CASH`, `CARD`, `UPI_QR`) matching the existing PostgreSQL `payment.method` constraint, wired end-to-end across `LiveCounterPayment`, `SplitPanel`, and `recordLivePayment`.
- **Authorized manual counter refunds:** Extended `RefundService` so `OWNER`/`MANAGER` can issue audited partial or full refunds for `CASH`, `CARD`, and `UPI_QR` payments on `PAID` bills alongside the existing two-phase `ONLINE` gateway refund flow. `settled_at` is written strictly when `status='SUCCEEDED'`, and `DomainEvent.TableChanged` is published after refund settlement so Cashier, Waiter, and Owner reconcile live without affecting Kitchen.
- **Rebuilt responsive Cashier Workspace (`/cashier`):** Replaced the 6-line stub in `StaffWorkspaces.tsx` with a full split-view Cashier application featuring KPI summary cards (pending requests, outstanding balance, gross/refund/retained collections, Cash/UPI/Card breakdown), filter tabs (`All`, `Bill requests`, `Partially paid`, `Open`, `Paid`, `Closed / Void`), search, ordered line items, authoritative backend totals and CGST/SGST groups, finalize/request step, Cash/UPI/Card recording with idempotency, split-bill integration, payment history, receipt/PDF access, and Owner/Manager-only refund panel.
- **Complete Digital Receipt (`LiveReceipt.tsx`):** Updated to display subtotal, CGST/SGST tax breakdown, service charge, discount, advance/loyalty adjustment, round off, total paid, refund notice, PDF download, and print-friendly layout (`print:hidden` controls).
- **Verified end-to-end:** **147/147** backend tests (`14` Surefire + `133` Failsafe including new `BillingWorkflowIT`), **165/165** frontend Vitest tests (`28/28` files including new `cashier.test.tsx`), clean `tsc -b && vite build` (`19.80s`), OpenAPI synced (`147 paths`, `131 schemas`), and **18/18 live Chromium E2E checks** passed with **0 page errors** and **0 horizontal overflow** across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`).

---

## 2. Initial and Final Git State

- **Branch:** `codex/frontend-integration`
- **HEAD:** `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` (unchanged)
- **Pre-existing dirty worktree:** Preserved untouched (O.1, O.2, O.3, O.4, CRM.1, F.1A changes and evidence). No destructive Git commands, resets, commits, pushes, merges, or deployments were performed.

---

## 3. Initial Inspection Findings (Reused vs Gaps)

### Existing Capabilities Reused
- `BillCalculator` & `BillLedger`: Integer paise arithmetic (`Math.addExact`/`subtractExact`/`multiplyExact`), CGST/SGST tax groups, service charge, discount, advance adjustment, rupee round-off.
- `BillingService`: `OPEN -> PAYMENT_REQUESTED -> PAID` lifecycle, `FOR UPDATE` session/bill locking, `Idempotency-Key` payment deduplication, `bill_share` validation, `invoice_counter` (`INV/{fy}/{000001}`), `NEEDS_CLEANING` transition, `BILL` service request resolution, loyalty earning, immutable `invoice_archive`.
- `SplitService` / `SplitController`: Item-level and amount-level splits with largest-remainder integer allocation.
- `RefundService` / `RefundController`: Two-phase `ONLINE` gateway refund pipeline (`PENDING -> SENDING -> SUCCEEDED/FAILED/UNKNOWN`), idempotency keys, loyalty reversals.
- `ReceiptPdf` / `ReceiptPdfController`: PDFBox receipt rendering with immutable archived snapshot.
- `DashboardService`: O.1 capture-date revenue reconciliation (`grossCapturedPaise`, `refundedPaise`, `collectedPaise`, `paidInvoiceGrossPaise`, `runningOutstandingPaise`).
- `SecurityConfig`: `/api/bills/**` restricted to `OWNER`, `MANAGER`, `WAITER`, `CASHIER`; `/api/admin/**` restricted to `OWNER`, `MANAGER`.

### Gaps Closed in O.5
1. `BillingDtos.Method` omitted `UPI_QR` despite PostgreSQL CHECK constraint and frontend mapper already supporting it.
2. `payment_refund` lacked `settled_at` (explicitly deferred in O.1).
3. `RefundService.request()` only permitted `method='ONLINE'`, blocking manual counter refunds (`CASH`, `CARD`, `UPI_QR`).
4. `RefundService` did not publish a realtime event upon refund success.
5. `bill` lacked optional `discount_reason` for audited discount justification.
6. `CashierLive` was a minimal stub with no KPIs, filters, search, line items, totals, payment history, receipt link, or UPI option.
7. `LiveCounterPayment` lacked full tax/discount/round-off breakdown, finalize button, UPI option, payment history, and PDF link.
8. `LiveReceipt` omitted subtotal, CGST/SGST groups, service charge, discount, advance adjustment, and round off.

---

## 4. Files Created and Modified

### Backend Created
- `backend/src/main/resources/db/migration/V37__billing_refund_settlement.sql`
- `backend/src/test/java/com/infinitycorp/resto/BillingWorkflowIT.java`

### Backend Modified
- `backend/src/main/java/com/infinitycorp/resto/billing/api/BillingDtos.java` — Added `UPI_QR` to `Method`, optional `reason` to `Adjust`, and `discountReason` to `Bill`.
- `backend/src/main/java/com/infinitycorp/resto/billing/api/BillingController.java` — Passed optional discount `reason` to `BillingService.requestStaff`.
- `backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java` — Added 4-arg `requestStaff` persisting `discount_reason` and logging it in `BILL_DISCOUNT` audit; kept 3-arg overload for compatibility; exposed `discountReason` on `Bill`.
- `backend/src/main/java/com/infinitycorp/resto/billing/service/RefundService.java` — Added immediate-settled manual counter refund support (`CASH`/`CARD`/`UPI_QR`) on `PAID` bills, populated `settled_at` strictly on `SUCCEEDED` for both manual and online refunds, enriched `list()` with `bill_id`, `method`, and `requested_by_name`, and published `DomainEvent.TableChanged` on refund settlement.
- `backend/api/openapi.json` — Synchronized (`147 paths`, `131 schemas`).

### Frontend Created
- `frontend/src/features/billing/cashier.test.tsx`

### Frontend Modified
- `frontend/src/api/client.ts` — Extended `api.requestBill(id, adjust?)` and `api.pay` (`CASH` | `CARD` | `UPI_QR`).
- `frontend/src/api/schema.d.ts` — Regenerated from synced `backend/api/openapi.json`.
- `frontend/src/store/useProductStore.ts` — Enabled `"UPI"` -> `UPI_QR` in `recordLivePayment`.
- `frontend/src/features/live/LiveTools.tsx` — Rebuilt `CounterPaymentForm` with authoritative financial breakdown, CGST/SGST groups, discount+reason (admin-only on `OPEN`), finalize button, Cash/UPI/Card recording with idempotency, payment history list, receipt/PDF links, and partial-payment indicator.
- `frontend/src/features/phase2/SplitPanel.tsx` — Added `UPI_QR` option to payer payment method dropdown.
- `frontend/src/features/phase2/RefundPanel.tsx` — Enabled all refundable captured payment methods (`ONLINE`, `CASH`, `CARD`, `UPI_QR`), remaining refundable validation, reason requirement, and full refund history showing `settled_at` (or explicit pending/failed state).
- `frontend/src/features/phase2/StaffWorkspaces.tsx` — Rebuilt `CashierLive` with daily KPI summary, status filter tabs, search, responsive split queue/detail view, line items, and `LiveCounterPayment`.
- `frontend/src/features/live/LiveReceipt.tsx` — Added full persisted financial breakdown, CGST/SGST tax groups, refund notice, and print styling.

### Docs & Evidence Created
- `docs/billing/O5_IMPLEMENTATION_REPORT.md`
- `docs/billing/evidence/*.png` (7 screenshots)

---

## 5. API Changes

| Method | Path | Permitted Roles | Change |
|---|---|---|---|
| `POST` | `/api/bills/{id}/request` | `OWNER`, `MANAGER`, `WAITER`, `CASHIER` (discount requires `OWNER`/`MANAGER`) | Extended optional body with `reason` (max 300 chars) persisted as `bill.discount_reason` and audited. |
| `POST` | `/api/bills/{id}/payments` | `OWNER`, `MANAGER`, `CASHIER` | Extended `BillingManual.method` enum to `CASH`, `CARD`, `UPI_QR`. |
| `POST` | `/api/admin/payments/{id}/refund` | `OWNER`, `MANAGER` | Supports manual counter refunds (`CASH`/`CARD`/`UPI_QR`) on `PAID` bills alongside existing `ONLINE` gateway refunds; sets `settled_at` strictly on `SUCCEEDED`. |
| `GET` | `/api/admin/refunds` | `OWNER`, `MANAGER` | Enriched rows with `bill_id`, `method`, `requested_by_name`, and `settled_at`. |

---

## 6. Database Migration (`V37__billing_refund_settlement.sql`)

Additive only; historical `V1–V36` migrations untouched:
- `ALTER TABLE payment_refund ADD COLUMN IF NOT EXISTS settled_at TIMESTAMPTZ;` (remains `NULL` for historical, pending, unknown, and failed rows).
- `ALTER TABLE bill ADD COLUMN IF NOT EXISTS discount_reason VARCHAR(300);`
- `CREATE INDEX IF NOT EXISTS ix_payment_refund_rest_settled ON payment_refund (restaurant_id, settled_at) WHERE status = 'SUCCEEDED' AND settled_at IS NOT NULL;`

Verified cleanly on both Testcontainers PostgreSQL 16 and the disposable acceptance database (`version 37 | billing refund settlement | t`).

---

## 7. State Transitions & Financial Reconciliation

- **Bill Lifecycle:** `OPEN` -> `PAYMENT_REQUESTED` (freezes totals, transitions session to `PAYMENT_PENDING`, creates `BILL` service request) -> `PAID` (only when backend confirms `sum(succeeded payments) >= total_paise`; issues `INV/{fy}/{000001}`, transitions session to `NEEDS_CLEANING`, resolves `BILL` service request, archives immutable receipt).
- **Partial & Multi-Tender Payments:** A bill with `0 < paidPaise < totalPaise` remains `PAYMENT_REQUESTED` (`Partially paid` badge in Cashier UI) and session stays `PAYMENT_PENDING`.
- **Refunds:** Original `payment` rows are never erased or overwritten. Full refund sets `payment.status='REFUNDED'`. Refund sum cannot exceed captured amount (`409 INVALID_REFUND`).
- **O.1 Reconciliation Preserved (integer paise):**
  - `grossCapturedPaise` = sum of allocated `SUCCEEDED`/`REFUNDED` payment face values
  - `refundedPaise` = sum of `SUCCEEDED` refunds (capped at payment amount)
  - `collectedPaise` (retained) = `grossCapturedPaise - refundedPaise`
  - `FAILED`, `PENDING`, `CREATED`, `captured_unallocated`, and `VOID`-bill payments are excluded
  - Verified live on disposable fixture: `total=21000`, Cash `10000` + UPI `11000` -> Owner Cash refund `2000` -> Dashboard returned `gross=21000, refunded=2000, collected=19000`.

---

## 8. Authorization & Tenant Isolation Results

| Check | Result |
|---|---|
| `WAITER` recording payment (`POST /api/bills/{id}/payments`) | `403 FORBIDDEN` (verified in `BillingWorkflowIT` + live E2E) |
| `KITCHEN` accessing bills (`/api/bills`) or recording payment | `403 FORBIDDEN` (verified in `BillingWorkflowIT` + live E2E) |
| `CASHIER` applying discount (`requestStaff` with `discountPaise`) | `403 FORBIDDEN` (verified in `BillingWorkflowIT`) |
| `CASHIER` issuing refund or calling `/api/admin/refunds` / `/api/admin/dashboard/summary` | `403 FORBIDDEN` (verified in `BillingWorkflowIT`) |
| Cross-tenant bill payment / refund | `404 NOT FOUND` (verified in `BillingWorkflowIT`) |
| `CashierLive` UI blocks `WAITER` and `KITCHEN`; `RefundPanel` hidden from `CASHIER` and `WAITER` | Verified in `cashier.test.tsx` |

---

## 9. Automated Verification Results

| Command | Result | Exact Counts |
|---|---|---|
| `mvn.cmd -B -f backend/pom.xml verify` | **PASS** (`BUILD SUCCESS`) | **147 total**: **14/14 Surefire** + **133/133 Failsafe** (incl. `BillingWorkflowIT`); 0 failures, 0 errors, 0 skipped |
| `npm --prefix frontend test -- --run` | **PASS** | **28/28 files, 165/165 tests passed** (27 existing = 161 passed + `cashier.test.tsx` = 4 passed) |
| `npm --prefix frontend run build` (`tsc -b && vite build`) | **PASS** | Built cleanly in 19.80 s (`StaffWorkspaces` 4.72 kB gz, `LiveTools` 7.52 kB gz, `LiveReceipt` 1.82 kB gz) |
| `npm --prefix frontend run generate:api` | **PASS** | Exit code `0` (`147 paths`, `131 schemas`) |

---

## 10. Real Browser Acceptance Results (`docs/billing/evidence/`)

Executed with Playwright (`playwright-core`) + Chromium against packaged JAR (`:18080`, disposable PostgreSQL 16 migrated to `V37` + Redis 7) and Vite frontend (`:15173`). Both disposable containers and daemon processes were torn down afterward.

- **18/18 checks PASSED, 0 page errors:**
  - Cashier logged in at `/cashier`, loaded `Table 1` bill and summary KPIs.
  - Waiter requested `T01` bill (`PAYMENT_REQUESTED`); Cashier received the update **live without reload**.
  - Waiter payment attempt -> `403`; Kitchen `/api/bills` -> `403`.
  - Cashier recorded partial **Cash** payment (`₹100.00`), UI transitioned to **`Partially paid`** showing remaining balance **`₹110.00`**.
  - Cashier recorded final **UPI** payment (`₹110.00`, ref `UTR-O5-9988`); bill settled with invoice **`INV/2026-27/000001`**.
  - Receipt page rendered persisted restaurant name, invoice number, line items, GST breakdown, and `Total Paid`.
  - Owner issued manual counter refund (`₹20.00`, reason `"E2E partial courtesy refund"`); persisted `status='SUCCEEDED'` with non-null `settled_at`.
  - Owner Dashboard reconciled exactly: `gross=21000, refunded=2000, collected=19000`.
  - Zero horizontal overflow at **Desktop (`1440×900`)**, **Tablet (`768×1024`)**, and **Mobile (`390×844`)**.

### Screenshots
- `docs/billing/evidence/O5_CASHIER_BILL_REQUESTED_DESKTOP.png`
- `docs/billing/evidence/O5_CASHIER_PARTIAL_PAID_DESKTOP.png`
- `docs/billing/evidence/O5_CASHIER_SETTLED_DESKTOP.png`
- `docs/billing/evidence/O5_CASHIER_TABLET.png`
- `docs/billing/evidence/O5_CASHIER_MOBILE.png`
- `docs/billing/evidence/O5_RECEIPT_VIEW.png`
- `docs/billing/evidence/O5_OWNER_DASHBOARD_RECONCILED.png`

---

## 11. Feature Status Classification

| Feature | Status |
|---|---|
| Complete bill lifecycle (`OPEN -> PAYMENT_REQUESTED -> PAID`) | Implemented · Automated-test verified · Browser verified |
| Authoritative backend pricing, taxes, discount & audited `discount_reason` | Implemented · Automated-test verified · Browser verified |
| Cash, Card, and manual `UPI_QR` counter payments with idempotency | Implemented · Automated-test verified · Browser verified |
| Partial & multiple payment allocations + split bill integration | Implemented · Automated-test verified · Browser verified |
| Refund workflow (online + manual counter) with `settled_at` timestamp | Implemented · Automated-test verified · Browser verified |
| Responsive Cashier workspace (`/cashier`) | Implemented · Automated-test verified · Browser verified |
| Digital receipt & print-friendly / PDF download | Implemented · Automated-test verified · Browser verified |
| Strict RBAC & multi-tenant isolation | Implemented · Automated-test verified · Browser verified |
| O.1 financial dashboard reconciliation | Implemented · Automated-test verified · Browser verified |
| Realtime updates over shared `LiveProvider` STOMP connection | Implemented · Browser verified |
| Guest QR ordering / guest payment (F.1B) | Deferred (out of scope) |
| CRM.2 customer-to-order/bill attribution | Deferred (out of scope) |
| SaaS subscription billing / new external gateway | Deferred (out of scope) |

---

## 12. Known Limitations

- Full-page reload on plain HTTP `http://127.0.0.1:15173` redirects to `/login` due to the intentional `Secure; SameSite=Strict` refresh cookie (same non-critical note as O.2–O.4).
- Manual `UPI_QR` and `CARD` counter entries represent staff-confirmed counter payments, not live external payment gateway confirmations.
- `O.5` observed `wsCount=2` in the Vite dev StrictMode React mount (normal dev double-effect mount); production builds mount once.
- Refund initiation remains restricted to `OWNER`/`MANAGER` (`/api/admin/payments/{id}/refund`); `CASHIER` views refund totals read-only via `BillingPayment.refundedPaise`.

---

## 13. Final Phase Decision

**PASS** — Complete bill, partial/multi-tender payment (`CASH`, `UPI_QR`, `CARD`), settlement, manual & online refund (`settled_at`), receipt/PDF, Cashier workspace, realtime updates, RBAC, tenant isolation, and O.1 financial reconciliation all work end-to-end against persisted backend data with **147/147** backend tests, **165/165** frontend tests, clean production build, synced OpenAPI (`147 paths`, `131 schemas`), and **18/18** live Chromium E2E checks passing.

**Stopped after O.5 completion. CRM.2 and F.1B have not been started.**
