# eatinsite RestaurantOS
# Technical Implementation and Database Handbook

**Document status:** Implementation-grounded technical reference

**Repository:** eatinsite-restaurant-os

**Version basis:** Backend Spring Boot 3.5.8, PostgreSQL 16 migrations V1-V40, React 18/TypeScript frontend

---

## 1. Document Purpose and System Scope

This handbook explains how the RestaurantOS platform is implemented in the current repository. It is intentionally more detailed than a sales document and identifies the frontend, backend, database, cache, storage, security, realtime, and background-processing components used by each feature.

The implementation is a modular Java/Spring Boot backend with a React/TypeScript frontend. PostgreSQL is the authoritative system of record. Redis is used for caching, guest cart state, rate limiting, distributed coordination and realtime event fan-out. RustFS/S3-compatible storage holds private documents and receipt-related artifacts. Native STOMP WebSockets provide realtime refresh signals. Spring Security, Flyway, and tenant-scoped database foreign keys enforce isolation and schema evolution.

### Who This Handbook Is For

This handbook is written for both readers who work with software and readers who run a restaurant. Each feature section starts with what a person would use or see, then explains the server's responsibilities and where the related records are kept. Technical terms are defined when first needed and summarised in the glossary below.

The document describes source code and schema present in this repository. It does not by itself promise that a production server, external provider account, client data migration or commercial operating policy has already been configured.

### Handbook Roadmap

- Sections 1–3 explain the overall application and staff sign-in.
- Sections 4–8 explain restaurant setup, tables, visits, reservations and the menu.
- Sections 9–16 explain guest and waiter orders, kitchen work, billing, payments, refunds and reports.
- Sections 17–19 explain customer records, attribution, consent, loyalty and push alerts.
- Sections 20–33 explain realtime updates, background work, security, database tables, tests and deployment.
- Sections 34–69 retell the features in a more guided, example-driven way, with database relationships, data lifecycle and readiness boundaries.

**Authoritative implementation locations**

| Area | Primary locations |
|---|---|
| Frontend routing | `frontend/src/App.tsx` |
| Owner workspace | `frontend/src/pages/owner`, `frontend/src/features/phase2` |
| CRM | `frontend/src/features/crm` |
| Guest QR ordering | `frontend/src/features/qr-ordering` |
| Kitchen | `frontend/src/features/phase2/KitchenLive.tsx`, `frontend/src/features/kitchen` |
| Waiter | `frontend/src/pages/waiter`, `frontend/src/features/waiter` |
| Billing/cashier | `frontend/src/features/billing`, `frontend/src/features/phase2/StaffWorkspaces.tsx` |
| Backend controllers | `backend/src/main/java/com/infinitycorp/resto/**/api/*Controller.java` |
| Business services | `backend/src/main/java/com/infinitycorp/resto/**/service/*.java` |
| Database migrations | `backend/src/main/resources/db/migration/V1__*.sql` through `V40__*.sql` |
| API contract | `backend/api/openapi.json` |
| Generated frontend types | `frontend/src/api/schema.d.ts` |

---

## 2. System Architecture

### 2.1 Runtime Layers

```text
Browser / Mobile Browser
  | REST
  | Native STOMP WebSocket
React + TypeScript + Vite
  |
Spring Boot REST/API controllers
  |
Business services and authorization checks
  |
PostgreSQL 16 <-> Redis 7 <-> RustFS/S3 storage
```

The application is divided into business modules:

- authentication and refresh-token management;
- staff onboarding and MFA;
- restaurant/tenant setup;
- tables and sessions;
- menu and localization;
- cart and orders;
- kitchen workflow;
- reservations;
- service requests;
- billing and payments;
- CRM and loyalty;
- reports and dashboard;
- realtime events;
- object storage;
- push notifications.

### 2.2 Backend Technology

- Java 21
- Spring Boot 3.5.8
- Spring Security
- Spring Data/JDBC
- PostgreSQL 16
- Flyway
- Redis 7
- Spring WebSocket/STOMP
- SpringDoc OpenAPI
- PDFBox
- AWS SDK S3-compatible API
- Google ZXing for QR generation
- Web Push
- ShedLock

### 2.3 Frontend Technology

- React 18
- TypeScript
- Vite
- React Router
- TanStack Query
- Zustand
- OpenAPI-generated request types
- STOMP WebSocket client
- Recharts
- Tailwind CSS
- Framer Motion

### 2.4 Multi-Tenant Storage Model

The tenant identity is normally the authenticated `restaurant_id`. The backend derives it from staff or guest authentication; it is not accepted from ordinary browser payloads as an authoritative tenant selector.

For tenant-protected entities, migrations add composite tenant keys and foreign keys, for example:

```sql
UNIQUE (restaurant_id, id)
FOREIGN KEY (restaurant_id, table_id)
  REFERENCES dining_table(restaurant_id, id)
```

This prevents a restaurant-scoped operation from joining or changing a record belonging to another restaurant.

---

## 3. Authentication and Staff Access

### 3.1 Staff Authentication

Staff authentication is implemented by `StaffAuthenticationFilter`, `StaffJwt`, `AuthController`, `AuthService`, `Tokens`, and refresh-token classes.

The login flow:

1. The frontend submits restaurant credentials to `/api/auth/login`.
2. The backend verifies the staff account and password.
3. A short-lived JWT access token is held in frontend memory.
4. A rotating refresh token is stored as a server-side hash and issued through an HttpOnly cookie.
5. Subsequent staff requests send the bearer access token.
6. Refresh and logout requests validate origin and replace or revoke refresh-token state.

Staff users may have one of:

- `OWNER`
- `MANAGER`
- `CASHIER`
- `WAITER`
- `KITCHEN`

The role is stored on `app_user.role` and checked again at API and WebSocket authorization boundaries.

### 3.2 Database Storage

Core authentication tables include:

| Table | Purpose |
|---|---|
| `restaurant` | Tenant identity, timezone, tax configuration and operational settings |
| `app_user` | Staff identity, role, status, password hash and account security state |
| `staff_registration` | Staff KYC/document registration and approval status |
| `password_token` | Expiring invite/reset token hashes |
| `refresh_token` | Rotating refresh-token family, hash, expiry and revocation |
| `registration_proof` | Registration verification evidence |
| `staff_shift` | Staff work-shift start and end records |

Important staff fields include `restaurant_id`, `role`, `status`, `token_version`, `failed_logins`, `locked_until`, `mfa_secret`, and `mfa_last_step`.

MFA secrets are encrypted/authenticated and remain outside PostgreSQL. Refresh token values are stored as hashes rather than reusable bearer values.

### 3.3 Staff Onboarding

The onboarding process is implemented by `OnboardingService`, `StaffController`, `RoleController`, `StaffService`, `SmsSender`, CAPTCHA verification and registration file storage.

The flow supports:

- invite-code generation and rotation;
- phone OTP send and verification;
- registration document upload;
- pending, approved, rejected and suspended states;
- staff role assignment;
- password setup;
- password reset.

Documents are stored as object-storage keys rather than as database blobs.

### 3.4 MFA and Account Security

V3 adds MFA fields to `app_user`. Staff security includes:

- failed-login counters;
- temporary account lock state;
- token version revocation;
- refresh-token family revocation;
- suspended-user invalidation;
- origin-checking for refresh/logout;
- role checks on every protected API;
- invite/reset token expiry;
- OTP and registration rate controls.

---

## 4. Restaurant Tenant and Configuration

### 4.1 Implementation

The `restaurant` table stores a tenant's:

- name;
- GSTIN;
- address;
- timezone;
- service-charge percentage;
- price tax-inclusion setting;
- guest browsing idle timeout;
- staff invite code;
- deposit and reservation policy fields;
- menu and loyalty settings.

Tenant setup is handled by `TenantSetupController`, `TenantOnboarding`, scheduled onboarding processing and provisioning services.

### 4.2 Database Storage

The core `restaurant` table is extended through V19-V21 and later migrations:

- `reservation_deposit_paise`
- reservation cancellation cut-off
- reservation arrival windows
- no-show grace period
- no-show refund policy
- reservation excess policy
- menu version
- localization policy
- loyalty policy

Tenant setup state is stored in `tenant_onboarding`.

---

## 5. Floor, Tables, Sections and Waiter Assignment

### 5.1 Frontend

Owner/Manager floor management is in:

- `frontend/src/pages/owner/Floor.tsx`
- `frontend/src/components/floor/TableBlueprint.tsx`
- `frontend/src/features/live/LiveTools.tsx`

The waiter application reads assigned tables in:

- `frontend/src/pages/waiter/WaiterTables.tsx`
- `frontend/src/pages/waiter/WaiterTableService.tsx`

### 5.2 Backend

`TableController` exposes table CRUD and floor operations. `TableService` performs tenant-scoped queries and guarded mutations.

Implemented operations include:

- table create, update and out-of-service state;
- custom section names;
- section rename across tables;
- party-size updates;
- waiter assignment and unassignment;
- bulk reassignment;
- QR download and QR rotation;
- waiter workloads;
- section occupancy and capacity summaries.

### 5.3 Database Storage

The `dining_table` table stores:

- restaurant ID;
- table number;
- capacity;
- section;
- QR token;
- out-of-service flag;
- creation time.

The unique constraint `(restaurant_id, number)` prevents duplicate table numbers within a restaurant. `waiter_assignment` stores the waiter and table association, with `valid_from` and `valid_to`; a partial unique index allows only one active assignment per table.

`table_session` stores the live dining session and its party size, source, status and lifetime.

### 5.4 Capacity and Concurrent Safety

The database enforces:

- capacity from 1 to 50;
- one open session for each table;
- valid party-size range;
- table busy guard before out-of-service changes;
- capacity cannot be lower than the recorded occupied party size;
- one active assignment per table.

These checks prevent inconsistent UI state or concurrent staff actions from corrupting floor occupancy.

### 5.5 QR Codes

QR codes are generated from table tokens using Google ZXing. The backend can rotate a token, invalidate old printed URLs and return a PNG.

The guest entry route is `/qr/t/:token`. The guest-facing backend endpoints read the token and create or resolve a table session.

---

## 6. Dining Sessions

### 6.1 Implementation

`SessionController`, `SessionService`, `QrScanFacade`, `GuestAuthenticationFilter`, and `GuestTokens` implement guest session entry.

Session states are:

1. `RESERVED`
2. `BROWSING`
3. `OCCUPIED`
4. `PAYMENT_PENDING`
5. `NEEDS_CLEANING`
6. `CLOSED`

Guest identity is ephemeral and is represented by a memory-only session credential in the X-session header. It is not stored in browser local storage or cookies.

### 6.2 Database Storage

`table_session` stores:

- table;
- status;
- QR or waiter source;
- party size;
- join code;
- start and activity timestamps;
- close reason and close time;
- optimistic version;
- cart version;
- optional reservation relationship.

A partial unique index permits only one non-closed session for a table.

### 6.3 Join-Code Protection

An occupied table requires a six-character join code. The code can be viewed or shared through the guest session API and is not a permanent customer identity.

Guest session expiry uses idle timeout, activity heartbeat and browsing-session state. Staff can seat guests, update party size or close/free tables according to authorization and outstanding payment rules.

### 6.4 Guest to CRM Separation

A dining session is not itself a customer profile. CRM attribution is an explicit, verified relationship. This is why the CRM module uses separate attribution and proof tables rather than inferring identity from a table or session token.

---

## 7. Reservations

### 7.1 Frontend

The owner workspace is `frontend/src/pages/owner/Reservations.tsx`. The feature supports summary counts, date presets, status/search filters, create/edit forms, availability lookup and lifecycle actions.

