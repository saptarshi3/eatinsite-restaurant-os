# O.1 Master Remediation Report

## Part A — Repository state and implementation plan

Initial branch `codex/frontend-integration` and HEAD `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`.

The supplied O.1 master specification defines the approved design and execution order. Preserve the current worktree, the prior audit and CRM.1/F.1A implementation. No staging, commit, push, merge or deployment.

- [x] O.1A. Fix table labels, payment mappings, collected amounts, active-session running totals, waiter status and responsive floor layout. Add focused regressions.
- [x] O.1B. Integrate supported restaurant metadata, scope staff restoration to protected routes and use persisted bill timestamps. Verify tests.
- [x] O.1C. Unify kitchen realtime use, remove aggressive bill-share polling and use tenant-scoped batched payments. Verify tests.
- [x] O.1D. Use backend dashboard data, persisted activity, real category and section associations, invited staff lifecycle and truthful shift/discount controls. Verify tests.
- [x] Full backend/frontend checks, packaged JAR, browser evidence and final report.

Initial Git status:
```text
 D SYSTEM_ARCHITECTURE_AND_API_HANDBOOK.pdf
 M frontend/.gitignore
 D frontend/.impeccable/surfaces/qr-ordering.md
 D frontend/PRODUCT.md
 D frontend/context.md
 D frontend/dev-tools/debug-overflow.html
 D frontend/docs/design-reference-inventory.md
 D frontend/docs/redesign/current-ui-audit.md
 D frontend/docs/redesign/design-system.md
 D frontend/docs/redesign/feature-preservation-matrix.md
 D frontend/docs/redesign/implementation-log.md
 D frontend/docs/redesign/qa-report.md
 D frontend/docs/redesign/redesign-plan.md
 D frontend/docs/redesign/reference-analysis.md
 D frontend/docs/redesign/route-inventory.md
 D frontend/docs/redesign/table-games.md
 D frontend/handover.md
 D frontend/implementation-plan.md
 M frontend/index.html
 M frontend/package-lock.json
 M frontend/package.json
 M frontend/postcss.config.js
 M frontend/public/service-worker.js
 M frontend/src/App.tsx
 M frontend/src/api/client.ts
 M frontend/src/api/schema.d.ts
 M frontend/src/components/common/SignOutButton.tsx
 M frontend/src/components/common/ui.tsx
 M frontend/src/data/seed.ts
 M frontend/src/features/live/LiveDining.tsx
 M frontend/src/features/live/LiveReceipt.tsx
 M frontend/src/features/phase2/PushOptIn.tsx
 M frontend/src/features/phase2/StaffWorkspaces.tsx
 M frontend/src/features/phase2/api.ts
 D frontend/src/features/qr-ordering/components/DishCard.tsx
 D frontend/src/features/qr-ordering/components/MenuFilterSheet.tsx
 D frontend/src/features/qr-ordering/components/OrderTimeline.test.ts
 D frontend/src/features/qr-ordering/components/OrderTimeline.tsx
 D frontend/src/features/qr-ordering/components/QrShell.tsx
 D frontend/src/features/qr-ordering/components/RecipelyUI.tsx
 D frontend/src/features/qr-ordering/components/ui.tsx
 D frontend/src/features/qr-ordering/data/menu.ts
 D frontend/src/features/qr-ordering/lib/pricing.ts
 D frontend/src/features/qr-ordering/lib/session.ts
 D frontend/src/features/qr-ordering/lib/useQrData.ts
 D frontend/src/features/qr-ordering/mobile-menu.css
 D frontend/src/features/qr-ordering/pages/BillPage.tsx
 D frontend/src/features/qr-ordering/pages/CartPage.tsx
 D frontend/src/features/qr-ordering/pages/CheckoutPage.tsx
 D frontend/src/features/qr-ordering/pages/DishPage.tsx
 D frontend/src/features/qr-ordering/pages/MenuPage.tsx
 D frontend/src/features/qr-ordering/pages/OrderConfirmedPage.tsx
 D frontend/src/features/qr-ordering/pages/OrderTrackingPage.tsx
 D frontend/src/features/qr-ordering/pages/OrdersPage.tsx
 D frontend/src/features/qr-ordering/pages/PaymentPage.tsx
 D frontend/src/features/qr-ordering/pages/PaymentResultPage.tsx
 D frontend/src/features/qr-ordering/pages/QrEntryPage.tsx
 D frontend/src/features/qr-ordering/pages/QrSessionLayout.tsx
 D frontend/src/features/qr-ordering/pages/RewardsPage.tsx
 D frontend/src/features/qr-ordering/pages/SearchPage.tsx
 D frontend/src/features/qr-ordering/pages/SessionStatePage.tsx
 D frontend/src/features/qr-ordering/pages/WelcomePage.tsx
 D frontend/src/features/qr-ordering/recipely.css
 D frontend/src/features/qr-ordering/state/qrStore.ts
 D frontend/src/features/qr-ordering/types.ts
 M frontend/src/features/table-games/__tests__/contentAndTimer.test.ts
 M frontend/src/features/table-games/__tests__/drawAndGuess.test.ts
 M frontend/src/features/table-games/__tests__/foodWordBattle.test.ts
 M frontend/src/features/table-games/__tests__/guessTheDish.test.ts
 M frontend/src/features/table-games/__tests__/persistence.test.ts
 M frontend/src/features/table-games/__tests__/roomService.test.ts
 M frontend/src/features/table-games/__tests__/tableVotes.test.ts
 M frontend/src/features/table-games/components/GameCard.tsx
 M frontend/src/features/table-games/components/GameExitDialog.tsx
 M frontend/src/features/table-games/components/GameHub.tsx
 M frontend/src/features/table-games/components/GameInvite.tsx
 M frontend/src/features/table-games/components/GameLobby.tsx
 M frontend/src/features/table-games/components/GameModeSelector.tsx
 M frontend/src/features/table-games/components/GameResults.tsx
 M frontend/src/features/table-games/components/GameShell.tsx
 M frontend/src/features/table-games/components/GameTimer.tsx
 M frontend/src/features/table-games/components/Leaderboard.tsx
 M frontend/src/features/table-games/components/PlayerList.tsx
 M frontend/src/features/table-games/components/PlayerSetup.tsx
 M frontend/src/features/table-games/components/RoomCode.tsx
 M frontend/src/features/table-games/components/ScoreRail.tsx
 M frontend/src/features/table-games/data/dishQuestions.ts
 M frontend/src/features/table-games/data/drawingWords.ts
 M frontend/src/features/table-games/data/foodDictionary.ts
 M frontend/src/features/table-games/data/gameRegistry.ts
 M frontend/src/features/table-games/data/voteQuestions.ts
 M frontend/src/features/table-games/engine/ids.ts
 M frontend/src/features/table-games/engine/index.ts
 M frontend/src/features/table-games/engine/random.ts
 M frontend/src/features/table-games/engine/scoring.ts
 M frontend/src/features/table-games/engine/timer.ts
 M frontend/src/features/table-games/games/draw-and-guess/DrawAndGuessGame.tsx
 M frontend/src/features/table-games/games/draw-and-guess/DrawingCanvas.tsx
 M frontend/src/features/table-games/games/draw-and-guess/engine.ts
 M frontend/src/features/table-games/games/food-word-battle/FoodWordBattleGame.tsx
 M frontend/src/features/table-games/games/food-word-battle/engine.ts
 M frontend/src/features/table-games/games/guess-the-dish/GuessTheDishGame.tsx
 M frontend/src/features/table-games/games/guess-the-dish/engine.ts
 M frontend/src/features/table-games/games/table-votes/TableVotesGame.tsx
 M frontend/src/features/table-games/games/table-votes/engine.ts
 M frontend/src/features/table-games/pages/GameFlowPage.tsx
 M frontend/src/features/table-games/pages/GamesHubPage.tsx
 M frontend/src/features/table-games/pages/JoinRoomPage.tsx
 M frontend/src/features/table-games/services/gamePersistence.ts
 M frontend/src/features/table-games/services/localDemoRoomAdapter.ts
 M frontend/src/features/table-games/services/roomService.ts
 M frontend/src/features/table-games/state/gameSelectors.ts
 M frontend/src/features/table-games/state/gameStore.ts
 M frontend/src/features/table-games/types/game.ts
 M frontend/src/features/table-games/types/index.ts
 M frontend/src/features/table-games/types/player.ts
 M frontend/src/features/table-games/types/room.ts
 M frontend/src/features/table-games/types/round.ts
 M frontend/src/features/table-games/types/score.ts
 M frontend/src/index.css
 M frontend/src/layouts/OwnerLayout.tsx
 M frontend/src/pages/auth/DemoGate.tsx
 M frontend/src/pages/auth/Login.tsx
 M frontend/src/pages/auth/NotFound.tsx
 M frontend/src/pages/guest/DishCustomize.tsx
 M frontend/src/pages/guest/GuestBill.tsx
 M frontend/src/pages/guest/GuestBook.tsx
 M frontend/src/pages/guest/GuestCart.tsx
 M frontend/src/pages/guest/GuestMenu.tsx
 M frontend/src/pages/kitchen/KitchenOrders.tsx
 M frontend/src/pages/owner/Billing.tsx
 M frontend/src/pages/owner/Dashboard.tsx
 M frontend/src/pages/owner/Floor.tsx
 M frontend/src/pages/owner/Menu.tsx
 M frontend/src/pages/owner/Orders.tsx
 M frontend/src/pages/owner/Reports.tsx
 M frontend/src/pages/owner/Settings.tsx
 M frontend/src/pages/owner/Team.tsx
 M frontend/src/pages/waiter/WaiterOnboarding.tsx
 M frontend/src/pages/waiter/WaiterProfile.tsx
 M frontend/src/pages/waiter/WaiterRequests.tsx
 M frontend/src/store/useStore.ts
 M frontend/src/types/index.ts
 M frontend/src/utils/format.ts
 M frontend/src/utils/guestCredential.test.ts
 M frontend/src/utils/guestCredential.ts
 M frontend/src/utils/safeUrl.test.ts
 M frontend/src/utils/safeUrl.ts
 M frontend/src/vite-env.d.ts
 M frontend/tailwind.config.js
 M frontend/tsconfig.json
 M frontend/vite.config.ts
?? .vite/vitest/results.json
?? BACKEND_FRONTEND_INTEGRATION_HANDOFF.md
?? PROJECT_CURRENT_STATE_HANDOFF.md
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmAnalyticsService.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmController.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmCustomerService.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmDtos.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmGuestConsentController.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmMath.java
?? backend/src/main/resources/db/migration/V33__crm_foundation.sql
?? backend/src/main/resources/db/migration/V34__decouple_customer_profile.sql
?? backend/src/test/java/com/infinitycorp/resto/CrmIT.java
?? backend/src/test/java/com/infinitycorp/resto/CrmMathTest.java
?? docs/OWNER_STAFF_PLATFORM_INTEGRATION_AUDIT.md
?? docs/crm/CRM_FINAL_ACCEPTANCE_REPORT.md
?? docs/crm/CRM_QA_AND_VERIFICATION_REPORT.md
?? docs/crm/evidence/CRM_CONSENT_DESKTOP.png
?? docs/crm/evidence/CRM_CONSENT_MOBILE.png
?? docs/crm/evidence/CRM_CUSTOMER_360_DESKTOP.png
?? docs/crm/evidence/CRM_CUSTOMER_360_MOBILE.png
?? docs/crm/evidence/CRM_DIRECTORY_DESKTOP.png
?? docs/crm/evidence/CRM_LOYALTY_DESKTOP.png
?? docs/crm/evidence/CRM_OVERVIEW_DESKTOP.png
?? docs/crm/evidence/CRM_OVERVIEW_MOBILE.png
?? docs/frontend-audit/FRONTEND_FUNCTIONAL_AUDIT.md
?? docs/frontend-audit/evidence/CASHIER_DESKTOP.png
?? docs/frontend-audit/evidence/CRM_OVERVIEW_REGRESSION.png
?? docs/frontend-audit/evidence/CRM_PROFILE_REGRESSION.png
?? docs/frontend-audit/evidence/KITCHEN_ORDERS_DESKTOP.png
?? docs/frontend-audit/evidence/KITCHEN_ORDERS_MOBILE.png
?? docs/frontend-audit/evidence/KITCHEN_ORDERS_TABLET.png
?? docs/frontend-audit/evidence/OWNER_BILLING_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_DASHBOARD_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_DASHBOARD_MOBILE.png
?? docs/frontend-audit/evidence/OWNER_DASHBOARD_TABLET.png
?? docs/frontend-audit/evidence/OWNER_FLOOR_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_MENU_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_ORDERS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_PAYMENTS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_REPORTS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_SETTINGS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_SHIFTS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_TEAM_DESKTOP.png
?? docs/frontend-audit/evidence/QR_F1A_ENTRY_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_HOME_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_PROFILE_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_REQUESTS_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_SHIFTS_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_TABLES_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_TABLE_SERVICE_MOBILE.png
?? docs/frontend-migration/F0_MIGRATION_REPORT.md
?? docs/frontend-migration/F1A_IMPLEMENTATION_REPORT.md
?? docs/frontend-migration/F1A_QR_SESSION_MENU_REPORT.md
?? docs/frontend-migration/evidence/F1A_EXPIRED_SESSION.png
?? docs/frontend-migration/evidence/F1A_LIVE_MENU.png
?? docs/frontend-migration/evidence/F1A_QR_ENTRY.png
?? docs/frontend-migration/source-review/FRONTEND_PHASE0_REPORT.md
?? docs/frontend-migration/source-review/FRONTEND_PRE_MERGE_REPORT.md
?? docs/frontend-migration/source-review/PRODUCT.md
?? docs/frontend-migration/source-review/context.md
?? docs/frontend-migration/source-review/evidence/viewport-matrix.json
?? docs/frontend-migration/source-review/frontend-changed-files-manifest.md
?? docs/frontend-migration/source-review/frontend-premerge-status.json
?? docs/frontend-migration/source-review/frontend-security-status.md
?? docs/frontend-migration/source-review/frontend-test-results.md
?? docs/frontend-migration/source-review/frontend-visual-review.md
?? docs/frontend-migration/source-review/handover.md
?? docs/frontend-migration/source-review/implementation-plan.md
?? frontend/src/api/logout.test.ts
?? frontend/src/components/common/LiveSession.test.tsx
?? frontend/src/components/floor/TableBlueprint.tsx
?? frontend/src/features/crm/CustomerDetailPage.tsx
?? frontend/src/features/crm/CustomersPage.tsx
?? frontend/src/features/crm/__tests__/crmApiAndFormat.test.ts
?? frontend/src/features/crm/__tests__/crmComponents.test.tsx
?? frontend/src/features/crm/api.ts
?? frontend/src/features/crm/components/ConsentsTab.tsx
?? frontend/src/features/crm/components/CrmUi.tsx
?? frontend/src/features/crm/components/DirectoryTab.tsx
?? frontend/src/features/crm/components/LoyaltyTab.tsx
?? frontend/src/features/crm/components/OverviewTab.tsx
?? frontend/src/features/crm/components/SegmentsTab.tsx
?? frontend/src/features/crm/format.ts
?? frontend/src/features/crm/types.ts
?? frontend/src/features/live/RecipelyUI.tsx
?? frontend/src/features/live/recipely.css
?? frontend/src/features/qr-ordering/api/client.ts
?? frontend/src/features/qr-ordering/api/endpoints.ts
?? frontend/src/features/qr-ordering/api/liveContract.test.ts
?? frontend/src/features/qr-ordering/api/liveContract.ts
?? frontend/src/features/qr-ordering/api/mockMenu.ts
?? frontend/src/features/qr-ordering/api/mockServer.ts
?? frontend/src/features/qr-ordering/api/schemas.ts
?? frontend/src/features/qr-ordering/app/AppShell.tsx
?? frontend/src/features/qr-ordering/app/queryClient.ts
?? frontend/src/features/qr-ordering/components/layout/BottomNav.tsx
?? frontend/src/features/qr-ordering/components/layout/CollapsibleHeader.tsx
?? frontend/src/features/qr-ordering/components/layout/GlobalOverlays.tsx
?? frontend/src/features/qr-ordering/components/layout/MobileFrame.tsx
?? frontend/src/features/qr-ordering/components/layout/OfflineBanner.tsx
?? frontend/src/features/qr-ordering/components/layout/navVisibility.ts
?? frontend/src/features/qr-ordering/components/ui/Button.tsx
?? frontend/src/features/qr-ordering/components/ui/Chip.tsx
?? frontend/src/features/qr-ordering/components/ui/EmptyState.tsx
?? frontend/src/features/qr-ordering/components/ui/ErrorState.tsx
?? frontend/src/features/qr-ordering/components/ui/ImageWithPlaceholder.tsx
?? frontend/src/features/qr-ordering/components/ui/Sheet.tsx
?? frontend/src/features/qr-ordering/components/ui/Skeleton.tsx
?? frontend/src/features/qr-ordering/components/ui/StatusBadge.tsx
?? frontend/src/features/qr-ordering/components/ui/Stepper.tsx
?? frontend/src/features/qr-ordering/components/ui/Toast.tsx
?? frontend/src/features/qr-ordering/components/ui/VegNonVegMark.tsx
?? frontend/src/features/qr-ordering/features/bill/BillPage.tsx
?? frontend/src/features/qr-ordering/features/bill/PaymentMethodSheet.tsx
?? frontend/src/features/qr-ordering/features/bill/PaymentStatusPage.tsx
?? frontend/src/features/qr-ordering/features/bill/ReceiptCard.tsx
?? frontend/src/features/qr-ordering/features/bill/paymentAdapter.ts
?? frontend/src/features/qr-ordering/features/cart/CartItemRow.tsx
?? frontend/src/features/qr-ordering/features/cart/CartPage.tsx
?? frontend/src/features/qr-ordering/features/cart/CartPrimitives.tsx
?? frontend/src/features/qr-ordering/features/cart/FloatingCartBar.tsx
?? frontend/src/features/qr-ordering/features/cart/ReorderSheet.tsx
?? frontend/src/features/qr-ordering/features/cart/ReviewPage.tsx
?? frontend/src/features/qr-ordering/features/cart/SlideToConfirm.tsx
?? frontend/src/features/qr-ordering/features/cart/cartUtils.ts
?? frontend/src/features/qr-ordering/features/home/HomePage.tsx
?? frontend/src/features/qr-ordering/features/home/QuickActionsGrid.tsx
?? frontend/src/features/qr-ordering/features/home/SuggestionsCarousel.tsx
?? frontend/src/features/qr-ordering/features/menu/HighlightText.tsx
?? frontend/src/features/qr-ordering/features/menu/ItemDetailPage.tsx
?? frontend/src/features/qr-ordering/features/menu/MenuItemCard.tsx
?? frontend/src/features/qr-ordering/features/menu/MenuPage.tsx
?? frontend/src/features/qr-ordering/features/menu/SessionLockBanner.tsx
?? frontend/src/features/qr-ordering/features/menu/SpiceIndicator.tsx
?? frontend/src/features/qr-ordering/features/menu/menuHelpers.ts
?? frontend/src/features/qr-ordering/features/menu/useMenuAndCart.ts
?? frontend/src/features/qr-ordering/features/orders/OrderBatchCard.tsx
?? frontend/src/features/qr-ordering/features/orders/OrderBatchSkeleton.tsx
?? frontend/src/features/qr-ordering/features/orders/OrderStatusTimeline.tsx
?? frontend/src/features/qr-ordering/features/orders/OrdersPage.tsx
?? frontend/src/features/qr-ordering/features/orders/orderUtils.ts
?? frontend/src/features/qr-ordering/features/preview/DesignPreviewPage.tsx
?? frontend/src/features/qr-ordering/features/search/SearchPage.tsx
?? frontend/src/features/qr-ordering/features/service/CallWaiterSheet.tsx
?? frontend/src/features/qr-ordering/features/service/ServiceRequestProgressCard.tsx
?? frontend/src/features/qr-ordering/features/service/serviceUtils.ts
?? frontend/src/features/qr-ordering/features/session/EntryPage.tsx
?? frontend/src/features/qr-ordering/features/session/JoinCodeInput.tsx
?? frontend/src/features/qr-ordering/features/session/JoinCodeSheet.tsx
?? frontend/src/features/qr-ordering/features/session/TableConnectSheet.tsx
?? frontend/src/features/qr-ordering/hooks/useFlyToCart.ts
?? frontend/src/features/qr-ordering/hooks/useOnlineStatus.test.ts
?? frontend/src/features/qr-ordering/hooks/useOnlineStatus.ts
?? frontend/src/features/qr-ordering/hooks/usePullToRefresh.ts
?? frontend/src/features/qr-ordering/hooks/useVisibilityHeartbeat.ts
?? frontend/src/features/qr-ordering/lib/branding.ts
?? frontend/src/features/qr-ordering/lib/cn.ts
?? frontend/src/features/qr-ordering/lib/currency.ts
?? frontend/src/features/qr-ordering/lib/env.ts
?? frontend/src/features/qr-ordering/lib/haptics.ts
?? frontend/src/features/qr-ordering/lib/motion.ts
?? frontend/src/features/qr-ordering/lib/wsManager.ts
?? frontend/src/features/qr-ordering/routes/router.tsx
?? frontend/src/features/qr-ordering/store/cartStore.ts
?? frontend/src/features/qr-ordering/store/sessionStore.test.ts
?? frontend/src/features/qr-ordering/store/sessionStore.ts
?? frontend/src/features/qr-ordering/store/uiStore.ts
?? frontend/src/features/qr-ordering/styles/index.css
?? frontend/src/features/qr-ordering/styles/tokens.css
?? frontend/src/features/qr-ordering/types/api.ts
?? frontend/src/pages/owner/Payments.tsx
?? frontend/src/utils/apiLinkPolicy.ts
?? frontend/src/utils/status.test.ts
?? frontend/src/utils/status.ts
?? testoutput.md
```

