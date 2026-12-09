const { test } = require('node:test');
const assert = require('node:assert/strict');
const L = require('../logic.js');

test('cost of waiting: ₹10L, 73 days, 10% capital = ₹20,000', () => {
  const r = L.analyseInvoice({ buyer: 'A', amount: 1000000, termsDays: 73, marginPct: 20, costCapitalPct: 10 }, { targetDays: 30 });
  assert.equal(r.costOfWaiting, 20000);
  assert.equal(r.locked, 1000000);
  assert.equal(r.marginAmount, 200000);
  assert.equal(r.marginEatenPct, 10);
  assert.equal(r.netMarginAfterWait, 180000);
});

test('annualised 2/10 net 30 = 37.24% (standard trade-credit formula)', () => {
  assert.equal(L.annualisedDiscountCost(2, 30, 10), 37.24);
  assert.equal(L.annualisedDiscountCost(2, 10, 10), null); // no time gained
  assert.equal(L.annualisedDiscountCost(0, 90, 10), null);
});

test('target improvement: cash pulled forward, steady-state release, interest saved', () => {
  const r = L.analyseInvoice({ buyer: 'A', amount: 900000, termsDays: 90, marginPct: 10, costCapitalPct: 12 }, { targetDays: 30 });
  assert.equal(r.daysSaved, 60);
  assert.equal(r.cashPulledForward, 900000);
  assert.equal(r.steadyStateRelease, 1800000); // monthly repeat: 9L x 60/30
  assert.equal(r.interestSaved, Math.round(900000 * 0.12 * 60 / 365 * 100) / 100);
});

test('no improvement when target >= current terms', () => {
  const r = L.analyseInvoice({ buyer: 'A', amount: 500000, termsDays: 30, marginPct: 10, costCapitalPct: 12 }, { targetDays: 45 });
  assert.equal(r.daysSaved, 0);
  assert.equal(r.cashPulledForward, 0);
  assert.equal(r.steadyStateRelease, 0);
});

test('early-pay discount: 2% to gain 80 days is cheap, to gain 20 days is expensive', () => {
  const long = L.analyseInvoice({ buyer: 'A', amount: 1000000, termsDays: 90, marginPct: 15, costCapitalPct: 12 },
    { targetDays: 30, discountPct: 2, earlyDays: 10 });
  assert.equal(long.discountAmount, 20000);
  assert.equal(long.annualisedDiscountPct, 9.31);
  assert.ok(long.discountNet > 0);
  assert.equal(long.verdict, 'worth-it');
  const short = L.analyseInvoice({ buyer: 'A', amount: 1000000, termsDays: 30, marginPct: 15, costCapitalPct: 12 },
    { targetDays: 15, discountPct: 2, earlyDays: 10 });
  assert.equal(short.annualisedDiscountPct, 37.24);
  assert.ok(short.discountNet < 0);
  assert.equal(short.verdict, 'expensive');
});

test('portfolio totals and worst buyer', () => {
  const p = L.analysePortfolio(L.SAMPLE_INVOICES, { targetDays: 30, discountPct: 2, earlyDays: 10 });
  assert.equal(p.totals.locked, 1850000 + 920000 + 640000 + 2400000);
  assert.equal(p.totals.buyerCount, 4);
  assert.ok(p.worst.costOfWaiting >= p.sortedByCost[1].costOfWaiting);
  assert.ok(p.totals.weightedDays > 45 && p.totals.weightedDays < 120);
  assert.equal(p.totals.cashPulledForward, p.totals.locked); // all samples > 30 days
});

test('sanitize clamps bad input', () => {
  const s = L.sanitizeInvoice({ buyer: '', amount: -5, termsDays: 9999, marginPct: 500, costCapitalPct: 'x' });
  assert.equal(s.amount, 0);
  assert.equal(s.termsDays, 365);
  assert.equal(s.marginPct, 100);
  assert.equal(s.costCapitalPct, 0);
});

test('negotiation message: polite, both languages, no margin leak', () => {
  const r = L.analyseInvoice(L.SAMPLE_INVOICES[0], { targetDays: 30 });
  const en = L.negotiationMessage(r, 'english', 'Sharma Traders');
  const hi = L.negotiationMessage(r, 'hinglish', 'Sharma Traders');
  assert.match(en, /90 days to 30 days/);
  assert.match(en, /40% on dispatch/);
  assert.match(hi, /Namaste MetroMart Retail team/);
  assert.match(hi, /90 din se 30 din/);
  assert.doesNotMatch(en + hi, /margin|12%|14%/i);
  assert.doesNotMatch(en, /\(sample\)/);
});

test('formatINR Indian units', () => {
  assert.equal(L.formatINR(1850000), '₹18.5 L');
  assert.equal(L.formatINR(24000000), '₹2.4 Cr');
  assert.equal(L.formatINR(45000), '₹45,000');
});