### 7.2 Backend

Reservations are handled by:

- `StaffReservationController`
- `StaffReservationService`
- `ReservationLifecycleController`
- `ReservationLifecycle`
- `Reservations`
- partner reservation controllers and deposit services

Backend APIs support summary, availability, create, update, confirm, seat, complete, cancel and no-show operations.

### 7.3 Database Storage

The `reservation` table stores:

- guest name and phone;
- optional email;
- party size;
- table;
- reservation time range;
- deposit;
- status;
- hold expiry;
- source;
- notes;
- creator;
- cancellation reason;
- deposit resolution.

Staff reservations were added to the original partner-oriented reservation system in V35. Source values cover partner, staff, phone and walk-in bookings.

### 7.4 Overlap and Concurrency

PostgreSQL `btree_gist` and a GiST exclusion constraint prevent overlapping active reservations for the same restaurant and table.

Reservation checks evaluate:

- table availability;
- table capacity;
- out-of-service status;
- existing overlap;
- restaurant booking policy;
- party size;
- arrival window;
- no-show grace period.

Concurrent booking attempts are protected transactionally. One reservation wins; competing requests receive a conflict.

### 7.5 Reservation Deposits

Reservation deposit support is stored in:

- `reservation_deposit_payment`
- `gateway_capture`
- `reservation_deposit_event`
- `reservation_deposit_refund`
- `reservation_refund_request`
- `reservation_deposit_application`

Deposit settlement and refund operations are retained as explicit stateful records rather than inferred from generic bill payments.

---

## 8. Menu and Menu Locales

### 8.1 Frontend

Menu management is under `frontend/src/pages/owner/Menu.tsx`. QR and staff menu browsing reuse backend menu DTOs.

### 8.2 Backend

`MenuController`, `MenuService`, `MenuLocalizationController`, `MenuLocalization`, and `MenuRecommendationController` implement:

- categories;
- menu items;
- availability;
- locale policy;
- category and item translations;
- menu recommendations;
- menu cache versioning.

### 8.3 Database Storage

`menu_category` stores category name, restaurant, sort order and active state.

`menu_item` stores:

- category;
- name;
- description;
- price in paise;
- tax rate in basis points;
- vegetarian/non-vegetarian/egg type;
- spice level;
- nutrient type;
- allergens;
- preparation minutes;
- object-storage image key;
- availability;
- sort order;
- update timestamp.

Menu localization is stored in:

- `menu_locale`
- `menu_locale_policy`
- `menu_category_translation`
- `menu_item_translation`

The `restaurant.menu_version` field supports cache invalidation when menu content changes.

### 8.4 Money and Tax Model

The project does not use floating-point currency values for stored or calculated money. Prices and totals use `long` integer paise.

Tax rates use integer basis points. Tax-inclusive and tax-exclusive pricing are handled separately. Bill calculations use exact integer operations and reject arithmetic overflow.

### 8.5 Menu Suggestions

The guest home experience can show suggested dishes. These are based on recent paid restaurant orders, including items that were ordered together, rather than a machine-learning model or a customer's private profile.

`MenuRecommendations` looks back over a configurable period (default 90 days; allowed setting range 1–365 days). It counts quantities from non-cancelled order items associated with paid bills. When a current dish is supplied as context, the service also ranks dishes that appeared in the same order batch. It returns up to 12 items.

The ranking is temporarily cached in Redis for 60 seconds. The cache key includes restaurant, menu version, locale, lookback period and context dish. Before returning results, the service re-reads the live menu and removes any dish that is no longer available. A cached ranking therefore cannot make an unavailable item orderable.

This feature does not use customer CRM identity; it uses restaurant-level paid order history. It should be described as “popular and often ordered together” suggestions, not AI personalisation.

---

## 9. Redis Cart and Guest Ordering

### 9.1 Frontend

Guest QR ordering is in `frontend/src/features/qr-ordering`. The main journey includes entry, menu, search, item detail, cart, review, orders, bill and payment status.

Cart state is maintained in memory and synchronized with Redis-backed server cart APIs. Guest credentials are not persisted in local storage or cookies.

### 9.2 Backend

`CartService`, `PricingService`, `OrderService`, `OrderController`, `SessionController`, and guest request-limit policies implement cart and ordering.

Guest APIs include:

- view cart;
- add/update/remove an item;
- clear cart;
- request a server quote;
- place an order;
- view guest order history.

### 9.3 Redis Cart Storage

Redis stores temporary guest cart state with keys derived from the restaurant and session. Cart writes are rate-limited. The cart stores a session cart version and item quantities/notes.

The database remains authoritative for:

- menu item availability;
- current prices;
- category state;
- order snapshots;
- bill totals;
- payment state.

Redis cart state is not used as an immutable financial record.

### 9.4 Server Quotation

Before submission, the client requests a quote. `PricingService` re-reads:

- restaurant tax-inclusion setting;
- active category;
- available menu item;
- current price;
- tax rate;
- preparation time.

The quote returns:

- line prices;
- net and tax amounts;
- estimated total;
- preparation estimate;
- menu price expectations.

The quote detects `PRICE_CHANGED` if a client-supplied expected price or tax basis differs from PostgreSQL. The guest must request a fresh quote before ordering.

### 9.5 Database Persistence

An order is stored in `customer_order` with:

- restaurant;
- session;
- batch number;
- status;
- channel: customer or waiter;
- ordering staff or guest identity;
- idempotency key;
- placed time;
- estimated ready time;
- cancellation reason;
- exact request JSON for new guest submissions.

Each `order_item` stores:

- order;
- menu item;
- immutable name snapshot;
- unit price snapshot;
- tax snapshot;
- tax-inclusion snapshot;
- quantity;
- kitchen status;
- preparation notes;
- cancellation reason;
- preparation timestamps.

V40 adds `customer_order.request_payload` for exact replay and payload comparison. Historical orders are not rewritten.

### 9.6 Idempotency

Guest and staff order submissions require an idempotency key of 8-64 characters. PostgreSQL's unique `(session_id, idempotency_key)` constraint and service-level replay prevent duplicate order creation.

If the same key receives the same canonical payload, the existing order is returned. A different payload under the same key is rejected as an idempotency conflict.

---

## 10. Kitchen Display System

### 10.1 Frontend

The KDS is implemented in `frontend/src/features/phase2/KitchenLive.tsx`, `frontend/src/features/kitchen/api.ts`, and the demo page `frontend/src/pages/kitchen/KitchenOrders.tsx`.

The UI shows:

- active queue;
- status filters;
- item-level progress;
- preparation elapsed time;
- average prep time;
- longest wait;
- notes and allergy flags;
- accepted/preparing/ready transitions;
- permitted cancellation controls.

### 10.2 Backend

`KitchenController` and `KitchenService` provide kitchen queue and metrics APIs. Kitchen operations include:

- read queue;
- read metrics;
- update item status;
- cancel eligible items.

The Kitchen role is defined in `Role.java`, `SecurityConfig`, `SocketAuth`, staff invitations and PostgreSQL role constraints.

### 10.3 Legal State Transitions

The core item flow is:

```text
PLACED -> ACCEPTED -> PREPARING -> READY -> SERVED
```

Additional rules:

- Kitchen staff cannot mark an item `SERVED`;
- Waiters can mark `READY` items `SERVED`;
- Kitchen cancellation is limited to `PLACED` or `ACCEPTED`;
- Invalid state jumps are rejected;
- cancellation requires a reason;
- already-paid or closed billing state can prevent cancellation.

### 10.4 Database Storage

V36 and V7 add item workflow fields:

- `accepted_at`
- `preparing_at`
- `ready_at`
- `served_at`
- cancellation reason
- prices-include-tax snapshot

Kitchen metrics are derived from persisted timestamps and active order states rather than fabricated in the browser.

The KDS queue deliberately uses a minimized DTO with no prices or customer/CRM/billing fields.

---

## 11. Waiter Mobile Operations

### 11.1 Frontend

Waiter screens are in:

- `frontend/src/pages/waiter/WaiterHome.tsx`
- `WaiterTables.tsx`
- `WaiterTableService.tsx`
- `WaiterRequests.tsx`
- `WaiterProfile.tsx`
- `WaiterShifts.tsx`
- `frontend/src/features/waiter`

### 11.2 Staff Order Taking

A waiter:

1. sees assigned tables;
2. selects a table;
3. browses the menu;
4. adds quantities and preparation notes;
5. requests a server quote;
6. reviews the server-calculated amount;
7. submits an idempotent order.

`POST /api/tables/{id}/orders/quote` and `/api/tables/{id}/orders` reuse the same pricing and order pipeline as guest ordering.

### 11.3 Waiter Assignment

`GET /api/tables` is scoped for waiters to active assigned tables. `waiter_assignment` is the source of truth. Unassigned or cross-tenant table access is denied or hidden.

### 11.4 Service Requests

The waiter sees `CALL_WAITER` and `BILL` service requests. Staff can acknowledge or resolve open requests.

Service request records contain:

- session;
- request type;
- status;
- assigned waiter;
- message;
- acknowledgement time;
- resolution time;
- last assignment time.

### 11.5 Shifts

`staff_shift` stores start and end times and active shift status. `ShiftController` and `ShiftService` allow shift start/end operations and owner-controlled assignment/bulk operations.

---

## 12. Service Requests and Guest Assistance

### 12.1 Implementation

`ServiceRequestController`, `CustomerHelpService`, `ServiceRequestService`, and `RequestEscalationJob` provide guest/waiter call handling.

Request types include:

- `CALL_WAITER`
- `BILL`

Request states include:

- `OPEN`
- `ACKNOWLEDGED`
- `RESOLVED`
- `ESCALATED`

### 12.2 Database

The `service_request` table stores restaurant, session, type, status, assigned staff, timestamps and message. A partial unique index prevents duplicate open request types per table session.

Escalation and assignment information is updated by jobs and service actions.

### 12.3 Realtime

Service requests generate `DomainEvent.ServiceRequested`. EventBridge sends minimal request/session IDs to the session topic and restaurant alert topic.

---

## 13. Billing and Accounting

### 13.1 Frontend

Billing/cashier UI is implemented in:

- `frontend/src/features/phase2/StaffWorkspaces.tsx`
- `frontend/src/features/live/LiveTools.tsx`
- `frontend/src/features/phase2/SplitPanel.tsx`
- `frontend/src/features/phase2/RefundPanel.tsx`
- `frontend/src/features/live/LiveReceipt.tsx`
- `frontend/src/pages/owner/Billing.tsx`
- `frontend/src/pages/owner/Payments.tsx`

### 13.2 Bill Lifecycle

The lifecycle is:

```text
OPEN -> PAYMENT_REQUESTED -> PAID
```

Additional bill states include `VOID` and `WRITTEN_OFF`.

When a bill is requested:

- line totals are recalculated;
- session moves to `PAYMENT_PENDING`;
- a bill service request is raised;
- kitchen/billing states remain synchronized.

When captured payments reach the bill total:

- bill becomes `PAID`;
- session moves to `NEEDS_CLEANING`;
- bill invoice data is allocated;
- immutable receipt archive is created.

### 13.3 Bill Calculation

`BillCalculator` calculates:

- net subtotal;
- tax;
- CGST/SGST split;
- service charge;
- discount;
- advance adjustment;
- round-off to the nearest rupee;
- final payable total.

All values use integer paise and exact overflow-checked arithmetic.

### 13.4 Database Storage

`bill` stores:

- session;
- status;
- subtotal;
- tax;
- service charge;
- discount;
- advance adjustment;
- round-off;
- total;
- invoice number;
- discount reason;
- version;
- receipt token;
- paid time;
- creation time.

