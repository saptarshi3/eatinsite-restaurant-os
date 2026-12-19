# Route Inventory — Restaurant OS (TableFlow)

Router: React Router 6, `BrowserRouter` (history fallback). No route paths were added, removed or
renamed during the redesign. Deep links and refreshes are preserved by Vite's SPA fallback.

| Path | Component | Layout | Required permission (demo) | Navigation entry | Major interactions |
|---|---|---|---|---|---|
| `/` | redirect → `/demo` | — | Public | — | — |
| `/demo` | `pages/auth/DemoGate` | Standalone split hero | Public | Root | Chooses role; links to waiter registration and sign-in |
| `/login` | `pages/auth/Login` | Standalone card | Public | Demo gate “Sign in” | Opens demo gate (no real auth) |
| `/owner` | redirect → `/owner/dashboard` | `OwnerLayout` | Owner (open in demo) | Sidebar “Overview” | — |
| `/owner/dashboard` | `pages/owner/Dashboard` | `OwnerLayout` | Owner | Sidebar → Operations → Overview | KPI read-out, revenue chart, floor snapshot, activity, quick actions |
| `/owner/floor` | `pages/owner/Floor` | `OwnerLayout` | Owner | Sidebar → Operations → Floor & tables | Select table, add table, seat guests, assign waiter, create bill, mark cleaned |
| `/owner/orders` | `pages/owner/Orders` | `OwnerLayout` | Owner | Sidebar → Operations → Orders (badge = open requests) | Status filters, open table |
| `/owner/menu` | `pages/owner/Menu` | `OwnerLayout` | Owner | Sidebar → Management → Menu | Search, categories, availability toggle, add/edit/delete dish |
| `/owner/team` | `pages/owner/Team` | `OwnerLayout` | Owner | Sidebar → Management → Team & payments (badge = pending) | Approve/reject, invite dialog, suspend, record counter payment |
| `/owner/billing` | `pages/owner/Billing` | `OwnerLayout` | Owner | Sidebar → Management → Billing | Collect pending bill, method selection, ledger |
| `/owner/reports` | `pages/owner/Reports` | `OwnerLayout` | Owner | Sidebar → Business → Reports | Read charts and top-dish ranking |
| `/owner/settings` | `pages/owner/Settings` | `OwnerLayout` | Owner | Sidebar → Business → Settings | Profile read-out, sound toggle, reset demo |
| `/kitchen` | redirect → `/kitchen/orders` | — | Kitchen (open in demo) | Owner sidebar “Kitchen display” / demo gate | — |
| `/kitchen/orders` | `pages/kitchen/KitchenOrders` | Kitchen header shell | Kitchen | Demo gate, owner sidebar | Accept / mark ready / mark served, table filter, sound toggle |
| `/waiter` | redirect → `/waiter/home` | — | Waiter (open in demo) | — | — |
| `/waiter/home` | `pages/waiter/WaiterHome` | `MobileShell` + bottom nav | Waiter | Demo gate | Open request, open table, see shift stats |
| `/waiter/tables` | `pages/waiter/WaiterTables` | `MobileShell` + bottom nav | Waiter | Waiter home “See all” | Open owned tables, view other active tables |
| `/waiter/tables/:tableId` | `pages/waiter/WaiterTableService` | `MobileShell` | Waiter | Table lists, owner orders link | Tabs, add items, acknowledge/resolve, pay cash, clean/free |
| `/waiter/requests` | `pages/waiter/WaiterRequests` | `MobileShell` + bottom nav | Waiter | Bottom nav | Acknowledge/resolve requests |
| `/waiter/onboarding` | `pages/waiter/WaiterOnboarding` | `MobileShell` | Public | Demo gate, owner invite dialog | Invite code, phone, OTP, details, ID upload, submit |
| `/waiter/profile` | `pages/waiter/WaiterProfile` | `MobileShell` + bottom nav | Waiter | Bottom nav | Read staff details, switch role |
| `/guest` | redirect → `/guest/book` | — | Public | — | — |
| `/guest/t/:tableCode` | `pages/guest/GuestMenu` | `MobileShell` | Public (QR) | Demo gate (Table 08) | Start browsing session, search, categories, open dish, cart bar |
| `/guest/t/:tableCode/item/:itemId` | `pages/guest/DishCustomize` | `MobileShell` + sticky CTA | Public (QR) | Menu dish row | Variant, spice, add-ons, quantity, note, add to cart |
| `/guest/t/:tableCode/cart` | `pages/guest/GuestCart` | `MobileShell` + sticky CTA | Public (QR) | Menu cart bar / dish screen | Edit quantities, remove, place order |
| `/guest/t/:tableCode/orders` | `pages/guest/GuestOrders` | `MobileShell` | Public (QR) | After placing order | Progress, call waiter, request bill, open payment |
| `/guest/t/:tableCode/bill` | `pages/guest/GuestBill` | `MobileShell` | Public (QR) | Order tracking | Select method, pay (simulated), receipt |
| `/guest/book` | `pages/guest/GuestBook` | `MobileShell` | Public | Menu footer link, `/guest` | Guest count, date, time; submit disabled (preview) |
| `*` | `pages/auth/NotFound` | Standalone | Public | — | Back to demo gate |

## Access notes

- The demo has **no enforced authentication**. Owner/kitchen/waiter routes are open by design; the
  role chooser is the intended entry point. No permission was added, removed or tightened.
- The owner shell was the only layout using a desktop sidebar. Kitchen uses its own header shell;
  waiter and guest use the shared `MobileShell`.
- Sidebar entries are grouped (Operations / Management / Business). All nine owner-reachable
  destinations from the previous build remain available, and a mobile drawer now exposes every entry
  (the previous mobile bottom bar only exposed five).
