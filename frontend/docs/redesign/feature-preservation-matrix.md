# Feature Preservation Matrix — Restaurant OS (TableFlow)

Audited from the existing codebase at `frontend/` before any visual change.
Data source for every feature is the single Zustand store `src/store/useStore.ts`
(persisted to `localStorage` key `tableflow-demo-v1`). There is no backend in this build.

Legend: **Working** = code path wired end-to-end in the demo store. No feature was deleted or
renamed during the redesign.

| Existing feature | Route | Current status | Existing actions | Data source | Must preserve |
|---|---|---|---|---|---|
| Role chooser (demo gate) | `/demo` | Working | Open owner, kitchen, waiter or guest experience; go to waiter registration; open sign-in placeholder | Static + links | Yes |
| Sign-in placeholder | `/login` | Working (placeholder) | Navigate to demo gate | Static | Yes |
| Owner dashboard | `/owner/dashboard` | Working | View KPI cards, weekly revenue chart, first 12 table states, activity feed, orders in progress, quick links to menu/team/billing/floor/kitchen/orders | `tables`, `payments`, `orders`, `weeklySales`, `activity`, derived selectors | Yes |
| Floor map | `/owner/floor` | Working | Select table, add table, change shift filter (UI only), seat guests (guests + waiter), assign waiter, create bill for occupied table, mark cleaned, open orders; legend | `tables`, `orders`, `bills`, `users`; actions `addTable`, `seatGuests`, `assignWaiter`, `requestTableBill`, `markTableCleaned` | Yes |
| All orders | `/owner/orders` | Working | Filter by status with counts, read item lines and totals, open table service | `orders` | Yes |
| Menu management | `/owner/menu` | Working | Search, category filter, availability toggle (updates guest menu), add dish, edit dish (name, category, description, price, prep time, diet, spice, allergens, card colour, caption, availability), delete dish with confirm | `menu`; actions `addMenuItem`, `updateMenuItem`, `deleteMenuItem` | Yes |
| Team approvals | `/owner/team` | Working | Approve application, reject with reason, invite dialog (registration link + invite code), suspend waiter, reactivate (see known issue), record counter cash against a pending payment | `users`, `payments`; actions `approveApplication`, `rejectApplication`, `suspendStaff`, `reactivateStaff`, `recordCounterPayment` | Yes |
| Billing & collection | `/owner/billing` | Working | View pending bills with line items/GST/total, collect payment via UPI/Cash/Card/Split (simulated), full bill ledger | `bills`, `payments`; `completeDemoPayment` | Yes |
| Reports | `/owner/reports` | Working | Weekly sales chart, payments-by-method chart, top dishes by revenue | `weeklySales`, `payments`, `orders` | Yes |
| Settings | `/owner/settings` | Working | Restaurant profile read-out, kitchen sound toggle, reset demo data, build notes | `soundOn`, `resetDemo`, `RESTAURANT` | Yes |
| Kitchen queue | `/kitchen/orders` | Working | Accept order (NEW→PREPARING), mark ready (→READY), mark served (→SERVED), filter by table, sound toggle + Web-Audio beep on new orders, live counters | `orders`; `setOrderStatus`, `soundOn`, `toggleSound` | Yes |
| Kitchen scope | `/kitchen` | Working | Redirect to `/kitchen/orders` | Router | Yes |
| Waiter shift home | `/waiter/home` | Working | Greeting, shift stats, open requests for assigned tables, table list with state and status, bottom navigation | `users`, `tables`, `orders`, `requests` | Yes |
| Waiter table list | `/waiter/tables` | Working | Own tables + other active tables, open table service | `tables`, `users` | Yes |
| Waiter table service | `/waiter/tables/:tableId` | Working | Order / Service / Bill tabs; per-item status; add items on behalf (cart + order batch); acknowledge/resolve requests; view bill; mark bill paid at counter (cash); mark cleaned and free; free browsing table | `tables`, `orders`, `requests`, `bills`, `menu`; `addToCart`, `createOrderBatch`, `acknowledgeRequest`, `resolveRequest`, `completeDemoPayment`, `markTableCleaned`, `freeTable` | Yes |
| Waiter requests inbox | `/waiter/requests` | Working | Acknowledge/resolve requests across assigned tables, status colouring | `requests`, `tables` | Yes |
| Waiter onboarding | `/waiter/onboarding` | Working | Invite-code + 10-digit phone validation, demo OTP `1234`, name/email, simulated ID upload, submit application (creates PENDING user), pending confirmation | `users`; `submitWaiterApplication`, `RESTAURANT` | Yes |
| Waiter profile | `/waiter/profile` | Working | Read-only staff details, assigned table count, role switch link | `users`, `tables` | Yes |
| Guest QR menu | `/guest/t/:tableCode` | Working | QR session (`FREE→BROWSING`), search, category tabs, popular section, availability/sold-out, open dish, cart bar | `tables`, `menu`, `carts`; `createTableSession`, `cartTotals` | Yes |
| Dish customisation | `/guest/t/:tableCode/item/:itemId` | Working | Portion variant pricing, spice level, add-ons, quantity 1–9, kitchen note, dynamic total, add to shared cart | `menu`, `carts`; `addToCart` | Yes |
| Shared table cart | `/guest/t/:tableCode/cart` | Working | Shared-cart notice, quantity change/remove, subtotal + 5% GST estimate, place order (blocked when bill requested), availability re-check, empty state | `carts`, `menu`, `tables`, `bills`; `cartTotals`, `updateCartQty`, `removeCartLine`, `createOrderBatch`, `orderingLocked` | Yes |
| Order tracking | `/guest/t/:tableCode/orders` | Working | Live 4-step progress, estimated time, item list, call waiter, request bill (locks ordering), open bill/pay | `orders`, `requests`, `bills`; `createServiceRequest`, `requestTableBill` | Yes |
| Guest bill & payment | `/guest/t/:tableCode/bill` | Working | Bill lines, subtotal/GST/total, UPI/Card/Cash/Split selection, simulated payment, receipt, paid state | `bills`, `payments`; `completeDemoPayment` | Yes |
| Reservations preview | `/guest/book` | Working (preview) | Guest count, date, time selection, deposit explanation; submit intentionally disabled for a later release | `tables`; static preview | Yes |
| Guest entry redirect | `/guest` | Working | Redirect to `/guest/book` | Router | Yes |
| Not found | `*` | Working | Return to demo gate | Router | Yes |
| Cross-role flow | all | Working | Guest order → kitchen/owner/waiter; kitchen status → guest stepper/waiter chips; bill → payment → cleaning → free table; menu availability → guest; onboarding → owner approvals | Shared store | Yes |
| Persistence | all | Working | Demo state persisted to localStorage and reset from Settings | Zustand persist | Yes |