`bill_revision` records financial change revisions and reasons. `revision_entry` records proposed changes. These history tables are protected from update/delete.

`invoice_archive` stores:

- receipt token;
- bill and invoice identifiers;
- complete immutable document JSON;
- payment snapshot;
- creation time.

### 13.5 Invoice Allocation

V9 creates `invoice_counter` and per-restaurant invoice sequencing. The system creates invoice values in the format `INV/YYYY-YY/000001` rather than using a fabricated billing document in the frontend.

### 13.6 Receipt PDF

`ReceiptPdf` and `ReceiptPdfController` use PDFBox to create printable receipts. The PDF shows:

- restaurant identity;
- invoice number;
- table and date;
- itemized lines;
- tax groups;
- adjustments;
- paid and refund state.

Public receipts use a capability token and do not expose staff authentication.

---

## 14. Payments

### 14.1 Payment Methods

Supported payment methods are:

- `ONLINE`
- `CASH`
- `CARD`
- `UPI_QR`

Manual Cash/Card/UPI entries are staff-confirmed counter payments. They are not represented as successful external gateway confirmations.

### 14.2 Payment States

Payment states include:

- `CREATED`
- `PENDING`
- `SUCCEEDED`
- `FAILED`
- `REFUNDED`

The provider event or authorized counter entry determines payment success. A browser success callback is not treated as authoritative.

### 14.3 Database Storage

`payment` stores:

- bill;
- method;
- amount;
- status;
- currency;
- provider;
- gateway order/payment IDs;
- recorded actor;
- reference;
- idempotency key;
- captured or unallocated state;
- provider received amount;
- timestamps.

The database also provides:

- gateway order uniqueness;
- gateway payment uniqueness;
- manual payment idempotency;
- restaurant/bill composite tenant checks.

`gateway_event` stores provider event processing state and payload evidence.

`dev_gateway_order` supports local/development checkout simulation.

### 14.4 Online Checkout

`OnlinePaymentController`, `OnlinePayments`, `ConfiguredGateway`, and `PaymentGateway` implement provider checkout and webhook processing.

For guest checkout:

1. The guest requests checkout.
2. The backend creates or resolves a provider order.
3. An idempotency key protects replay.
4. The provider returns payment parameters.
5. Provider callbacks are verified.
6. The backend settles or rejects the payment.
7. The bill is recalculated and realtime state is published.

V40 provides `guest_checkout_request` to replay the same checkout after duplicate requests or ambiguous responses.

### 14.5 Split Bills

Bill-share tables are:

- `bill_share`
- `bill_share_item`

Each share stores an allocated share amount and item allocation. `payment.share_id` identifies which share a successful payment settles.

The backend validates shares against the persistent bill and line items rather than trusting browser allocations.

---

## 15. Refunds

### 15.1 Implementation

`RefundController`, `RefundService`, `RefundPanel`, and billing services implement manual and online refunds.

Owner/Manager-only APIs initiate refunds. The refund engine:

- verifies original payment status;
- calculates the remaining refundable amount;
- supports partial and full refund;
- stores a reason;
- records provider and settlement state;
- publishes table changes after settlement.

### 15.2 Database Storage

`payment_refund` stores:

- restaurant;
- payment;
- amount;
- status;
- provider refund ID;
- requested and settled actor;
- reason;
- attempt time;
- settled time.

Refund states include pending, sending, unknown, succeeded and failed.

The original `payment` row is never erased; full refund changes it to `REFUNDED`, and refund history remains separately immutable for reconciliation.

V37 added `settled_at` and `bill.discount_reason`.

### 15.3 Loyalty Effect

Refunds can create loyalty clawbacks and reversal records. The project stores these in:

- `loyalty_refund_effect`
- `loyalty_clawback`
- `loyalty_clawback_recovery`
- `loyalty_redemption_restoration`

This prevents refund effects from being silently implied rather than persisted and reconciled.

---

## 16. Dashboard and Reports

### 16.1 Frontend

`frontend/src/pages/owner/Dashboard.tsx` and `frontend/src/features/phase2/ReportsLive.tsx` display owner reporting.

Dashboard features include:

- today's sales;
- collected amount;
- orders;
- occupied tables;
- average bill;
- sales chart;
- payment mix;
- popular categories;
- current running tables.

### 16.2 Backend

`DashboardController`, `DashboardService`, `ReportController`, and `ReportService` implement backend reporting APIs.

The live report endpoint currently supports four report kinds:

- **Sales:** daily paid-bill counts and saved subtotal, GST, service charge, discount and total for each restaurant-local date.
- **Items:** quantities and menu value for non-cancelled items on paid bills.
- **Waiters:** paid bills attributed to waiters through the table assignment active when the bill was paid, plus average time for assigned requests to be acknowledged.
- **Reconciliation:** payment statuses, amounts, refunds, bill totals, cancelled item counts, write-off reasons and indicators for some payment/bill mismatches.

The endpoint accepts a report kind, date range, page size and offset. The date range is interpreted in the restaurant's configured timezone and is bounded by the backend. CSV is available through the report accept/content-negotiation path. These are operational reports, not a general ledger or statutory tax return.

### 16.3 Financial Metrics

Financial reconciliation distinguishes:

- gross captured payments;
- successful refunds;
- retained collection;
- paid invoice gross;
- running outstanding balance;
- pending or failed payments;
- captured but unallocated funds.

Amounts are integer paise and do not depend on floating-point calculations.

### 16.4 Stored Data Sources

Dashboard and report calculations use:

- `bill`
- `payment`
- `payment_refund`
- `customer_order`
- `order_item`
- `table_session`
- `dining_table`
- `loyalty_*`
- `crm_*`

Some read queries aggregate directly into response DTOs; they do not rewrite historical financial records.

---

## 17. Customer CRM

### 17.1 Frontend

CRM UI is in:

- `frontend/src/features/crm/CustomersPage.tsx`
- `CustomerDetailPage.tsx`
- `CustomerTransactions.tsx`
- CRM components and API adapters

Tabs include overview, directory, segments, loyalty and marketing consent.

### 17.2 Customer Profiles

`customer_profile` stores:

- restaurant;
- linked loyalty account;
- full name;
- email;
- date of birth;
- anniversary date;
- tags;
- notes;
- profile version;
- created/updated timestamps.

Customer profiles are decoupled from loyalty enrollment. A customer profile can exist without a loyalty account.

### 17.3 Directory and Segments

The CRM API provides search, pagination, filters, segment counts and customer summary records. A summary includes:

- visit count;
- first/last visit;
- total spend;
- average bill;
- loyalty balance;
- repeat status;
- segments;
- marketing consents.

### 17.4 Customer 360 and Timeline

The customer detail view combines:

- profile;
- loyalty transaction history;
- bill and order history;
- attribution history;
- consent history;
- visit-level transactions.

The timeline is backed by CRM timeline and transaction controllers. It includes persisted bill, loyalty, consent, order and attribution events where applicable.

### 17.5 Visit Attribution

CRM.2 introduced explicit session attribution:

- `crm_identity_proof`
- `crm_session_attribution`
- `crm_attribution_event`

`crm_identity_proof` proves that a customer OTP was verified for a particular restaurant, customer and session. `crm_session_attribution` stores the currently resolved primary customer. `crm_attribution_event` stores immutable corrections and attribution history.

The proof is context-bound, expires and is consumed once. A QR session or phone number alone is not sufficient attribution evidence.

### 17.6 Immutable Attribution Rules

The platform:

- rejects stale profile/version conflicts;
- requires fresh proof for changes;
- requires Owner approval for finalized-visit corrections;
- requires a reason for finalized corrections;
- preserves previous customer history;
- does not mutate bill, payment or loyalty records during customer attribution changes;
- keeps attribution event history insert-only.

### 17.7 Reporting Views

V39 introduces reporting views:

- `crm_resolved_session_customer`
- `crm_visit_financials`

The first view resolves explicit CRM OTP attribution first and unambiguous legacy loyalty attribution second.

The second view calculates visit-level:

- order count;
- bill;
- bill value;
- gross capture;
- refunds;
- retained collection;
- outstanding amount;
- table and session status.

The report view uses one row per resolved session and does not rewrite source transactions.

### 17.8 Marketing Consent

Consent channels include:

- SMS
- EMAIL
- WHATSAPP
- PUSH

Consent state is stored in `customer_marketing_consent`. Immutable evidence is stored in `customer_consent_event`.

Staff-captured consent requires evidence and actor information. Customer-initiated consent is bound to verified session/device evidence and the exact customer.

Consent events cannot be updated or deleted by the application runtime role.

---

## 18. Loyalty

### 18.1 Frontend

CRM loyalty functions are under:

- `frontend/src/features/crm/components/LoyaltyTab.tsx`
- `CustomerDetailPage.tsx`
- the loyalty API adapter

### 18.2 Loyalty Configuration

`loyalty_policy` stores:

- enabled status;
- spend threshold;
- points earned;
- points required for redemption;
- redemption value;
- expiry mode;
- expiry days.

### 18.3 Loyalty Accounts

`loyalty_account` stores a normalized phone key, concurrency revision and created time. The same normalized phone identifies one loyalty account within a restaurant.

The account table does not calculate or store a mutable points balance. Balance is derived from immutable ledger rows or the `loyalty_account_balance` view.

### 18.4 Loyalty Ledger

`loyalty_transaction` stores:

- account;
- transaction type;
- points delta;
- idempotency key;
- reason;
- order or bill reference;
- actor;
- timestamp;
- source expiry/clawback reference where applicable.

Ledger values include:

- `EARN`
- `REDEMPTION`
- `ADJUSTMENT`
- `REVERSAL`

Database triggers increment ledger revision and prevent negative balances. Ledger update and delete operations are forbidden.

### 18.5 Loyalty Bill and Refund Effects

Bill earning is stored in `loyalty_bill_earning`. Bill redemption is stored in `loyalty_bill_redemption`.

Refund effects use:

- `loyalty_refund_effect`
- `loyalty_clawback`
- `loyalty_clawback_recovery`
- `loyalty_redemption_restoration`

Expiry and source transaction consumption are tracked through:

- `loyalty_point_consumption`
- `loyalty_unspent_credit`
- `loyalty_outstanding_clawback`

### 18.6 Loyalty Device and OTP Identity

V23 introduces:

- `loyalty_device_identity`
- `session_loyalty_nomination`

Loyalty OTP challenges and identity bindings are handled in dedicated loyalty identity services. OTP values are transient, hashed/bounded and context-specific.

---

## 19. Push Notifications

### 19.1 Implementation

`PushController`, `PushDelivery`, `PushOptIn`, and `push_subscription` implement staff/push alerts.

Staff browsers can register the public push key and subscribe. The current delivery implementation sends a waiter notification when a service request is waiting. This is not a general notification campaign service and does not send every order, billing or reservation event as a push.

### 19.2 Database

`push_subscription` stores:

- restaurant;
- staff user;
- endpoint;
- cryptographic p256dh/auth values;
- created time.

Subscription removal is explicit. Push delivery failures do not rewrite operational records.

---

## 20. Realtime Architecture

### 20.1 STOMP and WebSockets

The backend exposes native WebSocket/STOMP at `/ws`. It does not use SockJS.

The frontend `LiveProvider` maintains a shared connection. Topics include:

- `/topic/restaurant.{restaurantId}.tables`
- `/topic/restaurant.{restaurantId}.orders`
- `/topic/restaurant.{restaurantId}.menu`
- `/topic/restaurant.{restaurantId}.reservations`
- `/topic/restaurant.{restaurantId}.alerts`
- `/topic/restaurant.{restaurantId}.admin`
- `/topic/session.{sessionId}`
- `/topic/waiter.{waiterId}`

