# TermsSetu — design notes

## Problem
Razorpay Fix My Itch (itch score 82.8): SMEs can't negotiate favourable payment
terms with large buyers. TermsSetu is a simulator: enter buyer invoices
(buyer, amount, current terms days, margin %, cost of capital %) and see
working capital locked, cost of waiting per buyer, the true annualised cost
of an early-pay discount, cash freed if terms improve to a target, plus a
polite copyable negotiation message (English / Hinglish).

## References inspected (≥5, across ≥3 sources — via web search + page reads, 9 Dec 2026)
Patterns adapted, nothing copied; no reference asset, layout or copy reused.

1. **Curated (curated.design) — Crezco** https://curated.design/sites/s/3203/
   Dark-green fintech hero with a serif headline and one warm accent word.
   Adapted: deep-green field + serif display type + single brass accent.
   Background studied: flat deep green carrying the whole hero — rebuilt here
   as a green ledger field with ruled lines + brass glow, from our own palette.
   Not copied: coral accent, phone/dashboard mockups, headline.
2. **Landbook — finance inspiration index** https://land-book.com/?colorSensitiveness=4&color=FFFFFF&sort=recommended&from=year&view=mobile&industry=finance
   Surveyed finance landings (Stripe, Titan, Crezco, Sequence, Ambrook…):
   the strong ones lead with one money number and a product surface, not a
   feature list. Adapted: hero pairs the problem line with a live
   "working capital locked" card; the product (ledger) starts on screen one.
   Not copied: any site's layout, gradient or imagery.
3. **Landbook — Sequence** (search result study): serif finance SaaS,
   sub-ledger / receivables language. Adapted: ledger vocabulary and ruled
   paper panels for the invoice table and letter. Not copied: branding/copy.
4. **Devault — Fintech Obsidian Matrix** https://devault.design/design-md/bento-grids/fintech-obsidian-matrix--f5ace6f9
   Asymmetric tile hierarchy, oversized primary metric, recessed inner
   surfaces, accent reserved for data. Adapted: one huge locked-capital
   number, brass reserved for money/data, layered panels at different depths.
   Not copied: navy/cyan palette, bento matrix, telemetry arcs.
5. **BrandMotion — Data Bars 3D** https://brandmotion.dev/store/3d-data-bars
   Three.js bar chart as the product's data surface, hover tooltips, CDN
   delivery. Adapted: data-bound 3D bars with raycast tooltips.
   Not copied: instanced 84-bar scene, presets, code.
6. **Razorpay blog — trade credit** https://razorpay.com/blog/what-is-trade-credit-in-international-business/
   Domain source, not design: Net 30/60/90 and 2/10-net-30 terms, and the
   annualised-cost formula `[d/(100−d)] × [365/(full − discount period)]`
   (2/10 net 30 = 37.24%). Used for the discount maths and test fixture.

Background approach (per references): a deep colour field with a soft radial
glow and a fine structural pattern carries depth; rebuilt from our own
colours as green + brass glow + ledger ruling (horizontal rules + faint
vertical columns), never at the cost of first-screen contrast — paper panels
carry the dense tables.

## Palette (distinct: deep-green ledger + brass + paper)
- Green 950 `#041a12` / 900 `#06231b` / 800 `#0a2e22` — ledger field, panels
- Brass `#c9a24b`, light brass `#e6c87a` — money, accents, bar caps, CTAs
- Paper `#f3ead8` / `#f8f2e2` — ledger table, truth table, letter
- Ink `#1c2419` on paper; sage `#9db8a4` secondary on green; rust `#c65a35`
  only for long-wait / expensive signals
- Type: Fraunces (serif display + letter), Inter (UI), IBM Plex Mono (labels/figures)

## Layout / fingerprint
Not a centred-container + proof-strip template: asymmetric hero (problem
line left, live locked-capital card right) → three negotiation controls →
paper ledger beside the 3D gap panel → full-width truth table → rotated
paper letter beside the message studio → method + honest-limits cards.
Layers: ruled green field → glass hero card → paper panels → letter.

## Meaningful 3D
Three.js (CDN, global build) cashflow-gap bars, one per buyer:
**height = locked amount, depth + colour (sage → brass → rust) = days
waited**, brass cap on each bar, ruled ledger floor, hover tooltip with the
buyer's locked amount / days / wait cost. Bars rebuild live on every edit.
Canvas buffer is sized from the canvas element itself; animation pauses
off-screen (IntersectionObserver) and when the tab is hidden;
`prefers-reduced-motion` renders a static scene. If Three.js fails to load,
ranked 2D bars in the legend carry the same data.

## Motion
Purposeful only: bar height easing on data change, slow ±0.14 rad group sway
so depth reads, hover lift on buttons, width transition on legend bars.
All disabled under reduced-motion.

## Honest limits (also on the page)
Simulator only; sample buyers fictional; no real buyer/bank/Razorpay data;
cannot negotiate or check credit; simple interest, 365-day year; taxes,
late fees, partial payments not modelled; inputs never leave the tab.
