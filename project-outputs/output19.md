# Phase 3.3B — verified customer loyalty identity

## Inspection and plan

Reviewed output13-output18 and current guest token/filter/session, loyalty accounts/policy, canonical phone utility, AuthRateLimit, staff OTP and SmsSender implementations. QR guest JWTs identify only restaurant/table/session and may be copied/shared; their jti is not device identity. Phase 3.3A remains unchanged. Existing SMS is private-artifact delivery under dev and fail-closed UnavailableSms otherwise; no real production SMS integration is claimed.

Plan: V23 adds per-device identities and explicit per-session bill nomination with composite tenant keys. A separate signed, HttpOnly, session-named cookie binds one device to one QR session; rotate its generation after successful OTP proof. Reuse existing OTP_HMAC_SECRET/JWT_SESSION_SECRET with domain-separated uses, no new .env value. New Redis namespaces/HMAC context do not reuse staff registration OTPs or authorization. No points mutations, bill discount, earning/redemption/refund/expiry engine or frontend change.

Opt-in precedes sends. OTP is SecureRandom six digits, HMAC-only in Redis, five-minute TTL, 60-second resend cooldown, five attempts and shared phone/IP/session/global rate bounds. SMS and Redis proof consumption occur outside database transactions; only a consumed proof may create/find an account and link it in a short audited SQL transaction. Replay or SQL failure cannot restore an OTP. Explicit nomination uses nominateForBill=true on verify; multiple verified devices remain independent, and a different account cannot overwrite an existing nomination.

Security references: [OWASP OTP single-use/rate-limit guidance](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html), [OWASP cookie/session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). Production cookies use Secure/HttpOnly/SameSite=Strict and __Host- prefix; dev permits HTTP. Non-matching Origin headers are rejected. No full phone or OTP is returned or logged by new code.

State IN PROGRESS. PostgreSQL/Redis tests, both Maven profiles, migration/privilege/HTTP checks and preservation comparison pending. Stop at 3.3B.

## API and shared-device contract

Every route requires a valid X-Session-Token for an open QR session. Staff/partner credentials and the new device credential cannot substitute for it. All successful responses are no-store, and no response includes a full phone number, OTP or account-exists/new-account indicator.

| Method/path | Input and result |
| --- | --- |
| POST /api/session/loyalty/otp/send | `{phone,optIn:true,replaceIdentity?:false}`. Normalize explicit E.164 using existing utility. Returns `{challengeId,expiresInSeconds:300}` and a separate HttpOnly device cookie. Missing/false/coerced opt-in is rejected. A linked device must explicitly request replacement |
| POST /api/session/loyalty/otp/verify | `{challengeId,phone,code,nominateForBill?:false}` plus the device cookie established by send. Exact six-digit code, bound to normalized phone/tenant/session/device/generation/challenge. Returns `{linked,accountId,pointsBalance,nominatedForBill}` and a rotated credential after successful linking |
| GET /api/session/loyalty | Own device state only; no cookie -> unlinked/null account/null balance/false nomination. A shared table token alone cannot read another device's identity. Invalid/stale credentials return 401 and are cleared |
| DELETE /api/session/loyalty | Revokes only the current device, clears its own nomination if any, invalidates pending OTP and clears cookie; 204. No cookie is an idempotent no-op. Does not delete the account/ledger or unlink other devices |

The cookie name is session-specific: `resto_loyalty_<session UUID without hyphens>` in dev; `__Host-resto_loyalty_<...>` outside dev. Path=/, host-only, HttpOnly, SameSite=Strict; Secure outside dev. Expiry is at most 12 hours and access always additionally requires an open guest session. Separate sessions in one browser do not overwrite each other's cookie. This is a browser possession credential, not hardware attestation; copying a bearer credential shares its authority until revocation/expiry.

Both OTP HMAC and device signing use distinct derived subkeys/domain labels from the existing OTP_HMAC_SECRET and JWT_SESSION_SECRET roots. The device JWT has a separate issuer/type and contains only opaque device/session/restaurant UUIDs and generation, never phone or OTP. A staff registration proof or ordinary guest JWT cannot act as a device credential. Cookie generations rotate on verification/replacement and revoke on unlink, preventing pre-verification fixation and replay into a later identity.