### 20.2 Authorization

`SocketAuth` validates tenant, role, session, waiter assignment and guest session credential before subscriptions.

Restricted staff topics are unavailable to Kitchen or unauthorized roles.

### 20.3 Event Propagation

`DomainEvent` records domain changes. `EventBridge` listens after database transaction commit and:

1. publishes event JSON over Redis;
2. redistributes event content to API instances;
3. routes minimal IDs to authorized STOMP topics.

Browsers receive refresh triggers, not authoritative financial or customer content. They refetch data through protected REST endpoints.

### 20.4 Reconnect and Missed Updates

The frontend reconnects and resynchronizes. Polling and visibility heartbeat paths also refresh state where appropriate.

---

## 21. Background Jobs and Scheduled Work

The backend uses ShedLock and scheduled services for:

- loyalty expiry;
- loyalty reconciliation;
- reservation hold expiry;
- browsing session expiry;
- invoice archive processing;
- request escalation;
- tenant onboarding;
- gateway recovery;
- refund reconciliation;

Scheduled operations use PostgreSQL/Redis coordination so only one application instance performs a job in a cluster.

---

## 22. Object Storage

### 22.1 RustFS/S3

RustFS provides S3-compatible storage.

The project stores:

- staff registration documents;
- menu images;
- private receipt/document artifacts;
- potentially related operational files.

### 22.2 Storage Keys

Database records retain object-storage keys rather than binary file content. Public/private access is controlled by backend endpoints and private artifact policies.

`StorageService`, `PrivateArtifacts`, and receipt services enforce access or delivery behavior.

---

## 23. Audit and Financial Integrity

### 23.1 Audit Log

`audit_log` records:

- restaurant;
- actor;
- action;
- entity type;
- entity ID;
- JSON details;
- IP;
- timestamp.

Sensitive financial records and staff actions are appended rather than silently modified.

### 23.2 Immutability

Database triggers protect:

- invoice archives;
- revision entries;
- loyalty transaction ledger;
- consent event history;
- CRM attribution history.

Runtime database privileges permit insert but often deny update, delete or truncate for these tables.

### 23.3 Money Integrity

The platform:

- stores money in paise;
- uses integer and exact arithmetic;
- validates financial states and business limits;
- uses bill/session row locks;
- checks idempotency keys;
- verifies provider events;
- separates gross capture, refunds and retained collection;
- preserves snapshots for historical orders and invoices.

---

## 24. Security Model

### 24.1 API Security

Security filter chains distinguish:

- partner API keys;
- guest session credentials;
- staff JWT bearer authentication;
- public receipt endpoints;
- webhooks;
- unauthenticated public QR entry;
- actuator health.

Staff admin routes are restricted to Owner/Manager as required. Role checks are present in frontend navigation but are re-enforced on the backend.

### 24.2 Least Privilege

The runtime database role `resto_runtime`:

- grants required business table access;
- denies dangerous audit and immutable-history mutation;
- has no DDL/deletion rights for protected objects.

Migrations add tenant composite foreign keys and SQL constraints that remain effective even if application code changes.

### 24.3 Guest Request Protection

Guest endpoints use:

- session credential checks;
- Redis rate limits;
- cart and order limits;
- join-code protection;
- 8-64 character idempotency keys;
- exact server quotation;
- session replacement clearing;
- origin and replay protection.

### 24.4 Webhook Security

External provider webhooks verify signatures before applying state changes. Browser success callbacks cannot create a successful payment record.

---

## 25. Database Migration Inventory

The current schema has migrations V1-V40.

| Migration | Main implementation |
|---|---|
| V1 | Schema marker |
| V2 | Core restaurant, staff, table, session, menu, order, bill and payment schema |
| V3 | Staff MFA fields |
| V4 | Runtime metadata restrictions |
| V5 | Staff invitation and registration proof |
| V6 | Menu cache version |
| V7 | Order and item snapshots and session cart version |
| V8 | Service request details |
| V9 | Invoice archive/counter and manual payment idempotency |
| V10 | Bill revisions and immutable financial history |
| V11 | Staff shifts |
| V12 | Payment gateway and refund infrastructure |
| V13 | Bill shares |
| V14 | Web Push subscriptions |
| V15 | Captured-unallocated payment support |
| V16 | Payer lock privilege |
| V17 | Managed waiter duty |
| V18 | Partner keys and reservation holds |
| V19 | Reservation deposit policy |
| V20 | Reservation deposit checkout |
| V21 | Reservation lifecycle and deposit event tables |
| V22 | Loyalty foundation |
| V23 | Loyalty identity and session nomination |
| V24 | Loyalty bill earning |
| V25 | Loyalty bill redemption |
| V26 | Loyalty account locking |
| V27 | Loyalty refund effects |
| V28 | Loyalty point consumption |
| V29 | Tenant onboarding |
| V30 | Menu localization |
| V31 | Loyalty recovery privileges |
| V32 | Runtime deletion and DDL restrictions |
| V33 | CRM customer profiles and consent foundation |
| V34 | Decoupled CRM identity and evidence fields |
| V35 | Staff floor/reservation management enhancements |
| V36 | Kitchen role and item timestamps |
| V37 | Bill discount reason and refund settlement timestamp |
| V38 | CRM proof and session attribution |
| V39 | CRM reporting views |
| V40 | Guest order payload snapshots and checkout replay |

---

## 26. Major Database Tables

### Tenant and Staff

- `restaurant`
- `app_user`
- `staff_registration`
- `password_token`
- `refresh_token`
- `staff_shift`
- `registration_proof`
- `tenant_onboarding`

### Tables and Sessions

- `dining_table`
- `waiter_assignment`
- `table_session`

### Menu

- `menu_category`
- `menu_item`
- `menu_locale`
- `menu_locale_policy`
- `menu_category_translation`
- `menu_item_translation`

### Orders and Service

- `customer_order`
- `order_item`
- `service_request`

### Billing

- `bill`
- `payment`
- `payment_refund`
- `bill_share`
- `bill_share_item`
- `invoice_counter`
- `invoice_archive`
- `bill_revision`
- `revision_entry`

### Reservations

- `partner_key`
- `reservation`
- `reservation_deposit_payment`
- `gateway_capture`
- `reservation_deposit_event`
- `reservation_deposit_refund`
- `reservation_refund_request`
- `reservation_deposit_application`

### Loyalty

- `loyalty_policy`
- `loyalty_account`
- `loyalty_transaction`
- `loyalty_device_identity`
- `session_loyalty_nomination`
- `loyalty_bill_earning`
- `loyalty_bill_redemption`
- `loyalty_refund_effect`
- `loyalty_clawback`
- `loyalty_clawback_recovery`
- `loyalty_redemption_restoration`
- `loyalty_point_consumption`

### CRM

- `customer_profile`
- `customer_marketing_consent`
- `customer_consent_event`
- `crm_identity_proof`
- `crm_session_attribution`
- `crm_attribution_event`

CRM views:

- `loyalty_account_balance`
- `loyalty_unspent_credit`
- `loyalty_outstanding_clawback`
- `crm_resolved_session_customer`
- `crm_visit_financials`

### Realtime, Push and Other Infrastructure

- `push_subscription`
- `gateway_event`
- `dev_gateway_order`
- `audit_log`
- `schema_marker`
- `guest_checkout_request`

---

## 27. Main Feature-to-Implementation Traceability

| Client feature | Frontend | Backend | Primary storage |
|---|---|---|---|
| Staff login and roles | `Login.tsx`, auth client | `AuthController`, `StaffJwt`, `AuthService` | `app_user`, `refresh_token`, `password_token` |
| Restaurant overview | Owner Dashboard | Dashboard and report services | `bill`, `payment`, `payment_refund`, `order`, `table_session` |
| Floor and tables | Floor page/TableBlueprint | `TableController`, `TableService` | `dining_table`, `waiter_assignment`, `table_session` |
| Reservations | Reservations page | Staff/partner reservation services | `reservation`, `table_session`, reservation deposit tables |
| Menu | Owner Menu page | `MenuController`, `MenuService` | `menu_category`, `menu_item`, localization tables |
| Guest menu | QR Menu page | Session menu endpoints | `menu_category`, `menu_item`, localization tables |
| Redis cart | QR cart store | `CartService`, `OrderController` | Redis cart, session in PostgreSQL |
| Staff/guest orders | Waiter or QR order UI | `OrderService`, `PricingService` | `customer_order`, `order_item` |
| Kitchen KDS | `KitchenLive.tsx` | `KitchenController`, `KitchenService` | `order_item`, `customer_order` |
| Waiter mobile app | Waiter pages | Waiter/table/service/shift APIs | `waiter_assignment`, `staff_shift`, `service_request` |
| Bill | Billing/cashier UI | `BillingController`, `BillingService` | `bill`, `invoice_*`, `bill_revision` |
| Payments | Counter payment UI | `OnlinePayments`, `BillingService` | `payment`, `gateway_event`, `guest_checkout_request` |
| Refund | Refund panel | `RefundService`, `RefundController` | `payment_refund`, loyalty refund tables |
| Bill split | Split panel | `SplitService` | `bill_share`, `bill_share_item`, `payment` |
| Guest receipt | QR/LiveReceipt | receipt/public receipt controllers | `invoice_archive`, `bill` |
| CRM directory | Customers and customer detail | CRM controllers/services | `customer_profile` |
| CRM timeline | Customer transactions | CRM transaction controllers | Views, bills, orders, loyalty and consent history |
| Session attribution | Customer transactions UI | CRM verification/attribution services | proof, session attribution and event tables |
| Consent | CRM consent UI | CRM consent controllers | consent/current and immutable consent event tables |
| Loyalty | CRM loyalty | `LoyaltyAccounts`, ledger/redemption | loyalty policy/account/transaction tables |
| Push alerts | Push opt-in | `PushController`, `PushDelivery` | `push_subscription` |
| Realtime | Live provider | `EventBridge`, `SocketAuth` | Redis pub/sub, topic routing, PostgreSQL source state |
| Audit | Backend audited actions | `AuditService` | `audit_log` |
| Reports | Owner Reports | report/dashboard services | aggregated operational tables |

---

## 28. API Contract Strategy

The backend exports SpringDoc contracts to `backend/api/openapi.json`. Frontend API types are generated in `frontend/src/api/schema.d.ts`.

For a backend contract change:

1. restart or run the authenticated application;
2. export SpringDoc JSON;
3. regenerate frontend types;
4. run frontend tests/build;
5. run backend focused and full verification.

The OpenAPI contract is an integration boundary, not the source of truth for database behavior or authorization. SQL constraints and backend services remain authoritative.

---

## 29. Testing and Verification

Backend testing uses:

- JUnit 5;
- Maven Surefire;
- Maven Failsafe;
- Testcontainers;
- PostgreSQL 16;
- Redis 7.

Integration coverage includes:

- tenant isolation;
- role authorization;
- payment and refund reconciliation;
- loyalty ledger invariants;
- reservation overlap and concurrency;
- kitchen transitions;
- waiter table scoping;
- CRM attribution;
- consent evidence;
- guest session security;
- order idempotency;
- checkout replay;
- realtime/guest socket rejection;
- runtime database privileges.

Frontend testing uses Vitest and component/contract tests. Browser acceptance is performed on real desktop/tablet/mobile viewports against disposable databases and backend instances.

---

## 30. Known Implementation Boundaries

The current project should not be sold or documented as containing the following complete modules unless separately added:

