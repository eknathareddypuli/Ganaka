/* Ganaka extras: payment schedules for export, inflation settings and short explainer cards.
   English only for now; other languages fall back to English. */
(function (G) {
  'use strict';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function label(k) { var d = new Date(); var m = d.getMonth() + k; return MON[((m % 12) + 12) % 12] + ' ' + (d.getFullYear() + Math.floor(m / 12)); }
  function r2(x) { return Math.round(x * 100) / 100; }

  // Loan schedule: month, date, opening balance, payment, principal, interest, closing balance.
  function loan(P, r, n, e, extra) {
    var rows = [], b = P, k = 0, cap = Math.round(n) * 2 + 2;
    while (b > 0.005 && k < cap) {
      k++;
      var i = b * r, pay = Math.min(b + i, e + extra), pr = pay - i, close = Math.max(0, b - pr);
      rows.push([k, label(k), b, pay, pr, i, close]);
      b = close;
    }
    return rows;
  }
  var LCOLS = ['Month', 'Date', 'Opening balance', 'Payment', 'Principal', 'Interest', 'Closing balance'], LKINDS = ['int', 'text', 'cur', 'cur', 'cur', 'cur', 'cur'];
  function yearlyLoan(rows) {
    var y = {}, out = [];
    rows.forEach(function (r) { var k = Math.ceil(r[0] / 12); if (!y[k]) { y[k] = [k, 0, 0, 0, 0]; out.push(y[k]); } y[k][1] += r[3]; y[k][2] += r[4]; y[k][3] += r[5]; y[k][4] = r[6]; });
    return out;
  }
  var YCOLS = ['Year', 'Total paid', 'Principal', 'Interest', 'Closing balance'], YKINDS = ['int', 'cur', 'cur', 'cur', 'cur'];
  function loanOut(title, rows, note) { return { title: title, note: note, cols: LCOLS, kinds: LKINDS, rows: rows, ycols: YCOLS, ykinds: YKINDS, yrows: yearlyLoan(rows) }; }

  function growth(title, rows) {
    var y = {}, out = [];
    rows.forEach(function (r) { var k = Math.ceil(r[0] / 12); if (!y[k]) { y[k] = [k, 0, 0, 0]; out.push(y[k]); } y[k][1] += r[2]; y[k][2] += r[3]; y[k][3] = r[4]; });
    return { title: title, cols: ['Month', 'Date', 'Deposit', 'Growth earned', 'Balance'], kinds: ['int', 'text', 'cur', 'cur', 'cur'], rows: rows, ycols: ['Year', 'Deposited', 'Growth earned', 'Balance'], ykinds: ['int', 'cur', 'cur', 'cur'], yrows: out };
  }

  G.SCHEDULE = {
    'emi': function (v) { var n = Math.round(v.u === 'y' ? v.n * 12 : v.n), r = v.rate / 1200, e = G.pmt(v.P, r, n); return loanOut('EMI payment schedule', loan(v.P, r, n, e, 0), 'Fixed rate, equal monthly payments, first payment next month.'); },
    'loan-prepay': function (v) { var n = Math.round(v.yrs * 12), r = v.rate / 1200, e = G.pmt(v.P, r, n); return loanOut('Payment schedule with extra monthly payment', loan(v.P, r, n, e, v.extra), 'Payment = regular EMI + extra amount each month.'); },
    'mortgage': function (v) { var P = v.price * (1 - v.down / 100), n = Math.round(v.yrs * 12), r = v.rate / 1200, e = G.pmt(P, r, n); return loanOut('Mortgage principal and interest schedule', loan(P, r, n, e, 0), 'Principal and interest only. Property tax and insurance are not included.'); },
    'cc-payoff': function (v) { var r = v.apr / 1200, rows = [], b = v.b, k = 0; while (b > 0.005 && k < 1200) { k++; var i = b * r, pay = Math.min(b + i, v.pay), pr = pay - i, c = Math.max(0, b - pr); rows.push([k, label(k), b, pay, pr, i, c]); b = c; } return loanOut('Card payoff schedule', rows, 'Fixed monthly payment, no new spending.'); },
    'sip': function (v) { var i = v.rate / 1200, n = Math.round(v.yrs * 12), b = 0, rows = []; for (var k = 1; k <= n; k++) { var g = (b + v.m) * i; b = (b + v.m) * (1 + i); rows.push([k, label(k - 1), v.m, g, b]); } return growth('SIP growth schedule', rows); },
    'step-up-sip': function (v) { var i = v.rate / 1200, b = 0, a = v.m, rows = []; for (var y = 1; y <= v.yrs; y++) { for (var k = 0; k < 12; k++) { var g = (b + a) * i; b = (b + a) * (1 + i); rows.push([(y - 1) * 12 + k + 1, label((y - 1) * 12 + k), a, g, b]); } a *= 1 + v.step / 100; } return growth('Step-up SIP growth schedule', rows); }
  };
  Object.keys(G.SCHEDULE).forEach(function (id) { var f = G.SCHEDULE[id]; G.SCHEDULE[id] = function (v) { var s = f(v); s.rows.forEach(function (r) { for (var i = 0; i < r.length; i++) if (typeof r[i] === 'number' && s.kinds[i] === 'cur') r[i] = r2(r[i]); }); return s; }; });

  // "Show in today's money": which results to deflate and over how many years.
  G.REAL = {
    'sip': { yrs: function (v) { return v.yrs; }, idx: [0] },
    'step-up-sip': { yrs: function (v) { return v.yrs; }, idx: [0] },
    'lumpsum': { yrs: function (v) { return v.yrs; }, idx: [0] },
    'compound-interest': { yrs: function (v) { return v.yrs; }, idx: [0] },
    'fd': { yrs: function (v) { return v.yrs; }, idx: [0] },
    'rd': { yrs: function (v) { return v.mo / 12; }, idx: [0] },
    'ppf': { yrs: function (v) { return v.yrs; }, idx: [0] },
    'epf': { yrs: function (v) { return v.ret - v.age; }, idx: [0] },
    'nps': { yrs: function (v) { return v.ret - v.age; }, idx: [0, 1, 2, 3] },
    'sip-goal': { yrs: function (v) { return v.yrs; }, idx: [] }
  };

  // Short explainer cards (diagram + three lines). The diagram is drawn from the visitor's own numbers.
  G.EXPLAIN = {
    'emi': { q: 'How is an EMI worked out?', d: 'emi', s: ['Each month the lender charges interest on the balance you still owe.', 'The EMI is set so that one equal payment clears both the interest and the loan by the last month.', 'Early EMIs are mostly interest. As the balance falls, more of every EMI goes to principal.'] },
    'sip': { q: 'How does a SIP grow?', d: 'sip', s: ['Every month you invest the same amount.', 'Your money earns returns, and later those returns earn returns too. This is compounding.', 'The longer you stay invested, the more of the final value comes from growth, not your own deposits.'] },
    'lumpsum': { q: 'How does compounding work?', d: 'growth', s: ['Interest is added to your balance at the end of each period.', 'In the next period you earn interest on the new, bigger balance.', 'That interest on interest is why growth speeds up the longer you wait.'] },
    'compound-interest': { q: 'How does compounding work?', d: 'growth', s: ['Interest is added to your balance at the end of each period.', 'In the next period you earn interest on the new, bigger balance.', 'That interest on interest is why growth speeds up the longer you wait.'] },
    'fd': { q: 'How does a fixed deposit grow?', d: 'growth', s: ['The bank adds interest to your deposit at set intervals, such as every quarter.', 'Interest then earns interest, so more frequent compounding gives a slightly higher yield.', 'The yearly yield shown is higher than the quoted rate for this reason.'] },
    'bmi': { q: 'How is BMI worked out?', d: 'bmi', s: ['BMI is your weight in kilograms divided by your height in metres, squared.', 'The number is placed on a standard scale: under 18.5, 18.5 to 24.9, 25 to 29.9 and 30 or more.', 'It is a quick screening tool. It cannot see muscle, bone or where body fat sits.'] },
    'gst': { q: 'How is GST worked out?', d: 'gst', s: ['GST is a percentage added on top of the price before tax.', 'Tax = price × rate ÷ 100, and the total = price + tax.', 'If the price already includes GST, divide it by (1 + rate ÷ 100) to get the price before tax.'] },
    'percentage': { q: 'What does percent mean?', d: 'pct', s: ['Percent means out of 100, so 20% is 20 out of every 100.', 'To find x% of a number, multiply it by x and divide by 100.', 'To find what percent one number is of another, divide them and multiply by 100.'] },
    'inflation': { q: 'Why does money lose value?', d: 'infl', s: ['Prices rise a little every year.', 'After n years the same things cost today\'s price × (1 + rate) to the power n.', 'So the same money buys less. Today\'s amount ÷ (1 + rate)^n shows what it will buy.'] },
    'income-tax-india': { q: 'How is income tax charged?', d: 'slabs', s: ['Tax is charged slab by slab. Each slice of your income has its own rate.', 'The standard deduction, and in the old regime your other deductions, reduce taxable income first.', 'A rebate can bring tax to zero at lower incomes. Then 4% cess is added to what remains.'] }
  };
})(typeof window !== 'undefined' ? window.G : globalThis.G);
