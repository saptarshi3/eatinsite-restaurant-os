# Output 12 — Recipely Customer QR Ordering Redesign

## Figma Reference Inspected
- File: `XHUWr3klnESIkcSaB3ZeSK` (`Recipely - Food Recipe Mobile App UI Kit`)
- Inspected frames & screenshots:
  - `701:871` — Home (greeting header, featured carousel, pill category chips, popular cards, curved bottom bar with center FAB)
  - `701:909` — Search (back header, rounded search input, category chips, popular mini-cards, Editor's Choice stacked row cards with `#042628` arrow buttons)
  - `701:949` — Details Scan (`300px` edge-to-edge food photography, floating `-mt-7` white detail sheet with drag handle, 2×2 info tiles, segmented tab control, quantity steppers)
  - `701:1067` — Account (profile/table summary card, 2-column favourite/hub grid, bottom navigation)

## Screens Implemented
Across the live QR dining flow (`/t/:token`, `/receipt/:token`) and the QR ordering suite (`/qr/:restaurantSlug/:tableToken/*`):
1. **QR Entry / Join**: Restaurant identity, detected table number, 6-character join-code form (`JOIN_CODE_REQUIRED`), table-busy state (`TABLE_BUSY`), and prominent `Start Ordering` action.
2. **Menu Home**: Time-of-day greeting, restaurant/table context, Featured dishes carousel (`264×172` `#70B9BE` cards), Category pill chips, and Popular Dishes horizontal carousel.
3. **Category Listing**: Scrollable category pill filters, Veg / Non-Veg diet filter pills, and Recipely-styled dish cards with inline quantity controls.
4. **Search**: Dedicated search screen with back header, rounded search input for dishes/ingredients/allergens, category chips, Popular Dishes mini-cards, and vertically stacked recommendation rows.
5. **Dish Details**: Edge-to-edge `300px` dish photo with floating close/favourite buttons, overlapping rounded white sheet with drag handle, prep time, expandable description, and 2×2 info tiles (Price, Diet, Spice, Prep Time).
6. **Dish Customisation**: Segmented `Customise` / `Dish Info` tabs, quantity stepper, kitchen instructions input (`maxLength={200}`), allergens/pairings, and `Add To Cart` action.
7. **Cart**: Mobile bottom sheet (`RecipelyBottomSheet`) with ordered items, price-update acceptance, per-item quantities, kitchen notes, and estimated subtotal.
8. **Review Order**: Mobile bottom sheet displaying server-quoted line items, subtotal, GST & taxes, total, estimated prep time, and `Place Order` CTA.
9. **Order Confirmation**: Confirmation banner with batch number and order ID.
10. **Live Order Tracking**: `RecipelyOrderTimeline` showing `Received`, `Accepted`, `Preparing`, `Ready`, and `Served` with estimated ready time.
11. **Order Served**: Served state actions (`View Bill` and `Order More`).
12. **Call Waiter**: Mobile bottom sheet with selectable requests (`Assistance`, `Water`, `Cutlery`), optional message, and `Send Request` CTA.
13. **Bill Summary**: Itemized bill, subtotal, GST (CGST/SGST breakdown), service charge, discount, round-off, total, paid/due amounts, `Request Bill`, and `GuestPayment` integration.
14. **Bill Request Confirmation & Digital Receipt**: Confirmation banner when `PAYMENT_REQUESTED` plus redesigned `LiveReceipt` (`/receipt/:token`) with PDF download and print actions.

## Components Reused or Created
- **Created**: `frontend/src/features/qr-ordering/components/RecipelyUI.tsx`
  - `RecipelyMobileFrame` (centered `430px` mobile shell on `#F2F6F6` desktop backdrop)
  - `RecipelyBottomNav` (curved white bottom dock with safe-area padding and center `#042628` floating action button)
  - `RecipelyCategoryChips`
  - `RecipelySectionHeader`
  - `RecipelyQuantityControl`
  - `RecipelyArrowButton`
  - `RecipelyBottomSheet`
  - `RecipelyOrderTimeline`
- **Reused & Updated**:
  - `QrShell`, `OrderTimeline`, `DishCard` (`DishImage`, `DishTile`), `useQrData`, `useRealtime`, `ConnectionState`, `GuestPayment`, `qrStore`, `useStore`.

## Files Changed
- `frontend/src/features/qr-ordering/components/RecipelyUI.tsx` (new)
- `frontend/src/features/qr-ordering/recipely.css`
- `frontend/src/features/live/LiveDining.tsx`
- `frontend/src/features/live/LiveReceipt.tsx`
- `frontend/src/features/qr-ordering/components/QrShell.tsx`
- `frontend/src/features/qr-ordering/pages/WelcomePage.tsx`
- `frontend/src/features/qr-ordering/components/OrderTimeline.tsx`

## Existing API Integrations Preserved
- `guestApi.scan`, `guestApi.join`, `guestApi.current`, `guestApi.menu`, `guestApi.cart`, `guestApi.cartItem`, `guestApi.quote`, `guestApi.order` (with idempotency key and safe retry), `guestApi.orders`, `guestApi.requests`, `guestApi.code`, `guestApi.bill`, `guestApi.requestBill`, `guestApi.help`, `guestApi.heartbeat`, `guestApi.receipt`.
- `useRealtime` WebSocket updates and `GuestPayment` flow.
- Owner, manager, waiter, kitchen, and Phase 3.1 routes/interfaces remain untouched.

## Test and Build Results
- `npm test` (`vitest run`): **9 test files passed, 82 tests passed** (including `OrderTimeline.test.ts` and `money.test.ts`).
- `npm run build` (`tsc -b && vite build`): **Passed** (`dist/index.html` 0.98 kB, `dist/assets/index-sEY-KfGN.css` 96.22 kB, `dist/assets/index-BfAp6W8C.js` 1,200.16 kB).

## Remaining Issues
- Live end-to-end verification against a running backend server and visual browser checks across 360px–430px viewports were not executed in this build-only environment.