## Deliberately unchanged

- Table state machine and its allowed transitions (`src/utils/format.ts`).
- GST rate (5%), currency formatting (₹, en-IN) and bill/subtotal calculations.
- Order status vocabulary (NEW / PREPARING / READY / SERVED) and flow.
- Payment methods (UPI / Cash / Card / Split) and the simulated nature of payment.
- Role-specific access model (there is no real auth in this demo; routes remain open).
- Every existing route path, including deep links such as `/guest/t/T08/item/m-paneer-tikka`.
- All demo seed data, IDs, invite code (`GARDEN-TBL`) and demo OTP (`1234`).

## Known pre-existing issues (documented, not caused by the redesign)

1. **Suspend is a dead end** — `activeStaff()` only returns `status === "ACTIVE"`, so a suspended
   waiter disappears from the list and the existing "Reactivate" branch cannot be reached from the
   UI. Behaviour was preserved; a fix would require a separate product decision.
2. **Seeded “orders today” offset** — the dashboard selector returns `orders.length + 40`, a demo
   figure, not a real count. Preserved deliberately.
3. **Order failure has no feedback** — `createOrderBatch` returns `null` when an item became
   unavailable; the cart stays but no message is shown. Preserved.
4. **Bill excludes NEW orders** — `requestTableBill` only bills orders that are not NEW. Preserved.
5. **Reports method chart** — Split payments are not represented in the by-method chart (only UPI,
   Cash, Card). Preserved.
6. **Single-browser shared cart** — the “shared table cart” is shared within one browser session,
   not across devices. This is a documented demo limitation, not a regression.
7. **No real auth, SMS, payments or multi-device sync** — out of scope for the frontend demo.
