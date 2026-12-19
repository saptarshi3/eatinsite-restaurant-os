# Architecture

One Java 21 / Spring Boot 3.x Maven modular monolith under backend; existing frontend stays in frontend. Base package com.infinitycorp.resto is a deliberate rename permitted by guide section 1.2.

Target: frontend -> HTTPS/WSS -> CDN/WAF -> Nginx/load balancer -> API -> PostgreSQL, Redis, S3-compatible storage and external providers.

Required modules: common, config, auth, staff, restaurants, menu, tables, sessions, orders, service (waiter requests), billing, payments, kitchen, realtime, reports, reservations, notifications. Each business module uses api/domain/repo/service. Modules expose service DTOs; repository/entity access stays internal. Only application/config and infrastructure marker exist today; these module names are a plan, not completed features.

PostgreSQL is authoritative. UUID IDs, UTC Instant/TIMESTAMPTZ, integer long/BIGINT paise, basis-point tax rates. Explicit authenticated tenant parameters in every business repository query, with composite tenant foreign keys where possible. One owner and one open table session use partial unique indexes. Reservations use PostgreSQL exclusion constraints. Migrations own schema; Hibernate validates.

Physical tables have out-of-service metadata; display status is derived from open session, otherwise FREE. Sessions: RESERVED/BROWSING -> OCCUPIED -> PAYMENT_PENDING -> NEEDS_CLEANING -> CLOSED. Only idle BROWSING sessions without orders expire. Unpaid release requires authorized write-off and reason. Never infer customer identity from IP.

Staff JWTs last 15 minutes; guest signing key is separate. Revocation must read authoritative status/version on each request or use a strategy that cannot serve stale cached versions. Rotating refresh tokens are hashed and row-locked; cookies require Secure/HttpOnly/SameSite and Origin checks. OTPs use keyed hashes. No business route is enabled in Phase 0.

REST errors use ProblemDetail in Phase 1. STOMP CONNECT authenticates; each SUBSCRIBE checks tenant, role, assignment/session and token expiry. Events publish after commit through Redis and instruct clients to refetch; reconnect resync and polling recover missed events. ShedLock protects scheduled sweeps.

Payment state comes from verified provider events or authorized audited counter entry. Client success callbacks never settle money. Idempotency and consistent session/bill locking protect duplicate requests. Separate public receipt capability survives session closure.
