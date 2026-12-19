---
version: 1
slug: "qr-ordering"
primary_target: "qr-ordering"
related_targets: []
---

# Surface — Premium QR ordering

## Scope

Customer-facing QR ordering experience, reachable at `/qr/:restaurantSlug/:tableToken/*`. It covers restaurant welcome, menu discovery, search and filtering, dish detail and customisation, shared table cart, checkout, order confirmation, live tracking, itemised bill, payment and payment result. The restaurant OS owner, kitchen and waiter modules are out of scope and must keep working.

## Mode

Operate. The guest is completing a real task under time, social and lighting constraints. Brand expression lives in editorial composition, photography, typography and precise interaction detail — not in marketing sections or decorative chrome.

## Audience and job

A guest at a table in The Garden Table, Kolkata, probably in a group, on a phone, decides what to eat, customises dishes, confirms the shared order, tracks it and settles the bill. They must always understand where they are, what they selected, what it costs and what happens next.

## Action and constraints

Primary action: browse the menu, then place a confirmed order and pay a verified bill. Secondary actions: search, filter, edit a cart line, call a waiter, request the bill, retry a payment. Mobile-first at 360–430 px, intentional tablet and desktop; no horizontal page overflow; no fake payment success; no invented backend claims; demo data is labelled; existing stack and unrelated modules preserved.

## Direction contract

THESIS: A table-side maître d' in porcelain — discovery reads like a chef-annotated printed carte, and the table's shared order reads like a handwritten docket, refusing the equal-card delivery-app feed and the orange add-button default.

OWN-WORLD: Warm porcelain `#FAF5F1` ground, ivory surfaces and soft blush cards; burgundy `#6D1F35` carries navigation, primary actions and the docket; champagne `#BB8052` appears only as fine rules, active marks and premium emphasis. Cormorant Garamond carries display and dish names at editorial scale; Manrope carries every control, label and price with tabular numerals. Photography is the primary ornament: warm window light, close crops, real Indian food on ceramic and linen. Hairline rules, restrained 2–10 px radii, offset soft shadows; no glass, no glow, no gradient text.

STORY: The guest confirms the right restaurant and table, explores by craving and category, understands a dish's portion, spice, add-ons and allergens, adds it once to a visibly shared table cart, reviews the arithmetic, sends the order, watches the kitchen status, requests the bill and completes a verified payment — with every failure recoverable.

FIRST VIEWPORT: A full-bleed restaurant photograph in deep burgundy duotone fills the mobile screen, with the restaurant mark and table number at the top, the restaurant name in large Cormorant, a time-of-day greeting, kitchen status, one champagne-hairline primary "Browse the menu" action, and a short row of house highlights. Desktop splits into a photographic left panel and a porcelain welcome panel with the evening's specialities, keeping the primary action above the fold.

FORM: Pinned whole by the brief; no roll. The pin is the quoted direction "Burgundy & Porcelain — Rich, elegant, contemporary and understated" combined with the specified QR journey.

seed: none (pinned)

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