- external live payment-provider operations beyond sandbox/development configuration;
- production SMS provider readiness;
- inventory and purchase management;
- full accounting/GL integration;
- third-party delivery aggregation;
- supplier management;
- payroll and attendance;
- complete offline point-of-sale;
- staff or customer native mobile applications;
- complete menu variants/modifiers/add-ons;
- accounting tax filing;
- inventory deduction;
- full multi-outlet franchise management;
- live campaign automation;
- hardware printer and card-terminal integration.

The settings module is also deferred in live owner navigation. Table games exist as demo/local experiences and are not fully persisted backend multiplayer features.

---

## 31. End-to-End Data Flow Examples

### 31.1 Guest Places an Order

1. Guest scans QR.
2. `/api/public/t/{token}` finds the table and existing or new session.
3. Guest enters the join code for occupied sessions.
4. Guest fetches `/api/session/menu`.
5. Cart updates are written to Redis.
6. Guest submits quote lines.
7. `PricingService` rereads PostgreSQL menu prices.
8. Guest reviews server quote.
9. Guest places order with an idempotency key.
10. `OrderService` starts a transaction.
11. The order and item snapshots are inserted.
12. Redis cart is finalized or cleared.
13. `OrderPlaced` is published after commit.
14. Kitchen and guest receive minimal realtime refresh IDs.
15. Kitchen and guest refetch protected REST data.

### 31.2 Waiter Serves an Order

1. Waiter selects assigned table.
2. Waiter requests menu and server quote.
3. Waiter submits order.
4. Backend validates table assignment and prices.
5. Kitchen receives realtime order event.
6. Kitchen accepts/prepares/marks ready.
7. Waiter receives ready event.
8. Waiter marks item served.
9. Bill status remains independent until requested.

### 31.3 Guest Pays a Bill

1. Waiter or guest requests the bill.
2. Bill enters `PAYMENT_REQUESTED`.
3. Billing recalculates taxes and adjustments.
4. Cashier records manual payment or online checkout begins.
5. Payment and idempotency records are written.
6. Provider or staff records a successful state.
7. Bill becomes `PAID` only when allocations cover the total.
8. Invoice is allocated.
9. Immutable receipt archive is created.
10. Session becomes `NEEDS_CLEANING`.
11. Public receipt token is available.
12. Realtime table and session topics are published.

### 31.4 CRM Attributed Visit

1. Staff or guest has a verified phone/customer relationship.
2. Staff chooses a session for customer attribution.
3. Customer explicitly verifies independent OTP.
4. Backend verifies proof context and expiry.
5. Proof is consumed.
6. Session attribution row is written.
7. Immutable attribution event is inserted.
8. Customer profile reads resolve the session.
9. CRM visit view calculates distinct session and bill data.
10. Unified timeline combines bill, order, loyalty, consent and attribution events.

---

## 32. Production and Deployment Requirements

Before production release, operators must provision:

- PostgreSQL 16;
- Redis 7;
- RustFS or an S3-compatible object store;
- HTTPS and trusted public origin;
- secure JWT and encryption keys;
- runtime database credentials and least-privilege role;
- SMTP or SMS provider credentials where required;
- payment gateway credentials;
- webhook secret and verified callback URL;
- secure backup and restore process;
- migration release process;
- monitoring and log retention;
- document retention policy;
- GST and financial policy review;
- privacy and marketing-consent policy.

The checked-in project includes Docker Compose for local infrastructure and migration scripts, but production deployment and financial/payment approval remain operational decisions.

---

## 33. Technical Summary

RestaurantOS is implemented as a multi-tenant dine-in restaurant operations platform with:

- PostgreSQL as authoritative source of truth;
- server-derived tenant and role authorization;
- Redis for transient cart, limit and event infrastructure;
- STOMP for realtime refresh;
- exact paise-based financial calculations;
- immutable financial, loyalty, consent and attribution history;
- QR guest sessions separate from CRM profiles;
- role-specific Owner, Manager, Cashier, Kitchen and Waiter experiences;
- bill, payment, refund and receipt workflows;
- reservation and table concurrency protection;
- integrated menu, order, kitchen and waiter pipelines;
- customer CRM and loyalty data.

---

# Part II — Feature-by-Feature Explanation

## 34. How to Read This Part

Each feature below is explained in two voices at the same time:

- **In everyday terms:** what a restaurant owner, employee or guest experiences.
- **Behind the scenes:** which application parts exchange information and which records are written.

When this document says a record is **stored**, it means the backend writes it to PostgreSQL, Redis, or object storage as described. When it says the screen **shows** or **calculates**, this may be a temporary display assembled from saved records; it does not necessarily mean a separate table exists for that screen.

### 34.1 The Three Places Information Can Live

1. **PostgreSQL — the permanent business record.** Tables, reservations, staff, menu, placed orders, bills, payments, refunds, CRM profiles, consent evidence and loyalty transactions live here. This is the source the system trusts when deciding what actually happened.
2. **Redis — short-lived working information.** Guest cart contents, rate-limit counters and realtime event messages can live here. A cart is a work-in-progress, not a paid order. It is not treated as an invoice or payment record.
3. **Object storage — files rather than rows of text.** Staff documents and image or document files are stored as objects. PostgreSQL keeps a key or reference telling the application where the file is held.

The browser is where a person interacts with the system. It may keep temporary screen state in memory, but it does not decide the official price, payment result, restaurant identity, or a customer's verified identity.

### 34.2 Important Words in Simple English

| Term | Plain-language meaning |
|---|---|
| Frontend | The screens people use in a web browser. |
| Backend | The server that applies the business rules and returns approved information. |
| Database | The organised store of permanent restaurant records. |
| Tenant | One restaurant's protected account and data. |
| API | A defined request from a screen to the server, such as “show these reservations.” |
| Session | One visit at one table, from arrival or QR entry through closing. It is not automatically a customer profile. |
| Snapshot | A saved copy of important details as they were at the time, such as a dish name and price on an old order. |
| Idempotency key | A request reference that lets the server recognise a retry and avoid creating the same order or payment twice. |
| Realtime event | A small “something changed” signal. The screen then reloads the actual record from the server. |
| Immutable history | A record that is added to the history and is not edited away later. Corrections are recorded as new events. |
| Paise | One hundredth of a rupee. ₹1.00 is stored as 100 paise. |
| Basis points | A precise way of storing percentages. 100 basis points equals 1%. |
| Role-based access | Each job role can see and do only the things assigned to that role. |

---

## 35. Whole-System Walkthrough: One Table Visit

This example shows how the modules fit together during an ordinary dine-in visit.

### 35.1 Before the Guest Arrives

The owner configures the restaurant, creates a table, adds it to a section such as “Patio,” sets its seating capacity, assigns a waiter and prints the table's QR code.

The table row is stored in `dining_table`. The waiter assignment is stored separately in `waiter_assignment`. A QR token is associated with that table. Separating the assignment from the table lets the restaurant keep a history of when assignments begin and end.

### 35.2 Guest Entry

The guest scans the QR code. The browser asks the backend to identify the table. The backend checks the token and creates or reuses the appropriate table session. For an already occupied table, the guest may need the table's join code.

The session is a row in `table_session`. It records the table, its state, when the visit began, recent activity and the number of people if known. The backend enforces one open session per table. This stops two separate guest sessions from accidentally claiming the same table.

### 35.3 Choosing and Ordering Food

The guest sees menu data from the backend. The items currently chosen remain in the temporary cart. When the guest asks for a price estimate, the backend re-reads current menu prices and tax rules. The browser cannot make an old price authoritative.

After guest confirmation, the backend saves an order and saved item details in `customer_order` and `order_item`. These rows are related to the current session. Each item carries a snapshot of its name, price and tax, so a later menu price change does not rewrite the old order.

### 35.4 Kitchen and Waiter Work

The backend sends a small update signal. The kitchen screen fetches the order and advances each item through the permitted preparation steps. Preparation times are saved. The waiter sees the ready status and marks the item served.

The kitchen and waiter are looking at the same saved order, but their permissions and the fields they can see differ. The kitchen does not receive bill totals or CRM financial history.

### 35.5 Guest Help

If the guest calls the waiter or requests a bill, the backend creates a `service_request` row associated with the same table session. The waiter sees it in the request queue. Acknowledging and resolving the request changes its status and timestamps.

### 35.6 Paying and Closing

The bill is calculated using the saved order items and restaurant billing settings. The cashier records payment or starts an online checkout. The server verifies payment status and only marks a bill paid once successful payment allocations cover the amount due.

The invoice and receipt snapshot are archived. The session moves to its cleaning state and is then closed according to the restaurant workflow. The guest can retrieve the receipt using its public receipt capability.

### 35.7 Optional Customer Identity

If the restaurant wants to associate the visit with a known CRM customer, a separate verified attribution flow is used. Scanning the table QR, using the table, or being present in a session does not itself tell the system who the customer is.

---

## 36. Feature Explanation: Staff Login and Permissions

### What a person sees

Each team member signs in using their account. The application opens the workspace for their role: an owner sees management screens, a cashier sees billing, a waiter sees their assigned tables, and kitchen staff see the kitchen queue.

### What happens on the server

The login screen sends credentials to the authentication API. The server checks the account, password, status and role. It issues a short-lived access token and a refresh mechanism. The browser keeps the access token in memory; the refresh token is held in an HttpOnly cookie that normal page scripts cannot read.

The server checks permission again on every protected request. Hiding a button in the browser is not the security control: the API rejects a request from a role that is not allowed to perform it.

### What is stored and how records connect

- `app_user.restaurant_id` links a staff person to one restaurant.
- `app_user.role` defines their role.
- `app_user.status` holds invitation, pending, active, suspended or rejected state.
- `refresh_token` stores a hash and lifecycle information for refresh credentials.
- `password_token` stores hashed invitation or password-reset tokens.
- `staff_registration` stores the status and reviewer of a submitted staff application.

The foreign keys include restaurant ownership so a staff record cannot accidentally be attached to a different tenant.

### Example

When a cashier calls an owner-only refund endpoint, the server checks the signed-in role and denies the request even if the cashier manually types the endpoint. The restriction exists in both the security configuration and the business service.

---

## 37. Feature Explanation: Staff Invitations and Onboarding

### What a person sees

An authorised manager invites an employee. The employee verifies their phone, submits requested information and any registration document, then waits for approval if the restaurant's process requires it. Once approved, they set a password and sign in.

### What happens behind the scenes

The backend creates the invited staff identity and sends a time-limited invitation or OTP using the configured delivery provider. The OTP and invitation token have limits and expiry. Registration documents are validated and uploaded to private object storage. The database stores document references and workflow state, not the uploaded file contents.

Owner/Manager permissions restrict who can invite elevated roles. Suspending staff revokes the ability to keep using existing tokens.

### Records

- `app_user` holds the account and assigned role.
- `staff_registration` holds application status, document key, reviewer and reason.
- `registration_proof` holds relevant registration verification state.
- `password_token` holds invitation/reset token hashes and expiration.
- `audit_log` records important administrative actions.
- Object storage holds the actual registration document.

### Operational boundary

OTP delivery depends on the SMS provider configuration. Development/private delivery used for testing is not proof that production SMS credentials are configured.

---

## 38. Feature Explanation: Restaurant Setup and Business Rules

### What a person sees

The restaurant has its own identity, timezone, tax settings and operating preferences. Dates and reports are interpreted in that restaurant's timezone, and menu and reservation rules use the restaurant's configured values.

### What happens behind the scenes

The backend resolves a restaurant from the authenticated user or guest session. It then reads the relevant settings from the `restaurant` row or the related policy table. Business rules are not taken from editable browser values when the server must enforce them.

### Stored information

The `restaurant` row is the tenant root. Staff, tables, sessions, menus, bills and CRM records point back to its ID. Related policy tables include `loyalty_policy`; reservation policy fields are also added to `restaurant` by migrations.

