# Reference Analysis

## Sources inspected

1. **Existing codebase** — the authority for functionality (see `feature-preservation-matrix.md`).
2. **Original Figma exports** — 13 screens, previously inventoried in
   `docs/design-reference-inventory.md`: owner dashboard, floor management, kitchen orders, menu,
   staff & payments, QR menu, dish customisation, shared cart, order tracking/payment, reservations
   preview, waiter home, waiter table service, waiter onboarding.
3. **Cuisine Restaurant Management case study** — `screencapture-behance-…Case-Study…pdf`, all 21
   pages. Pages were rendered to PNG at 72 dpi into `docs/redesign/reference-pages/` and inspected
   visually (brand pages 1–3, journey pages 4–9, admin pages 10–13, customer pages 14–16, mobile
   journeys 17–19, closing pages 20–21).

No Cuisine logo, name, brand asset, screenshot, statistic or testimonial was copied.

## What the case study actually shows

- A warm off-white / cream canvas with white cards and almost no visible borders.
- A soft orange-to-coral gradient used sparingly but decisively: hero headline accents, revenue
  summary cards, primary CTAs and promotional blocks.
- A white/cream sidebar with a small wordmark, a language selector, and grouped navigation; the
  active item is a warm tinted pill, not a saturated block.
- A compact top bar: restaurant name, date range, search, notifications, and a small user chip.
- A dashboard built from a row of four small KPI tiles (icon + label + number), a large revenue
  summary, small revenue/order trend charts, recent-order tables and top-selling lists.
- Admin tables with small uppercase column labels, generous row height, status pills and row actions.
- Strong serif display type on customer-facing screens, paired with a geometric sans for UI.
- Customer flows: dark branded restaurant header, category rails, large food cards, sticky cart bars,
  step-based checkout, clear order tracking and receipts.
- Mobile layouts that are genuinely re-composed (stacked cards, bottom sheets, sticky CTAs), not
  squeezed desktop layouts.

## What was borrowed (and where)

| Reference idea | Applied to |
|---|---|
| Cream canvas + white cards + hairline dividers | Global `cream`/`line` tokens, all cards and tables |
| Orange→coral gradient as a single emphasis device | Primary buttons, dashboard revenue card, waiter shift card, guest order ETA, payment CTA |
| Grouped sidebar with tinted active pill | `OwnerLayout` (Operations / Management / Business) |
| Compact top bar with workspace breadcrumb, date, bell, user chip | `OwnerLayout` top bar |
| Four-tile KPI row | Owner dashboard, reports |
| Revenue summary + trend chart pairing | Owner dashboard, reports |
| Small uppercase column labels + status pills | Menu, Team, Billing, Orders, Kitchen |
| Serif display for brand moments, geometric sans for UI | `Fraunces` for guest hero/dish/bill, `Manrope` for all UI |
| Dark branded restaurant header | Guest menu |
| Sticky cart bar / sticky checkout CTA | Guest menu, dish customisation, cart |
| Category rail, large dish cards, dietary markers | Guest menu |
| Step-based tracking + receipt card | Guest order tracking, guest bill |
| Mobile re-composition (drawer, stacked cards, bottom nav with icons) | Owner mobile, waiter, guest |

## What was preserved from the original product

- `TableFlow` name, `The Garden Table` restaurant identity, Kolkata context, ₹ currency, 5% GST.
- The 7 table statuses and their pastel semantics (ready=green, browsing=blue, seated=red/coral,
  bill due=violet, cleaning=amber, reserved=orange).
- 24-table floor map, 12-table dashboard snapshot, 5 waiters, 3 pending applications.
- All screen structures that carry business logic: menu grid/editor, team approval cards, billing
  ledger, kitchen three-column board, waiter tabs, guest stepper.
- Phone-first waiter and guest experiences; desktop-first owner and kitchen.
- Gradient placeholder tiles for dishes (no photography exists in the repository).

## Deliberate global changes

- **Accent**: the established accent was deep green. To follow the supplied reference direction the
  palette was re-tuned to warm orange/coral, while keeping the TableFlow wordmark, gastronomy mark and
  all identity text. Green now carries “ready/success” meaning only, which strengthens status clarity.
- **Typography**: Inter was replaced by Manrope (UI) + Fraunces (customer-facing display) because the
  reference's pairing is a defining part of its character. Font weights and line heights were mapped to
  explicit roles to keep the UI consistent.
- **Radius/shadow**: `rounded-3xl` cards and a softer, longer shadow; pills for actions.

## What was intentionally not borrowed

- Cuisine's modules that do not exist here (coupons, inventory, payroll, marketing site, reviews, FAQ).
- Its marketing-page composition for the QR experience — the guest flow remains a transactional menu.
- Invented business metrics, testimonials or performance claims.
- Full screenshots as interface artwork.

## Role-specific direction

- **Owner**: desktop information density, summary-first dashboard, grouped nav, table-first data.
- **Kitchen**: full-width queue, high-contrast ticket actions, no decorative chrome.
- **Waiter**: thumb-sized rows, dark shift summary, bottom navigation with icons.
- **Guest**: brand-led dark hero, editorial serif, sticky cart, receipt-style bill.
