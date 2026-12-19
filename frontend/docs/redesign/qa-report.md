# QA Report

Date: 26 November 2026 · Build: local Vite dev server + production build
Environment: Windows, Chromium preview at 1440/1280/390 px.

## Checks run

| Check | Command | Result |
|---|---|---|
| TypeScript (project build mode) | `npx tsc -b` | ✅ exit 0, no diagnostics |
| Production build | `npm run build` | ✅ exit 0 — `dist/index.html` 0.98 kB, CSS 47.60 kB (8.12 kB gzip), JS 735.70 kB (203.16 kB gzip); chunk-size warning only (pre-existing Recharts weight) |
| Dev server | `npm run dev -- --host 127.0.0.1 --port 5173` | ✅ ready, SPA routes answer 200 |
| Horizontal overflow at 390 px | `document.documentElement.scrollWidth vs clientWidth` on guest orders | ✅ 379 = 379, no overflow |
| Console/runtime errors | Browser logs during navigation | ✅ none from the app (only the Vite HMR client) |

## Functional flow tested end-to-end

Sequence performed in the live preview against the existing store:

1. `/guest/t/T14` → opened **Veg biryani** → added to cart → cart total ₹260.
2. **Place order** → navigated to `/guest/t/T14/orders`, confirmation shows **Order #1047**, ₹260,
   table 014. ✅
3. `/kitchen/orders` → **Accept order** on the new ticket. ✅
4. Guest tracking reloaded → progress advanced to **Being prepared**. ✅
5. **Request my bill** → **View bill & pay** → **Pay ₹273.00** (UPI).
   Bill **BILL-1005**, subtotal ₹260, GST ₹13, total ₹273, status **PAID**, receipt rendered. ✅
6. `/owner/floor` → selected **T14** → status **Cleaning**, paid bill shown, “Mark cleaned → free”
   available. ✅
7. **Mark cleaned → free** → table status **Ready**, waiter cleared, activity updated. ✅
8. `/owner/settings` → **Reset demo** restores seeded data. ✅

This exercises the highest-risk flow through five screens and four store actions
(`createOrderBatch`, `setOrderStatus`, `requestTableBill`, `completeDemoPayment`, `markTableCleaned`,
`resetDemo`). No handler was lost in the rewrite.

## Screens visually inspected

| Screen | Width | Evidence |
|---|---|---|
| `/demo` role chooser | 1280 | `final-screenshots/demo-gate.png` |
| `/owner/dashboard` | 1440 | `final-screenshots/owner-dashboard.png` |
| `/owner/floor` | 1280 | `final-screenshots/owner-floor.png` |
| `/owner/menu` | 1280 | `final-screenshots/owner-menu.png` |
| `/owner/team` | 1280 | `final-screenshots/owner-team.png` |
| `/kitchen/orders` | 1440 | `final-screenshots/kitchen.png` |
| `/waiter/home` | 390 | `final-screenshots/waiter-home.png` |
| `/guest/t/T08` | 390 | `final-screenshots/guest-menu.png` |
| `/guest/t/T08/orders` | 390 | `final-screenshots/guest-orders.png` |
| `/guest/t/T08/bill` | 390 | `final-screenshots/guest-bill.png` |
| `/owner/billing` (mobile) | 390 | `final-screenshots/owner-billing-mobile.png` |
| Owner mobile navigation drawer | 390 | `final-screenshots/owner-mobile-drawer.png` |

Baseline equivalents (`baseline-screenshots/owner-dashboard.png`, `guest-menu.png`) were captured
before any change. Comparison confirms: warm canvas instead of cool grey, stronger dashboard focal
point, branded guest hero, clearer dish cards, full mobile navigation.

A sign bug found during visual review was fixed: a negative week-over-week change was rendered with a
“+” and an up arrow. It now shows a coral down arrow and “−38% vs. last week” consistently in the
stat card, revenue summary and chart header. TypeScript and the production build were rerun after the
fix.

## Not verified / known limitations

- **Not visually inspected**: owner Orders, Billing, Reports, Settings at final state; waiter tables,
  table service, requests, onboarding, profile; guest dish customisation, cart, booking; login and 404.
  They compile and share the same components, but they were not screenshotted after the redesign.
- **Not click-tested**: approve/reject staff, suspend, add/edit/delete dish, add table, seat guests,
  assign waiter, request acknowledgement, waiter add-items, table filter, sound toggle, onboarding
  form. Handler wiring was verified by inspection against the preserved store signatures.
- **No automated tests**: the repository has no test runner, so no unit/component/E2E suites exist to
  run. Nothing was added (out of scope).
- **No visual regression tooling**: manual screenshot comparison only.
- **Pre-existing defects preserved** (documented in the feature matrix): suspended staff cannot be
  reactivated from the UI, dashboard “orders today” adds a demo offset of 40, failed order creation is
  silent, Split payments are absent from the reports method chart, shared cart is single-browser.
- **No food photography**: the repo has no image assets; dishes use generated gradient tiles with
  meaningful diet/initial labels rather than unrelated stock photos.
- **No auth enforcement**: this demo intentionally has no real authentication, OTP or payment
  processing; those screens remain simulations.

## Responsive notes

- Owner desktop ≥1024 px: persistent sidebar + two/three-column grids.
- Owner mobile: top bar + hamburger drawer exposing every module (previously only five of eight were
  reachable).
- Kitchen: three columns ≥1024 px, single stacked columns below.
- Waiter/guest: 430 px mobile frame, sticky footer CTA or bottom nav; category rails scroll inside
  their own container so the page never overflows.

## Result

TypeScript and production build pass; the primary multi-role flow works end-to-end; the redesigned
screens are visually consistent with the reference direction. Remaining gaps are coverage limitations
and the pre-existing defects listed above — no intentional feature was removed.

## Table Games addendum (26 Nov 2026)

Checks: `npm test` (7 files, 67 tests) pass; `npx tsc -b` exit 0; `npm run build` exit 0 (CSS
53.51 kB, JS 876.05 kB). Browser runs covered the order invite, all four games, both modes, a
two-tab room (join, readiness, start, demo participant, answer/reveal/score sync), the drawing canvas
with pointer events, results/replay/return-to-order, and zero horizontal overflow at 320/390 px.

Not verified: genuine cross-device multiplayer (not possible without a server and explicitly not
claimed in the UI), landscape/tablet game layouts, real screen-reader traversal. See
[`table-games.md`](./table-games.md) for the full verification list.
