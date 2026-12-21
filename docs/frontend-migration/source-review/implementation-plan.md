# Implementation Plan

## Stack decision
- Vite + React 18 + TypeScript (fresh scaffold — no prior project existed).
- Tailwind CSS 3.4 (classic config) for design tokens matching the Figma palette.
- React Router DOM 6 for all routes (browser-history safe).
- Zustand 4 + persist middleware (localStorage) as the single shared store.
- Lucide React icons. Recharts for the dashboard revenue chart.
- Custom lightweight UI components instead of shadcn/Radix/RHF/Zod: the references use simple
  buttons, chips, toggles and forms that are faster and cleaner to implement natively; avoids
  installing duplicate/heavy dependencies. (Documented deviation — architecture remains ready for
  a later Spring Boot REST integration via the store's service layer.)

## Phases
- Phase 0 — Inspection + docs ✅
- Phase 1 — Foundation: theme, router, layouts, common components, types, seed data, store, persistence
- Phase 2 — Owner: dashboard, floor, orders, menu, team, billing, reports, settings
- Phase 3 — Kitchen: queue, accept/ready/served, sound toggle
- Phase 4 — Waiter: home, tables list, table service, requests, onboarding, profile
- Phase 5 — Guest: QR menu, dish customize, shared cart, order tracking, bill + simulated payment, reservations preview
- Phase 6 — Integration: verify all cross-role workflows through the shared store
- Phase 7 — Responsiveness pass
- Phase 8 — tsc + production build + docs update

## Inferred extension screens (not in the 13 references — extended design system)
- /owner/orders (all-orders list), /owner/billing (bill detail ledger), /owner/reports,
  /owner/settings, /waiter/tables, /waiter/requests, /waiter/profile, /guest/t/:tableCode/bill,
  /login, /demo, 404.
