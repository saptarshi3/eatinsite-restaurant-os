# Design System — TableFlow Restaurant OS

Implementation: `tailwind.config.js`, `src/index.css`, `src/components/common/ui.tsx`.
No second theme system exists; all colours come from the Tailwind theme (no scattered hex values
except the chart series, which are documented below).

## Colour tokens

| Token | Hex | Role |
|---|---|---|
| `cream-50` | `#FFFCF9` | Sidebar / elevated off-white |
| `cream-100` | `#FAF5EF` | Page canvas (`surface`), inset panels |
| `cream-200` | `#F4EBE1` | Inactive tracks, subtle fills |
| `cream-300` | `#EDDFD2` | Toggle off state, dividers on cream |
| `ink-950` | `#171210` | Dark hero base |
| `ink-900` | `#241C17` | Primary text, dark buttons |
| `ink-800` | `#3B312A` | Strong secondary text |
| `ink-700` | `#554A42` | Body emphasis |
| `ink-600` | `#6B5F57` | Inactive filter labels |
| `ink-500` | `#857971` | Secondary text |
| `ink-400` | `#A79C94` | Labels, placeholders, metadata |
| `ink-300` | `#CBC2BA` | Disabled / hairlines |
| `brand-500` | `#F97316` | Orange accent, CTA gradient start |
| `brand-600` | `#E85D04` | Focus outline, action emphasis |
| `brand-700` | `#C2410C` | Links on light surfaces |
| `brand-50/100` | `#FFF5EE` / `#FFE8D9` | Active nav, warm tinted surfaces |
| `coral-500` | `#F4657A` | CTA gradient end, danger emphasis |
| `coral-600` | `#E4485F` | Destructive actions / errors |
| `mint-500/700` | `#2F9E6E` / `#14724D` | Success, ready, paid, positive trend |
| `amber-*` | Tailwind amber | Cleaning, warnings, pending review |
| `violet-*` | Tailwind violet | Bill due, payment-pending context |
| `blue-*` | Tailwind blue | Browsing, new orders, information |
| `line` | `#EFE6DC` | Hairline borders and table rules |

Gradients:
- `.gradient-warm` — `135deg #FF9A57 → #FB7185 → #F4657A` (primary CTA, revenue summary, ETA).
- `.gradient-ink` — `150deg #2C221B → #171210` (demo hero, waiter shift card, bill header, kitchen mark).

Chart series: last bar = `#F4657A`, other bars = `#FFD2B5`; secondary series `#241C17`; axis text
`#A79C94`; tooltips use white with `line` border. These are the only literal colour values in TSX.

## Typography

| Role | Class / spec | Face |
|---|---|---|
| Display (guest brand moments, demo hero) | `font-display`, 34–52px, 600, line-height 1.02–1.1 | Fraunces |
| Page title | `.page-title` — 26px mobile / 32px desktop, 800, tracking −0.02em | Manrope |
| Section title | `.section-title` — 18px, 800 | Manrope |
| Card heading | 15–16px, 800 | Manrope |
| Body | 14px, 400–500, line-height 1.5 | Manrope |
| Supporting text | `.muted` — 14px, `ink-500` | Manrope |
| Metadata / table labels | 10–11px, 700–800, uppercase, tracking 0.12–0.18em | Manrope |
| Numbers / money | `.num` — 800, tabular-nums, tracking −0.03em | Manrope |
| Button label | 13–14px, 700 | Manrope |
| Status label | `.chip` — 11px, 700 | Manrope |

Base UI font stack: `Manrope, Inter, system-ui, -apple-system, Segoe UI, Roboto, sans-serif`.
Loaded from Google Fonts with `Fraunces` display weights 500–700 and `Manrope` 400–800.

## Spacing

Tailwind's 4px base; the working scale is 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
Page padding: 16px mobile → 24px tablet → 32px desktop. Card padding: 20px mobile → 24px desktop.
Vertical rhythm between page sections: 20px (`mt-5`) and 24px (`mt-6`).

## Radius

