# Restaurant OS — Context

## Project
Full-featured Restaurant Management + QR Ordering frontend ("TableFlow").
Location: `C:\Users\sapta\Desktop\infinitycorp\frontend`

## Phase 0 findings
- The project directory originally contained **only the 13 Figma JPG exports** — there was NO existing
  frontend project (no package.json, no src/). A fresh Vite + React + TypeScript project was therefore
  scaffolded inside this directory (not a nested second project).
- All 13 reference images were individually opened and inspected. See `docs/design-reference-inventory.md`.

## Design system extracted from references
- Brand: "TableFlow — Restaurant Manager". Logo: dark-green rounded square with "T".
- Surfaces: white cards, subtle borders (`#E5E7EB`-like), page background `#F6F7F6`.
- Primary: deep green `#166B4A` (buttons, active nav). Active nav pill: soft green `#DCEEE3`.
- Status palette (soft pastel chips): red/seated, green/ready, blue/browsing, purple/bill-due,
  amber/cleaning-or-pending, orange/reserved, deep green for success.
- Typography: Inter, bold black headings, gray secondary text.
- Desktop (owner/kitchen): left sidebar 260px + content. Mobile (guest/waiter): phone-frame layout
  with sticky bottom bars / bottom nav.
- Currency: ₹ (Indian market, GST 5% estimated on food).

## Roles
1. Owner (desktop-first): dashboard, floor, orders, menu, team, billing, reports, settings.
2. Kitchen (tablet/desktop): 3-column order queue.
3. Waiter (mobile): shift home, tables, table service + cleaning, onboarding.
4. Guest (mobile): QR menu → customize → shared cart → track → pay. Reservations = Phase 3 preview.

## Key constraints
- Frontend only. No backend. All money/OTP operations simulated.
- Shared Zustand store persisted to localStorage drives ALL roles (single source of truth).
- Table state machine enforced centrally (see store/tableMachine).
- Cart is shared per table (demo: same browser session; no real multi-device sync claim).
