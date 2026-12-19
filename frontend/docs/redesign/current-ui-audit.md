# Current UI Audit (pre-redesign)

Audit of the existing frontend before changes. Evidence: source inspection of all 33 source files
plus baseline screenshots in `docs/redesign/baseline-screenshots/`
(`owner-dashboard.png`, `guest-menu.png`, captured at 1440×900 and 390×844).

## Stack and structure

- Vite 5 · React 18 · TypeScript (strict) · Tailwind 3.4 · React Router 6 · Zustand 4 · Recharts · Lucide.
- 33 source files, 12 pages under `src/pages/{owner,kitchen,waiter,guest,auth}`.
- Single domain store (`useStore`) with 9 persisted collections and all cross-role behaviour.
- No test framework configured. Build is `tsc -b && vite build`.

## Design tokens (before)

| Token | Value |
|---|---|
| Page background | `#F6F7F6` (cool grey-green) |
| Card | White, `rounded-2xl`, `border-gray-100`, shadow `0 1px 2px` |
| Brand | Deep green `#166B4A` + `#DCEEE3` active-nav tint |
| Text | `#111827` / `#6B7280` / `#9CA3AF` |
| Font | Inter 400–800 |
| Status colours | Tailwind default red/blue/purple/amber/orange pastels |

The palette was internally consistent but flat: nearly every surface was white on cool grey, the
only accent was green, and the reference direction (warm cream with orange/coral) was absent.

## Component audit

| Area | Finding |
|---|---|
| Shared UI (`components/common/ui.tsx`) | Only 10 primitives; hard-coded `h-4.5 w-4.5` classes that Tailwind does not generate (icons silently sized by default), emoji fallback in `EmptyState`, modal close button used a text `✕`, no focus-visible treatment |
| Buttons | Two variants (`btn-primary`, `btn-outline`), no dark/ghost/danger/size variants; destructive actions re-styled ad hoc per page |
| Stat cards | Icon and label shared one row; delta text passed as a raw node; no consistent numeric typography |
| Tables | Menu used a hand-built 12-column grid; Team and Billing tables had no horizontal scroll wrapper (narrow screens clipped columns) |
| Charts | Green monochrome bars, no value formatting on axes, legends inconsistently shown, no empty handling |
| Navigation | 260px white sidebar with 8 flat items; mobile exposed only the first 5 via a bottom bar, so Billing, Reports and Settings were unreachable on a phone; no drawer |
| Mobile shell | Fake iOS status bar (“9:41”) plus fixed phone frame, giving a prototype feel rather than a product feel |
| Guest menu | Restaurant identity was a single green “G” circle; food “images” were letter tiles on flat pastel blocks; no category scroll affordance |
| Waiter home | Dark green hero block, then three grey stat tiles; requests and tables were visually similar |
| Forms | Inputs on grey `bg-gray-50`; no consistent label class; modal field spacing varied |
| States | Buttons had hover/disabled; focus styles were browser defaults; loading states were not needed (synchronous local store) and none exist; empty states existed for orders/bills/cart/queue but not for menu search |
| Accessibility | Colour contrast generally fine, but focus indication was weak, several icon-only buttons had no accessible name, and the mobile bottom nav used 10px labels |

## Layout issues

- Floor map tiles were functional but visually noisy: coloured borders, chips and dot indicators all
  competed inside a small tile.
- Dashboard hierarchy was flat: four equal cards, then two equal cards, then two equal cards; the
  revenue story had no focal point.
- Guest menu at 390px was readable but the category row overflowed without a visible scroll hint and
  the header occupied most of the first viewport.
- Owner pages at 320–430px had cramped two-column rows (Menu grid collapsed awkwardly) and no drawer.

## Broken or fragile things found (not caused by redesign)

- Invalid `h-4.5 w-4.5` utilities in `ui.tsx` and `OwnerLayout`.
- Team “Suspend” removes the user from the active list, making Reactivate unreachable.
- Reports page contained an in-product developer note (“inferred extension…”).
- `GuestBook` mixed emoji and phase language in the interface.
- Baseline dashboard renders “↑ 38% vs. yesterday” twice in one card (sub-node duplication pattern).

## What was kept

- All logic, handlers, store actions, selectors, route paths, seed data and business rules.
- The `TableFlow` name, the restaurant identity (`The Garden Table`, Kolkata) and the “T”/gastronomy
  brand mark concept.
- Status vocabulary and the table state machine.
- Phone-first layout for waiter and guest; desktop-first layout for owner and kitchen.
