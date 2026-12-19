# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Dining guests at The Garden Table, a premium contemporary Indian restaurant in Kolkata. They are seated at a table, often in a group, with one hand free and a phone in the other. They have scanned a QR card on the table and expect to browse, decide, order and settle without downloading an app, creating an account or waiting for a waiter. The same frontend is used by guests on tablets and by prospective customers previewing the experience on desktop.

The existing product also serves restaurant staff (owner/manager, waiter, kitchen) through separate modules outside this surface. Those modules are product truth and must keep working.

## Product Purpose

The QR ordering frontend takes a guest from a scanned table code to a verified paid bill: restaurant welcome, menu discovery, search and filters, dish customisation, a shared table cart, order review, kitchen submission, live order status, itemised bill and payment. Success means the guest always knows where they are, what they chose, what it costs and what happens next, and the restaurant receives a valid order once.

## Positioning

A table-side maître d' rather than a delivery marketplace: the menu is presented as a chef-annotated carte, the table is the unit of ordering, and the interface is designed around the physical ritual of a shared Indian meal. The experience is integrated with the restaurant's existing floor, kitchen and billing state, so a guest sees the same dishes, table and order that the staff see.

## Operating Context

- Primary scene: a dimly lit, warm-toned dining room in Kolkata; phone brightness low; one-handed use; intermittent mobile data.
- Guests scan once and stay in the session across browsing, ordering, eating and payment. Refreshing must not lose the table, the cart or the order.
- More than one guest may add to the same table's cart. In the current demo, the cart is shared through the existing local demo store and same-browser tab sync; a production deployment must replace this with a real table session API and realtime channel.
- The app runs inside a React 18 + TypeScript + Vite + Tailwind application whose existing restaurant OS demo is authoritative for menu, table, order, bill and payment state.
- Menus, offers, taxes and totals are demo data. They are realistic and internally consistent but are not live claims from a real restaurant.

## Capabilities and Constraints

- Existing stack: React 18, TypeScript, Vite, React Router 6, Tailwind CSS 3, Zustand 4, Lucide icons.
- Existing customer flow at `/guest/t/:tableCode` is replaced for the premium journey by `/qr/:restaurantSlug/:tableToken/*`; legacy guest URLs remain reachable and redirect into the new flow.
- Owner, kitchen and waiter routes must not be redesigned or broken. Shared seed data may be enriched, but shared store behaviour must remain compatible.
- No production backend, payment gateway, SMS/OTP provider or realtime service exists in this repository. The QR session, offers, payment and receipt flows therefore ship with an explicitly labelled development adapter. The production API boundary and required endpoints are documented in `QR_ORDERING.md`.
- No real card entry. Card payments are represented by a hosted-provider hand-off pattern only; the sandbox never collects card numbers or CVV.
- A successful payment state must be produced by verified provider status, never by the click that starts payment. In the demo, verification is a clearly labelled sandbox step.
- Never invent tax rates, service charges, discounts or certifications. The demo uses the restaurant's configured 5% GST and two configured demo offers; production values must come from the server.
- Mobile-first at 360, 375, 390 and 430 px; tablet and desktop get intentional layouts rather than a stretched phone view. No horizontal page overflow at any supported width.
- Theme preference persists across visits. Light and dark are both first-class.

## Brand Commitments

- Name: The Garden Table.
- Location: Kolkata. Contemporary Indian dining, premium but not formal or cold.
- Visual direction: **Burgundy & Porcelain — rich, elegant, contemporary and understated** (pinned by the brief).
- Exact palette anchors: light background `#FAF5F1`, surface `#FFFFFF`, primary `#6D1F35`, accent `#BB8052`, primary text `#2B171F`; dark background `#1E1116`, surface `#2B171F`, primary accent `#D5A36D`.
- Typography must be an intentional editorial serif + refined sans pairing, not a generic Inter-only system.
- Copy voice: warm, composed, precise hospitality. No hype, no emoji, no faux-luxury excess.

## Evidence on Hand

- Working React application at `Desktop/infinitycorp/frontend` with owner, kitchen, waiter and legacy guest surfaces.
- Demo restaurant, tables, menu, orders, bills and payments in `src/data/seed.ts`, persisted through `src/store/useStore.ts`.
- Food and restaurant photography sourced from Unsplash and stored locally under `public/images/`; provenance is recorded in `public/images/PROVENANCE.md`.
- No real customer testimonials, press, awards, live offers, payment credentials or restaurant booking data exist. Do not fabricate them.

## Product Principles

1. **The table is the account.** Identify the table clearly and keep its session, cart and bill coherent without demanding registration.
2. **Show the arithmetic.** Every customisation, offer, tax and total is visible and traceable; the guest is never surprised at payment.
3. **Hospitality over throughput.** The interface should feel attentive and calm even while moving quickly through a transaction.
4. **One obvious next action.** Each screen has a single primary intent, with secondary actions clearly subordinate.
5. **Honest states.** Loading, empty, unavailable, failed and sandbox states are designed, labelled and recoverable.

## Accessibility & Inclusion

- WCAG 2.2 AA target for text and controls; body text at least 4.5:1 contrast, large text at least 3:1.
- All interactive controls reachable by keyboard with visible focus; sheets and dialogs dismissible with Escape and labelled correctly.
- Touch targets at least 44px where practical; quantity and option controls are not colour-only.
- Respect `prefers-reduced-motion`; all essential state feedback remains available without motion.
- Allergen information is visible text, not hidden behind an unlabelled icon.
- Prices and totals use tabular numerals and never rely on colour alone.
