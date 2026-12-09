/* TermsSetu logic — pure, testable. Works in browser (window.TermsLogic) and Node. */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TermsLogic = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+v) ? +v : lo));
  const round2 = (v) => Math.round((+v + Number.EPSILON) * 100) / 100;

  const SAMPLE_INVOICES = [
    { id: 's1', buyer: 'MetroMart Retail (sample)', amount: 1850000, termsDays: 90, marginPct: 12, costCapitalPct: 14 },
    { id: 's2', buyer: 'CityPharm Distributors (sample)', amount: 920000, termsDays: 60, marginPct: 18, costCapitalPct: 13 },
    { id: 's3', buyer: 'FreshKart Stores (sample)', amount: 640000, termsDays: 45, marginPct: 22, costCapitalPct: 12 },
    { id: 's4', buyer: 'BuildWell Projects (sample)', amount: 2400000, termsDays: 120, marginPct: 9, costCapitalPct: 15 },
  ];

  function sanitizeInvoice(inv, i) {
    inv = inv || {};
    return {
      id: String(inv.id || ('inv-' + (i || 0))),
      buyer: String(inv.buyer || 'Unnamed buyer').slice(0, 60) || 'Unnamed buyer',
      amount: clamp(inv.amount, 0, 1e10),
      termsDays: Math.round(clamp(inv.termsDays, 0, 365)),
      marginPct: clamp(inv.marginPct, 0, 100),
      costCapitalPct: clamp(inv.costCapitalPct, 0, 60),
    };
  }

  /* Annualised cost of an early-pay discount, standard trade-credit formula:
     [d / (100 - d)] x [365 / (full terms - early-pay days)] x 100.
     e.g. 2/10 net 30 -> 37.24%. Returns null when there is no time gained. */
  function annualisedDiscountCost(discountPct, termsDays, earlyDays) {
    const d = clamp(discountPct, 0, 99.99);
    const gained = (+termsDays || 0) - (+earlyDays || 0);
    if (d <= 0 || gained <= 0) return null;
    return round2((d / (100 - d)) * (365 / gained) * 100);
  }

  function analyseInvoice(raw, opts, i) {
    const inv = sanitizeInvoice(raw, i);
    opts = opts || {};
    const targetDays = Math.round(clamp(opts.targetDays != null ? opts.targetDays : 30, 0, 365));
    const discountPct = clamp(opts.discountPct != null ? opts.discountPct : 2, 0, 50);
    const earlyDays = Math.round(clamp(opts.earlyDays != null ? opts.earlyDays : 10, 0, 365));

    const locked = inv.amount;
    const costOfWaiting = inv.amount * (inv.costCapitalPct / 100) * (inv.termsDays / 365);
    const marginAmount = inv.amount * (inv.marginPct / 100);
    const marginEatenPct = marginAmount > 0 ? (costOfWaiting / marginAmount) * 100 : null;
    const daysSaved = Math.max(0, inv.termsDays - targetDays);
    const cashPulledForward = daysSaved > 0 ? inv.amount : 0; // this invoice arrives earlier, in full
    // If the same billing repeats monthly, average receivables balance released:
    const steadyStateRelease = inv.amount * (daysSaved / 30);
    const interestSaved = inv.amount * (inv.costCapitalPct / 100) * (daysSaved / 365);

    const discountAmount = inv.amount * (discountPct / 100);
    const earlyGained = Math.max(0, inv.termsDays - earlyDays);
    const interestSavedByDiscount = inv.amount * (inv.costCapitalPct / 100) * (earlyGained / 365);
    const discountNet = interestSavedByDiscount - discountAmount; // + means discount pays for itself
    const annualised = annualisedDiscountCost(discountPct, inv.termsDays, earlyDays);

    let verdict;
    if (annualised === null) verdict = 'no-gain';
    else if (discountNet >= 0) verdict = 'worth-it';
    else if (annualised > inv.costCapitalPct * 1.5) verdict = 'expensive';
    else verdict = 'borderline';

    return Object.assign({}, inv, {
      targetDays, discountPct, earlyDays,
      locked: round2(locked),
      costOfWaiting: round2(costOfWaiting),
      costPerDay: round2(inv.termsDays > 0 ? costOfWaiting / inv.termsDays : 0),
      marginAmount: round2(marginAmount),
      marginEatenPct: marginEatenPct === null ? null : round2(marginEatenPct),
      netMarginAfterWait: round2(marginAmount - costOfWaiting),
      daysSaved,
      cashPulledForward: round2(cashPulledForward),
      steadyStateRelease: round2(steadyStateRelease),
      interestSaved: round2(interestSaved),
      discountAmount: round2(discountAmount),
      interestSavedByDiscount: round2(interestSavedByDiscount),
      discountNet: round2(discountNet),
      annualisedDiscountPct: annualised,
      verdict,
    });
  }

  function analysePortfolio(invoices, opts) {
    const rows = (invoices || []).map((inv, i) => analyseInvoice(inv, opts, i));
    const sum = (k) => round2(rows.reduce((a, r) => a + (r[k] || 0), 0));
    const locked = sum('locked');
    const weightedDays = locked > 0
      ? round2(rows.reduce((a, r) => a + r.amount * r.termsDays, 0) / locked) : 0;
    const sorted = rows.slice().sort((a, b) => b.costOfWaiting - a.costOfWaiting);
    return {
      rows,
      totals: {
        locked,
        costOfWaiting: sum('costOfWaiting'),
        marginAmount: sum('marginAmount'),
        netMarginAfterWait: sum('netMarginAfterWait'),
        cashPulledForward: sum('cashPulledForward'),
        steadyStateRelease: sum('steadyStateRelease'),
        interestSaved: sum('interestSaved'),
        discountAmount: sum('discountAmount'),
        discountNet: sum('discountNet'),
        weightedDays,
        buyerCount: rows.length,
      },
      worst: sorted[0] || null,
      sortedByCost: sorted,
    };
  }

  function formatINR(v) {
    const n = +v || 0;
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    if (abs >= 1e7) return sign + '₹' + trim(abs / 1e7) + ' Cr';
    if (abs >= 1e5) return sign + '₹' + trim(abs / 1e5) + ' L';
    return sign + '₹' + Math.round(abs).toLocaleString('en-IN');
    function trim(x) { return (Math.round(x * 100) / 100).toString().replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1'); }
  }
  function formatINRFull(v) {
    return ((+v || 0) < 0 ? '-' : '') + '₹' + Math.round(Math.abs(+v || 0)).toLocaleString('en-IN');
  }

  /* Polite negotiation message. Never reveals margin or cost of capital. */
  function negotiationMessage(row, lang, sender) {
    if (!row) return '';
    const buyer = row.buyer.replace(/\s*\(sample\)\s*/i, '');
    const amt = formatINRFull(row.amount);
    const from = row.termsDays, to = row.targetDays;
    const name = (sender && String(sender).trim()) || '[Your name / firm]';
    if (lang === 'hinglish') {
      return [
        'Namaste ' + buyer + ' team,',
        '',
        'Hum aapke saath kaam karke khush hain aur supply bina rukawat jaari rakhna chahte hain. Ek chhoti si request hai payment terms par.',
        '',
        'Abhi hamari invoices (' + amt + ' ke aas-paas) ' + from + ' din par clear hoti hain. Itne lambe gap mein raw material, salary aur transport ka kharcha humein pehle uthana padta hai, isliye cash-flow tight ho jata hai.',
        '',
        'Kya hum terms ' + from + ' din se ' + to + ' din kar sakte hain? Shuruaat ke liye agle 3 invoices par pilot karke dekh lete hain — quality aur delivery timing bilkul waisi hi rahegi.',
        '',
        'Agar ' + to + ' din mushkil ho, to ek beech ka raasta bhi chalega: 40% advance / dispatch par, aur baaki delivery ke ' + to + ' din ke andar. Jo option aapke process mein fit baithe, hum usi par raazi hain.',
        '',
        'Aapke time ke liye dhanyavaad. Ek chhoti call par baat kar lein to aur clear ho jayega.',
        '',
        'Regards,',
        name,
      ].join('\n');
    }
    return [
      'Dear ' + buyer + ' team,',
      '',
      'We value working with you and want to keep supply running without interruption. I am writing with a small request on payment terms.',
      '',
      'Our invoices (around ' + amt + ') currently clear in ' + from + ' days. Across that gap we carry raw material, wages and transport costs upfront, which keeps our cash flow tight.',
      '',
      'Could we move terms from ' + from + ' days to ' + to + ' days? We are happy to pilot it on the next three invoices first — quality and delivery timelines will stay exactly as they are.',
      '',
      'If ' + to + ' days is difficult, a middle path also works for us: 40% on dispatch, and the balance within ' + to + ' days of delivery. Whichever option fits your process, we will go with it.',
      '',
      'Thank you for your time. A short call would help us settle this quickly.',
      '',
      'Regards,',
      name,
    ].join('\n');
  }

  return { SAMPLE_INVOICES, sanitizeInvoice, annualisedDiscountCost, analyseInvoice, analysePortfolio, formatINR, formatINRFull, negotiationMessage, clamp };
});
