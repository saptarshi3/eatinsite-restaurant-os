# Design Reference Inventory

All 13 exported Figma references were located in the project root and individually opened/inspected.
Filenames use em-dashes (—).

| Reference | Screen | Role | Route | Inspected |
|---|---|---|---|---|
| Restaurant OS — Owner, Waiter & Guest Experience | Owner dashboard | Owner | /owner/dashboard | Yes |
| Floor management — live table map | Floor map | Owner | /owner/floor | Yes |
| Kitchen orders — simple order queue | Order board | Kitchen | /kitchen/orders | Yes |
| Menu management — edit dishes and availability | Menu editor | Owner | /owner/menu | Yes |
| Staff and payments — simple team and cash overview | Team and payments | Owner | /owner/team | Yes |
| Guest — scan and browse menu | QR menu | Customer | /guest/t/:tableCode | Yes |
| Guest — customize a dish | Dish details | Customer | /guest/t/:tableCode/item/:itemId | Yes |
| Guest — shared table cart | Cart | Customer | /guest/t/:tableCode/cart | Yes |
| Guest — order status and payment | Order status | Customer | /guest/t/:tableCode/orders | Yes |
| Guest — future online table booking | Booking preview | Customer | /guest/book | Yes |
| Waiter — my shift and assigned tables | Shift dashboard | Waiter | /waiter/home | Yes |
| Waiter — table service and cleaning flow | Table details | Waiter | /waiter/tables/:tableId | Yes |
| Waiter — join restaurant and wait for approval | Registration | Waiter | /waiter/onboarding | Yes |

## Key visual notes per reference

1. **Owner dashboard** — sidebar (Overview, Floor & tables, Orders, Menu, Team, Billing, Reports,
   Settings + "Need a hand?" card + restaurant footer card); greeting header + date pill + avatar;
   4 stat cards (Today's sales ₹28,450 ↑12%, Orders today 46, Tables in use 18/24, Average bill ₹618);
   "Sales at a glance" bar chart (Tue→Mon, last bar highlighted dark green, "This week" pill, total
   ₹1,84,600 +8.4%); "Your tables, right now" 4×3 grid of colored table chips + "See all 24 tables →";
   "What needs your attention" activity list (new order / bill request / waiter call / payment);
   "Quick actions" (Add a menu item, Invite a team member, Create a bill) + tip text.
2. **Floor management** — header "Floor & tables" + Dinner shift select + "+ Add table" button;
   3 mini-stats (24 total / 6 ready / 3 need attention); "Main dining area" card with legend chips
   (Ready, Seated, Bill due, Cleaning); 5-column table grid T01–T15 with status colors and seat
   counts, selected T08 outlined; right panel "SELECTED TABLE / Table 08" with Seated·3 guests pill,
   assigned waiter + time at table, current order line items + current total ₹620, buttons
   View order / Contact waiter / Create bill, amber info box "When can I free this table?".
3. **Kitchen orders** — header + "Sound on" + "All orders ▾"; 3 counter cards (4 new / 7 preparing /
   3 ready); three columns: New orders (blue "Accept order", "Received 2 min ago" blue strip),
   Preparing (orange "Mark ready", "Started 8 min ago · Est. 12 min" amber strip),
   Ready to serve (green "Mark served", "Ready 1 min ago" green strip); cards: #1042, table pill,
   waiter name, line items; footer hint about marking items out of stock.
4. **Menu management** — "Your menu" + "+ Add a dish"; search + category chips (All dishes, Starters,
   Main course, Breads, Drinks, Desserts); table with DISH (color swatch + veg/non-veg dot + name +
   description), CATEGORY, PRICE, AVAILABLE (green toggle / gray Sold out), ACTION (Edit);
   green footnote "Guests see the latest availability…".
5. **Staff and payments** — "Team & payments" + "+ Invite staff"; 3 stats (3 waiting, 8 active,
   ₹18,620 collected today); "People to review" cards (avatar initials, waiter · applied x ago,
   "Document received" chip + View document link, Approve / Reject with reason buttons);
   "Recent payments" panel: green total card (₹18,620, 21 successful payments), table TABLE/METHOD/
   AMOUNT/STATUS with Paid (green) and Pending (amber) chips, "Record a cash or counter payment" button.
6. **Guest menu** — phone frame, restaurant header (G logo, The Garden Table, TABLE 08 chip),
   "Good evening!", search, category tabs (Popular, Starters, Main course, Drinks), item rows with
   colored V/N swatch, name, desc, ₹price, "View options →"; sticky dark-green cart bar
   ("2 items in your cart · ₹490 · View cart →").
7. **Dish customization** — "‹ Menu" back link, title, VEGETARIAN chip, large swatch image block
   ("Fresh from the tandoor"), description, "Choose a portion" (Half ₹130 selected / Full ₹230),
   "How spicy do you like it?" (Mild/Medium/Hot pills), "Add something extra" (Extra cheese +₹30),
   qty stepper + "Add to cart · ₹130", note hint.
8. **Shared cart** — "Your table's cart" + TABLE 08 chip, blue info banner ("Everyone at this table
   adds to one shared cart"), item cards (P/B/M swatch, variant line), divider, Subtotal ₹370 /
   GST (estimated) ₹18.50 / Estimated total ₹388.50, amber note, "Place order" button, security footnote.
9. **Order tracking** — green check circle + "Order received! / Order #1042 · Table 08",
   green ETA card (18–22 min), "Order progress" vertical stepper (received ✓, prepared ✓,
   ready (3), served (4)), "Call a waiter" card, "Request my bill" green card, note
   "Once you request the bill, new orders are paused until payment.", "View bill & pay" button,
   "UPI · Card · Pay at counter".
10. **Reservations** — "COMING IN PHASE 3" amber chip, "Book a table", guests stepper (2 guests),
    date field, time chips (7:00 / 7:30 selected / 8:00 PM), amber deposit box, disabled gray button
    "Booking will be available soon", policy footnotes.
11. **Waiter home** — dark-green hero ("Good evening, Riya", DINNER SHIFT pill, "2 new requests"),
    3 stat tiles (4 your tables / 2 need attention / 1 new call), "Needs your attention" amber card
    (Guest called for help · Open →), "Your tables" list (T08 Needs attention red, T11 Ready to serve
    green, T14 Browsing blue), bottom nav Tables/Requests/Profile.
12. **Waiter table service** — "‹ My tables", "Table 08", SEATED·3 GUESTS red pill, "Assigned to you ·
    32 min", Order/Service/Bill tabs, "Guest's order" + "2 batches" chip, items with Preparing/Ready/
    Served chips, "Add items for the guest" green button, "Service requests" amber card
    (acknowledge), "Finish this table" section with disabled "Free table after payment + cleaning".
13. **Waiter onboarding** — T logo, "Join your team", invite code field, mobile number (+91 98765
    43210), "Send verification code" soft-green button, "A few details" (Full name, Email),
    blue "Upload your ID document" card, "Submit for approval" green button, footnote about admin approval.
