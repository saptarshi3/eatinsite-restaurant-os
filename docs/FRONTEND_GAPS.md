# Frontend gaps

Preserve all existing layout, styling and components. These are integration requirements, not authorization for redesign.

- Login has no credential form or real authentication. Invite/set-password, forgot/reset password and MFA enrollment/recovery screens are missing.
- No route guards, tenant principal or live API service exists.
- /t/{token} entry route and occupied-session join-code controls are absent. Camera scanning already exists in QrEntryPage; extend its URL resolution only.
- Staff onboarding needs real CAPTCHA, OTP proof, private file upload and review failure states.
- QR rotation/download and secure token mapping need backend integration.
- UUID, paise, UTC dates and expanded order/bill/payment enums need adapters to existing display types.
- Shared cart/device membership, conflicts, rate-limit feedback and heartbeat need integration.
- Existing kitchen screen needs authorization and full item-level lifecycle wiring.
- Gateway checkout and server-confirmed pending/failed/refunded states must replace timer success in live mode.
- Booking screen needs partner API integration; deposits, cancellation/no-show policies are unresolved.
- Cashier permissions, MFA recovery, shifts, split-by-item, web push, receipt-after-close, multilingual menu and privacy/policy flows need requirements review and explicit UI work authorization if new screens are necessary.
- No Playwright configuration or full backend-connected E2E suite was found. Games stay a separate local feature until a realtime room requirement is approved.
