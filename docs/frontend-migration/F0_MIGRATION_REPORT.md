# F.0 — Controlled Antigravity frontend migration

**Decision: PARTIAL.** The canonical frontend application has been imported, the local dependency install/build/test gates passed, and the backend checkpoint is preserved. The dependency audit fails and F.1 live integration remains pending. No push or merge.

## Checkpoint and preservation

| Item | Verified result |
|---|---|
| Starting HEAD, main | `db4cd9a066b0ec2a9d29b34af0613cc1a54a904d` |
| Migration branch | `codex/frontend-integration` |
| Backend checkpoint and ending HEAD | `527b0c5ac19a834ec8cdea1ec33c94ed98e34d81` |
| Checkpoint contents | 21 reviewed files: seven backend provisioning/test files and 14 remediation report/evidence files. No root PDF deletion, frontend change, migration or secret file staged. |
| Bundle | `C:\Users\sapta\Desktop\infinitycorp-f0-checkpoint-527b0c5.bundle`, 7,729,189 bytes. `git bundle verify` OK; `git bundle list-heads` lists the exact checkpoint on the migration branch. Complete Git history. |
| Antigravity backup | `1f8a9ae310a4bd80e983b6265217ddb38298fefd`, verified detached checkout of 247 tracked files. |
| Local retained old frontend | `tmp/frontend-pre-f0-527b0c5/` (ignored) preserves the old application, including ignored local material. Git checkpoint also preserves its tracked source. |
| Imported source review | `docs/frontend-migration/source-review/`; pinned application imported by copying only src/public/scripts and required frontend configuration. No source .git, environment files, node_modules, logs or dist imported. npm ci/build generated ignored local outputs. |
| Approved PDF exception | Root PDF remains deleted, unstaged. SHA-256 of the tracked original and surviving `project-outputs/SYSTEM_ARCHITECTURE_AND_API_HANDBOOK.pdf` both equal `f909104db4f500dabeeb5c4ecb7389c9d470259ddf0929e3eff2e24870d5502e`. Git blob hashes also match. References found in original audit environment-manifest.md and remediation changed-files-manifest.md; no build/script reference located. |
| Backend protection | `git diff HEAD -- backend` returned no changes; 32/32 historical migration SHA-256 values matched the saved Antigravity baseline. Root Docker, gitignore, README, project-outputs, reference and security-audit show no post-checkpoint differences. |
| Unrelated work | Root PDF deletion and untracked BACKEND_FRONTEND_INTEGRATION_HANDOFF.md and testoutput.md remain unchanged and unstaged. Main still points at starting HEAD. |
| Database/credentials | No DB, Docker, persistent storage, or .env access/change. `.env` remains ignored. No standalone-qr directory created. |

The bundle contains committed history; the three pre-existing unstaged/untracked items and ignored local evidence remain separately in the workspace. The frontend migration and this report are left as reviewable working-tree changes on the migration branch.

## Import and security changes

- Imported the pinned frontend source and original package lock. Lock SHA-256 matches the fetched source after npm ci. Original source repository and redesign workspace remain untouched. Tailwind v3 scoped QR design tokens, TypeScript strict ES2020, React 18, Vite 5, manual chunking, Vite proxy and source tests retained.
- The pinned snapshot actually failed TypeScript parsing because `Floor.tsx` contained two duplicate opening JSX containers at the breakpoint edits (matching the fetched source SHA). Removed duplicate old containers, keeping the intended xl breakpoints. A single Windows-1252 em dash in WaiterOnboarding was normalized to valid UTF-8.
- Staff sign-out uses the existing backend logout endpoint, defaults to current device, awaits server success before clearing auth and shared live/query/session/cart caches. Owner handles the result; waiter and cashier use shared SignOutButton. Mocked HTTP tests check confirmed success and network failure. Live server revocation remains unverified.
- Developer demo mode is gated by DEV and authorized logout; production StaffGate cannot bypass auth through stored demo mode. Added render-level route tests verifying no protected content for unauthenticated users or an unauthorized waiter. Router navigation is only simulated by server rendering; no browser E2E claim.
- Password reset and invitation links use fragment-first handoff with legacy query compatibility and immediate history cleanup; invite generation uses encoded fragment. POST request bodies remain the existing application contract. Added no-referrer metadata. Successful password setup clears token and password inputs; pending handoff state is cleared after the initial render. Existing backend password links already use fragments.
- Both guest implementations now retain credentials in memory only. The legacy LiveDining session no longer stores its credential in sessionStorage; old keys are purged and stale requests are ignored by credential comparison. New QR Zustand session initialization strips previous sessionStorage and localStorage session data, keeps theme preference separately, and clears on table reset/expiry/pagehide. Reload requires entry again. QR transport contract is unchanged for F.1.
- Production Vite alias substitutes the compatible empty seed module when building. The mock toggle hard-disables production mocks and Team invitation fixture is sourced only from dev seed. The final build has zero matching files for the listed demo invitation/OTP markers, debug-overflow, or mockServer. Source mock/seed fixtures remain available for development.
- The existing typed staff/legacy guest client preserves scheme/origin validation for API-returned links; plain JSON objects are sanitized, while binary Blob responses are preserved. The new QR adapter has its separate existing validation. Full browser link and header verification belongs to F.1/deployment.