## Part B — O.1A

- Waiter Requests previously rendered an internal ID in the chip. `requestTableLabel` and the persisted service request `tableNumber` provide the display label, with an explicit unavailable state. Long text wraps and the chip does not shrink. Existing acknowledge/resolve actions remain.
- Shared payment mapping now distinguishes CASH, CARD, UPI_QR and ONLINE; unknown methods use Unknown and the source method is retained. The payment list retains attempted amounts for unsuccessful records while collected amounts exclude them. Successful refund totals and captured-unallocated status are accounted for in integer paise. The authoritative dashboard calculation is described under O.1D.
- Current orders and bills require a matching active table-session ID. Dashboard running totals are server-calculated outstanding balances, not historical served order totals. Waiter order status and table-attention logic are shared and counts are table-based, so multiple requests on one table do not duplicate the count.
- Floor grid uses shrinkable tracks and a bounded, scrollable filter row, retaining controls and layout. Responsive live evidence is recorded separately below.
- Focused frontend run `npm test -- --run src/utils/operationalMetrics.test.ts src/utils/status.test.ts`: 7 passed; TypeScript compilation passed. The initial helper regression run failed before the helper existed. Full verification below.

## Part C — O.1B

- Existing authenticated `GET /api/auth/me` was extended additively with actual restaurantAddress, restaurantGstin, restaurantTimezone, existing restaurantName. The only tenant source is the authenticated user's restaurant ID, and the staff row is checked against that ID. Only existing schema fields are exposed, no fabricated branch or contact data. Owner sidebar / billing invoice header and print footer use actual fields or explicit not-configured states. Public archived receipts retain their existing backend receipt identity.
- Staff session restoration is initialized on staff workspace/login/home entry, not public `/qr`, `/t`, `/receipt` or public onboarding routes. Protected-route restoration remains in place and the shared staff connection/refresh lifecycle is bounded to staff workspaces. Guest session credentials remain memory-only under the existing F.1A rules.
- `BillingBill.createdAt` now exposes the already persisted `bill.created_at`. `requestedAt` uses it, and missing timestamps render an unavailable state. Paid invoice timestamps retain the paid time; invoice clock formatting uses the authorized restaurant timezone.
- Focused frontend run `npm test -- --run src/utils/liveIdentity.test.ts src/components/common/LiveSession.test.tsx`: 5 passed. Targeted backend `mvn -B verify '-Dit.test=InfrastructureIT#staffProfileReturnsOnlyAuthenticatedRestaurantMetadata'`: 1 integration test passed, no failures/errors/skips; BUILD SUCCESS. Test proved authorized tenant metadata despite a different supplied restaurant ID and unauthorized access rejection. Output `tmp/o1b-maven.log`.