| Element | Radius |
|---|---|
| Buttons, chips, filters, quantity steppers | full (pill) |
| Inputs | 16px (`rounded-2xl`) |
| Tiles / inner panels | 16px |
| Cards, modals, mobile hero panels | 24px (`rounded-3xl`) |
| Bottom sheets / brand panel | 32px (`rounded-4xl`) |

## Shadows

- `shadow-card`: `0 1px 2px rgba(36,28,23,.04), 0 10px 30px -22px rgba(36,28,23,.25)`
- `shadow-pop`: `0 24px 60px -24px rgba(36,28,23,.35)` (modals, phone frame)
- Warm CTA shadow: `0 10px 24px -12px rgba(244,101,122,.75)`

## Components

| Component | Variants / notes |
|---|---|
| `BrandLogo` | Gradient gastronomy mark + wordmark + “RESTAURANT OS” caption; `compact` |
| `PageHeader` | Optional eyebrow, title, subtitle, action slot; wraps on mobile |
| `SectionCard` | Titled / untitled, optional action, `padded` |
| `StatCard` | Tones: orange, green, blue, amber, purple, red; string or node sub-label |
| `IconTile` | 40px rounded tinted icon container |
| `StatusChip` | 7 table statuses via shared palette; dot + label |
| `FilterPills` | Pill filters with counts, dark active state |
| `SearchField` | Input with leading search icon and label |
| `EmptyState` | Icon tile, title, note, optional action |
| `Modal` | Centered desktop, bottom-sheet mobile, backdrop blur, named close control |
| `Toggle` | 11×6 track, dark active, `aria-pressed` |
| `QtyStepper` | Normal + small, labelled ± controls |
| `VegDot` | Vegetarian / non-vegetarian marker |
| `Trend` | Positive/negative delta with direction icon |
| `MobileShell` | 430px frame, tonal body, sticky footer or bottom nav |
| `WaiterBottomNav` | Icon + label, active tinted pill, unread dot |
| `.chip-*` | red, green, blue, purple, amber, orange, neutral |
| `.btn-*` | primary (gradient), dark, outline, ghost, danger, `btn-sm` |
| `.input` | 16px radius, cream fill, brand focus ring |
| `.nav-link` | Default + `nav-link-active` grouping |

## Interaction states

- **Buttons**: hover (brightness / tint), active (slight darken / scale on mobile cards), focus-visible
  (2px `brand-600` outline offset 2), disabled (50% opacity + not-allowed).
- **Inputs**: default cream, focus white + brand border + 4px brand ring, invalid expressed with
  coral helper text (onboarding), placeholder `ink-400`.
- **Forms**: submitting/loading states are not applicable — all operations are synchronous local store
  writes. Validation errors render inline (`WaiterOnboarding`).
- **Data pages**: empty, filtered-empty, populated; errors cannot occur without a backend, so no
  fabricated error screens were added.
- **Navigation**: hover, active, focus-visible, drawer open/closed, mobile/desktop.
- **Motion**: 200ms ease-smooth transitions on interactive elements; chart animation disabled; no
  decorative animation beyond the notification ping. `prefers-reduced-motion` collapses all
  transitions/animations to near-zero.

## Responsive behaviour

| Breakpoint | Behaviour |
|---|---|
| < 640px | Single column; drawer navigation; stacked cards; menu rows; full-bleed mobile shell |
| 640–1024px | 2-column stat grids; sidebar hidden, top bar retained; kitchen columns stack |
| 1024px+ | Persistent 258px sidebar; 3-column working grids; kitchen three-column board |
| 1280px+ | Max content width 1240–1440px; 4-column KPI row |

Verified at 390px for overflow (`scrollWidth === clientWidth`). Layouts were also inspected at 1280
and 1440.

## Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `section`, `article`, `table`).
- Every icon-only control has `aria-label`; filters expose `aria-pressed`; the drawer and modal are
  named dialogs.
- Visible `:focus-visible` outline globally.
- Colour is never the only status cue: statuses pair a dot with a text label.
- Body text contrast exceeds 4.5:1 on cream/white; metadata uses `ink-400` only for non-essential
  labels.
