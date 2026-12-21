# Frontend Changed Files Manifest

**Workspace:** `C:\Users\sapta\Desktop\redesign`
**Baseline SHA-256 snapshot:** `C:\Users\sapta\AppData\Local\Temp\tableflow-premerge-baseline\sha256-before.json` (`249` files)
**Modified `src/` files:** `21` (`0` added, `0` deleted)

## Modified Source Files (`src/`)

1. `src/features/qr-ordering/api/client.ts` — Guarded dynamic `mockServer` import with `import.meta.env.DEV && isMockModeEnabled()` (SEC-054).
2. `src/features/qr-ordering/components/layout/BottomNav.tsx` — Restored `qr-` Tailwind token prefixes.
3. `src/features/qr-ordering/components/layout/CollapsibleHeader.tsx` — Restored `qr-` Tailwind token prefixes.
4. `src/features/qr-ordering/components/ui/Button.tsx` — Restored `qr-` token prefixes and set primary variant to `!text-white` for crisp contrast.
5. `src/features/qr-ordering/features/bill/BillPage.tsx` — Restored `qr-` Tailwind token prefixes.
6. `src/features/qr-ordering/features/bill/ReceiptCard.tsx` — Restored `qr-` Tailwind token prefixes.
7. `src/features/qr-ordering/features/cart/CartItemRow.tsx` — Restored `qr-` Tailwind token prefixes.
8. `src/features/qr-ordering/features/cart/CartPage.tsx` — Restored `qr-` Tailwind token prefixes.
9. `src/features/qr-ordering/features/cart/FloatingCartBar.tsx` — Restored `qr-` Tailwind token prefixes.
10. `src/features/qr-ordering/features/cart/ReviewPage.tsx` — Restored `qr-` Tailwind token prefixes.
11. `src/features/qr-ordering/features/home/HomePage.tsx` — Restored `qr-` Tailwind token prefixes.
12. `src/features/qr-ordering/features/home/QuickActionsGrid.tsx` — Restored `qr-` token prefixes and fixed `/qr/menu`, `/qr/orders`, `/qr/bill` routes.
13. `src/features/qr-ordering/features/home/SuggestionsCarousel.tsx` — Restored `qr-` Tailwind token prefixes.
14. `src/features/qr-ordering/features/menu/ItemDetailPage.tsx` — Restored `qr-` token prefixes and collapsed empty hero when `imageUrl` is null/invalid.
15. `src/features/qr-ordering/features/menu/MenuItemCard.tsx` — Restored `qr-` Tailwind token prefixes.
16. `src/features/qr-ordering/features/menu/MenuPage.tsx` — Restored `qr-` Tailwind token prefixes.
17. `src/features/qr-ordering/features/orders/OrderBatchCard.tsx` — Restored `qr-` Tailwind token prefixes.
18. `src/features/qr-ordering/features/orders/OrdersPage.tsx` — Restored `qr-` Tailwind token prefixes.
19. `src/features/qr-ordering/features/search/SearchPage.tsx` — Restored `qr-` Tailwind token prefixes.
20. `src/features/qr-ordering/features/session/EntryPage.tsx` — Read both `:token` and `:tableToken` route parameters.
21. `src/pages/owner/Floor.tsx` — Shifted outer grid and 2×2 blueprint breakpoints from `lg:` to `xl:` to eliminate `1024×768` overflow.

## Added Deliverable Artifacts (Documentation / Evidence)
- `FRONTEND_PRE_MERGE_REPORT.md`
- `frontend-premerge-status.json`
- `frontend-test-results.md`
- `frontend-security-status.md`
- `frontend-visual-review.md`
- `frontend-changed-files-manifest.md`
- `evidence/` (screenshots + `viewport-matrix.json`)

## Protected / Untouched Paths
- `C:\Users\sapta\Desktop\redesign\FRONTEND_PHASE0_REPORT.md` — **Untouched**
- `C:\Users\sapta\Desktop\redesign\standalone-qr\` — **Untouched**
- `C:\Users\sapta\Desktop\infinitycorp\` — **Untouched** (backend, DB, migrations, Docker, reports)
