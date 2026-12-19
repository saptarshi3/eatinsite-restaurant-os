# Implementation Log

## Summary

The redesign replaced the presentation layer only. `src/store/useStore.ts`, `src/types/index.ts`,
`src/data/seed.ts`, `src/utils/format.ts` (except the status colour mapping) and `src/App.tsx` are
functionally unchanged. No dependency was added, removed or upgraded. No backend or API contract was
touched (there is no backend in this project).

## Phase log

### Phase 0 — Audit
- Read every source file (33), `package.json`, Tailwind/TS/Vite config, `index.html`, project docs.
- Captured baseline `docs/redesign/baseline-screenshots/owner-dashboard.png` (1440×900) and
  `guest-menu.png` (390×844).
- Rendered all 21 PDF pages to `docs/redesign/reference-pages/` and inspected them.
- Produced feature matrix, route inventory, current UI audit.

### Phase 1 — Design analysis
- Documented reference findings, adopted vs. rejected patterns, and the accent/typography decision.
- Produced `reference-analysis.md`.

### Phase 2 — Design system
- `tailwind.config.js`: cream/ink/brand/coral/mint/line palette, Manrope + Fraunces, card/pop shadows,
  2rem radius, smooth easing.
- `src/index.css`: base surface, selection, focus-visible, reduced motion, chip/button/input/card/nav
  classes, `.gradient-warm`, `.gradient-ink`, `.no-scrollbar`, thin scrollbars.
- `index.html`: warm gradient favicon, theme-color, title “TableFlow — Restaurant OS”.
- `src/components/common/ui.tsx`: rewritten and extended (see component list).

### Phase 3 — Shell
- `src/layouts/OwnerLayout.tsx`: grouped sidebar, workspace breadcrumb top bar, date/bell/user chip,
  full mobile drawer with all nine destinations, badge counts, restaurant card.
- `src/layouts/MobileShell.tsx`: calmer 430px frame, tonal body option, sticky footer/nav, icon bottom
  nav with unread dot, accessible back link.

### Phase 4 — Dashboard
- `src/pages/owner/Dashboard.tsx`: KPI row, gradient weekly revenue card with mini chart, revenue
  overview bar chart, floor snapshot, live activity, orders in progress, quick-action grid.

### Phase 5 — Feature pages
- `src/pages/owner/Floor.tsx`: summary strip, legend, larger table tiles, sticky detail panel with
  preserved actions/modals.
- `src/pages/owner/Orders.tsx`: counted filters, richer order cards, table link.
- `src/pages/owner/Menu.tsx`: unified toolbar, responsive rows, availability toggles, editor and delete
  dialogs restyled; all fields and handlers preserved.
- `src/pages/owner/Team.tsx`: summary cards, review cards, active team list, payments panel with
  scroll-safe ledger.
- `src/pages/owner/Billing.tsx`: collection summary, pending bill cards, scroll-safe ledger, method modal.
- `src/pages/owner/Reports.tsx`: KPIs, restyled charts with formatted axes, ranked top dishes with
  progress bars, removed the in-product developer note.
- `src/pages/owner/Settings.tsx`: profile tiles, demo controls, build notes.
- `src/pages/kitchen/KitchenOrders.tsx`: dedicated header, counters, three ticket columns, preserved
  beep/filter/status logic.

### Phase 6 — Customer & staff
- Waiter: `WaiterHome`, `WaiterTables`, `WaiterTableService`, `WaiterRequests`, `WaiterOnboarding`,
  `WaiterProfile` restyled; all handlers, validation, demo OTP/invite rules and note flows preserved.
- Guest: `GuestMenu`, `DishCustomize`, `GuestCart`, `GuestOrders`, `GuestBill`, `GuestBook` restyled;
  cart maths, GST, ordering lock, bill flow, stepper ranks and availability checks untouched.
- Auth: `DemoGate` (split hero + role cards), `Login`, `NotFound` restyled.

### Phase 7 — Integration verification
- Confirmed every page still reads from `useStore` selectors; no hardcoded replacement data, no mock
  service layer.
- Exercised the primary flow end-to-end (results in `qa-report.md`).

### Phase 8 — Responsive/accessibility
- Replaced partial mobile bottom navigation with a full drawer.
- Added `aria-label`/`aria-pressed`, global focus-visible ring, reduced-motion handling.
- Measured 390px: `scrollWidth === clientWidth` (379), no horizontal overflow.

### Phase 9 — Validation
- `npx tsc -b` → exit 0.
- `npm run build` → exit 0 (see report for bundle sizes).
- Route screenshots captured in `docs/redesign/final-screenshots/`.
- Post-review fixes: removed duplicated stat sub-label; disabled chart mount animation for stable
  first paint; corrected a negative week-over-week delta that was rendered with a “+”/up arrow
  (now sign-aware in the stat card, revenue summary badge and chart header); added the missing
  `ink-600` token referenced by inactive filter labels. TypeScript and build rerun after each fix.

## New components / exports

- `SearchField`, `FilterPills`, `IconTile`, `Trend` (new).
- `PageHeader` gained `eyebrow`; `SectionCard` gained `padded`; `StatCard` supports six tones;
  `Modal` gained an optional `footer`, real close icon and mobile bottom-sheet behaviour;
  `MobileShell` gained a `tone` prop; `WaiterBottomNav` gained icons and an unread dot.

## Existing components reused (not rebuilt)

- `StatusChip`, `SectionCard`, `PageHeader`, `StatCard`, `Toggle`, `Modal`, `QtyStepper`, `EmptyState`,
  `VegDot`, `HUE_BG`, `MobileShell`, `WaiterBottomNav`.
- Shared status palettes in `src/utils/format.ts` (values retuned to the new palette only).

## Routes affected

None added or removed. All existing paths remain, with the same components and redirects. Owner
navigation gained a “Kitchen display” entry pointing at the already-existing `/kitchen/orders`.

## Features tested after redesign

See `qa-report.md`. Summary: guest menu → customise → cart → place order; kitchen accept → guest
tracking update; request bill → simulated payment → table NEEDS_CLEANING; owner mark cleaned → FREE;
demo reset.

## Remaining issues

- Pre-existing issues listed in the feature matrix (suspend dead end, demo `+40` orders, silent order
  failure, Split absent from reports chart, single-browser shared cart).
- No automated test suite exists in the repository, so verification was manual/visual plus build checks.
- Dishes use gradient placeholder tiles because the repository contains no food photography.
- Bundle remains >500 kB (Recharts); unchanged from before and out of scope.

## Table Games extension (26 Nov 2026)

Full detail: [`table-games.md`](./table-games.md).

- Added an isolated feature folder `src/features/table-games/` (types, engine registry, four game
  engines, local data, host-authoritative room service, versioned persistence, Zustand store, UI).
- `GuestOrders.tsx` gained a "Play together" section after the order-progress card, gated on an
  existing order. `App.tsx` gained three routes; no existing path changed.
- `useStore.ts`, `types/index.ts`, `seed.ts`, cart/order/bill/payment logic untouched.
- Added `vitest` (dev only) and `npm test`; 7 files / 67 tests cover game mechanics, the local room
  demo and persistence.
- Fixes found during browser QA: guest-join race (snapshot arrives before the view is readable →
  bounded retry + version-guarded merge); turn-player lookups in Food Word Battle and the drawing
  redaction wrapped by player count; countdown resync on focus/visibility; guests may relay an
  already-expired deadline so a hidden host tab cannot stall a round.
- `npx tsc -b` and `npm run build` pass. No backend, no external API, no new runtime dependency.