## Asset omissions and fallbacks

The Git tree contains ten dish WebP photographs, four room WebP photographs and local WOFF2 fonts. The pre-merge report claimed 27 dish images. The 17 missing literal dish references listed below were switched to an undefined image, using the existing dish placeholder rendering. No replacement or fabricated image was added. QR mockMenu imageUrl values remain null as in source, with designed placeholders. All referenced literal public assets are present after changes except `/images/dishes/x.jpg`, an example in the safe URL utility comment. The source visual report references screenshots omitted from the snapshot; the viewport matrix JSON is preserved.

Missing dish names: amritsari-fish-tikka.jpg, chicken-manchurian.jpg, dal-makhani.jpg, garlic-naan.jpg, gulab-jamun.jpg, jeera-rice.jpg, kesar-kulfi.jpg, laccha-paratha.jpg, mango-lassi.jpg, masala-dosa.jpg, palak-paneer.jpg, paneer-lababdar.jpg, prawn-biryani.jpg, rasmalai.jpg, rogan-josh.jpg, sweet-lassi.jpg, tandoori-chicken.jpg.

## Verification

| Command from frontend | Actual result |
|---|---|
| npm ci | PASS. 302 packages added; Recharts deprecation notice; dependency audit warns of 9 vulnerabilities. |
| npm test | PASS. Final 15 files, 96 tests, 0 failures (94 before the route-guard tests). StaticRouter emitted expected Navigate SSR warnings for denied routes; tests verify content gating only. |
| npm run build | PASS. TypeScript `tsc -b` and Vite, 3062 modules, 14.20 s on final build. Initial build failed on pinned Floor duplicate JSX, corrected above. Main entry JS 323.42 kB (93.42 kB gzip). Vite reports mixed static/dynamic import warnings for cache cleanup dependencies. |
| npm audit --json | FAIL (exit 1): 9 vulnerabilities, 4 moderate, 2 high, 3 critical. React Router 6.30.6 and Zod are high; Vite/Vitest/test-toolchain issues remain. No dependency upgrade or force-fix performed as required. |
| Dedicated lint / typecheck script | NOT CONFIGURED; build includes TypeScript check. |
| Production marker scan | PASS (0 files matching GARDEN-TBL, AURE84, Use 1234, Demo OTP, Development OTP, debug-overflow, mockServer). |
| Backend tests | Not rerun in F.0. Saved checkpoint evidence verified 132/132 each for default/dev, with no failures. |
| Live backend browser flows, visual and responsive rerun | NOT RUN. Saved source reports record 87 tests and 38 viewport checks on mock/development; those are historical, and the pinned snapshot did not compile until Floor repair. |

## F.1 compatibility matrix

Verified against `backend/api/openapi.json`, GuestAuthenticationFilter, SocketAuth, WebSocketConfig and the imported QR endpoints/client. The existing staff and legacy LiveDining adapter uses the backend contract. New QR API mapping is deferred in this phase.

