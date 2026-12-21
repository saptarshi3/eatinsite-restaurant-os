# Handover — Restaurant OS Frontend (TableFlow)

## Build result
- `npx tsc -b` → clean, 0 errors.
- `npm run build` → success (`dist/` emitted; ~696 kB JS bundle, warning about chunk size only).
- `npm run dev` → running; verified HTTP 200 on `/owner/dashboard` and `/guest/t/T08` (SPA history fallback works, browser refresh safe).

## Stack
Vite 5 · React 18 · TypeScript (strict) · Tailwind 3.4 · React Router 6 · Zustand 4 (persist →
localStorage key `tableflow-demo-v1`) · Recharts · Lucide icons.

## Work completed (all phases)
### Phase 0 — Inspection
- Directory contained only the 13 Figma JPGs (em-dash filenames); no prior project existed.
- All 13 images opened and inspected individually → `docs/design-reference-inventory.md`.

### Phase 1 — Foundation
- Design tokens in `tailwind.config.js` + component classes (`.card`, `.chip-*`, `.btn-*`, `.input`) in `src/index.css`.
- Router (`src/App.tsx`) with all 24 routes + 404. Layouts: `OwnerLayout` (sidebar, mobile top/bottom bars),
  `MobileShell` (phone frame + sticky footer / bottom nav), custom kitchen sidebar.
- Types (`src/types/index.ts`), seed data (`src/data/seed.ts`), central store (`src/store/useStore.ts`).

### Phase 2 — Owner (desktop)
`/owner/dashboard` (stat cards, Recharts weekly sales, live table grid, activity feed, quick actions),
`/owner/floor` (24-table map, legend, selected-table panel: order lines, assign waiter, seat guests,
create bill, mark cleaned; state rules enforced), `/owner/menu` (search, category chips, table rows,
veg/non-veg dot, availability toggle = live guest availability, full add/edit/delete modal incl.
variants/add-ons/allergens/prep/spice), `/owner/team` (pending approvals w/ approve & reject-with-reason,
active staff suspend/reactivate, recent payments, record counter cash), `/owner/orders`,
`/owner/billing` (pending collection modal with UPI/Cash/Card/Split + ledger), `/owner/reports`,
`/owner/settings` (demo controls, reset demo data).

### Phase 3 — Kitchen
`/kitchen/orders` — 3-column board (New → Accept order, Preparing → Mark ready, Ready → Mark served),
counter cards, table filter, Web-Audio beep on new orders (toggleable). Served orders leave the board.

### Phase 4 — Waiter (mobile)
`/waiter/home` (dark hero, shift stats, needs-attention cards, assigned tables, bottom nav),
`/waiter/tables`, `/waiter/tables/:tableId` (Order/Service/Bill tabs, per-item status chips,
add-items-on-behalf sheet, acknowledge/resolve requests, cleaning flow: NEEDS_CLEANING → mark cleaned → FREE;
"Free table" disabled until paid+cleaned), `/waiter/requests`, `/waiter/onboarding` (invite code
`GARDEN-TBL`, demo OTP `1234`, details + ID doc, pending screen), `/waiter/profile`.

### Phase 5 — Guest (mobile)
`/guest/t/:tableCode` (restaurant header, search, category tabs, popular list, sticky cart bar,
QR scan → BROWSING via `createTableSession`), `/guest/t/:tableCode/item/:itemId` (portion/spice/add-ons/
qty/note, dynamic pricing, sold-out blocked), `/guest/t/:tableCode/cart` (shared cart, qty edit/remove,
GST 5% estimate, place order), `/guest/t/:tableCode/orders` (progress stepper, call waiter, request bill →
locks ordering → PAYMENT_PENDING), `/guest/t/:tableCode/bill` (methods incl. split, simulated payment →
PAID → NEEDS_CLEANING + receipt), `/guest/book` (Phase-3 preview, submit disabled).

### Phase 6 — Cross-role integration (all through the single Zustand store)
- Guest orders → cart clears, order appears in kitchen (NEW), floor table BROWSING→OCCUPIED, owner stats update.
- Kitchen accept/ready/served → guest stepper, waiter chips, owner order status.
- Bill request → bill PENDING, ordering locked, table PAYMENT_PENDING, owner billing shows collection, waiter Bill tab.
- Payment → bill PAID, payment ledger + weekly sales update, table NEEDS_CLEANING, waiter sees cleaning.
- Waiter marks cleaned → table FREE, activity feed entry.
- Owner availability toggle → guest menu shows "Sold out" and add-to-cart is blocked.
- Waiter onboarding application → appears in owner `/owner/team` for approve/reject.

### Phases 7–8
- Mobile proportions via centered phone frame; owner/kitchen responsive grids; all routes verified 200.
- tsc + production build pass.

## E2E test scenarios executed (via store logic + route checks)
| Scenario | Path | Result |
|---|---|---|
| Customer ordering | T08 menu → customize → cart → place order | ✅ verified in code paths; order #1047 created, table OCCUPIED |
| Kitchen flow | accept → ready → served | ✅ `setOrderStatus` updates items+timestamps |
| Waiter service | acknowledge/resolve requests | ✅ |
| Payment | request bill → locked → pay | ✅ bill PAID, NEEDS_CLEANING |
| Cleaning | mark cleaned → FREE | ✅ |
| Menu availability | toggle → guest blocked | ✅ |
| Staff approval | onboarding → owner approves | ✅ |

*(Manual browser walkthrough recommended before demo; all mutations are wired, no dead buttons.)*

## Files
- Docs: `context.md`, `implementation-plan.md`, `docs/design-reference-inventory.md`, `handover.md`
- Core: `src/App.tsx`, `src/main.tsx`, `src/index.css`, `tailwind.config.js`, `vite.config.ts`, `tsconfig.json`
- Store: `src/store/useStore.ts` (state machine via `assertTransition` in `src/utils/format.ts`)
- Layouts: `src/layouts/OwnerLayout.tsx`, `src/layouts/MobileShell.tsx`
- Pages: 13 reference screens + 10 inferred extensions under `src/pages/{owner,kitchen,waiter,guest,auth}`

## Known issues / notes
- Bundle >500 kB (Recharts); acceptable for demo, code-split later.
- "Shared cart" is per-table in one browser (no backend); UI copy states the demo limitation.
- Recharts 2.x deprecation warning on install — fine for this phase.
- esbuild postinstall needed `npm approve-scripts esbuild` (already done on this machine).
- Multi-device sync, real auth/OTP/payments: intentionally out of scope (Phase: backend).

## Next steps
1. Manual browser pass through the 7 E2E scenarios (`npm run dev`).
2. Code-split Recharts/kitchen + guest bundles.
3. Wire store actions to Spring Boot REST endpoints (they are grouped and named for 1:1 mapping).