### What this does not imply

This does not mean every business setting has an active live editing screen. In particular, owner Settings are deferred/limited in live navigation. Database fields or backend policies do not automatically mean a fully operational configuration page exists.

---

## 39. Feature Explanation: Floor Map and Table Management

### What a person sees

The owner can organise tables by section, see whether a table is available, occupied, waiting for payment or needing cleaning, and manage its capacity and assigned waiter. A table can be marked unavailable for service. The owner can download or rotate its QR code.

The waiter sees only their own active assignments. This avoids revealing another waiter's table list or customer activity.

### What happens behind the scenes

The browser requests table summaries. The backend combines the physical table record with the current session, open orders, bill state, reservation data and assignment. Display status is therefore derived from related operational data; it is not simply a manually typed status string.

Owner/Manager table changes go through `TableController` and `TableService`. The service checks that the table belongs to the current restaurant and rejects unsafe actions, such as reducing table capacity below a recorded party size or taking a busy table out of service.

### Database relationships

```text
restaurant
  └── dining_table
       ├── waiter_assignment ── app_user (waiter)
       ├── table_session
       │    ├── customer_order ── order_item
       │    ├── bill ── payment
       │    └── service_request
       └── reservation
```

`dining_table` represents the physical table. `table_session` represents a visit at that table. These are deliberately separate: the same physical table has many sessions over time, but only one open session at once.

### Saved values and safeguards

- table number, section, capacity and QR token: `dining_table`;
- waiter assignment and assignment period: `waiter_assignment`;
- guest count, occupancy and visit lifecycle: `table_session`;
- reservation timing: `reservation`.

The database rejects duplicate table numbers within one restaurant and duplicate open sessions on one table. Sections are stored as a table field; the project does not create a separate section entity.

### QR code behaviour

The QR image contains an entry token, not a guest's identity. Rotating the token invalidates the old route. The backend generates the image and returns it as PNG.

---

## 40. Feature Explanation: Reservations and Deposits

### What a person sees

The reservation workspace helps staff view bookings for today, tomorrow, the next week or a selected date. They can search, filter, create or edit a booking, check what tables fit the party, confirm the reservation, seat guests, mark a visit complete, cancel it or record a no-show.

The repository also contains a public-facing “Book a table” screen, but it is explicitly marked as coming soon and its booking button is disabled. The operational staff reservation workspace and backend APIs are implemented; the public self-service booking flow is not ready to promise.

### What happens behind the scenes

When a staff member requests available tables, the server checks the proposed start/end time, party size, table capacity, service status and other active reservations. The browser's availability list is advisory until the server accepts the booking.

When a reservation is saved, PostgreSQL enforces an additional no-overlap rule. This is important because two staff members could try to book the same table at the same moment. The database is the final guard, not just the screen.

### Stored data and connections

`reservation` stores who is coming, when, the table, party size, booking source, status, deposit, notes and lifecycle details. `reservation.table_id` points to `dining_table`; `reservation.restaurant_id` scopes the booking to the tenant. When guests are seated, the linked session can refer back to the reservation.

The active overlap constraint applies to held, confirmed and arrived reservations. Cancelled, completed, expired or no-show bookings remain as history but do not reserve the table in the same way.

### Deposit records

Reservation deposits use their own payment and event records. Deposit collections and deposit refunds are not assumed to be ordinary meal payments. This makes it possible to review whether a deposit was paid, settled, applied, refunded or needs review.

### External bookings

The backend includes partner reservation support using partner keys and API endpoints. This is an integration surface for approved partner systems; it should not be described as a public booking website unless that separate customer-facing booking journey is deployed and configured.

---

## 41. Feature Explanation: Menu and Translations

### What a person sees

The owner maintains categories and dishes. Guests and waiters browse the current menu, search for items and see relevant dietary, spice, allergen and preparation information.

### What happens behind the scenes

The owner UI submits menu changes to administrative menu endpoints. The server checks the user's role and tenant, validates the requested values and writes changes to PostgreSQL. Guest and staff menu requests use read endpoints. The menu version helps clients and caches notice that menu data has changed.

### Database structure

- One `restaurant` has many `menu_category` rows.
- One category has many `menu_item` rows.
- Each item has a saved price, tax rate, availability and descriptive fields.
- Image files are referenced by an `image_key`; the image itself is in object storage.
- Translation rows connect to a category or item and a locale.

The composite restaurant/category relationship prevents an item belonging to a category from another restaurant.

### Pricing and snapshots

When a dish's menu price changes, new quotes use the new price. Existing order items continue to display the name and price snapshots captured when ordered. Historical invoices are not re-priced from today's menu.

### Limits

Menu items have descriptive dietary fields and notes, but structured option groups such as multiple sizes, selectable add-ons or modifier pricing are not fully represented by a modifier schema. Do not promise those as built-in menu configuration.

---

## 42. Feature Explanation: Guest QR Session

### What a guest sees

The guest points a phone camera at a table QR code and opens a browser-based menu. No native app installation is required. If the table is already occupied, a short join code can be required so a new guest joins the right table visit.

### What happens behind the scenes

The QR token is resolved by a public scan endpoint. The backend decides whether to create a browsing session, resume an allowed session or require joining. It issues a separate guest-session credential, which is sent with session APIs as an `X-Session-Token`.

The guest credential is distinct from staff login. The frontend keeps it in memory and clears guest-specific cart and query data when the session changes or expires.

### Database structure

`table_session` connects the visit to its restaurant and physical table. It records status, source, party size, timestamps, version and optional reservation link. It does not contain a full customer profile.

The actual credential is validated by the guest authentication path. It is not a permanent CRM identifier and cannot be used to claim that the person at the table is a known customer.

### Expiry and release

Browsing sessions can expire after inactivity. An occupied session with orders or an outstanding bill is not treated like an idle menu visit. Staff release/close actions check bill and write-off rules. A paid table may first move to `NEEDS_CLEANING`; it is not instantly considered a newly seated table while cleaning is pending.

---

## 43. Feature Explanation: Guest Cart, Quote and Order Placement

### What a guest sees

The guest can add dishes, change quantities, remove items, add one preparation note per dish, review a quote and confirm the order. If a dish's price or tax changed while the cart was open, the guest receives a clear price-change response and can review a fresh quote.

### Why the cart and order are different

The cart is temporary. It means “the guest is considering these items.” An order is a saved restaurant request that the kitchen and waiter must act on. This distinction prevents a half-finished cart from appearing as a kitchen order.

### Behind-the-scenes sequence

1. The browser sends cart changes with guest-session credentials.
2. `CartService` stores temporary cart content in Redis and updates a cart version.
3. The guest asks for a quote.
4. `PricingService` reads current PostgreSQL menu and restaurant settings.
5. The backend rejects missing, inactive or unavailable items and detects stale price expectations.
6. On confirmation, the browser sends the complete order request and idempotency key.
7. `OrderService` validates again, creates order/item rows and records a request snapshot.
8. The backend returns the saved order. A realtime signal prompts kitchen/guest screens to reload.

### Where order information lives

`customer_order` represents one order batch within a visit. `order_item` represents each ordered dish. The order item stores the dish's saved name, unit price, tax rate and tax-inclusion state. `notes` stores the guest's preparation note. Kitchen timestamps are added to the same item record.

V40 added `request_payload` for new order requests, so retry handling can compare the request that was actually submitted. Older orders were not backfilled with invented request bodies.

### How duplicate submissions are prevented

Each order request includes an idempotency key. If a connection drops after the server saves an order but before the browser receives the response, the browser can safely retry the same request. The server recognises it and returns the existing result rather than creating a second kitchen ticket.

### Availability boundary

The implementation protects the already implemented dine-in and table-session order flow. It is not a full online takeaway/delivery storefront with courier, delivery zones or third-party aggregator workflows.

---

## 44. Feature Explanation: Kitchen Display and Preparation Timing

### What kitchen staff see

The kitchen gets an order queue with table/ticket, dishes, quantities, preparation notes, dietary/allergy notes and progress. It does not display menu prices, bill totals, customer spending history or CRM profile data.

### What kitchen staff do

Staff move items through a controlled sequence: newly placed, accepted, preparing, ready and then served by the waiter. The system can show queue counts, elapsed waits, and average preparation time when timestamps exist.

### How state is enforced

The browser presents only the available next action, but the backend checks the same legal transition. The service locks relevant session/item records while changing status. Invalid jumps are rejected. Kitchen staff cannot perform waiter-only serving actions. Cancellation requires a reason and is restricted by item state.

### Database records

The main work records remain `customer_order` and `order_item`. V36 adds `accepted_at`, `preparing_at`, `ready_at` and `served_at` to the item. These time values allow real preparation metrics. Older rows retain null timestamps; the system does not fabricate timings for past orders.

### Data minimisation

The KDS endpoint returns a dedicated kitchen DTO rather than the full financial order model. This is a practical privacy and role boundary: the kitchen needs to know what to prepare, not what the guest paid or what other purchases they made.

---

## 45. Feature Explanation: Waiter Mobile Workspace

### What a waiter sees

The waiter opens a mobile-friendly home screen with their assigned tables, requests needing attention, shift state and orders ready to serve. On a table screen they can browse the menu, build an unsent draft, add a note, review a quote and submit the order.

### How table scoping works

The backend uses active rows in `waiter_assignment` to determine which tables a waiter can see and act on. The frontend does not choose the permission boundary. Attempts to access an unassigned table are rejected by the backend.

### How the order travels

Waiter orders use the same `PricingService` and `OrderService` as guest QR orders. This prevents a second, inconsistent pricing engine. The order is saved in `customer_order`/`order_item`, appears in the kitchen queue, and updates the waiter when the kitchen marks it ready.

### What a waiter cannot do

Waiters can request a bill, but cannot record a payment or issue a refund. They cannot perform kitchen-only preparation transitions. These restrictions are enforced on the API, not only by removing UI buttons.

### Shifts and profile

Shift start/end timestamps are stored in `staff_shift`. Staff contact details come from the authenticated staff record. Push-notification subscriptions, if enabled, are stored separately and can be removed.

---

## 46. Feature Explanation: Calls, Requests and Bill Preparation

### What the guest sees

The guest can call a waiter or request bill preparation from the table experience. The request has a visible waiting/sent state and can be checked again after a refresh.

### What staff see

Waiters and the authorized operations screens see open requests, can acknowledge that they are handling them and mark them resolved. Request queues can show which table requires attention.

### Database record

`service_request` links the request to a `table_session`, and through the session to its physical table and restaurant. It records type, status, optional message, assignment and acknowledgement/resolution timestamps.

A partial unique index prevents repeated creation of the same active request type for one visit. For example, a second open “call waiter” request does not need to create unlimited identical rows.

### Status and realtime

The stored request status is authoritative. When it changes, the server publishes a small event. The waiter browser refetches the request to obtain the real current status rather than trusting a message body as the official record.

---

## 47. Feature Explanation: Bills and Calculation

### What a guest or cashier sees

The bill shows the ordered items and quantity, subtotal, taxes, service charge when configured, discount where approved, advance/loyalty adjustment where applicable, round-off, total, payments and outstanding amount.

### How a bill is created

The backend builds a bill from saved order-item snapshots and the restaurant's billing policy. It calculates the amount and stores the result in `bill`. A bill is associated with the dining session; the session has at most one bill under the current model.

### Calculation in everyday terms

The server works in paise (hundredths of a rupee) to avoid errors such as a one-paisa rounding drift. It groups tax rates, calculates the tax, splits the relevant tax total into CGST/SGST display values, applies configured charges/discounts and rounds the final payable amount as the code specifies.