Linking does not nominate by default. Only nominateForBill=true after phone proof selects the session's future bill loyalty account. One nomination per session is enforced by SQL. Another device with a different verified account gets 409 rather than displacing it; unlink only affects a nomination owned by that device. Fresh proof of the SAME normalized phone/account plus explicit nomination can recover nomination ownership on another device after credential loss. Other devices' identity rows are not changed. A same-account re-verification preserves its existing deliberate nomination; replacing an identity with a different account clears its own former nomination unless explicitly selecting the new account. No bill amount, discount or points transaction is changed.

## OTP, rate limiting and transaction design

SecureRandom generates 000000-999999 with six-digit formatting. Redis stores only the HMAC digest plus opaque challenge/tries/replacement metadata, never the OTP or normalized phone. Keys are new loyalty-otp device/generation keys; cooldown/rate phone/IP identifiers are HMAC-obscured. Staff otp:/rate: records and registration authorization are untouched. Redis Lua atomically counts attempts and consumes a correct proof once; five failures destroy it, and TTL is 300 seconds without extension on attempts.

Resend cooldown is 60 seconds globally per phone. Send defaults: 3 per phone/hour, 10 per remote IP/hour, 10 per QR session/hour, 500 global/hour. Verify defaults: 30 per remote IP/10 minutes and 30 per QR session/10 minutes, in addition to the five-attempt challenge cap. Limits are configurable under app.loyalty.identity with send-phone-limit, send-ip-limit, send-session-limit, send-global-limit, verify-ip-limit and verify-session-limit (1-10000). Test IP/session thresholds are isolated test values, not persisted configuration. Reuse AuthRateLimit with distinct loyalty bucket domains. getRemoteAddr is used; caller-supplied forwarding headers do not bypass limits. Controlled proxy/NAT settings and appropriate deployment rate tuning remain operational concerns.

IP/session budgets are checked BEFORE pending device allocation, so rate-denied cookie-less requests cannot grow unverified device rows. Phone cooldown and send counters precede OTP delivery. The existing SmsSender is called only after Redis reservation, outside a SQL transaction. Delivery failure returns a safe 503, removes only that challenge (conditional on its UUID) and never claims an identity/account was verified. Cooldown/rate state is retained to prevent rapid provider retries. Redis unavailability fails closed.

Verification consumes Redis proof before a short SQL transaction. That transaction locks the table session then device, revalidates scope/generation/revocation/expiry, finds/creates the canonical restaurant account only after ownership proof, handles deliberate nomination and writes audits atomically. A concurrent unlink/replacement cannot be overwritten by a stale proof. If SQL/audit fails after Redis consumption, account/link/nomination roll back while the OTP stays spent; request a fresh OTP after cooldown rather than restoring a replayable secret. SMS and Redis calls do not run while holding SQL row locks.

V23 adds loyalty_device_identity and session_loyalty_nomination, UTC timestamps, generation/revocation/consent, logical 12-hour credential expiry and composite tenant/session/account/device FKs. Runtime gets SELECT/INSERT/UPDATE on identities, SELECT/INSERT/DELETE on nomination, no identity DELETE or TRUNCATE. Accounts and the immutable points ledger from V22 are unchanged. Audits LOYALTY_IDENTITY_LINKED, LOYALTY_IDENTITY_UNLINKED and LOYALTY_BILL_NOMINATED contain opaque UUIDs only, not phone/code/cookie/digest. Request/proof string representations are redacted.

## Verification checkpoints

Main compile PASS. First targeted test compilation failed on a local reset method shadowing Mockito.reset; qualified the Mockito call and reran without bypassing tests. `mvn -B -f backend/pom.xml '-Dit.test=LoyaltyIdentityIT' verify` PASS: 7 unit + 10 new identity integration tests, zero failures/errors/skips; 48.856 seconds, finished 2026-12-19 13:28:45 +05:30.

Initial complete default/dev profiles passed 81 tests each (default 2:38, finished 13:34:06; dev 1:57, finished 13:36:06). Final review moved IP/session limits before allocation and derived a customer-only OTP HMAC subkey; added an assertion that blocked requests create no pending device row. Both full profiles are rerunning against those final changes. Final results follow below.