## Part D — O.1C

- Kitchen now reads the shared staff order list with the same active-status filter and 200-record cap as the existing kitchen API. Removed the second STOMP client, local kitchen polling timer, and duplicate connection indicator. Mutations use the existing shared reload mechanism. StaffProvider remains responsible for reconnect and visible 10-second fallback.
- The cashier selects one payment workflow; bill shares load through one scoped TanStack Query for that selected bill. The SplitPanel consumes the same data and refresh callback. The previous 3-second and separate 10-second per-bill loops were removed. Shared provider update, focus, local split mutation and reconnect refresh the active workflow. Terminal paid bills can be inspected without independent polling. A share retrieval error blocks payment controls until retry succeeds.
- Batch contract `GET /api/bills/payments?billIds=<comma-separated UUIDs>` returns a list of BillingPayment DTOs, limited to 100 IDs per request; duplicates deduplicated, empty returns empty, unknown/unavailable IDs produce 404, invalid UUID/limit 400. Existing staff role protections apply; waiter scope follows assigned open sessions, tenant IDs are explicit in bill/session/payment/refund predicates. Successful refunds are aggregated by tenant and payment without multiplying payment rows. Existing single-bill and record response reuse the same projection. Frontend sends bounded collections, with number of collection requests `ceil(unique bill count/100)` instead of one per bill. The DTO includes paidAt, createdAt, original method/status, refund total and captured-unallocated flag.
- Focused frontend run `npm test -- --run src/features/phase2/staffRefresh.test.ts src/utils/operationalMetrics.test.ts src/utils/liveIdentity.test.ts`: 10 passed. Targeted backend `mvn -B verify '-Dit.test=PhaseTwoIT#batchPaymentsAreBoundedTenantScopedAndIncludeRefundTotals'`: 1 integration test passed; BUILD SUCCESS. Covers multiple bills, duplicate IDs, multiple payments, refund eligibility, empty, oversized, unknown, unassigned waiter and cross-tenant IDs. Additional HTTP status assertions added subsequently for the full suite. Output `tmp/o1c-maven.log`.
- Before counts from the existing audit: 2 concurrent Kitchen sockets, 2 10-second polls, 3 kitchen requests, approximately one share request per bill per 3 seconds and one payments request per bill per reload. Actual after-network evidence is recorded below when available, separate from code-derived bounds.

## Part E — O.1D

- Added `GET /api/admin/dashboard/summary?from=&to=` for OWNER/MANAGER, tenant derived from authentication, inclusive local dates and maximum 367 days, default 7 days. Uses repeatable-read transaction and fixed tenant-scoped queries; no migration needed. Method, dates, role, validation and DTO response are documented in OpenAPI. Invalid range produces 400, unauthenticated requests use existing authentication and unauthorized staff are denied by the admin role policy and service. Dashboard live mode renders this response, with date filter, loading, retry and error states; no list-based production fallback.
- Financial definitions: gross captured is allocated successful/refunded payment face value within capture date range (actual paid_at, created_at fallback for historical rows); successful refunds recorded against that capture are deducted; retained collection equals gross less successful refunds. Pending, failed, created, captured-unallocated and VOID-bill payments are excluded. Written-off bills may contribute actually retained partial funds, not written-off ledger debt. Paid invoice gross is the total of paid invoices in date range, distinct from collections. Current running outstanding is active-session OPEN/PAYMENT_REQUESTED total minus recorded allocated gross captured, nonnegative; paid, void, written-off and closed sessions do not contribute running balances. All sums use paise; partial and full refunds, split payment rows and one payment/one counted receipt are handled. Refunds are attributed to the original capture date rather than cashflow on refund date because the schema lacks refund settlement timestamp.
- Category amounts allocate retained collections across each originating bill's canonical menu-category item weights. Integer largest-remainder allocation preserves exact bill and dashboard totals. Missing/zero weights use Uncategorized. Category quantities describe contributing item lines for eligible bills and are not an independent cash measure. PII-free recent activity comes from persisted table/order/service/payment records, ordered by timestamp and limited to 12 rows. The dashboard displays latest persisted activity rather than a hardcoded live array.
- Floor and related screens preserve `dining_table.section`, show Unassigned if absent, and use actual section grouping for live data. Removed the T08 default; selected table is validated and falls back to first available. Live add-table retains the chosen real section. Team invitations are explicitly separate from pending approvals and active/suspended roster. Actual shift logging exists, but no Dinner/Lunch schedule fields; the live Team KPI is pending invitations and coverage is active waiter assignments. A full shift scheduling model is deferred.
- Live billing does not offer a local discount preview. Saved backend totals and a clear unavailable message remain; `request` can apply an authorized adjustment only while OPEN and freeze payment request. A later billing task should expose an explicit safe adjustment workflow with correct tax/revision/refund semantics. Demo preview behavior is preserved.
- Dedicated KITCHEN role is deferred. Current OWNER/MANAGER Kitchen route/API authorization stays unchanged. A future phase should add complete staff invitation/role persistence and JWT validation, allow tenant-scoped kitchen order read and permitted item transitions only, exclude billing/payment/customer/staff administration, and verify old tokens/roles and migration compatibility before release.
- Focused frontend `npm test -- --run src/utils/dashboardPresentation.test.ts`: 3 passed, TypeScript compiled. Backend `mvn -B verify '-Dit.test=PhaseTwoIT#dashboardReconcilesRetainedPaymentsCategoriesAndActiveSessions'`: 1 integration test passed; BUILD SUCCESS. Tests verify actual retained collections, refund subtraction, multi-category integer reconciliation, current section counts, tenant restriction, role/range rejection and closed-session exclusion. Output `tmp/o1d-maven.log`.