The browser displays returned totals. It is not trusted to submit a final total and have that amount accepted without server calculation.

### State and storage

`bill.status` is the current bill state. `bill` contains stored component totals and total. `bill.version` supports safe updates. A requested bill transitions to `PAYMENT_REQUESTED`. It is considered `PAID` only when successful allocations meet the amount due.

`bill_revision` and `revision_entry` support documented review of proposed financial changes. `invoice_archive` stores a final snapshot so later changes to menu or customer information do not rewrite an old receipt.

### Accounting boundary

The reports and reconciliations help operate and review restaurant collections. This is not a complete general ledger, bookkeeping system, payroll system or tax-return filing product.

---

## 48. Feature Explanation: Cashier, Tender Types and Split Bills

### What a cashier sees

The cashier sees a queue of bills and can filter or search it, review the itemized order and see how much remains due. The cashier can record a counter payment as Cash, Card or UPI QR and see payment history.

### What a payment row means

A manual counter payment is an authorised staff record that payment was received at the counter. It does not automatically mean the application contacted a bank/card terminal or verified a UPI transfer. That distinction must remain clear when selling or deploying the product.

### Split bill

The backend can allocate a bill by amount or items. `bill_share` represents each share. `bill_share_item` maps line items to shares. A payment may reference its share. The server validates that shares correspond to the real bill; it does not rely on a front-end-only calculation.

### Persistent records

The `payment` row is linked to a bill and includes amount, method, status, reference, actor and idempotency information. Successful and failed attempts remain distinguishable. The cashier screen reads the backend's current records.

### Completion

When total successful allocations equal or exceed the payable bill amount, the backend closes the bill, allocates invoice information, archives the receipt and updates the session workflow. Partial payments leave an outstanding balance.

---

## 49. Feature Explanation: Online Payment Checkout

### What a guest sees

Where an online provider is configured, the guest starts checkout, completes the provider's interaction and sees pending, failed or completed status. The user interface does not itself decide that money has been received.

### What the server does

`OnlinePayments` creates or retrieves a checkout record and communicates with the configured provider adapter. On callback/webhook, the backend validates the provider signature and relevant order/payment details before recording a successful payment. A browser-side “success” screen cannot settle a bill by itself.

### Database records

- `payment` stores the checkout/payment state and provider identifiers.
- `gateway_event` stores processed event information for replay and audit protection.
- `guest_checkout_request` binds a guest idempotency key and requested amount/share to the payment.
- `bill_share` is used when the guest is paying a split portion.

### Development and production distinction

The project has a development payment adapter and a test-parameter SDK handoff. This supports local demonstration and workflow testing. It does not certify production merchant credentials, provider approval, live webhook configuration or live money movement.

---

## 50. Feature Explanation: Refunds and Reconciliation

### What an authorised person sees

An Owner or Manager can select a refundable payment, enter a reason and request a full or partial refund. The screen shows the refund state and, when available, the time the refund settled.

### How the backend handles it

The backend checks how much has already been refunded and prevents total refunds exceeding the captured amount. Online refunds use a staged workflow because the provider may accept, fail or leave an uncertain response. Manual Cash/Card/UPI refunds can be recorded by an Owner/Manager as counter refunds.

### Stored history

`payment_refund` is separate from the original payment. The original payment is retained. The refund row stores amount, reason, status, requested actor and settlement details. V37 added `settled_at`. Failed, pending or unknown refunds are not counted as settled money returned.

### Reconciliation definitions

- **Gross captured:** eligible captured payment values.
- **Refunded:** successful refund values, limited to each payment amount.
- **Retained collection:** gross captured less successful refunds.
- **Outstanding:** the amount still due on eligible open/requested bills.

These are separate measures. Gross sales and retained revenue are not interchangeable.

### Loyalty consequence

If a refunded bill earned or redeemed loyalty points, the loyalty module writes a separate reversal, clawback or restoration record as applicable. It does not delete the original point transaction.

---

## 51. Feature Explanation: Receipts and Invoice Archive

### What a guest or cashier receives

After payment, the guest can view a digital receipt, print it or download a PDF. The receipt includes invoice identity, items, taxes, adjustments, totals and payment/refund details supported by the archived invoice.

### How it is stored

`invoice_counter` allocates a restaurant-scoped invoice number. `invoice_archive` stores a JSON document snapshot and payment snapshot associated with a unique public receipt token. The archive is protected against edits and deletion by database triggers/runtime grants.

The PDF is rendered by the backend using PDFBox from persisted receipt data. It is not a screenshot of the browser page.

### Public access

A receipt capability token permits access to the intended receipt route without granting staff access to the restaurant API. Treat receipt links as private customer documents and distribute them accordingly.

---

## 52. Feature Explanation: Owner Dashboard and Reports

### What a manager learns from it

The dashboard helps the owner answer daily operational questions: how much was collected, how many orders exist, how many tables are active and what the average bill looks like. Reports provide date-filtered sales, payment and operational data; supported reports can be exported as CSV.

### How the results are produced

The frontend requests summary/report DTOs from `DashboardController` and `ReportController`. Services query saved bills, payment and refund data, orders, tables and customer/loyalty data as needed. The returned values are read-only summaries; a chart is not a separate source of truth.

### Data definition matters

The system distinguishes:

- billed value from money captured;
- successful payments from pending or failed attempts;
- gross capture from refund;
- retained collection from gross capture;
- anonymous revenue from customer-attributed revenue.

CRM reports also preserve distinctions between legacy loyalty-derived customer summaries and newer explicitly attributed visit-level data. Metric labels and definitions matter; two reports may intentionally use different scopes.

### CSV

The report API can return data as CSV when requested. CSV is a data export, not an accounting integration or tax return.

---

## 53. Feature Explanation: Customer Directory and Profiles

### What a manager sees

The manager can search a restaurant's customer directory, open a profile, record useful profile details, add tags and internal notes, view loyalty participation, consent and customer history.

### Why customer profile and loyalty account are separate

A customer can exist in CRM without joining loyalty. This avoids forcing every profile into a points programme and avoids pretending that a phone lookup alone is verified identity.

### What is stored

`customer_profile` stores CRM identity/profile information, including tenant ID, contact details, birthdays/anniversaries, tags, notes and a version number. A profile may optionally link to a `loyalty_account`.

Transactions remain in their normal tables. CRM displays them through joined reads rather than copying all order/payment details into a second customer database.

### Access boundary

CRM read and mutation operations are limited to Owner/Manager. Waiters, cashiers and kitchen users do not receive CRM profile or financial history through their normal interfaces.

---

## 54. Feature Explanation: Customer Visits and Attribution

### Plain-language purpose

Attribution answers “which verified customer should this visit appear under?” It does not guess based on a table, time, device or name similarity. This protects both customer privacy and the accuracy of customer reports.

### Verification steps

1. Owner/Manager chooses an eligible dining session and customer profile.
2. The customer is asked to consent to a verification OTP delivery.
3. The OTP challenge is created with restaurant, actor, customer and session context.
4. The challenge expires and has attempt/cooldown limits.
5. A successful verification creates a proof record.
6. The proof is consumed once while the service assigns the session.
7. The service writes the current attribution and a permanent attribution event together.

### Database relationships

`crm_identity_proof` connects one restaurant, one customer profile and one table session, with expiry and consumption timestamps.

`crm_session_attribution` stores the current customer for a session and a version number. It references the proof and the staff actor.

`crm_attribution_event` stores each assignment or correction, including the previous customer, new customer, proof, actor, reason, version and event time. The event table is append-only.

### Corrections

For finalized visits, the system requires Owner authority and a reason, plus fresh verification. It records a correction instead of rewriting history. The old customer can still see the historical correction event, while current visit metrics resolve to the replacement customer.

### Historical loyalty mapping

V39 can resolve a limited set of unambiguous historical loyalty attribution. Conflicting legacy loyalty evidence is not guessed; it is excluded from automatic resolution.

---

## 55. Feature Explanation: Customer Timeline and Financial Summary

### What a manager sees

The customer detail page can show a chronological timeline of visits, orders, bills, loyalty activity, consent changes and attribution corrections. It also shows visit and financial summaries when the relationship is supported by verified attribution or safe legacy mapping.

### How it is calculated

The reporting views resolve a customer for each eligible session, then aggregate the visit's orders, bill, successful payment allocations and successful refunds. They do not update original billing rows.

To avoid duplicate sums, financial amounts are aggregated at their own level before being joined to session/order information. For example, several order items do not multiply a bill total.

### Important limitations on interpretation

- An anonymous bill remains anonymous unless a valid attribution path exists.
- A table visit is not automatically a CRM visit.
- Gross payment is not the same as retained collection after refunds.
- A customer profile's visit total depends on the defined attribution data.
- Existing CRM overview metrics and newer visit-level profile summaries use specifically documented definitions; do not combine them without checking the metric notes.

---

## 56. Feature Explanation: Marketing Consent

### What the restaurant can do

The CRM supports recording whether a customer has opted in, opted out or has no recorded choice for supported channels. The interface exposes consent information and its evidence. This is consent recordkeeping, not an automated campaign sender.

### Storage

`customer_marketing_consent` holds the current state per customer and channel. `customer_consent_event` records each change, prior state, new state, source, actor and time.

The current row is useful for filtering. The event history is useful for explaining how it got that way. Consent events are immutable in the database.

### Who initiated the choice

The evidence distinguishes staff-captured consent from customer-initiated consent. Customer-initiated updates are tied to a verified device/session identity. A staff action must include the required source/evidence and actor information.

### Boundary

Recording consent does not mean the project contains an SMS, email or WhatsApp marketing campaign system. Production message sending and campaigns require separate provider setup and product scope.

---

## 57. Feature Explanation: Loyalty Points

### What a customer experiences

Where the restaurant enables its loyalty policy, eligible spending can earn points. Customers can redeem eligible points against a bill. Staff can inspect a balance/history and authorised managers can make reasoned adjustments.

### How the rules are stored

`loyalty_policy` stores the earn and redeem conversion values and expiry approach. The policy belongs to one restaurant.

### Why points are a ledger

The account does not keep a single editable “balance” cell as the only evidence. Instead, `loyalty_transaction` stores each earning, redemption, adjustment, expiry or reversal. The displayed balance is calculated from those changes.

Example:

```text
Earn +100 points
Redeem -30 points
Current ledger balance = 70 points
```

If the bill is refunded later, a new reversal/clawback entry records the effect. The original +100 earn is not erased.

### Database safeguards

Database triggers:

- ensure the policy is enabled for relevant writes;
- increment a concurrency revision;
- prevent a negative point balance;
- reject changes to old ledger rows.

Uniqueness on transaction idempotency keys prevents duplicate earning or redemption if a request is retried.

### Identity

A loyalty account is tenant-scoped and keyed by normalized phone. OTP/device binding is separate from the anonymous table session. A loyalty account is not proof that every person at the table is that customer.

---

## 58. Feature Explanation: Push Notifications

### What a staff member sees

Supported staff browsers can opt into push alerts where the browser and deployment allow it. A user can remove an old subscription.

### How it works

The browser creates a push subscription. The backend stores the endpoint and public-key material in `push_subscription`. A push delivery service uses this subscription to send a message. The operational order or request stays in PostgreSQL even if the push provider or device is unavailable.

### Boundary

Push delivery depends on browser permission, VAPID/runtime configuration, HTTPS and provider availability. It is not a guarantee that every notification reaches a device.

---

## 59. Feature Explanation: Live Updates

### What a user experiences

When the kitchen updates an order, the waiter and guest can see the new status without manually reloading the page. Reservation, table, menu and service-request screens can refresh in the same way.