## Final verification — PASS for Phase 3.3B backend scope

Earlier IN PROGRESS/checkpoint wording is superseded by these completed results. No main/test/migration source was changed after the final successful suites.

| Check | Actual result |
| --- | --- |
| Final `mvn -B verify` from backend | BUILD SUCCESS; 2:17; finished 2026-12-19 13:44:45 +05:30; tmp/phase33b-final-default.log |
| Final `mvn -B verify '-Dspring.profiles.active=dev'` from backend | BUILD SUCCESS; 1:48; finished 2026-12-19 13:46:36 +05:30; tmp/phase33b-final-dev.log |
| Surefire XML | 7 tests, zero failures/errors/skips: BillingMath 1, Correlation 1, ErrorContract 1, Foundation 2, PaymentConfiguration 1, Upload 1 |
| Failsafe XML | 74 tests, zero failures/errors/skips: InfrastructureIT 18, LoyaltyIdentityIT 10, LoyaltyIT 9, PartnerReservationsIT 31, PhaseTwoIT 6 |
| Total per final profile | 81 tests, not 81 new tests; Maven logs and XML reports inspected |
| Clean migrations | Fresh PostgreSQL 16 Testcontainers migrated through V23; actual OTP/link/nomination FKs and transactions exercised with Redis 7 |
| Persistent existing database | V23 applied successfully once, version 23 success=true; no history edit/repair/reset/volume deletion |
| Actual runtime identity | Packaged dev app on loopback 18080 used resto_app; existing read/write/audit-denial startup checks PASS |
| New privileges under resto_app | identity SELECT/INSERT/UPDATE only (DELETE/TRUNCATE false); nomination SELECT/INSERT/DELETE only (UPDATE/TRUNCATE false). SET LOCAL ROLE resto_app successfully reads identity rows |
| Actual local HTTP/contracts | Anonymous and staff-bearer-only requests denied 401 for all four guest routes. Exported OpenAPI contains the four operations, guestSession security and named request/status schemas; existing Hold depositPaise and Request amountPaise retained |
| Existing data preservation | Complete canonical row hashes/counts unchanged in 25 existing business/financial/loyalty tables |
| Source/file preservation | All prior main/test source, V1-V22, output1-output18, original PDFs, frontend inventory/content and .env unchanged; only old backend/api/openapi.json refreshed |
| New persistent data | Zero device identity/nomination rows locally. No SMS sent and no customer account/program created or enabled during persistent-environment checks |
| Secret handling | .env remains ignored at .gitignore line 1; configured password/secret/encryption-key value scan passed for new source, exported API and report |

The temporary local backend was stopped after verification to restore the initially stopped backend state. Existing frontend/services and volumes were not stopped/reset. Existing scheduler-selection and temporary Testcontainers Redis shutdown warnings did not fail the suites. No provider sandbox/live SMS delivery is claimed.

## Required behavior and security evidence