| Area | Imported frontend expectation | Existing backend contract / F.1 action |
|---|---|---|
| Guest auth | Authorization Bearer | `X-Session-Token` for API and STOMP guest credentials. Map scan response guestToken separately from QR path token. |
| WebSocket | SockJS / Authorization | Native STOMP WebSocket at `/ws` with allowed origin and guest header; no SockJS server endpoint. Connect using native transport. |
| Scan/join | GET public token and POST joinCode | GET /api/public/t/{token}; POST same path /join expects code. Map SessionScan outcome/guestToken/session. |
| Cart update | PATCH /api/session/cart/items/{cartItemId} | PUT /api/session/cart/items/{id}, use menu-item ID and actual OrderCart DTO. |
| Add cart item | POST /api/session/cart/items | Item-specific PUT, same as above. |
| Cart replacement | PUT /api/session/cart | Exported GET and DELETE only; reconcile through existing permitted API operations. |
| Payment initiation | POST /api/session/pay | POST /api/session/payments/start; map stored bill/share and server quote. |
| Payment status | GET /api/session/payment/status | GET /api/session/payments; use authoritative provider/settlement records. |
| Menu | Assumes mock menu shape, anonymous /api/menu fallback | GET /api/session/menu under guest credential; staff /api/menu is separate authority boundary. Match exported DTO. |
| Orders/billing | Mock shapes for quote, order, bill and amounts | Use existing OrderRequest/OrderQuote/BillingBill DTOs, integer paise, backend pricing, idempotency, real payment state. |
| Customer entry | /t/:token opens legacy LiveDining; /qr/t/:token opens new EntryPage | F.1 should resolve real QR table tokens through new EntryPage; preserve old printed paths/redirects and existing guest flow until verified. Old nested premium order tracking/rewards/checkout/payment-result deep links need compatibility decisions. |
| Camera scanner | Manual QR code/link entry and Browse Mode | No camera scanner was established in the source or tested in F.0. |

## Configuration and remaining security blockers

- Staff client uses same-origin relative /api with credentials included and existing refresh cookie. Vite proxies /api and /ws to loopback port 18080. The new QR adapter reads VITE_API_BASE_URL, VITE_WS_URL and VITE_USE_MOCKS (production false set by F.0). VITE_TURNSTILE_SITE_KEY is public config. VITE_ASSET_ORIGINS can allow validated external image/document origins in the carried-forward typed API link policy. Former VITE_API_PROXY_TARGET and VITE_PUBLIC_WS_ORIGIN settings do not select the new proxy/QR WS connection. Do not place secret credentials in any VITE variable. F.1 must align origin/cookie/proxy and TLS behavior.
- SPA hosting needs deep-link fallback for /owner, /qr, /t and /receipt, and same-origin routing of /api and /ws. Public fonts/images use root paths. Existing service worker registered at /service-worker.js for waiter push; inspect scope and production delivery at integration. Generated TypeScript client script still resolves ../../backend/api/openapi.json from frontend/scripts. Root has no package manifest; use frontend scripts.
- SEC-021 OPEN: pinned React Router 6.30.6, upgrade to compatible maintained patched release with navigation/route tests before release. Audit contains other advisories, including newly observed high Zod, requiring a separate dependency assessment.
- SEC-022 OPEN: frontend no-referrer metadata alone does not establish response CSP/HSTS/Permissions-Policy. Configure actual HTTPS hosting/proxy with required origin allowances and test responses later.
- SEC-029 PARTIAL: client sign-out semantics verified; live refresh cookie revocation and real end-to-end cache/session behavior pending.
- SEC-038 PARTIAL: password and invite fragments plus history cleanup carried forward; QR and receipt capability URLs and complete browser/provider link flow require further assessment.
- SEC-039 client memory/cleanup tests passed. Live expired/shared-table lifecycle and QR API compatibility must be verified in F.1.
- SEC-010 and SEC-054 final marker scan passed. SEC-037 carried forward typed link guard and source tests; complete link-rendering verification pending.

**Stop at F.0.** F.1 is not started. Production release remains blocked by dependencies, header configuration and integration verification.

## Exact migration working-tree inventory

Compared with checkpoint HEAD, excluding the unrelated pre-existing worktree paths. `A` means new file, `M` modified tracked file, `D` retired path (recoverable in Git and the ignored backup). The report itself is also a new file. 103 added, 37 modified, 47 retired.

