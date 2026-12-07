/* Ganaka: India-specific money tools added in the December batch.
   Home loan affordability, capital gains tax, stamp duty and registration.
   Rates live in G.CGT and G.STAMP so a yearly update is a data change, not a code change. */
(function (G) {
  'use strict';
  var N = G.N, S = G.S, R = G.R, def = G.def, fail = G.fail;
  function need(c, m) { if (!c) fail(m); }
  function pos(v, ids) { ids.forEach(function (k) { need(isFinite(v[k]) && v[k] >= 0, 'Enter a valid ' + k); }); }

  // ---------- Home loan affordability ----------
  // Typical lender rules: EMIs within a share of income, tenure capped by age, and RBI loan-to-value limits.
  G.LTV = [[3000000, .90], [7500000, .80], [Infinity, .75]];
  G.ltvFor = function (price) { for (var i = 0; i < G.LTV.length; i++) if (price <= G.LTV[i][0]) return G.LTV[i][1]; return .75; };
  def({
    id: 'home-loan-affordability', cat: 'fin', name: 'Home Loan Affordability & Eligibility',
    desc: 'How much home loan your salary supports, and the property price you can afford with your savings.',
    keywords: 'house flat buy eligibility salary borrow budget foir ltv down payment',
    fields: [N('inc', 'Your monthly take-home income', 120000), N('co', 'Co-applicant monthly income (optional)', 0), N('emi', 'Existing EMIs and card dues (monthly)', 5000),
      N('age', 'Your age', 32), N('foir', 'Max share of income for all EMIs (%)', 50), N('rate', 'Interest rate (% per year)', 8.75, { step: .05 }),
      N('yrs', 'Preferred tenure (years)', 25), N('sav', 'Savings for down payment and costs', 1500000), N('cost', 'Stamp duty, registration and other costs (% of price)', 7, { step: .1 })],
    formula: 'Affordable EMI = income × FOIR − existing EMIs; loan = EMI × (1 − (1+r)^−n) ÷ r. Price = largest value where (price − loan) + costs ≤ savings, with loan ≤ LTV × price.',
    calc: function (v) {
      pos(v, ['inc', 'co', 'emi', 'age', 'foir', 'rate', 'yrs', 'sav', 'cost']);
      need(v.foir > 0 && v.foir <= 100, 'Max share of income must be between 1 and 100');
      need(v.age >= 18 && v.age < 70, 'Age must be between 18 and 69'); need(v.yrs > 0, 'Tenure must be above zero');
      var inc = v.inc + v.co, tenure = Math.min(v.yrs, 30, 70 - v.age), emiCap = Math.max(0, inc * v.foir / 100 - v.emi), n = tenure * 12;
      var L = emiCap > 0 ? G.pv(emiCap, v.rate / 1200, n) : 0, c = v.cost / 100;
      function f(P) { return P - Math.min(L, G.ltvFor(P) * P) + c * P; }
      var lo = 0, hi = (L + v.sav) * 2 + 1;
      for (var i = 0; i < 80; i++) { var mid = (lo + hi) / 2; if (f(mid) <= v.sav) lo = mid; else hi = mid; }
      var P = lo, loan = Math.min(L, G.ltvFor(P) * P), down = P - loan, costs = c * P, e = loan > 0 ? G.pmt(loan, v.rate / 1200, n) : 0;
      var bound = loan >= G.ltvFor(P) * P - 1 ? 'savings (loan-to-value limit)' : (L <= loan + 1 ? 'income' : 'savings');
      var verdict = P <= 0 ? 'Not enough room yet' : (e / inc > .45 ? 'Stretching it' : (e / inc > .35 ? 'Comfortable' : 'Very comfortable'));
      return {
        res: [R('Home price you can afford', P, 'cur', { hero: 1 }), R('Loan you can get', loan, 'cur'), R('Monthly EMI', e, 'cur'), R('Down payment needed', down, 'cur'), R('Costs (duty, registration)', costs, 'cur'),
          R('Income-based loan limit', L, 'cur'), R('EMI as share of income', inc > 0 ? e / inc * 100 : 0, 'pct'), R('Affordability check', verdict, 'text')],
        chart: P > 0 ? { type: 'donut', kind: 'cur', centerLabel: 'Total to pay upfront and borrow', data: [['Loan', loan], ['Down payment', down], ['Costs', costs]] } : null,
        table: { title: 'How the limit was worked out', cols: ['Step', 'Value'], kinds: ['text', 'text'], rows: [
          ['Household income (monthly)', Math.round(inc).toLocaleString('en-IN')], ['Share of income allowed for EMIs', v.foir + '%'], ['Tenure used (age cap 70, max 30)', tenure + ' years'],
          ['Loan-to-value limit at this price', Math.round(G.ltvFor(P) * 100) + '%'], ['What limits you', bound]] },
        note: 'Lenders also check credit score, job stability, age and property papers. Loan-to-value limits follow RBI norms for home loans: 90% up to ₹30 lakh, 80% up to ₹75 lakh, 75% above.'
      };
    }
  });

  // ---------- Capital gains tax ----------
  G.CGT = {
    fy: 'FY 2026-27', cut: '23 July 2024', stEq: .20, ltEq: .125, exempt: 125000, ltOther: .125, ltIdx: .20, cess: .04,
    cii: { '2001-02': 100, '2002-03': 105, '2003-04': 109, '2004-05': 113, '2005-06': 117, '2006-07': 122, '2007-08': 129, '2008-09': 137, '2009-10': 148, '2010-11': 167, '2011-12': 184, '2012-13': 200, '2013-14': 220, '2014-15': 240, '2015-16': 254, '2016-17': 264, '2017-18': 272, '2018-19': 280, '2019-20': 289, '2020-21': 301, '2021-22': 317, '2022-23': 331, '2023-24': 348, '2024-25': 363 },
    ciiSale: 376
  };
  var FYS = Object.keys(G.CGT.cii).map(function (k) { return [k, 'FY ' + k]; });
  def({
    id: 'capital-gains-india', cat: 'fin', name: 'Capital Gains Tax Calculator (India)',
    desc: 'Tax on profit from shares, mutual funds, property, gold and debt funds, short or long term.',
    keywords: 'ltcg stcg equity property gold mutual fund indexation 12.5% 20% tax on sale',
    fields: [S('asset', 'What did you sell?', [['eq', 'Listed shares, equity mutual fund or ETF'], ['prop', 'Land or building'], ['gold', 'Gold, silver, unlisted shares or other assets'], ['debt', 'Debt mutual fund bought after 1 Apr 2023']], 'eq'),
      N('buy', 'Purchase price', 500000), N('sell', 'Sale price', 900000), N('cost', 'Brokerage, transfer expenses and improvements', 0), N('mo', 'Months you held it', 18),
      S('slab', 'Your income tax slab rate (for short-term gains and debt funds)', [[0, '0%'], [5, '5%'], [10, '10%'], [15, '15%'], [20, '20%'], [25, '25%'], [30, '30%']], 30, { when: function (v) { return v.asset !== 'eq'; } }),
      S('pre', 'Bought before 23 July 2024?', [['n', 'No'], ['y', 'Yes: compare with indexation']], 'n', { when: function (v) { return v.asset === 'prop'; } }),
      S('fy', 'Financial year of purchase', FYS, '2015-16', { when: function (v) { return v.asset === 'prop' && v.pre === 'y'; } }),
      N('cii', 'Cost Inflation Index of the year of sale', G.CGT.ciiSale, { when: function (v) { return v.asset === 'prop' && v.pre === 'y'; } })],
    formula: 'Gain = sale − (purchase + costs). Equity: 20% short-term, 12.5% long-term above ₹1.25 lakh. Property and other assets: 12.5% long-term, slab rate short-term. Plus 4% cess.',
    calc: function (v) {
      pos(v, ['buy', 'sell', 'cost', 'mo', 'slab', 'cii']); G.cap(v, ['mo'], 1200, 'Holding period');
      var T = G.CGT, gain = v.sell - v.buy - v.cost, lt, term, rate, base, tax = 0, idxNote = '', rows = [], method;
      lt = v.asset === 'eq' ? v.mo > 12 : (v.asset === 'debt' ? false : v.mo > 24);
      term = lt ? 'Long-term' : 'Short-term';
      if (gain <= 0) {
        return { res: [R('Capital gains tax', 0, 'cur', { hero: 1 }), R('Gain or loss', gain, 'cur'), R('Type of gain', term, 'text')], note: 'There is no tax on a loss. A capital loss can usually be set off against other gains and carried forward for 8 years if you file on time.' };
      }
      if (v.asset === 'eq') {
        if (lt) { base = Math.max(0, gain - T.exempt); rate = T.ltEq; tax = base * rate; method = '12.5% on the gain above ₹1.25 lakh'; rows.push(['Exempt amount', Math.min(gain, T.exempt)]); }
        else { base = gain; rate = T.stEq; tax = base * rate; method = '20% flat'; }
      } else if (v.asset === 'debt') { base = gain; rate = v.slab / 100; tax = base * rate; method = 'Your slab rate'; }
      else if (lt) {
        base = gain; rate = T.ltOther; tax = base * rate; method = '12.5% without indexation';
        if (v.asset === 'prop' && v.pre === 'y') {
          var cb = T.cii[v.fy]; need(cb > 0 && v.cii > 0, 'Enter a valid index value');
          var idxCost = v.buy * v.cii / cb, g2 = v.sell - idxCost - v.cost, t2 = Math.max(0, g2) * T.ltIdx;
          rows.push(['Indexed cost (cost × ' + v.cii + ' ÷ ' + cb + ')', idxCost], ['Gain with indexation', g2], ['Tax at 20% with indexation', t2], ['Tax at 12.5% without indexation', tax]);
          if (t2 < tax) { tax = t2; base = Math.max(0, g2); rate = T.ltIdx; method = '20% with indexation (cheaper for you)'; } else { method = '12.5% without indexation (cheaper for you)'; }
        }
      } else { base = gain; rate = v.slab / 100; tax = base * rate; method = 'Your slab rate'; }
      var cess = tax * T.cess, total = tax + cess;
      return {
        res: [R('Capital gains tax', total, 'cur', { hero: 1 }), R('Gain', gain, 'cur'), R('Type of gain', term, 'text'), R('Taxable gain', base, 'cur'), R('Tax before cess', tax, 'cur'), R('Cess (4%)', cess, 'cur'),
          R('Profit after tax', gain - total, 'cur'), R('Tax as share of gain', total / gain * 100, 'pct')],
        chart: { type: 'donut', kind: 'cur', centerLabel: 'Gain', data: [['You keep', gain - total], ['Tax', total]] },
        table: { title: 'How the tax was worked out', cols: ['Step', 'Amount'], kinds: ['text', 'cur'], rows: [['Sale price', v.sell], ['Purchase price', -v.buy], ['Costs', -v.cost], ['Gain', gain]].concat(rows).concat([['Taxable gain', base], ['Tax before cess', tax], ['Cess (4%)', cess], ['Total tax', total]]) },
        note: 'Rates for ' + T.fy + ': ' + method + '. Surcharge (capped at 15% on these gains), set-off of losses, Section 54 and 54F reinvestment exemptions and the ₹1.25 lakh limit being shared across all your equity gains in the year are not included. Verify before filing.'
      };
    }
  });

  // ---------- Stamp duty and registration ----------
  // [label, stamp % men, stamp % women, registration %, registration cap (rupees, 0 = none), flat rebate for women (rupees)]
  G.STAMP = {
    asof: 'Indicative rates from public sources, 2026',
    rows: {
      mh_metro: ['Maharashtra: Mumbai, Pune, Nagpur (incl. 1% metro cess)', 6, 5, 1, 30000, 0], mh: ['Maharashtra: elsewhere', 5, 4, 1, 30000, 0],
      dl: ['Delhi', 6, 4, 1, 0, 0], ka: ['Karnataka', 5, 5, 1, 0, 0], tn: ['Tamil Nadu', 7, 7, 2, 0, 0], ts: ['Telangana (stamp + transfer duty)', 5.5, 5.5, .5, 0, 0],
      ap: ['Andhra Pradesh (stamp + transfer duty)', 6.5, 6.5, .5, 0, 0], up: ['Uttar Pradesh', 7, 7, 1, 0, 10000], gj: ['Gujarat', 4.9, 4.9, 1, 0, 0], rj: ['Rajasthan', 5, 4, 1, 0, 0],
      wb: ['West Bengal', 7, 7, 1, 0, 0], hr: ['Haryana', 7, 5, 1, 0, 0], pb: ['Punjab', 6, 3, 1, 0, 0], kl: ['Kerala', 8, 8, 2, 0, 0]
    }
  };
  var SK = Object.keys(G.STAMP.rows);
  def({
    id: 'stamp-duty-india', cat: 'fin', name: 'Stamp Duty & Registration Calculator (India)',
    desc: 'Stamp duty and registration charges on a home purchase, with women buyer concessions, by state.',
    keywords: 'property registration charges state wise maharashtra delhi karnataka tamil nadu women concession',
    fields: [S('st', 'State', SK.map(function (k) { return [k, G.STAMP.rows[k][0]]; }).concat([['custom', 'Other state: enter the rates']]), 'ka'),
      N('price', 'Property price (or ready-reckoner value if higher)', 7500000),
      S('who', 'Registered in the name of', [['m', 'Male buyer, or joint with a man'], ['f', 'Woman, sole owner']], 'm'),
      N('cs', 'Stamp duty (%)', 6, { step: .1, when: function (v) { return v.st === 'custom'; } }), N('cr', 'Registration charge (%)', 1, { step: .1, when: function (v) { return v.st === 'custom'; } })],
    formula: 'Stamp duty = price × stamp rate; registration = price × registration rate (up to the state cap, if any). Total = stamp duty + registration.',
    calc: function (v) {
      pos(v, ['price', 'cs', 'cr']); need(v.price > 0, 'Price must be above zero');
      function one(k, who) { var r = G.STAMP.rows[k], sp = who === 'f' ? r[2] : r[1], sd = v.price * sp / 100 - (who === 'f' ? r[5] : 0), rg = v.price * r[3] / 100; if (r[4]) rg = Math.min(rg, r[4]); return { sd: Math.max(0, sd), rg: rg, sp: sp }; }
      var sd, rg, sp, rp;
      if (v.st === 'custom') { sp = v.cs; rp = v.cr; sd = v.price * sp / 100; rg = v.price * rp / 100; } else { var o = one(v.st, v.who); sd = o.sd; rg = o.rg; sp = o.sp; rp = v.price ? rg / v.price * 100 : 0; }
      var tot = sd + rg, rows = SK.map(function (k) { var m = one(k, 'm'), w = one(k, 'f'); return [G.STAMP.rows[k][0], m.sd + m.rg, w.sd + w.rg]; }).sort(function (a, b) { return a[1] - b[1]; });
      var res = [R('Stamp duty + registration', tot, 'cur', { hero: 1 }), R('Stamp duty', sd, 'cur'), R('Registration charge', rg, 'cur'), R('Share of property price', tot / v.price * 100, 'pct'), R('Total cost to buy', v.price + tot, 'cur')];
      if (v.st !== 'custom') { var m2 = one(v.st, 'm'), w2 = one(v.st, 'f'), sv = (m2.sd + m2.rg) - (w2.sd + w2.rg); if (sv > 0) res.push(R('A woman owner saves', sv, 'cur')); }
      return { res: res, chart: { type: 'donut', kind: 'cur', centerLabel: 'Total cost to buy', data: [['Property price', v.price], ['Stamp duty', sd], ['Registration', rg]] },
        table: { title: 'The same price in other states (men / women)', cols: ['State', 'Men', 'Women'], kinds: ['text', 'cur', 'cur'], rows: rows },
        note: G.STAMP.asof + '. States change rates, add local cess and give concessions for affordable homes, first-time buyers or specific cities. Confirm with your state stamps and registration (IGR) portal before you pay.' };
    }
  });
})(typeof window !== 'undefined' ? window.G : globalThis.G);