| Requirement | Actual verification | Result |
| --- | --- | --- |
| Explicit opt-in and valid ownership proof | false/missing consent sends no SMS or device allocation; SecureRandom six-digit delivery captured by fake SmsSender, valid proof links account and rotates credential | PASS |
| HMAC-only OTP and five-minute expiry | Redis digest is 64 hex characters, not the code; no phone stored in challenge; TTL 1-300 seconds; expired key cannot verify | PASS |
| Incorrect OTP/attempt cap/replay | Five wrong guesses destroy challenge; correct later guess fails; consumed challenge cannot verify with old or current cookie | PASS |
| Resend and distributed rate limits | 60-second cooldown, phone quota, remote-IP quota enforced through real Redis; rate-denied requests allocate no new device row | PASS |
| Link/find-or-create after verification | Send creates no loyalty account; pre-existing account found only after proof, new phone account inserted only after proof, tenant/phone uniqueness retained | PASS |
| Tenant and credential boundary | Same phone in two restaurants gives distinct accounts; renamed foreign-session cookie rejected; guest JWT cannot act as device credential, device JWT cannot act as guest token; missing/invalid/closed guest session denied | PASS |
| Multiple devices using exact same guest JWT | Two devices get distinct cookies/accounts and independent GET state; token alone sees unlinked, not another customer's account | PASS |
| Replacement | Linked device requires explicit replaceIdentity=true plus fresh OTP; old generation cannot read the replacement, other device remains unchanged | PASS |
| Explicit nomination and unlink | No nomination by default; different account cannot steal existing selection; cookie-less DELETE and other-device unlink cannot clear it; same-account fresh-proof recovery tested; owner unlink removes its own selection | PASS |
| Concurrent use | Two concurrent verify requests produce one success, one account and one linked audit; no duplicate proof/link | PASS |
| Delivery/database failure | SMS exception -> safe 503/no valid challenge; fake sender asserts no active SQL transaction. Forced link/nomination audit failure rolls back account/link/selection while OTP remains consumed | PASS |
| Phone enumeration and logging | Same send response fields before any account lookup; no account-exists indicator, no full phone/OTP in status responses; captured application logs contain neither tested phone nor OTP | PASS |
| Browser boundary | Production cookie has __Host-/Secure/HttpOnly/SameSite=Strict/Path=/ and no Domain; altered signed token denied; untrusted Origin rejected before SMS | PASS |
| Prior functionality | Phase 3.3A nine tests, Phase 3.2 thirty-one tests and existing billing/product tests remain green; old implementation bytes and persisted records preserved | PASS |

Positive customer verification/link/replacement/nomination flows were exercised as actual HTTP requests to isolated Spring Boot/Testcontainers instances, with SmsSender mocked only at the delivery boundary. They are not mocked controller/service interactions. The existing guest signer/parser, new signer/HMAC, Redis Lua, SQL transactions, FKs and audit service all execute. No identity data is broadcast to shared table/session WebSocket topics.

## Files created or changed

Created:

- backend/src/main/resources/db/migration/V23__loyalty_customer_identity.sql
- backend/src/main/java/com/infinitycorp/resto/loyalty/identity/LoyaltyDeviceTokens.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/identity/LoyaltyOtpChallenges.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/identity/LoyaltyIdentityBindings.java
- backend/src/main/java/com/infinitycorp/resto/loyalty/identity/LoyaltySessionController.java
- backend/src/test/java/com/infinitycorp/resto/LoyaltyIdentityIT.java
- project-outputs/output19.md

Changed: backend/api/openapi.json only among previously existing project files. No Phase 3.3A Java/SQL/test file, auth/security chain, SMS adapter, phone normalizer, dependency or frontend/client was modified. Git roots remain untracked, so explicit file inventories and SHA256 baselines supply preservation evidence rather than an unavailable tracked diff. Ignored logs/hash snapshots/local helpers are under tmp; no separate Markdown report/checklist was created.

## Remaining limitations and stop

Production SMS delivery is a rollout blocker: the existing non-dev adapter is UnavailableSms and returns 503. A configured production SmsSender is required before real customer use; this phase neither introduces another provider nor pretends delivery. DevSms retains its existing private-artifact delivery behavior (ACL/0600 files), which is not an application log or a production SMS service. Local verification deliberately sent no OTP; automated delivery was mocked. Existing configured roots are reused through distinct derived subkeys; no .env credential or secret was added/rotated.

Credential expiry is logical (12 hours/open session) and browser-cookie expiry. Unlinked/expired/unverified device metadata and account/ledger history are retained; no retention cleanup or loyalty points-expiry job is introduced. Losing a verification response can leave the previous cookie stale; 401 clears it and fresh opt-in/OTP is required. Same-account explicit nomination recovery handles credential loss without permitting a different phone/account to take over the bill. A spent OTP is never restored after database failure.

Nomination is consented metadata only: it does not freeze billing, calculate points, apply discounts, change policy activation or award/redeem anything. Later earning timing/cutoffs, customer UI integration and programme business rules require their own scope. Phone ownership is a verification capability for this QR context, not a general password/login account, and browser credentials are not hardware-bound. Consent here is for verification/linking/optional nomination, not blanket marketing consent.

STOP: Phase 3.3B backend identity scope complete for the verified behavior above. Phase 3.3C, automatic earning, redemption, bill discounts, refund-related points reversal, points expiry jobs and frontend work NOT STARTED.