```text
M	frontend/index.html
M	frontend/package-lock.json
M	frontend/package.json
M	frontend/src/App.tsx
M	frontend/src/api/client.ts
M	frontend/src/components/common/SignOutButton.tsx
M	frontend/src/components/common/ui.tsx
M	frontend/src/data/seed.ts
M	frontend/src/features/live/LiveDining.tsx
M	frontend/src/features/live/LiveReceipt.tsx
M	frontend/src/features/phase2/StaffWorkspaces.tsx
M	frontend/src/index.css
M	frontend/src/layouts/OwnerLayout.tsx
M	frontend/src/pages/auth/DemoGate.tsx
M	frontend/src/pages/auth/Login.tsx
M	frontend/src/pages/kitchen/KitchenOrders.tsx
M	frontend/src/pages/owner/Billing.tsx
M	frontend/src/pages/owner/Dashboard.tsx
M	frontend/src/pages/owner/Floor.tsx
M	frontend/src/pages/owner/Menu.tsx
M	frontend/src/pages/owner/Orders.tsx
M	frontend/src/pages/owner/Reports.tsx
M	frontend/src/pages/owner/Settings.tsx
M	frontend/src/pages/owner/Team.tsx
M	frontend/src/pages/waiter/WaiterOnboarding.tsx
M	frontend/src/pages/waiter/WaiterProfile.tsx
M	frontend/src/pages/waiter/WaiterRequests.tsx
M	frontend/src/store/useStore.ts
M	frontend/src/types/index.ts
M	frontend/src/utils/format.ts
M	frontend/src/utils/guestCredential.test.ts
M	frontend/src/utils/guestCredential.ts
M	frontend/src/utils/safeUrl.test.ts
M	frontend/src/utils/safeUrl.ts
M	frontend/src/vite-env.d.ts
M	frontend/tailwind.config.js
M	frontend/vite.config.ts
D	frontend/.impeccable/surfaces/qr-ordering.md
D	frontend/PRODUCT.md
D	frontend/context.md
D	frontend/dev-tools/debug-overflow.html
D	frontend/docs/design-reference-inventory.md
D	frontend/docs/redesign/current-ui-audit.md
D	frontend/docs/redesign/design-system.md
D	frontend/docs/redesign/feature-preservation-matrix.md
D	frontend/docs/redesign/implementation-log.md
D	frontend/docs/redesign/qa-report.md
D	frontend/docs/redesign/redesign-plan.md
D	frontend/docs/redesign/reference-analysis.md
D	frontend/docs/redesign/route-inventory.md
D	frontend/docs/redesign/table-games.md
D	frontend/handover.md
D	frontend/implementation-plan.md
D	frontend/src/features/qr-ordering/components/DishCard.tsx
D	frontend/src/features/qr-ordering/components/MenuFilterSheet.tsx
D	frontend/src/features/qr-ordering/components/OrderTimeline.test.ts
D	frontend/src/features/qr-ordering/components/OrderTimeline.tsx
D	frontend/src/features/qr-ordering/components/QrShell.tsx
D	frontend/src/features/qr-ordering/components/RecipelyUI.tsx
D	frontend/src/features/qr-ordering/components/ui.tsx
D	frontend/src/features/qr-ordering/data/menu.ts
D	frontend/src/features/qr-ordering/lib/pricing.ts
D	frontend/src/features/qr-ordering/lib/session.ts
D	frontend/src/features/qr-ordering/lib/useQrData.ts
D	frontend/src/features/qr-ordering/mobile-menu.css
D	frontend/src/features/qr-ordering/pages/BillPage.tsx
D	frontend/src/features/qr-ordering/pages/CartPage.tsx
D	frontend/src/features/qr-ordering/pages/CheckoutPage.tsx
D	frontend/src/features/qr-ordering/pages/DishPage.tsx
D	frontend/src/features/qr-ordering/pages/MenuPage.tsx
D	frontend/src/features/qr-ordering/pages/OrderConfirmedPage.tsx
D	frontend/src/features/qr-ordering/pages/OrderTrackingPage.tsx
D	frontend/src/features/qr-ordering/pages/OrdersPage.tsx
D	frontend/src/features/qr-ordering/pages/PaymentPage.tsx
D	frontend/src/features/qr-ordering/pages/PaymentResultPage.tsx
D	frontend/src/features/qr-ordering/pages/QrEntryPage.tsx
D	frontend/src/features/qr-ordering/pages/QrSessionLayout.tsx
D	frontend/src/features/qr-ordering/pages/RewardsPage.tsx
D	frontend/src/features/qr-ordering/pages/SearchPage.tsx
D	frontend/src/features/qr-ordering/pages/SessionStatePage.tsx
D	frontend/src/features/qr-ordering/pages/WelcomePage.tsx
D	frontend/src/features/qr-ordering/recipely.css
D	frontend/src/features/qr-ordering/state/qrStore.ts
D	frontend/src/features/qr-ordering/types.ts
A	docs/frontend-migration/source-review/FRONTEND_PHASE0_REPORT.md
A	docs/frontend-migration/source-review/FRONTEND_PRE_MERGE_REPORT.md
A	docs/frontend-migration/source-review/PRODUCT.md
A	docs/frontend-migration/source-review/context.md
A	docs/frontend-migration/source-review/evidence/viewport-matrix.json
A	docs/frontend-migration/source-review/frontend-changed-files-manifest.md
A	docs/frontend-migration/source-review/frontend-premerge-status.json
A	docs/frontend-migration/source-review/frontend-security-status.md
A	docs/frontend-migration/source-review/frontend-test-results.md
A	docs/frontend-migration/source-review/frontend-visual-review.md
A	docs/frontend-migration/source-review/handover.md
A	docs/frontend-migration/source-review/implementation-plan.md
A	frontend/src/api/logout.test.ts
A	frontend/src/components/common/LiveSession.test.tsx
A	frontend/src/components/floor/TableBlueprint.tsx
A	frontend/src/features/live/RecipelyUI.tsx
A	frontend/src/features/live/recipely.css
A	frontend/src/features/qr-ordering/api/client.ts
A	frontend/src/features/qr-ordering/api/endpoints.ts
A	frontend/src/features/qr-ordering/api/mockMenu.ts
A	frontend/src/features/qr-ordering/api/mockServer.ts
A	frontend/src/features/qr-ordering/api/schemas.ts
A	frontend/src/features/qr-ordering/app/AppShell.tsx
A	frontend/src/features/qr-ordering/app/queryClient.ts
A	frontend/src/features/qr-ordering/components/layout/BottomNav.tsx
A	frontend/src/features/qr-ordering/components/layout/CollapsibleHeader.tsx
A	frontend/src/features/qr-ordering/components/layout/GlobalOverlays.tsx
A	frontend/src/features/qr-ordering/components/layout/MobileFrame.tsx
A	frontend/src/features/qr-ordering/components/layout/OfflineBanner.tsx
A	frontend/src/features/qr-ordering/components/layout/navVisibility.ts
A	frontend/src/features/qr-ordering/components/ui/Button.tsx
A	frontend/src/features/qr-ordering/components/ui/Chip.tsx
A	frontend/src/features/qr-ordering/components/ui/EmptyState.tsx
A	frontend/src/features/qr-ordering/components/ui/ErrorState.tsx
A	frontend/src/features/qr-ordering/components/ui/ImageWithPlaceholder.tsx
A	frontend/src/features/qr-ordering/components/ui/Sheet.tsx
A	frontend/src/features/qr-ordering/components/ui/Skeleton.tsx
A	frontend/src/features/qr-ordering/components/ui/StatusBadge.tsx
A	frontend/src/features/qr-ordering/components/ui/Stepper.tsx
A	frontend/src/features/qr-ordering/components/ui/Toast.tsx
A	frontend/src/features/qr-ordering/components/ui/VegNonVegMark.tsx
A	frontend/src/features/qr-ordering/features/bill/BillPage.tsx
A	frontend/src/features/qr-ordering/features/bill/PaymentMethodSheet.tsx
A	frontend/src/features/qr-ordering/features/bill/PaymentStatusPage.tsx
A	frontend/src/features/qr-ordering/features/bill/ReceiptCard.tsx
A	frontend/src/features/qr-ordering/features/bill/paymentAdapter.ts
A	frontend/src/features/qr-ordering/features/cart/CartItemRow.tsx
A	frontend/src/features/qr-ordering/features/cart/CartPage.tsx
A	frontend/src/features/qr-ordering/features/cart/CartPrimitives.tsx
A	frontend/src/features/qr-ordering/features/cart/FloatingCartBar.tsx
A	frontend/src/features/qr-ordering/features/cart/ReorderSheet.tsx
A	frontend/src/features/qr-ordering/features/cart/ReviewPage.tsx
A	frontend/src/features/qr-ordering/features/cart/SlideToConfirm.tsx
A	frontend/src/features/qr-ordering/features/cart/cartUtils.ts
A	frontend/src/features/qr-ordering/features/home/HomePage.tsx
A	frontend/src/features/qr-ordering/features/home/QuickActionsGrid.tsx
A	frontend/src/features/qr-ordering/features/home/SuggestionsCarousel.tsx
A	frontend/src/features/qr-ordering/features/menu/HighlightText.tsx
A	frontend/src/features/qr-ordering/features/menu/ItemDetailPage.tsx
A	frontend/src/features/qr-ordering/features/menu/MenuItemCard.tsx
A	frontend/src/features/qr-ordering/features/menu/MenuPage.tsx
A	frontend/src/features/qr-ordering/features/menu/SessionLockBanner.tsx
A	frontend/src/features/qr-ordering/features/menu/SpiceIndicator.tsx
A	frontend/src/features/qr-ordering/features/menu/menuHelpers.ts
A	frontend/src/features/qr-ordering/features/menu/useMenuAndCart.ts
A	frontend/src/features/qr-ordering/features/orders/OrderBatchCard.tsx
A	frontend/src/features/qr-ordering/features/orders/OrderBatchSkeleton.tsx
A	frontend/src/features/qr-ordering/features/orders/OrderStatusTimeline.tsx
A	frontend/src/features/qr-ordering/features/orders/OrdersPage.tsx
A	frontend/src/features/qr-ordering/features/orders/orderUtils.ts
A	frontend/src/features/qr-ordering/features/preview/DesignPreviewPage.tsx
A	frontend/src/features/qr-ordering/features/search/SearchPage.tsx
A	frontend/src/features/qr-ordering/features/service/CallWaiterSheet.tsx
A	frontend/src/features/qr-ordering/features/service/ServiceRequestProgressCard.tsx
A	frontend/src/features/qr-ordering/features/service/serviceUtils.ts
A	frontend/src/features/qr-ordering/features/session/EntryPage.tsx
A	frontend/src/features/qr-ordering/features/session/JoinCodeInput.tsx
A	frontend/src/features/qr-ordering/features/session/JoinCodeSheet.tsx
A	frontend/src/features/qr-ordering/features/session/TableConnectSheet.tsx
A	frontend/src/features/qr-ordering/hooks/useFlyToCart.ts
A	frontend/src/features/qr-ordering/hooks/useOnlineStatus.ts
A	frontend/src/features/qr-ordering/hooks/usePullToRefresh.ts
A	frontend/src/features/qr-ordering/hooks/useVisibilityHeartbeat.ts
A	frontend/src/features/qr-ordering/lib/branding.ts
A	frontend/src/features/qr-ordering/lib/cn.ts
A	frontend/src/features/qr-ordering/lib/currency.ts
A	frontend/src/features/qr-ordering/lib/env.ts
A	frontend/src/features/qr-ordering/lib/haptics.ts
A	frontend/src/features/qr-ordering/lib/motion.ts
A	frontend/src/features/qr-ordering/lib/wsManager.ts
A	frontend/src/features/qr-ordering/routes/router.tsx
A	frontend/src/features/qr-ordering/store/cartStore.ts
A	frontend/src/features/qr-ordering/store/sessionStore.test.ts
A	frontend/src/features/qr-ordering/store/sessionStore.ts
A	frontend/src/features/qr-ordering/store/uiStore.ts
A	frontend/src/features/qr-ordering/styles/index.css
A	frontend/src/features/qr-ordering/styles/tokens.css
A	frontend/src/features/qr-ordering/types/api.ts
A	frontend/src/pages/owner/Payments.tsx
A	frontend/src/utils/apiLinkPolicy.ts
A	frontend/src/utils/status.test.ts
A	frontend/src/utils/status.ts
A	docs/frontend-migration/F0_MIGRATION_REPORT.md
```

