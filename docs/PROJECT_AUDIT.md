# Project audit

Inspection date: 2026-12-17. Existing work is untracked in the outer Git repository; frontend also contains its own .git directory. No existing work was removed or committed.

reference.md is a directory, not a Markdown file. Its two PDFs contain 18 and 68 pages respectively. Backend guide chapters 4-8 govern Phase 0; chapters 9-24 govern later phases. Extracted text is under ignored tmp/pdfs for local review.

## Existing architecture

frontend/package.json: React 18, TypeScript 5.5, React Router 6, Vite 5, Tailwind 3, Zustand 4, Recharts and Lucide. Vitest covers table games. Existing node_modules and package-lock.json are present. App.tsx defines routes. OwnerLayout and MobileShell preserve desktop/mobile shells. Shared UI and index.css implement the design system.

src/store/useStore.ts persists restaurant demo data in localStorage. features/qr-ordering/state/qrStore.ts adds payment and QR experience state. features/table-games has a separate local room adapter, persistence and game engines. No remote API client or real authentication was found in application sources.

## Screens and required services

| Existing routes | Existing behaviour | Backend needed |
| --- | --- | --- |
| /demo, /login | Role exploration; login explicitly says demo | Single login, invite, refresh, reset, MFA, role protection |
| /owner/dashboard | Seeded KPIs/activity | Tenant sales and activity queries |
| /owner/floor | Table status/assignment operations | Table CRUD, seating, guarded release, live events, QR download |
| /owner/orders | Demo order listing/status | Tenant and assignment scoped batches and cancellation |
| /owner/menu | Menu editing/availability | Categories, items, options, image validation, cache |
| /owner/team | Staff approvals/suspension | OTP registration, private documents, audited approval/revocation |
| /owner/billing | Local bills/counter payments | Frozen totals, audited payments, sequential invoices |
| /owner/reports, /owner/settings | Demo reports/configuration | Paid-bill reporting, restaurant configuration |
| /waiter/home, /tables, /tables/:tableId | Local table service | Assigned-table authorization, seating and assisted orders |
| /waiter/requests, /profile, /onboarding | Local requests/application | Escalation, staff identity, invitation and OTP/upload |
| /kitchen/orders | Existing kitchen queue UI | Kitchen authorization and item transitions |
| /guest/t/:tableCode/* | Legacy menu, customization, cart, orders, games, bill | Signed session and shared server cart; keep games intact |
| /guest/book | Booking UI | Partner reservation API, holds/deposits, overlap protection |
| /qr, /qr/:restaurantSlug/:tableToken/* | Welcome, menu/search, dish, cart, checkout, tracking, rewards, billing and payment result | Opaque QR resolution, signed session, orders and verified gateway state |

## Mock data and compatibility

src/data/seed.ts supplies restaurant settings, tables, staff, menu, orders, bills, payments, requests, activity and weekly sales. features/qr-ordering/data/menu.ts supplies editorial menu metadata. Sales include artificial offsets (ordersToday adds 40). Orders use numeric IDs, table IDs are T01 style, prices are rupee numbers and status NEW maps to server PLACED. API IDs must be UUIDs and money integer paise. Staff roles are lowercase and lack cashier/kitchen. Bills expose only PENDING/PAID; server lifecycle has more states.

Login is a demo navigation screen; routes have no production authorization. QR session resolution matches tokens to table IDs locally and checks browser time. QrEntryPage already implements getUserMedia and BarcodeDetector camera scanning; do not replace it. Scanner URL parsing needs compatibility with /t/{token}. PaymentPage timers and qrStore can simulate payment success; these must stay demo-only when live integration is added. Existing camera support depends on browser BarcodeDetector availability and secure context.

There are no verified SMS, email, gateway, storage or websocket integrations. Frontend production integration has not begun. See FRONTEND_GAPS.md for missing controls.
