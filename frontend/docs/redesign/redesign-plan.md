# Redesign Plan

## Guiding constraint

Improve presentation and hierarchy without touching the store, types, seed data, routes or business
rules. Store and type files are functionally untouched; all changes are layout, styling and
presentation components.

## Existing workflow map (drawn before changing navigation)

```
/demo  (role chooser)
 ├─ /owner/dashboard ── floor ── orders ── menu ── team ── billing ── reports ── settings
 │      │                 │        │                                  │
 │      └── live tables ──┘        └── open table ── /waiter/tables/:id
 │
 ├─ /kitchen/orders   NEW → PREPARING → READY → SERVED
 │
 ├─ /waiter/home ── tables ── /waiter/tables/:id (Order | Service | Bill)
 │      │                 └── requests ── profile
 │      └── onboarding (invite → OTP → details → pending) → owner /owner/team
 │
 └─ /guest/t/:table  menu → item → cart → orders → bill
        │                              │        │
        └── book (preview)             │        └── payment → NEEDS_CLEANING → waiter cleans → FREE
                                       └── request bill (locks ordering)
```

Navigation was regrouped (Operations / Management / Business) but every destination and URL stayed.

## Phases

| Phase | Work | Status |
|---|---|---|
| 0 — Audit | Source inspection, feature matrix, route inventory, UI audit, baseline screenshots (dashboard + guest menu), reference pages rendered | Complete |
| 1 — Design analysis | 21-page reference inspected; token/type decision documented in `reference-analysis.md` | Complete |
| 2 — Design system | Tailwind palette, Manrope/Fraunces, spacing/radius/shadow, chip/button/input/card/nav classes, focus and reduced-motion rules, expanded `ui.tsx` | Complete |
| 3 — Application shell | `OwnerLayout`: grouped desktop sidebar, workspace top bar, full mobile drawer; `MobileShell`: cleaner frame, icon bottom nav; kitchen header shell | Complete |
| 4 — Dashboard | KPI row, gradient revenue summary, bar chart, floor snapshot, live activity, orders in progress, quick actions | Complete |
| 5 — Feature pages | Floor, Orders, Menu, Team, Billing, Reports, Settings, Kitchen | Complete |
| 6 — Customer & staff | Guest menu, dish, cart, tracking, bill, booking preview; waiter home, tables, service, requests, onboarding, profile; demo gate, login, 404 | Complete |
| 7 — Integration verification | Handlers and store calls checked against the matrix; no mock data introduced; all reads still come from `useStore` | Complete |
| 8 — Responsive & accessibility pass | Drawer replaces partial mobile nav; tables wrapped; 390px overflow measured; focus-visible ring; aria labels on icon-only controls; reduced motion honoured | Complete |
| 9 — Final validation | `npx tsc -b`, `npm run build`, route rendering and screenshots; report in `qa-report.md` | Complete |

## Component plan

- Reuse the existing primitives (`PageHeader`, `SectionCard`, `StatCard`, `StatusChip`, `Modal`,
  `Toggle`, `QtyStepper`, `EmptyState`) with an upgraded API where needed rather than introducing a
  second UI library.
- Add only what the screens repeat: `SearchField`, `FilterPills`, `IconTile`, `Trend`.
- Keep one status palette in `src/utils/format.ts` so table/order states stay consistent everywhere.
- No new dependencies were installed.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| Losing a working action while rewrapping markup | Handlers copied verbatim from the previous implementation; store signatures unchanged |
| Breaking mobile access to owner modules | Full drawer containing all nine entries; verified at 390px |
| Tables clipping on small screens | Menu collapses to stacked rows; Team/Billing ledgers get `overflow-x-auto` + `min-w` |
| Chart readability | Value formatting, rounded bars, muted grid/axis, animation disabled for stable capture |
| Status meaning becoming ambiguous after re-palette | Green reserved for success/ready; coral for seated; violet for bill; amber for cleaning |
