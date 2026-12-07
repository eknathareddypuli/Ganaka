/* Ganaka: content and registrations for the December calculators, the formula drawer data
   (G.FORMULA) and the registrations app.js merges into its lookup tables (G.MORE). */
(function (G) {
  'use strict';
  var NU = G._nud;
  G.MORE = {
    money: { 'home-loan-affordability': ['inc', 'co', 'emi', 'sav'], 'capital-gains-india': ['buy', 'sell', 'cost'], 'stamp-duty-india': ['price'] },
    indiaOnly: { 'home-loan-affordability': 1, 'capital-gains-india': 1, 'stamp-duty-india': 1 },
    sl: { 'home-loan-affordability': { inc: [1e4, 1e6, 5e3], co: [0, 1e6, 5e3], emi: [0, 5e5, 1e3], age: [21, 65, 1], foir: [20, 70, 1], rate: [6, 14, .05], yrs: [5, 30, 1], sav: [0, 2e7, 1e5], cost: [0, 12, .1] },
      'capital-gains-india': { buy: [1e4, 5e7, 1e4], sell: [1e4, 5e7, 1e4], cost: [0, 5e6, 1e3], mo: [1, 240, 1] }, 'stamp-duty-india': { price: [5e5, 5e7, 1e5] } },
    icon: { 'home-loan-affordability': 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5', 'capital-gains-india': 'M3 17l6-6 4 4 8-8M15 7h6v6', 'stamp-duty-india': 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6' },
    caution: { 'home-loan-affordability': 'loans', 'capital-gains-india': 'tax', 'stamp-duty-india': 'tax' }
  };
  G.INFO['home-loan-affordability'] = {
    mean: 'This shows the home loan your income can support and the property price you can afford once your savings, loan-to-value limits and buying costs are counted.',
    assume: 'Lenders cap EMIs at a share of income (often 40 to 60 percent), limit tenure by age and follow RBI loan-to-value rules. Your offer also depends on credit score and job stability.',
    say: function (v, o, F) { var p = o.res[0].value; return p > 0 ? 'On these numbers you could buy a home up to about ' + F('cur', p) + ', borrowing ' + F('cur', o.res[1].value) + ' with an EMI of ' + F('cur', o.res[2].value) + ' a month.' : 'Your savings do not yet cover the down payment and costs, so there is no price you can afford yet.'; }
  };
  G.INFO['capital-gains-india'] = {
    mean: 'This works out the tax on the profit when you sell shares, funds, property, gold or other assets, based on how long you held them.',
    assume: function () { return 'Rates for ' + G.CGT.fy + ' under current law: equity 20% short-term and 12.5% long-term above ₹1.25 lakh; property and other assets 12.5% long-term; slab rate for short-term gains. Surcharge and reinvestment exemptions are not included.'; },
    say: function (v, o, F) { var t = o.res[0].value; return t > 0 ? 'On a gain of ' + F('cur', o.res[1].value) + ', you would owe about ' + F('cur', t) + ' in tax, so you keep ' + F('cur', o.res[6].value) + '.' : 'There is no tax to pay on this sale.'; }
  };
  G.INFO['stamp-duty-india'] = {
    mean: 'Stamp duty and registration are one-time charges to the state when you buy a property. This shows what they come to for the state and price you choose.',
    assume: 'Indicative rates from public sources for residential property. States add local cess, cap fees and change rates, so confirm with the official portal before paying.',
    say: function (v, o, F) { return 'Stamp duty and registration come to about ' + F('cur', o.res[0].value) + ', which is ' + F('pct', o.res[3].value) + ' of the price. Your total cost to buy is ' + F('cur', o.res[4].value) + '.'; }
  };
  Object.keys(G.MORE.caution).forEach(function (k) { G.CAUTION.map[k] = G.MORE.caution[k]; });

  G.NUDGE['home-loan-affordability'] = function (v, A, F) {
    return NU.nud([], v, A, F, [
      { over: function (v) { return { sav: Math.round(v.sav * 1.2 / 1e4) * 1e4 }; }, idx: 0, good: 'up', min: NU.pctMin(0), text: function (d) { return 'Saving 20% more for the down payment would lift your budget by about ' + F('cur', d) + '.'; } },
      { over: function (v) { return v.rate > 6 ? { rate: Math.round((v.rate - .5) * 100) / 100 } : null; }, idx: 5, good: 'up', min: NU.pctMin(5), text: function (d) { return 'A rate half a point lower would raise your income-based loan limit by about ' + F('cur', d) + '.'; } }]);
  };
  G.NUDGE['capital-gains-india'] = function (v, A, F) {
    return NU.nud([], v, A, F, [{ over: function (v) { return v.asset === 'eq' && v.mo <= 12 ? { mo: 13 } : (v.asset !== 'eq' && v.asset !== 'debt' && v.mo <= 24 ? { mo: 25 } : null); }, idx: 0, good: 'down', min: function () { return 1; }, text: function (d) { return 'Holding past the long-term cut-off would cut this tax by about ' + F('cur', d) + '.'; } }]);
  };
  G.NUDGE['stamp-duty-india'] = function (v, A, F) {
    return NU.nud([], v, A, F, [{ over: function (v) { return v.who === 'm' && v.st !== 'custom' ? { who: 'f' } : null; }, idx: 0, good: 'down', min: function () { return 1; }, text: function (d) { return 'Registering in a woman owner\'s name could save about ' + F('cur', d) + ' in this state.'; } }]);
  };

  G.EXPLAIN['capital-gains-india'] = { q: 'How is capital gains tax worked out?', d: 'cgt', s: ['Your gain is the sale price minus what you paid and any costs.', 'How long you held the asset decides if the gain is short-term or long-term.', 'Long-term gains usually get a lower rate. Equity gets the first ₹1.25 lakh each year tax-free.', 'A 4% cess is added on top of the tax.'] };
  G.EXPLAIN['home-loan-affordability'] = { q: 'How much home loan can I get?', d: 'afford', s: ['The lender decides how much of your income can go to EMIs.', 'After your existing EMIs, what is left sets the largest EMI, and so the largest loan.', 'The bank only lends part of the price. You pay the rest, plus stamp duty and registration, from savings.', 'The smaller of the two limits is your real budget.'] };
  G.EXPLAIN['stamp-duty-india'] = { q: 'What are stamp duty and registration?', d: 'stamp', s: ['Stamp duty is a tax the state charges to record the sale on paper.', 'Registration is a smaller fee to enter the sale in the land records.', 'Both are a percentage of the price or the official ready-reckoner value, whichever is higher.', 'Many states give women buyers a lower rate.'] };

  // ---------- "Show the formula": live substitution for popular calculators ----------
  // Each entry returns steps [{t: title, f: formula, n: the same line with your numbers, r: result}]
  function st(t, f, n, r) { return { t: t, f: f, n: n, r: r }; }
  function c(F, x) { return F('cur', x); } function p(F, x) { return F('pct', x); } function q(F, x) { return F('plain', Math.round(x * 1e6) / 1e6); }
  G.FORMULA = {
    emi: function (v, o, F) { var n = v.u === 'y' ? v.n * 12 : v.n, r = v.rate / 1200, k = Math.pow(1 + r, n); return [
      st('Monthly rate', 'r = rate ÷ 12 ÷ 100', 'r = ' + v.rate + ' ÷ 12 ÷ 100', q(F, r)), st('Number of months', 'n = tenure in months', 'n = ' + (v.u === 'y' ? v.n + ' × 12' : v.n), q(F, n)),
      st('Growth factor', '(1 + r)^n', '(1 + ' + q(F, r) + ')^' + n, q(F, k)), st('EMI', 'P × r × (1+r)^n ÷ ((1+r)^n − 1)', c(F, v.P) + ' × ' + q(F, r) + ' × ' + q(F, k) + ' ÷ (' + q(F, k) + ' − 1)', c(F, o.res[0].value))]; },
    sip: function (v, o, F) { var i = v.rate / 1200, n = v.yrs * 12, k = Math.pow(1 + i, n); return [
      st('Monthly rate', 'i = rate ÷ 12 ÷ 100', 'i = ' + v.rate + ' ÷ 12 ÷ 100', q(F, i)), st('Months invested', 'n = years × 12', 'n = ' + v.yrs + ' × 12', q(F, n)),
      st('Future value', 'M × ((1+i)^n − 1) ÷ i × (1+i)', c(F, v.m) + ' × ((1+' + q(F, i) + ')^' + n + ' − 1) ÷ ' + q(F, i) + ' × (1+' + q(F, i) + ')', c(F, o.res[0].value))]; },
    lumpsum: function (v, o, F) { return [st('Growth factor', '(1 + rate)^years', '(1 + ' + v.rate + '%)^' + v.yrs, q(F, Math.pow(1 + v.rate / 100, v.yrs))), st('Maturity value', 'P × (1 + rate)^years', c(F, v.P) + ' × ' + q(F, Math.pow(1 + v.rate / 100, v.yrs)), c(F, o.res[0].value))]; },
    'compound-interest': function (v, o, F) { var m = +v.f, k = Math.pow(1 + v.rate / 100 / m, m * v.yrs); return [st('Rate per period', 'rate ÷ periods per year', v.rate + '% ÷ ' + m, p(F, v.rate / m)), st('Growth factor', '(1 + rate ÷ m)^(m × years)', '(1 + ' + v.rate + '% ÷ ' + m + ')^(' + m + ' × ' + v.yrs + ')', q(F, k)), st('Final balance', 'P × growth factor (plus deposits)', c(F, v.P) + ' × ' + q(F, k) + (v.add ? ' + deposits' : ''), c(F, o.res[0].value))]; },
    'simple-interest': function (v, o, F) { return [st('Interest', 'P × rate × time', c(F, v.P) + ' × ' + v.rate + '% × ' + v.t, c(F, o.res[0].value)), st('Total amount', 'P + interest', c(F, v.P) + ' + ' + c(F, o.res[0].value), c(F, o.res[1].value))]; },
    fd: function (v, o, F) { var m = +v.f, k = Math.pow(1 + v.rate / 100 / m, m * v.yrs); return [st('Growth factor', '(1 + rate ÷ m)^(m × years)', '(1 + ' + v.rate + '% ÷ ' + m + ')^(' + m + ' × ' + v.yrs + ')', q(F, k)), st('Maturity amount', 'P × growth factor', c(F, v.P) + ' × ' + q(F, k), c(F, o.res[0].value))]; },
    cagr: function (v, o, F) { return [st('Growth multiple', 'end ÷ start', c(F, v.e) + ' ÷ ' + c(F, v.s), q(F, v.e / v.s)), st('Per-year growth', '(multiple)^(1 ÷ years) − 1', '(' + q(F, v.e / v.s) + ')^(1 ÷ ' + v.y + ') − 1', p(F, o.res[0].value))]; },
    roi: function (v, o, F) { return [st('Gain', 'final − invested', c(F, v.fin) + ' − ' + c(F, v.inv), c(F, v.fin - v.inv)), st('ROI', 'gain ÷ invested × 100', c(F, v.fin - v.inv) + ' ÷ ' + c(F, v.inv) + ' × 100', p(F, o.res[0].value))]; },
    inflation: function (v, o, F) { var k = Math.pow(1 + v.r / 100, v.y); return [st('Price growth', '(1 + rate)^years', '(1 + ' + v.r + '%)^' + v.y, q(F, k)), st('Future cost', 'amount × growth', c(F, v.a) + ' × ' + q(F, k), c(F, o.res[0].value)), st('Buying power', 'amount ÷ growth', c(F, v.a) + ' ÷ ' + q(F, k), c(F, o.res[1].value))]; },
    gst: function (v, o, F) { return v.m === 'ex' ? [st('Tax', 'price × rate ÷ 100', c(F, v.a) + ' × ' + v.r + ' ÷ 100', c(F, o.res[1].value)), st('Total', 'price + tax', c(F, v.a) + ' + ' + c(F, o.res[1].value), c(F, o.res[2].value))] : [st('Price before tax', 'total ÷ (1 + rate ÷ 100)', c(F, v.a) + ' ÷ (1 + ' + v.r + ' ÷ 100)', c(F, o.res[0].value)), st('Tax', 'total − price before tax', c(F, v.a) + ' − ' + c(F, o.res[0].value), c(F, o.res[1].value))]; },
    bmi: function (v, o, F) { var m = v.cm / 100; return [st('Height in metres', 'cm ÷ 100', v.cm + ' ÷ 100', q(F, m)), st('BMI', 'weight ÷ height²', v.kg + ' ÷ ' + q(F, m) + '²', q(F, o.res[0].value))]; },
    discount: function (v, o, F) { return [st('After first discount', 'price × (1 − d1)', c(F, v.p) + ' × (1 − ' + v.d1 + '%)', c(F, v.p * (1 - v.d1 / 100))), st('You pay', 'then × (1 − d2)', c(F, v.p * (1 - v.d1 / 100)) + ' × (1 − ' + v.d2 + '%)', c(F, o.res[0].value))]; },
    'loan-eligibility': function (v, o, F) { var e = Math.max(0, v.inc * v.foir / 100 - v.emi); return [st('Affordable EMI', 'income × FOIR − existing EMIs', c(F, v.inc) + ' × ' + v.foir + '% − ' + c(F, v.emi), c(F, e)), st('Loan', 'EMI × (1 − (1+r)^−n) ÷ r', c(F, e) + ' × (1 − (1+' + q(F, v.rate / 1200) + ')^−' + v.yrs * 12 + ') ÷ ' + q(F, v.rate / 1200), c(F, o.res[0].value))]; },
    'home-loan-affordability': function (v, o, F) { var inc = v.inc + v.co, tenure = Math.min(v.yrs, 30, 70 - v.age); return [
      st('Household income', 'you + co-applicant', c(F, v.inc) + ' + ' + c(F, v.co), c(F, inc)), st('Room for EMIs', 'income × share − existing EMIs', c(F, inc) + ' × ' + v.foir + '% − ' + c(F, v.emi), c(F, Math.max(0, inc * v.foir / 100 - v.emi))),
      st('Tenure used', 'smaller of preferred, 30, and 70 − age', 'min(' + v.yrs + ', 30, ' + (70 - v.age) + ')', tenure + ' years'), st('Income-based loan', 'EMI × (1 − (1+r)^−n) ÷ r', 'with r = ' + q(F, v.rate / 1200) + ', n = ' + tenure * 12, c(F, o.res[5].value)),
      st('Price from savings', '(price − loan) + costs ≤ savings', 'savings ' + c(F, v.sav) + ', costs ' + v.cost + '%', c(F, o.res[0].value))]; },
    'capital-gains-india': function (v, o, F) { var g = v.sell - v.buy - v.cost; return [st('Gain', 'sale − purchase − costs', c(F, v.sell) + ' − ' + c(F, v.buy) + ' − ' + c(F, v.cost), c(F, g)), st('Term', 'held longer than the cut-off?', v.mo + ' months held', o.res[2] ? String(o.res[2].value) : ''), st('Taxable gain', 'gain, less the ₹1.25 lakh equity exemption if long-term', '', o.res[3] ? c(F, o.res[3].value) : c(F, 0)), st('Tax + 4% cess', 'taxable gain × rate × 1.04', '', c(F, o.res[0].value))]; },
    'stamp-duty-india': function (v, o, F) { return [st('Stamp duty', 'price × stamp rate', c(F, v.price) + ' × rate', c(F, o.res[1].value)), st('Registration', 'price × registration rate (up to the cap)', c(F, v.price) + ' × rate', c(F, o.res[2].value)), st('Total charges', 'stamp duty + registration', c(F, o.res[1].value) + ' + ' + c(F, o.res[2].value), c(F, o.res[0].value))]; },
    'income-tax-india': function (v, o, F) { var n = G.indiaTax(v.gross, 'new', { other: v.other }); var out = [st('Taxable income (new regime)', 'income − standard deduction − other deductions', c(F, v.gross) + ' − ' + c(F, G.TAX.newStd) + (v.other ? ' − ' + c(F, v.other) : ''), c(F, n.taxable))];
      n.slices.forEach(function (s) { out.push(st(Math.round(s.rate * 100) + '% slab', 'slice × rate', c(F, s.amount) + ' × ' + Math.round(s.rate * 100) + '%', c(F, s.tax))); });
      if (n.rebate > 0) out.push(st('Rebate u/s 87A', 'tax up to the rebate limit', '', '− ' + c(F, n.rebate))); if (n.sur > 0) out.push(st('Surcharge', 'tax × surcharge rate', '', c(F, n.sur)));
      out.push(st('Cess', '4% of (tax + surcharge)', '', c(F, n.cess)), st('Total tax (new regime)', 'tax + surcharge + cess', '', c(F, n.total))); return out; }
  };
})(typeof window !== 'undefined' ? window.G : globalThis.G);