## Part F — Final verification and acceptance

Verification date: 21 December 2026 (local test logs, UTC+05:30). All feature changes were integrated in order A–D. The disposable browser environment used the packaged application and the production frontend preview.

### Automated verification

| Command | Actual result | Evidence |
|---|---|---|
| `mvn -B verify` | PASS — 143 tests (14 Surefire, 129 Failsafe); 0 failures, errors or skips | `tmp/o1-backend-verify.log`; finished 08:21:45 |
| `mvn -B verify '-Dspring.profiles.active=dev'` | PASS — 143 tests (14 Surefire, 129 Failsafe); 0 failures, errors or skips | `tmp/o1-backend-dev-verify.log`; finished 08:48:54 |
| `npm test` | PASS — 24 files, 147 tests; no failures or skips | `tmp/o1-frontend-tests-final.log`; started 08:33:18 |
| `npm run build` | PASS — TypeScript project build and Vite production build | `tmp/o1-frontend-build-final.log`; Vite built in 14.67 s |
| `npm run generate:api` | PASS — regenerated frontend OpenAPI types | `frontend/src/api/schema.d.ts` |
| Packaged backend inspection (`jar tf backend/target/resto-0.1.0-SNAPSHOT.jar`) | PASS — numbered Flyway resources V1–V34 present | Packaged artifact and isolated startup |

Both Maven logs contain BUILD SUCCESS. The latest XML reports were inspected individually. The fresh Surefire suites total 14 and the ten fresh Failsafe suites total 129. Two stale Surefire XML reports (11 tests from earlier standalone CRM and loyalty runs) predate both full runs and are excluded. Current XML corresponds to the development-profile run; the default run is retained in its distinct Maven log. The logs include container/Spring shutdown warnings after successful tests. Frontend output includes a StaticRouter navigation warning in a guard test and the existing Vite mixed-import warning; neither caused failure.

| Failsafe suite | Tests | Failures / errors / skipped |
|---|---:|---|
| CrmIT | 1 | 0 / 0 / 0 |
| InfrastructureIT | 23 | 0 / 0 / 0 |
| LoyaltyIdentityIT | 10 | 0 / 0 / 0 |
| LoyaltyIT | 9 | 0 / 0 / 0 |
| LoyaltyLifecycleIT | 29 | 0 / 0 / 0 |
| PartnerReservationsIT | 32 | 0 / 0 / 0 |
| PhaseTwoIT | 8 | 0 / 0 / 0 |
| SecurityRemediationIT | 6 | 0 / 0 / 0 |
| SessionSecurityIT | 2 | 0 / 0 / 0 |
| TenantMenuIT | 9 | 0 / 0 / 0 |

The final XML specifically records the metadata tenant-scope regression, batch-payment role/tenant/refund regression, dashboard reconciliation regression, and `PhaseTwoIT.runtimeRoleCanLockPayerAndSettleWithoutAdministrativePrivileges` as passing. The API uses authenticated restaurant identity, existing role controls and explicit tenant predicates. No user-supplied restaurant identity is trusted. The dashboard has bounded query dates and activity rows; batch IDs are bounded and deduplicated. Integration tests cover unauthorized, foreign, unknown and invalid inputs. Existing guest authentication, credential handling and payment mutation policies were preserved. The dashboard projection excludes unnecessary personal data. No change to production or development credentials, historical migrations, Compose configuration or persistent databases was made.

Two additional regressions were discovered during actual browser use. The payment workflow needed the React Query provider outside the QR subtree; the provider was moved to the application root and `App.test.tsx` added. Billing also displayed ₹525 pending invoice gross where the actual outstanding amount was ₹475 following an allocated payment. The outstanding-balance helper was corrected and tested. Both fixes are included in the final 147-test run and production build, with the corrected behavior observed in the browser.

### Isolated packaged runtime and live HTTP evidence

The runtime used a new loopback-only PostgreSQL and Redis pair with temporary storage, isolated from existing data and labeled for cleanup. The packaged application validated and applied all 34 Flyway migrations to the empty fixture database. The actual application datasource identity was `o1_app`; normal runtime operations and the audit privilege checks succeeded. The initial database initialization readiness race was resolved within that disposable environment. All live evidence came from synthetic restaurant, staff, table, order, bill and payment fixtures. Only the disposable listeners and containers were stopped after verification. Existing project infrastructure remained in place.

[Sanitized HTTP results](o1-evidence/O1_HTTP_SUMMARY.json) record actual API response data. All fixture assertions passed.

| Metric | Observed result |
|---|---:|
| Gross eligible captured | ₹207.50 |
| Successful refunds | ₹7.50 |
| Retained collection | ₹200.00 |
| Paid invoice gross | ₹157.50 |
| Cash / UPI retained | ₹50.00 / ₹150.00 |
| Categories Soups / Desserts | ₹150.00 / ₹50.00 |
| Active tables / all tables | 2 / 4 |
| Outstanding active bills | ₹475.00 |
| Main Dining / Patio outstanding | ₹210.00 / ₹265.00 |
| Persisted recent activities | 7 |
| Batch results for three bills | 3 payment records in one request |

The pending ONLINE record appeared in payment history and contributed zero retained collection. The closed table contributed zero running balance. Real creation timestamps and receipt identity were present. A later successful QR scan established a browsing session at the fourth table, so subsequent views could legitimately report three active sessions. The financial totals and closed-table exclusion were preserved. The live dashboard's date filter returned ₹0 for an empty selected date and ₹200 on return to the seven-day period.

### Browser and responsive evidence

The actual application was exercised on the disposable runtime using authenticated manager, waiter and cashier workflows and a public QR/receipt. The manager is authorized for the owner routes. Direct owner MFA login was not separately exercised in the browser; existing owner access was covered by automated tests. The three tested sizes were desktop 1440×900, tablet 768×1024 and mobile 390×844. The following measured document-width pairs are client width / scroll width in CSS pixels (scrollbars account for the ten-pixel difference in some views).

| Screen | Desktop | Tablet | Mobile | Result |
|---|---|---|---|---|
| Floor | 1440/1440 | 758/758 | 380/380 | LIVE-VERIFIED, zero page-level horizontal overflow |
| Dashboard | 1430/1430 | 758/758 | 380/380 | LIVE-VERIFIED |
| Billing | 1430/1430 | 758/758 | 380/380 | LIVE-VERIFIED; corrected ₹475 outstanding displayed |
| Payments | Screenshot retained | 758/758 | 380/380 | LIVE-VERIFIED |
| Team | Screenshot retained | 768/768 | 380/380 | LIVE-VERIFIED |
| Kitchen | 1440/1440 | 768/768 | 390/390 | LIVE-VERIFIED |
| Waiter Home / Requests | Mobile workflow | Mobile workflow | 380/380 and 390/390 | LIVE-VERIFIED |

Floor had 63 px horizontal overflow in the original mobile audit. The new Floor width equals its client width at every measured viewport while retaining table controls. Waiter Requests showed a real T01 label with a long description and no raw UUID or overlap. Actual acknowledge/resolve actions produced the expected persisted statuses; long-description wrapping was browser-tested. Waiter Home displayed Order placed for PLACED, Order preparing for PREPARING and two distinct attention tables despite overlapping attention conditions. Billing showed the synthetic restaurant's persisted name/address and actual bill date/time. UPI appeared in the detail drawer, financial breakdown and payments list. Team showed an explicit invited employee and separate active/suspended roster, with no fabricated Lunch/Dinner KPI. The live discount preview was disabled. Kitchen loaded the shared queue. QR and receipt remained usable, including real menu prices ₹100 and ₹50 and sold-out availability. CRM overview loaded and the existing CRM tests passed. No console error remained in the final inspected live views. A staff login without a session had the expected authentication rejection during initial restoration; public views had no such staff refresh request.

Retained after-evidence (26 actual full-page JPEG browser captures, verified readable) is in [o1-evidence/](o1-evidence/). The original 25 screenshots remain in [evidence/](evidence/). Representative comparisons and direct evidence:

| Workflow | Before audit | After live evidence |
|---|---|---|
| Dashboard | [Desktop](evidence/OWNER_DASHBOARD_DESKTOP.png) | [Desktop](o1-evidence/OWNER_DASHBOARD_DESKTOP.jpg), [tablet](o1-evidence/OWNER_DASHBOARD_TABLET.jpg), [mobile](o1-evidence/OWNER_DASHBOARD_MOBILE.jpg) |
| Floor | [Desktop](evidence/OWNER_FLOOR_DESKTOP.png) | [Desktop](o1-evidence/OWNER_FLOOR_DESKTOP.jpg), [tablet](o1-evidence/OWNER_FLOOR_TABLET.jpg), [mobile](o1-evidence/OWNER_FLOOR_MOBILE.jpg) |
| Billing | [Desktop](evidence/OWNER_BILLING_DESKTOP.png) | [Desktop](o1-evidence/OWNER_BILLING_DESKTOP.jpg), [tablet](o1-evidence/OWNER_BILLING_TABLET.jpg), [mobile](o1-evidence/OWNER_BILLING_MOBILE.jpg) |
| Payments | [Desktop](evidence/OWNER_PAYMENTS_DESKTOP.png) | [Desktop](o1-evidence/OWNER_PAYMENTS_DESKTOP.jpg), [tablet](o1-evidence/OWNER_PAYMENTS_TABLET.jpg), [mobile](o1-evidence/OWNER_PAYMENTS_MOBILE.jpg), [UPI detail](o1-evidence/OWNER_PAYMENT_UPI_DETAIL.jpg) |
| Team | [Desktop](evidence/OWNER_TEAM_DESKTOP.png) | [Invitations](o1-evidence/OWNER_TEAM_INVITATIONS.jpg), [tablet](o1-evidence/OWNER_TEAM_TABLET.jpg), [mobile](o1-evidence/OWNER_TEAM_MOBILE.jpg) |
| Kitchen | [Desktop](evidence/KITCHEN_ORDERS_DESKTOP.png) | [Desktop](o1-evidence/KITCHEN_ORDERS_DESKTOP.jpg), [tablet](o1-evidence/KITCHEN_ORDERS_TABLET.jpg), [mobile](o1-evidence/KITCHEN_ORDERS_MOBILE.jpg) |
| Waiter | [Home](evidence/WAITER_HOME_MOBILE.png), [requests](evidence/WAITER_REQUESTS_MOBILE.png) | [Home](o1-evidence/WAITER_HOME_MOBILE.jpg), [requests](o1-evidence/WAITER_REQUESTS_MOBILE.jpg) |
| Cashier | [Desktop](evidence/CASHIER_DESKTOP.png) | [Selected](o1-evidence/CASHIER_DESKTOP_ACTIVE.jpg), [closed](o1-evidence/CASHIER_DESKTOP_CLOSED.jpg) |
| Regression | [CRM](evidence/CRM_OVERVIEW_REGRESSION.png), [QR](evidence/QR_F1A_ENTRY_MOBILE.png) | [CRM](o1-evidence/CRM_OVERVIEW_REGRESSION.jpg), [QR menu](o1-evidence/QR_F1A_PUBLIC_MENU_MOBILE.jpg), [receipt](o1-evidence/PUBLIC_RECEIPT_MOBILE.jpg) |

### Network and performance verification

[Sanitized browser Network observations](o1-evidence/O1_NETWORK_SUMMARY.json) were captured directly from Brave DevTools during live navigation. Credential values and internal IDs were omitted. Counts are successive observations with differing windows, so they support architecture and request-count conclusions without establishing a time-normalized throughput or latency benchmark.

| Behavior | Original audit | Observed after |
|---|---|---|
| QR and public receipt staff restoration | QR made an unwanted refresh/401 | Both public routes made zero staff-refresh requests; QR made real resolution/menu calls; receipt made real receipt call |
| Kitchen sockets | 2 | 1 observed WebSocket in the socket-only DevTools view |
| Kitchen local polling | 2 polling loops and 3 direct kitchen hits | One shared provider refresh path by code; zero direct Kitchen endpoint calls among 98 recorded requests |
| Payment collection | One request per bill per reload | One batch for three bills on initial staff load; 10 collection lookups over successive shared refreshes and zero legacy single-bill lookups among 119 recorded requests |
| Share polling | Per-bill requests every 3 seconds, plus overlapping refresh | 0 with all payment workflows collapsed; 1 then 3 lookups of the same selected bill; 4 at close, still 4 after another 20 recorded requests |
| Guest socket | Guest realtime out of scope | Zero socket matches on live public QR |

The existing shared reconnect mechanism is retained and Kitchen consumes its results. The selected share query responds to shared updates, focus and mutations. A forced network disconnect/reconnect and high-load database query benchmark were NOT VERIFIED specifically in the live fixture. The single-connection and selected-only request behavior was directly verified. No performance rate or latency improvement has been fabricated.

### Acceptance checklist

| # | Requirement | Evidence and location | Outcome |
|---:|---|---|---|
| 1 | UPI_QR display | `operationalMetrics.test.ts`; live payment detail, dashboard and Payments | PASS — LIVE-VERIFIED |
| 2 | Retained collection, refunds and eligibility | `operationalMetrics.test.ts`, `PhaseTwoIT`, HTTP financial fixture | PASS — LIVE-VERIFIED |
| 3 | Closed session exclusion | `activeSessionId` test, authoritative dashboard integration and active/closed fixture | PASS — LIVE-VERIFIED |
| 4 | Waiter table names | `requestTableLabel` regression, missing-label fallback, live long description and actions | PASS — LIVE-VERIFIED |
| 5 | Waiter status and attention | `operationalMetrics.test.ts`, actual Waiter Home | PASS — LIVE-VERIFIED |
| 6 | Mobile Floor overflow | Width measurements at all three sizes and retained screenshots | PASS — LIVE-VERIFIED |
| 7 | Actual restaurant branding | `InfrastructureIT.staffProfileReturnsOnlyAuthenticatedRestaurantMetadata`, live sidebar/bill/receipt | PASS — LIVE-VERIFIED |
| 8 | Public route authentication isolation | `liveIdentity.test.ts`, `LiveSession.test.tsx`, real public Network requests | PASS — LIVE-VERIFIED |
| 9 | Persisted bill timestamps | Billing DTO/service, mapping regression, actual timestamp fields and display | PASS — LIVE-VERIFIED |
| 10 | Shared Kitchen connection | `staffRefresh.test.ts`, native Network socket filter and no local direct request | PASS — LIVE-VERIFIED |
| 11 | Selected-only bill shares | Query/provider architecture and collapsed/selected/closed browser counts | PASS — LIVE-VERIFIED |
| 12 | Non-N+1 payments | `PhaseTwoIT.batchPaymentsAreBoundedTenantScopedAndIncludeRefundTotals`, actual batch network traffic | PASS — LIVE-VERIFIED |
| 13 | Authoritative dashboard | `PhaseTwoIT.dashboardReconcilesRetainedPaymentsCategoriesAndActiveSessions`, HTTP and live period filter | PASS — LIVE-VERIFIED |
| 14 | Persisted activity | Dashboard integration and seven actual fixture events | PASS — LIVE-VERIFIED |
| 15 | Canonical category revenue | Dashboard category integration and reconciled ₹200 fixture | PASS — LIVE-VERIFIED |
| 16 | Real table sections | Actual section fixture, integration and Floor screenshots | PASS — LIVE-VERIFIED |
| 17 | Invited staff state | `dashboardPresentation.test.ts`, live Team invitation state | PASS — LIVE-VERIFIED |
| 18 | Truthful shift KPI | Actual roster/assignment state and no Dinner/Lunch KPI | PASS — LIVE-VERIFIED |
| 19 | Honest discount control | Live disabled state and persisted backend total | PASS — LIVE-VERIFIED |
| 20 | Roles and tenant isolation | Full Maven suites and three targeted new integration cases | PASS — TESTED |
| 21 | Frontend and backend verification | 147 frontend and 143 backend tests in each profile, production build | PASS — TESTED |
| 22 | Packaged migrations | V1–V34 archive inspection and fresh Flyway application | PASS — LIVE-VERIFIED |
| 23 | Responsive views | Desktop, tablet and mobile measurements/screenshots | PASS — LIVE-VERIFIED |
| 24 | CRM.1 and F.1A preservation | CRM integration/unit tests, existing frontend tests, live CRM and real QR menu/receipt | PASS — TESTED and LIVE-VERIFIED |

O.1A PASS, O.1B PASS, O.1C PASS, O.1D PASS for the 24 scoped acceptance criteria. Overall O.1 PASS. This decision does not constitute production release approval. Supplemental limitations are listed in Part G.

## Part G — Remaining work and handoff

| Classification | Subsequent work |
|---|---|
| DEFERRED | O.2 full Floor Management: the existing table response does not expose live party size; seat counts may display zero for an occupied session. Current table identity, occupancy and outstanding amounts were corrected and verified. |
| DEFERRED | Later dedicated billing work: safe persisted discount UI and adjustment/revision workflow; live preview is disabled. Historical refund settlement-date attribution needs explicit settlement timestamps if cashflow-by-refund-date reporting is required. |
| DEFERRED | Later staff scheduling: persisted shift schedule/assignment model if required. No fictitious shift counts displayed. |
| DEFERRED | Later Kitchen authorization rollout: dedicated KITCHEN role, complete authentication/invitations and permission tests. OWNER/MANAGER behavior is unchanged. |
| NOT VERIFIED | Forced browser reconnect, extended concurrency/load benchmarking, direct owner MFA browser login. Shared connection architecture, normal live navigation and automated role tests passed. |
| NOT VERIFIED | Billing list's local current-day display across browsers in a timezone different from restaurant timezone. Authoritative Dashboard date boundaries and invoice timestamp rendering use restaurant timezone. |
| DEFERRED | Existing dependency audit findings remain pending production hardening. No dependency upgrades or lockfile edits were part of O.1. |
| DEFERRED | O.2–O.8, CRM.2 and QR F.1B remain separate phases. No new guest cart/order/billing/payment/realtime functionality introduced. |