### What is actually sent

The backend generally sends a small signal such as “order X changed” rather than sending the whole bill or customer record to every browser. The browser then calls the normal authenticated API to fetch current information.

### How it travels

1. The business change is written in a database transaction.
2. After that transaction commits, the backend creates a domain event.
3. Redis pub/sub can carry that event between backend instances.
4. `EventBridge` routes a minimal message to a topic.
5. `SocketAuth` decides who may subscribe.
6. The browser receives the signal and refreshes the relevant data.

### Why both WebSocket and REST exist

The WebSocket tells the UI that something may have changed. The REST API supplies the authoritative current record and applies the same authentication and tenant checks. Reconnect and polling paths help recover if a message is missed.

---

## 60. Feature Explanation: Table Games

The frontend contains four games: Table Votes, Guess the Dish, Draw & Guess, and Food Word Battle. The game screens include player setup, scoring, rounds and game results.

Room state is saved in a dedicated browser `localStorage` namespace, a per-tab `sessionStorage` entry and browser cross-tab messaging (`BroadcastChannel` plus storage events). The local demo adapter uses these browser mechanisms; it does not save game rooms to PostgreSQL or Redis and is not a durable server-hosted multiplayer room service. Saved rooms are limited and expire locally. These games should be described as a local/demo guest entertainment feature, not a production multiplayer capability.

---

## 61. Feature Explanation: Audit, Data Safety and Access Separation

### Audit record

When an important operation is performed, the backend can add an `audit_log` row with the restaurant, actor, action, entity reference, relevant detail and time. It helps answer who changed a sensitive value and when.

### Separate records instead of destructive edits

Bills, payments, refunds, invoices, loyalty and CRM attribution are represented as related records. The project keeps past records and appends corrections or reversals where appropriate. This gives the restaurant a more complete explanation of the current balance than a single overwritten number would.

### Data access by role

- Owner/Manager: management functions and CRM administration.
- Cashier: bill/payment operations within assigned permissions.
- Waiter: assigned tables, orders, service requests and bill requests.
- Kitchen: kitchen queue and permitted preparation actions.
- Guest: only the current authenticated table session and public receipt access.

The exact allowed operations are enforced by backend configuration and service checks, not only by frontend layout.

### Data access by restaurant

Queries include the authenticated restaurant ID. Composite foreign keys make it impossible to connect a restaurant's order to another restaurant's table/session through normal relational writes. Cross-tenant record IDs are not treated as authority.

---

## 62. Feature Status and Readiness Guide

This guide separates a feature existing in source from the operational setup required to offer it to a client.

| Capability | Current implementation position | What must be confirmed before a client promise |
|---|---|---|
| Owner, Manager, Cashier, Waiter and Kitchen roles | Implemented with backend authorization | Client's role matrix and account provisioning |
| QR dine-in ordering | Implemented through real guest session/order flow | Printed QR codes, hosting domain, HTTPS and restaurant menu setup |
| Table reservations | Staff workspace and backend lifecycle implemented | Reservation policy and whether a separate public booking site is required |
| Public guest booking page | Screen exists but is labelled coming soon and booking action is disabled | Do not promise self-service booking as an available live feature |
| Cash/Card/UPI counter entries | Implemented as authorised manual records | Staff process for verifying receipt of each tender |
| Guest online checkout | Development/sandbox and provider integration path exists | Merchant credentials, production provider approval and webhook deployment |
| SMS/OTP | Provider interface exists | Production SMS provider and credentials |
| CRM and attribution | Customer profiles, consent records and verified visit attribution implemented | Data migration, privacy policy and OTP provider |
| Loyalty | Ledger, policy and bill/refund integration implemented | Client-approved earning/redemption rules |
| Push notifications | Browser subscription and delivery support implemented | HTTPS, keys, browser support and delivery configuration |
| Inventory/purchasing | Not implemented as a complete feature | Separate product scope |
| Payroll/attendance | Shift start/end exists; payroll is not implemented | Separate product scope |
| Full accounting | Operational billing/reconciliation exists; general ledger is not implemented | Accounting integration or separate product |
| Food delivery | No complete delivery workflow | Separate product scope |
| Campaign sending | Consent recordkeeping exists; campaign automation does not | Provider and campaign module |
| Native mobile apps | Responsive browser pages exist; native apps are not included | Separate app development |
| Table games | Local/demo experience | Do not promise persistent production multiplayer |
| Menu suggestions | Recent paid-order popularity/co-order ranking, cached briefly | Do not describe as AI or customer-specific personalisation |
| Live settings editor | Deferred/limited | Configuration UI implementation and acceptance |

---

## 63. Detailed Database Relationship Guide

This section describes the relationships in words instead of requiring a reader to infer them from migration SQL.

### 63.1 Restaurant is the Parent

Every restaurant-owned record belongs to a `restaurant_id`. This is the first filter for reads and the parent reference for database relationships. Two restaurants can both have a “Table 1” because table numbers are unique within a restaurant, not globally.

### 63.2 A Table Has Many Sessions Over Time

`dining_table` describes the physical object. `table_session` describes one visit. A table may have hundreds of historical sessions, but only one active session at a time. Orders, service requests and bills belong to a session so the system can determine which visit they relate to.

### 63.3 A Session Has Order Batches

A customer may submit more than one batch during one visit. Each batch is a `customer_order`; its dishes are `order_item` rows. The order item holds historical menu and price snapshots.

### 63.4 A Session Has a Bill

The bill belongs to the session. Payments belong to the bill. A refund belongs to an individual payment. This creates a traceable path:

```text
table_session -> bill -> payment -> payment_refund
```

A payment is not the same as a bill, and a refund is not the same as changing the bill total.

### 63.5 A Session May Have a Reservation

A reservation belongs to a restaurant and table. When it is seated, the new session can refer to the reservation. A cancelled reservation remains history but does not become an active dining session.

### 63.6 Customer Profile Is Not an Order

`customer_profile` is CRM information. `crm_session_attribution` can associate a verified profile with a table session. The order and bill records stay in their operational tables. CRM reporting joins them by the verified session relationship.

### 63.7 Loyalty Is Its Own Ledger

`loyalty_account` links to an account at one restaurant. Transactions are ledger entries. Bills and orders can be referenced by loyalty entries, but the ledger is not the bill and its point values are not currency.

### 63.8 Consent Is a Current State and a History

The current choice per channel is in `customer_marketing_consent`. Each change is recorded separately in `customer_consent_event`. This supports both “what is the customer's choice now?” and “how was that choice captured?”

---

## 64. Detailed Security Walkthrough

### 64.1 Request identity

For a staff request, the server validates the staff bearer token and obtains the staff ID, restaurant ID and role. For a guest session request, a different filter validates the guest token and obtains the session and restaurant. Partner API routes use partner credentials. These identities are not interchangeable.

### 64.2 Tenant check

The business service uses the server-derived restaurant ID in its database query. A caller cannot gain access by sending another restaurant's UUID in a request body. Composite tenant foreign keys provide a second line of protection at the database.

### 64.3 Role check

Security configuration protects route families. Services apply additional checks when permissions depend on a particular record or state. For example, a waiter may be allowed to serve a ready item, but not to mark it ready.

### 64.4 Database permissions

The application runtime database role is not the schema owner. Migrations use a separate privileged path. Runtime grants are intentionally narrower for audit and immutable history.

### 64.5 Public endpoints

Public QR entry and public receipt retrieval are deliberately narrow. Public access to a receipt uses a capability token; it does not grant access to staff APIs.

---

## 65. What Is Stored, What Is Derived, and What Is Temporary

| Information | Storage type | Examples |
|---|---|---|
| Permanent operational facts | PostgreSQL rows | Orders, bills, payments, staff, tables, reservations |
| Immutable historical evidence | Insert-only PostgreSQL rows/views | Invoice archive, loyalty ledger, CRM attribution events, consent events |
| Temporary cart state | Redis | Guest's not-yet-submitted cart |
| Temporary browser state | Frontend memory | Guest token, current form draft, pending quote |
| Files | RustFS/S3 object | Uploaded staff document, menu image, private artifact |
| Dashboard number | Calculated read response | Collected total, occupied table count, visit summary |
| Realtime notification | Redis/STOMP event | “Order changed”; browser refetches order |
| PDF receipt | Generated from archived data | Printable bill representation |

The distinction matters in support and recovery: clearing a cart is not deleting an order; a dashboard value is not a separate accounting entry; an event is not the official payment row.

---

## 66. Handling Errors and Changes

### Price changed after the menu was opened

The server rejects the stale expectation and asks the browser to obtain a new quote. It does not silently charge a new price that the guest has not reviewed.

### Browser or network retry

The idempotency key lets the server match the retry to the first saved request. The key must be reused for the same request and changed for a genuinely new request.

### Two people reserve the same table

Availability results can become stale, so PostgreSQL's overlap rule checks at commit time. A losing request receives a conflict rather than creating an overlapping reservation.

### Provider callback is delayed

The payment can remain pending or in an unknown state. The browser does not mark it as paid. Reconciliation/retry paths can inspect the provider state.

### Attribution proof expires

The server rejects the expired proof. A fresh OTP verification is required. The system does not fall back to guessing from phone or table number.

### Realtime message is missed

The client reconnects or refreshes by API/polling. Since the WebSocket signal only prompts a refetch, the database remains the source of truth.

---

## 67. Operational Deployment in Plain Language

The application needs more than a browser and a single Java process. A production deployment must provide:

- a PostgreSQL database for permanent records;
- Redis for temporary data, coordination and event transport;
- private object storage for files;
- an HTTPS domain and trusted origin;
- secure secrets for token signing and encryption;
- an email/SMS delivery provider if those flows are enabled;
- a payment provider account if online payment is enabled;
- a configured webhook URL and signature secret;
- backups and restore testing;
- monitoring, log retention and incident procedures;
- a reviewed data retention and consent policy.

The repository includes local development configuration and migration files. That is not equivalent to a production deployment, merchant approval, security certification or an operational service-level agreement.

---

## 68. Verification Evidence and How to Interpret It

The repository contains implementation reports, automated tests and retained browser evidence for major workstreams. The cited reports record test counts and the environments used at the time of those runs.

Verification claims should be read with their scope:

- **Unit test:** checks a small piece of code in isolation.
- **Integration test:** checks several backend parts together, commonly with disposable PostgreSQL/Redis.
- **Browser acceptance:** checks a selected real browser workflow and viewport.
- **Production verification:** requires the actual production environment, credentials, security policy and provider configuration. Disposable tests do not establish this.

The existence of a controller or database table demonstrates implementation code, not necessarily deployment, client configuration, data migration, production credentials or operational acceptance.

---

## 69. Plain-English Closing Summary

RestaurantOS connects the normal dine-in journey from the restaurant's menu and tables, through guest or waiter ordering, kitchen preparation, service requests, bill creation, payment recording, refunds and receipt delivery. Each of these activities is linked to a table visit so staff can understand what is happening now and the owner can review what happened later.

The software separates a physical table from the guests currently using it, a temporary cart from a placed order, a bill from its payments, a payment from its refunds, and an anonymous visit from a verified customer profile. Those distinctions are implemented both in application rules and in PostgreSQL relationships.

The platform includes customer CRM and loyalty workflows, but it does not automatically identify every guest or send marketing campaigns. It supports operational billing and collection reconciliation, but it is not a full accounting ledger. It supports QR dine-in ordering and a payment-provider integration path, but production payment processing depends on merchant configuration and approval. It supports shifts, but not payroll. It includes local/demo table games, but not a durable production multiplayer service.

These boundaries should remain visible in technical reviews, client proposals and deployment plans.
