# Frontend integration

Status: NOT STARTED. No frontend source or design was modified. Existing demo stores remain local and must not be represented as production integrations.

Use one typed API adapter with relative /api URLs under a same-origin proxy. Keep staff access tokens in memory, rotate refresh via secure HTTP-only cookies with a single refresh promise and Origin protection. Guest calls use X-Session-Token from verified QR resolution. Never derive tenant or session authority from route parameters, demo storage or client prices.

Map UUID identifiers separately from table labels/display order numbers; paise to rupee presentation only; PLACED to existing NEW label; lifecycle statuses explicitly rather than truncating to PENDING/PAID. Merge server menu data with presentation metadata by stable mapping, not table token equality.

Wire /t/{token} to existing QR session layout after backend resolution; preserve legacy demo routes. Adapt existing BarcodeDetector scanner parser. Store joins and heartbeat through backend endpoints. Order submissions reuse one Idempotency-Key across retries. Payment browser callbacks only refetch authoritative state. Refetch on STOMP reconnect and poll on socket loss.

After contracts stabilize, generate/maintain TypeScript client from Springdoc and a Bruno collection per milestone. Validate existing screens through Playwright without redesign.