### Exact O.1 file inventory

The following files were edited during this task. Many frontend files already contained Antigravity migration changes, and several backend contracts already contained CRM work. These are O.1 implementation locations, not a claim that every hunk relative to HEAD belongs to O.1.

**Backend modified (8):**

- `backend/api/openapi.json`
- `backend/src/main/java/com/infinitycorp/resto/auth/api/AuthController.java`
- `backend/src/main/java/com/infinitycorp/resto/auth/repo/AuthRepository.java`
- `backend/src/main/java/com/infinitycorp/resto/billing/api/BillingController.java`
- `backend/src/main/java/com/infinitycorp/resto/billing/api/BillingDtos.java`
- `backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java`
- `backend/src/test/java/com/infinitycorp/resto/InfrastructureIT.java`
- `backend/src/test/java/com/infinitycorp/resto/PhaseTwoIT.java`

**Backend added (3):**

- `backend/src/main/java/com/infinitycorp/resto/reports/DashboardController.java`
- `backend/src/main/java/com/infinitycorp/resto/reports/DashboardService.java`
- `backend/src/main/java/com/infinitycorp/resto/reports/DashboardSummary.java`

**Frontend modified (19):**

- `frontend/src/App.tsx`
- `frontend/src/api/client.ts`
- `frontend/src/api/schema.d.ts`
- `frontend/src/components/common/LiveSession.tsx`
- `frontend/src/features/live/LiveTools.tsx`
- `frontend/src/features/phase2/KitchenLive.tsx`
- `frontend/src/features/phase2/SplitPanel.tsx`
- `frontend/src/features/phase2/StaffWorkspaces.tsx`
- `frontend/src/layouts/OwnerLayout.tsx`
- `frontend/src/pages/owner/Billing.tsx`
- `frontend/src/pages/owner/Dashboard.tsx`
- `frontend/src/pages/owner/Floor.tsx`
- `frontend/src/pages/owner/Payments.tsx`
- `frontend/src/pages/owner/Team.tsx`
- `frontend/src/pages/waiter/WaiterHome.tsx`
- `frontend/src/pages/waiter/WaiterRequests.tsx`
- `frontend/src/store/useProductStore.ts`
- `frontend/src/types/index.ts`
- `frontend/src/utils/format.ts`

**Frontend added (9):**

- `frontend/src/App.test.tsx`
- `frontend/src/features/phase2/staffRefresh.ts`
- `frontend/src/features/phase2/staffRefresh.test.ts`
- `frontend/src/utils/operationalMetrics.ts`
- `frontend/src/utils/operationalMetrics.test.ts`
- `frontend/src/utils/liveIdentity.ts`
- `frontend/src/utils/liveIdentity.test.ts`
- `frontend/src/utils/dashboardPresentation.ts`
- `frontend/src/utils/dashboardPresentation.test.ts`

**Report and evidence added:** this report, all 26 JPEGs linked in the browser table, and `o1-evidence/O1_HTTP_SUMMARY.json`, `o1-evidence/O1_NETWORK_SUMMARY.json`. No project file deletion was performed by O.1. Ignored test/build outputs and temporary logs are verification artifacts.

### Final Git inventory

Branch and HEAD remain `codex/frontend-integration` and `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81`. The staged diff is empty. The pre-existing root handbook PDF deletion and all prior migration work remain untouched. V1–V32 have no tracked migration diff, and pre-existing V33/V34 remain untracked. `.env` remains ignored, and the lockfile was untouched during this task. No commit, stage, push, merge or deployment occurred.

Final `git status --porcelain=v1 -uall`:

