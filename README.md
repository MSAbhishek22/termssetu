# TermsSetu

**Razorpay Fix My Itch · MVP 3** — itch score 82.8: *"SMEs can't negotiate
favourable payment terms with large buyers."*

You delivered. The buyer pays in 60, 90, 120 days. TermsSetu puts a rupee
figure on that wait and drafts the message that asks for better terms.

## What it does
- **Invoice ledger** — enter buyer, invoice amount, current terms (days),
  margin % and cost of capital %. Four fictional sample buyers are preloaded;
  add/remove/reset freely. Every edit updates everything live.
- **Working capital locked** — total and per buyer, with amount-weighted
  average terms and the single biggest drag called out.
- **Cost of waiting** — invoice × cost of capital % × days ÷ 365, per buyer
  and per day, plus what share of your margin the wait eats.
- **Cash freed by better terms** — set a target (15/30/45 days or slider):
  cash pulled forward, interest saved per cycle, and steady-state release
  if the same billing repeats monthly (invoice × days saved ÷ 30).
- **The 2% truth** — annualised cost of an early-pay discount using the
  standard trade-credit formula `[d/(100−d)] × [365/days gained]`.
  2% to gain 80 days ≈ 9.3%/yr (often worth it); 2% to gain 20 days
  ≈ 37.2%/yr (expensive). Verdict per buyer vs your cost of capital.
- **Negotiation message generator** — polite, ready-to-send draft per buyer
  with a 3-invoice pilot and a 40%-on-dispatch fallback. English / Hinglish
  toggle, copy button, .txt download. Margin and borrowing cost never
  appear in the message.
- **3D cashflow gap** — Three.js bars per buyer: height = locked amount,
  depth + colour = days waited, hover for details. Reduced-motion and
  off-screen pause supported; 2D ranked bars carry the same data as fallback.

## Run it
Open `index.html` in a browser (Three.js + fonts load from CDN), or serve:
`python3 -m http.server` in this folder.

## Tests
```bash
node --test tests/logic.test.js
```
Pure maths lives in `logic.js` (browser + Node), covered by
`tests/logic.test.js`: waiting cost, annualised discount (incl. the
2/10-net-30 = 37.24% fixture), target-terms release, portfolio totals,
input clamping, message generation in both languages, INR formatting.

## Files
`index.html` · `styles.css` · `app.js` (UI + Three.js) · `logic.js` (maths)
· `tests/logic.test.js` · `DESIGN_NOTES.md` (references, palette, 3D rationale)

## Honest limits
A simulator, not a negotiation service. Sample buyers are fictional; there
is no real buyer, bank or Razorpay data behind it. It cannot check a buyer's
credit or guarantee new terms. Simple interest, 365-day year; taxes, late
fees and partial payments are not modelled. Inputs stay in your browser tab.