```text
 D SYSTEM_ARCHITECTURE_AND_API_HANDBOOK.pdf
 M backend/api/openapi.json
 M backend/src/main/java/com/infinitycorp/resto/auth/api/AuthController.java
 M backend/src/main/java/com/infinitycorp/resto/auth/repo/AuthRepository.java
 M backend/src/main/java/com/infinitycorp/resto/billing/api/BillingController.java
 M backend/src/main/java/com/infinitycorp/resto/billing/api/BillingDtos.java
 M backend/src/main/java/com/infinitycorp/resto/billing/service/BillingService.java
 M backend/src/test/java/com/infinitycorp/resto/InfrastructureIT.java
 M backend/src/test/java/com/infinitycorp/resto/PhaseTwoIT.java
 M frontend/.gitignore
 D frontend/.impeccable/surfaces/qr-ordering.md
 D frontend/PRODUCT.md
 D frontend/context.md
 D frontend/dev-tools/debug-overflow.html
 D frontend/docs/design-reference-inventory.md
 D frontend/docs/redesign/current-ui-audit.md
 D frontend/docs/redesign/design-system.md
 D frontend/docs/redesign/feature-preservation-matrix.md
 D frontend/docs/redesign/implementation-log.md
 D frontend/docs/redesign/qa-report.md
 D frontend/docs/redesign/redesign-plan.md
 D frontend/docs/redesign/reference-analysis.md
 D frontend/docs/redesign/route-inventory.md
 D frontend/docs/redesign/table-games.md
 D frontend/handover.md
 D frontend/implementation-plan.md
 M frontend/index.html
 M frontend/package-lock.json
 M frontend/package.json
 M frontend/postcss.config.js
 M frontend/public/service-worker.js
 M frontend/src/App.tsx
 M frontend/src/api/client.ts
 M frontend/src/api/schema.d.ts
 M frontend/src/components/common/LiveSession.tsx
 M frontend/src/components/common/SignOutButton.tsx
 M frontend/src/components/common/ui.tsx
 M frontend/src/data/seed.ts
 M frontend/src/features/live/LiveDining.tsx
 M frontend/src/features/live/LiveReceipt.tsx
 M frontend/src/features/live/LiveTools.tsx
 M frontend/src/features/phase2/KitchenLive.tsx
 M frontend/src/features/phase2/PushOptIn.tsx
 M frontend/src/features/phase2/SplitPanel.tsx
 M frontend/src/features/phase2/StaffWorkspaces.tsx
 M frontend/src/features/phase2/api.ts
 D frontend/src/features/qr-ordering/components/DishCard.tsx
 D frontend/src/features/qr-ordering/components/MenuFilterSheet.tsx
 D frontend/src/features/qr-ordering/components/OrderTimeline.test.ts
 D frontend/src/features/qr-ordering/components/OrderTimeline.tsx
 D frontend/src/features/qr-ordering/components/QrShell.tsx
 D frontend/src/features/qr-ordering/components/RecipelyUI.tsx
 D frontend/src/features/qr-ordering/components/ui.tsx
 D frontend/src/features/qr-ordering/data/menu.ts
 D frontend/src/features/qr-ordering/lib/pricing.ts
 D frontend/src/features/qr-ordering/lib/session.ts
 D frontend/src/features/qr-ordering/lib/useQrData.ts
 D frontend/src/features/qr-ordering/mobile-menu.css
 D frontend/src/features/qr-ordering/pages/BillPage.tsx
 D frontend/src/features/qr-ordering/pages/CartPage.tsx
 D frontend/src/features/qr-ordering/pages/CheckoutPage.tsx
 D frontend/src/features/qr-ordering/pages/DishPage.tsx
 D frontend/src/features/qr-ordering/pages/MenuPage.tsx
 D frontend/src/features/qr-ordering/pages/OrderConfirmedPage.tsx
 D frontend/src/features/qr-ordering/pages/OrderTrackingPage.tsx
 D frontend/src/features/qr-ordering/pages/OrdersPage.tsx
 D frontend/src/features/qr-ordering/pages/PaymentPage.tsx
 D frontend/src/features/qr-ordering/pages/PaymentResultPage.tsx
 D frontend/src/features/qr-ordering/pages/QrEntryPage.tsx
 D frontend/src/features/qr-ordering/pages/QrSessionLayout.tsx
 D frontend/src/features/qr-ordering/pages/RewardsPage.tsx
 D frontend/src/features/qr-ordering/pages/SearchPage.tsx
 D frontend/src/features/qr-ordering/pages/SessionStatePage.tsx
 D frontend/src/features/qr-ordering/pages/WelcomePage.tsx
 D frontend/src/features/qr-ordering/recipely.css
 D frontend/src/features/qr-ordering/state/qrStore.ts
 D frontend/src/features/qr-ordering/types.ts
 M frontend/src/features/table-games/__tests__/contentAndTimer.test.ts
 M frontend/src/features/table-games/__tests__/drawAndGuess.test.ts
 M frontend/src/features/table-games/__tests__/foodWordBattle.test.ts
 M frontend/src/features/table-games/__tests__/guessTheDish.test.ts
 M frontend/src/features/table-games/__tests__/persistence.test.ts
 M frontend/src/features/table-games/__tests__/roomService.test.ts
 M frontend/src/features/table-games/__tests__/tableVotes.test.ts
 M frontend/src/features/table-games/components/GameCard.tsx
 M frontend/src/features/table-games/components/GameExitDialog.tsx
 M frontend/src/features/table-games/components/GameHub.tsx
 M frontend/src/features/table-games/components/GameInvite.tsx
 M frontend/src/features/table-games/components/GameLobby.tsx
 M frontend/src/features/table-games/components/GameModeSelector.tsx
 M frontend/src/features/table-games/components/GameResults.tsx
 M frontend/src/features/table-games/components/GameShell.tsx
 M frontend/src/features/table-games/components/GameTimer.tsx
 M frontend/src/features/table-games/components/Leaderboard.tsx
 M frontend/src/features/table-games/components/PlayerList.tsx
 M frontend/src/features/table-games/components/PlayerSetup.tsx
 M frontend/src/features/table-games/components/RoomCode.tsx
 M frontend/src/features/table-games/components/ScoreRail.tsx
 M frontend/src/features/table-games/data/dishQuestions.ts
 M frontend/src/features/table-games/data/drawingWords.ts
 M frontend/src/features/table-games/data/foodDictionary.ts
 M frontend/src/features/table-games/data/gameRegistry.ts
 M frontend/src/features/table-games/data/voteQuestions.ts
 M frontend/src/features/table-games/engine/ids.ts
 M frontend/src/features/table-games/engine/index.ts
 M frontend/src/features/table-games/engine/random.ts
 M frontend/src/features/table-games/engine/scoring.ts
 M frontend/src/features/table-games/engine/timer.ts
 M frontend/src/features/table-games/games/draw-and-guess/DrawAndGuessGame.tsx
 M frontend/src/features/table-games/games/draw-and-guess/DrawingCanvas.tsx
 M frontend/src/features/table-games/games/draw-and-guess/engine.ts
 M frontend/src/features/table-games/games/food-word-battle/FoodWordBattleGame.tsx
 M frontend/src/features/table-games/games/food-word-battle/engine.ts
 M frontend/src/features/table-games/games/guess-the-dish/GuessTheDishGame.tsx
 M frontend/src/features/table-games/games/guess-the-dish/engine.ts
 M frontend/src/features/table-games/games/table-votes/TableVotesGame.tsx
 M frontend/src/features/table-games/games/table-votes/engine.ts
 M frontend/src/features/table-games/pages/GameFlowPage.tsx
 M frontend/src/features/table-games/pages/GamesHubPage.tsx
 M frontend/src/features/table-games/pages/JoinRoomPage.tsx
 M frontend/src/features/table-games/services/gamePersistence.ts
 M frontend/src/features/table-games/services/localDemoRoomAdapter.ts
 M frontend/src/features/table-games/services/roomService.ts
 M frontend/src/features/table-games/state/gameSelectors.ts
 M frontend/src/features/table-games/state/gameStore.ts
 M frontend/src/features/table-games/types/game.ts
 M frontend/src/features/table-games/types/index.ts
 M frontend/src/features/table-games/types/player.ts
 M frontend/src/features/table-games/types/room.ts
 M frontend/src/features/table-games/types/round.ts
 M frontend/src/features/table-games/types/score.ts
 M frontend/src/index.css
 M frontend/src/layouts/OwnerLayout.tsx
 M frontend/src/pages/auth/DemoGate.tsx
 M frontend/src/pages/auth/Login.tsx
 M frontend/src/pages/auth/NotFound.tsx
 M frontend/src/pages/guest/DishCustomize.tsx
 M frontend/src/pages/guest/GuestBill.tsx
 M frontend/src/pages/guest/GuestBook.tsx
 M frontend/src/pages/guest/GuestCart.tsx
 M frontend/src/pages/guest/GuestMenu.tsx
 M frontend/src/pages/kitchen/KitchenOrders.tsx
 M frontend/src/pages/owner/Billing.tsx
 M frontend/src/pages/owner/Dashboard.tsx
 M frontend/src/pages/owner/Floor.tsx
 M frontend/src/pages/owner/Menu.tsx
 M frontend/src/pages/owner/Orders.tsx
 M frontend/src/pages/owner/Reports.tsx
 M frontend/src/pages/owner/Settings.tsx
 M frontend/src/pages/owner/Team.tsx
 M frontend/src/pages/waiter/WaiterHome.tsx
 M frontend/src/pages/waiter/WaiterOnboarding.tsx
 M frontend/src/pages/waiter/WaiterProfile.tsx
 M frontend/src/pages/waiter/WaiterRequests.tsx
 M frontend/src/store/useProductStore.ts
 M frontend/src/store/useStore.ts
 M frontend/src/types/index.ts
 M frontend/src/utils/format.ts
 M frontend/src/utils/guestCredential.test.ts
 M frontend/src/utils/guestCredential.ts
 M frontend/src/utils/safeUrl.test.ts
 M frontend/src/utils/safeUrl.ts
 M frontend/src/vite-env.d.ts
 M frontend/tailwind.config.js
 M frontend/tsconfig.json
 M frontend/vite.config.ts
?? .vite/vitest/results.json
?? BACKEND_FRONTEND_INTEGRATION_HANDOFF.md
?? PROJECT_CURRENT_STATE_HANDOFF.md
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmAnalyticsService.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmController.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmCustomerService.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmDtos.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmGuestConsentController.java
?? backend/src/main/java/com/infinitycorp/resto/crm/CrmMath.java
?? backend/src/main/java/com/infinitycorp/resto/reports/DashboardController.java
?? backend/src/main/java/com/infinitycorp/resto/reports/DashboardService.java
?? backend/src/main/java/com/infinitycorp/resto/reports/DashboardSummary.java
?? backend/src/main/resources/db/migration/V33__crm_foundation.sql
?? backend/src/main/resources/db/migration/V34__decouple_customer_profile.sql
?? backend/src/test/java/com/infinitycorp/resto/CrmIT.java
?? backend/src/test/java/com/infinitycorp/resto/CrmMathTest.java
?? docs/OWNER_STAFF_PLATFORM_INTEGRATION_AUDIT.md
?? docs/crm/CRM_FINAL_ACCEPTANCE_REPORT.md
?? docs/crm/CRM_QA_AND_VERIFICATION_REPORT.md
?? docs/crm/evidence/CRM_CONSENT_DESKTOP.png
?? docs/crm/evidence/CRM_CONSENT_MOBILE.png
?? docs/crm/evidence/CRM_CUSTOMER_360_DESKTOP.png
?? docs/crm/evidence/CRM_CUSTOMER_360_MOBILE.png
?? docs/crm/evidence/CRM_DIRECTORY_DESKTOP.png
?? docs/crm/evidence/CRM_LOYALTY_DESKTOP.png
?? docs/crm/evidence/CRM_OVERVIEW_DESKTOP.png
?? docs/crm/evidence/CRM_OVERVIEW_MOBILE.png
?? docs/frontend-audit/FRONTEND_FUNCTIONAL_AUDIT.md
?? docs/frontend-audit/O1_MASTER_REMEDIATION_REPORT.md
?? docs/frontend-audit/evidence/CASHIER_DESKTOP.png
?? docs/frontend-audit/evidence/CRM_OVERVIEW_REGRESSION.png
?? docs/frontend-audit/evidence/CRM_PROFILE_REGRESSION.png
?? docs/frontend-audit/evidence/KITCHEN_ORDERS_DESKTOP.png
?? docs/frontend-audit/evidence/KITCHEN_ORDERS_MOBILE.png
?? docs/frontend-audit/evidence/KITCHEN_ORDERS_TABLET.png
?? docs/frontend-audit/evidence/OWNER_BILLING_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_DASHBOARD_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_DASHBOARD_MOBILE.png
?? docs/frontend-audit/evidence/OWNER_DASHBOARD_TABLET.png
?? docs/frontend-audit/evidence/OWNER_FLOOR_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_MENU_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_ORDERS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_PAYMENTS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_REPORTS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_SETTINGS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_SHIFTS_DESKTOP.png
?? docs/frontend-audit/evidence/OWNER_TEAM_DESKTOP.png
?? docs/frontend-audit/evidence/QR_F1A_ENTRY_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_HOME_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_PROFILE_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_REQUESTS_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_SHIFTS_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_TABLES_MOBILE.png
?? docs/frontend-audit/evidence/WAITER_TABLE_SERVICE_MOBILE.png
?? docs/frontend-audit/o1-evidence/CASHIER_DESKTOP_ACTIVE.jpg
?? docs/frontend-audit/o1-evidence/CASHIER_DESKTOP_CLOSED.jpg
?? docs/frontend-audit/o1-evidence/CRM_OVERVIEW_REGRESSION.jpg
?? docs/frontend-audit/o1-evidence/KITCHEN_ORDERS_DESKTOP.jpg
?? docs/frontend-audit/o1-evidence/KITCHEN_ORDERS_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/KITCHEN_ORDERS_TABLET.jpg
?? docs/frontend-audit/o1-evidence/O1_HTTP_SUMMARY.json
?? docs/frontend-audit/o1-evidence/O1_NETWORK_SUMMARY.json
?? docs/frontend-audit/o1-evidence/OWNER_BILLING_DESKTOP.jpg
?? docs/frontend-audit/o1-evidence/OWNER_BILLING_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/OWNER_BILLING_TABLET.jpg
?? docs/frontend-audit/o1-evidence/OWNER_DASHBOARD_DESKTOP.jpg
?? docs/frontend-audit/o1-evidence/OWNER_DASHBOARD_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/OWNER_DASHBOARD_TABLET.jpg
?? docs/frontend-audit/o1-evidence/OWNER_FLOOR_DESKTOP.jpg
?? docs/frontend-audit/o1-evidence/OWNER_FLOOR_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/OWNER_FLOOR_TABLET.jpg
?? docs/frontend-audit/o1-evidence/OWNER_PAYMENTS_DESKTOP.jpg
?? docs/frontend-audit/o1-evidence/OWNER_PAYMENTS_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/OWNER_PAYMENTS_TABLET.jpg
?? docs/frontend-audit/o1-evidence/OWNER_PAYMENT_UPI_DETAIL.jpg
?? docs/frontend-audit/o1-evidence/OWNER_TEAM_INVITATIONS.jpg
?? docs/frontend-audit/o1-evidence/OWNER_TEAM_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/OWNER_TEAM_TABLET.jpg
?? docs/frontend-audit/o1-evidence/PUBLIC_RECEIPT_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/QR_F1A_PUBLIC_MENU_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/WAITER_HOME_MOBILE.jpg
?? docs/frontend-audit/o1-evidence/WAITER_REQUESTS_MOBILE.jpg
?? docs/frontend-migration/F0_MIGRATION_REPORT.md
?? docs/frontend-migration/F1A_IMPLEMENTATION_REPORT.md
?? docs/frontend-migration/F1A_QR_SESSION_MENU_REPORT.md
?? docs/frontend-migration/evidence/F1A_EXPIRED_SESSION.png
?? docs/frontend-migration/evidence/F1A_LIVE_MENU.png
?? docs/frontend-migration/evidence/F1A_QR_ENTRY.png
?? docs/frontend-migration/source-review/FRONTEND_PHASE0_REPORT.md
?? docs/frontend-migration/source-review/FRONTEND_PRE_MERGE_REPORT.md
?? docs/frontend-migration/source-review/PRODUCT.md
?? docs/frontend-migration/source-review/context.md
?? docs/frontend-migration/source-review/evidence/viewport-matrix.json
?? docs/frontend-migration/source-review/frontend-changed-files-manifest.md
?? docs/frontend-migration/source-review/frontend-premerge-status.json
?? docs/frontend-migration/source-review/frontend-security-status.md
?? docs/frontend-migration/source-review/frontend-test-results.md
?? docs/frontend-migration/source-review/frontend-visual-review.md
?? docs/frontend-migration/source-review/handover.md
?? docs/frontend-migration/source-review/implementation-plan.md
?? frontend/src/App.test.tsx
?? frontend/src/api/logout.test.ts
?? frontend/src/components/common/LiveSession.test.tsx
?? frontend/src/components/floor/TableBlueprint.tsx
?? frontend/src/features/crm/CustomerDetailPage.tsx
?? frontend/src/features/crm/CustomersPage.tsx
?? frontend/src/features/crm/__tests__/crmApiAndFormat.test.ts
?? frontend/src/features/crm/__tests__/crmComponents.test.tsx
?? frontend/src/features/crm/api.ts
?? frontend/src/features/crm/components/ConsentsTab.tsx
?? frontend/src/features/crm/components/CrmUi.tsx
?? frontend/src/features/crm/components/DirectoryTab.tsx
?? frontend/src/features/crm/components/LoyaltyTab.tsx
?? frontend/src/features/crm/components/OverviewTab.tsx
?? frontend/src/features/crm/components/SegmentsTab.tsx
?? frontend/src/features/crm/format.ts
?? frontend/src/features/crm/types.ts
?? frontend/src/features/live/RecipelyUI.tsx
?? frontend/src/features/live/recipely.css
?? frontend/src/features/phase2/staffRefresh.test.ts
?? frontend/src/features/phase2/staffRefresh.ts
?? frontend/src/features/qr-ordering/api/client.ts
?? frontend/src/features/qr-ordering/api/endpoints.ts
?? frontend/src/features/qr-ordering/api/liveContract.test.ts
?? frontend/src/features/qr-ordering/api/liveContract.ts
?? frontend/src/features/qr-ordering/api/mockMenu.ts
?? frontend/src/features/qr-ordering/api/mockServer.ts
?? frontend/src/features/qr-ordering/api/schemas.ts
?? frontend/src/features/qr-ordering/app/AppShell.tsx
?? frontend/src/features/qr-ordering/app/queryClient.ts
?? frontend/src/features/qr-ordering/components/layout/BottomNav.tsx
?? frontend/src/features/qr-ordering/components/layout/CollapsibleHeader.tsx
?? frontend/src/features/qr-ordering/components/layout/GlobalOverlays.tsx
?? frontend/src/features/qr-ordering/components/layout/MobileFrame.tsx
?? frontend/src/features/qr-ordering/components/layout/OfflineBanner.tsx
?? frontend/src/features/qr-ordering/components/layout/navVisibility.ts
?? frontend/src/features/qr-ordering/components/ui/Button.tsx
?? frontend/src/features/qr-ordering/components/ui/Chip.tsx
?? frontend/src/features/qr-ordering/components/ui/EmptyState.tsx
?? frontend/src/features/qr-ordering/components/ui/ErrorState.tsx
?? frontend/src/features/qr-ordering/components/ui/ImageWithPlaceholder.tsx
?? frontend/src/features/qr-ordering/components/ui/Sheet.tsx
?? frontend/src/features/qr-ordering/components/ui/Skeleton.tsx
?? frontend/src/features/qr-ordering/components/ui/StatusBadge.tsx
?? frontend/src/features/qr-ordering/components/ui/Stepper.tsx
?? frontend/src/features/qr-ordering/components/ui/Toast.tsx
?? frontend/src/features/qr-ordering/components/ui/VegNonVegMark.tsx
?? frontend/src/features/qr-ordering/features/bill/BillPage.tsx
?? frontend/src/features/qr-ordering/features/bill/PaymentMethodSheet.tsx
?? frontend/src/features/qr-ordering/features/bill/PaymentStatusPage.tsx
?? frontend/src/features/qr-ordering/features/bill/ReceiptCard.tsx
?? frontend/src/features/qr-ordering/features/bill/paymentAdapter.ts
?? frontend/src/features/qr-ordering/features/cart/CartItemRow.tsx
?? frontend/src/features/qr-ordering/features/cart/CartPage.tsx
?? frontend/src/features/qr-ordering/features/cart/CartPrimitives.tsx
?? frontend/src/features/qr-ordering/features/cart/FloatingCartBar.tsx
?? frontend/src/features/qr-ordering/features/cart/ReorderSheet.tsx
?? frontend/src/features/qr-ordering/features/cart/ReviewPage.tsx
?? frontend/src/features/qr-ordering/features/cart/SlideToConfirm.tsx
?? frontend/src/features/qr-ordering/features/cart/cartUtils.ts
?? frontend/src/features/qr-ordering/features/home/HomePage.tsx
?? frontend/src/features/qr-ordering/features/home/QuickActionsGrid.tsx
?? frontend/src/features/qr-ordering/features/home/SuggestionsCarousel.tsx
?? frontend/src/features/qr-ordering/features/menu/HighlightText.tsx
?? frontend/src/features/qr-ordering/features/menu/ItemDetailPage.tsx
?? frontend/src/features/qr-ordering/features/menu/MenuItemCard.tsx
?? frontend/src/features/qr-ordering/features/menu/MenuPage.tsx
?? frontend/src/features/qr-ordering/features/menu/SessionLockBanner.tsx
?? frontend/src/features/qr-ordering/features/menu/SpiceIndicator.tsx
?? frontend/src/features/qr-ordering/features/menu/menuHelpers.ts
?? frontend/src/features/qr-ordering/features/menu/useMenuAndCart.ts
?? frontend/src/features/qr-ordering/features/orders/OrderBatchCard.tsx
?? frontend/src/features/qr-ordering/features/orders/OrderBatchSkeleton.tsx
?? frontend/src/features/qr-ordering/features/orders/OrderStatusTimeline.tsx
?? frontend/src/features/qr-ordering/features/orders/OrdersPage.tsx
?? frontend/src/features/qr-ordering/features/orders/orderUtils.ts
?? frontend/src/features/qr-ordering/features/preview/DesignPreviewPage.tsx
?? frontend/src/features/qr-ordering/features/search/SearchPage.tsx
?? frontend/src/features/qr-ordering/features/service/CallWaiterSheet.tsx
?? frontend/src/features/qr-ordering/features/service/ServiceRequestProgressCard.tsx
?? frontend/src/features/qr-ordering/features/service/serviceUtils.ts
?? frontend/src/features/qr-ordering/features/session/EntryPage.tsx
?? frontend/src/features/qr-ordering/features/session/JoinCodeInput.tsx
?? frontend/src/features/qr-ordering/features/session/JoinCodeSheet.tsx
?? frontend/src/features/qr-ordering/features/session/TableConnectSheet.tsx
?? frontend/src/features/qr-ordering/hooks/useFlyToCart.ts
?? frontend/src/features/qr-ordering/hooks/useOnlineStatus.test.ts
?? frontend/src/features/qr-ordering/hooks/useOnlineStatus.ts
?? frontend/src/features/qr-ordering/hooks/usePullToRefresh.ts
?? frontend/src/features/qr-ordering/hooks/useVisibilityHeartbeat.ts
?? frontend/src/features/qr-ordering/lib/branding.ts
?? frontend/src/features/qr-ordering/lib/cn.ts
?? frontend/src/features/qr-ordering/lib/currency.ts
?? frontend/src/features/qr-ordering/lib/env.ts
?? frontend/src/features/qr-ordering/lib/haptics.ts
?? frontend/src/features/qr-ordering/lib/motion.ts
?? frontend/src/features/qr-ordering/lib/wsManager.ts
?? frontend/src/features/qr-ordering/routes/router.tsx
?? frontend/src/features/qr-ordering/store/cartStore.ts
?? frontend/src/features/qr-ordering/store/sessionStore.test.ts
?? frontend/src/features/qr-ordering/store/sessionStore.ts
?? frontend/src/features/qr-ordering/store/uiStore.ts
?? frontend/src/features/qr-ordering/styles/index.css
?? frontend/src/features/qr-ordering/styles/tokens.css
?? frontend/src/features/qr-ordering/types/api.ts
?? frontend/src/pages/owner/Payments.tsx
?? frontend/src/utils/apiLinkPolicy.ts
?? frontend/src/utils/dashboardPresentation.test.ts
?? frontend/src/utils/dashboardPresentation.ts
?? frontend/src/utils/liveIdentity.test.ts
?? frontend/src/utils/liveIdentity.ts
?? frontend/src/utils/operationalMetrics.test.ts
?? frontend/src/utils/operationalMetrics.ts
?? frontend/src/utils/status.test.ts
?? frontend/src/utils/status.ts
?? testoutput.md
```
