/* Ganaka: one plain-language sentence for every calculator, plus "what if" nudges.
   G.SAY[id](v, o, F) -> sentence built from the real inputs (v) and results (o).
   F(kind, value) formats a number exactly as the result panel does.
   G.NUDGE[id](v, A, F) -> [{t: text, s: {fieldId: newValue}}]. A(overrides) re-runs the calculator.
   English only for now; other languages fall back to English. */
(function (G) {
  'use strict';
  function R(o, i, F) { var r = o.res[i]; if (!r) return ''; return typeof r.value === 'string' ? r.value : F(r.kind, r.value); }
  function P(o, i, d, F) { var r = o.res[i]; if (!r) return ''; var k = Math.pow(10, d); return F('plain', Math.round(r.value * k) / k); }
  function lc(s) { return String(s == null ? '' : s).trim().toLowerCase(); }
  function C(x, F) { return F('cur', x); }
  function pct(x, F) { return F('pct', x); }
  var PER = { '12': 'year', '1': 'month', '52': 'week', '365': 'day' };

  G.SAY = {
    'loan-prepay': function (v, o, F) { return 'Paying ' + C(v.extra, F) + ' extra every month saves about ' + R(o, 0, F) + ' in interest and clears the loan ' + lc(R(o, 1, F)).replace(/\s*\(.*$/, '') + ' sooner.'; },
    'step-up-sip': function (v, o, F) { return 'Starting at ' + C(v.m, F) + ' a month and raising it ' + v.step + '% every year, ' + v.yrs + ' years could grow to about ' + R(o, 0, F) + ' on ' + R(o, 1, F) + ' invested. This is not guaranteed.'; },
    'sip-goal': function (v, o, F) { return 'To reach ' + C(v.goal, F) + ' in ' + v.yrs + ' years you would invest about ' + R(o, 0, F) + ' a month, ' + R(o, 1, F) + ' in total.'; },
    'simple-interest': function (v, o, F) { return 'At ' + v.rate + '% for ' + v.t + ' years, simple interest comes to ' + R(o, 0, F) + ', so you end up with ' + R(o, 1, F) + '.'; },
    'rd': function (v, o, F) { return 'Depositing ' + C(v.m, F) + ' a month for ' + v.mo + ' months could give about ' + R(o, 0, F) + ', of which ' + R(o, 2, F) + ' is interest.'; },
    'ppf': function (v, o, F) { return 'Paying in ' + C(v.y, F) + ' a year for ' + v.yrs + ' years could build about ' + R(o, 0, F) + ', with ' + R(o, 2, F) + ' of it from interest.'; },
    'mortgage': function (v, o, F) { return 'Your monthly payment would be about ' + R(o, 0, F) + '. Over ' + v.yrs + ' years the interest alone adds up to ' + R(o, 5, F) + '.'; },
    'debt-snowball': function (v, o, F) { var s = o.res[4] && o.res[4].value; return 'The avalanche method clears your debts in ' + R(o, 0, F) + ' and snowball in ' + R(o, 2, F) + '. ' + (s > 0 ? 'Avalanche saves about ' + R(o, 4, F) + ' in interest.' : 'Both methods cost about the same here.'); },
    'retirement': function (v, o, F) { return 'To retire at ' + v.ret + ' you would need about ' + R(o, 0, F) + '. After your current savings grow, you would still need to invest about ' + R(o, 3, F) + ' a month.'; },
    'fire': function (v, o, F) { return 'Your FIRE number is about ' + R(o, 0, F) + '. At your current pace you could reach it in about ' + R(o, 1, F) + ' years. You are ' + R(o, 2, F) + ' of the way there.'; },
    'budget': function (v, o, F) { return 'Of ' + C(v.inc, F) + ', about ' + R(o, 0, F) + ' goes to needs, ' + R(o, 1, F) + ' to wants and ' + R(o, 2, F) + ' to savings.'; },
    'roi': function (v, o, F) { return 'A ' + (o.res[1].value < 0 ? 'loss' : 'gain') + ' of ' + C(Math.abs(o.res[1].value), F) + ' on ' + C(v.inv, F) + ' is a return of ' + R(o, 0, F) + ', about ' + R(o, 2, F) + ' a year.'; },
    'inflation': function (v, o, F) { return 'At ' + v.r + '% inflation, what costs ' + C(v.a, F) + ' today could cost about ' + R(o, 0, F) + ' in ' + v.y + ' years. Put another way, ' + C(v.a, F) + ' would then buy only about ' + R(o, 1, F) + ' worth of today\'s goods.'; },
    'hra': function (v, o, F) { return 'About ' + R(o, 0, F) + ' of your HRA is tax-free each year and ' + R(o, 1, F) + ' is taxable.'; },
    'gratuity': function (v, o, F) { return 'Your gratuity could be about ' + R(o, 0, F) + ', counting ' + R(o, 1, F) + ' years of service.'; },
    'epf': function (v, o, F) { return 'If contributions continue until age ' + v.ret + ', your EPF could grow to about ' + R(o, 0, F) + '.'; },
    'nps': function (v, o, F) { return 'Your NPS could grow to about ' + R(o, 0, F) + '. You could take about ' + R(o, 1, F) + ' as a lump sum and expect roughly ' + R(o, 3, F) + ' a month as pension.'; },
    'swp': function (v, o, F) { return 'Withdrawing ' + C(v.w, F) + ' a month, your ' + C(v.c, F) + ' would last about ' + R(o, 0, F) + (o.res[2] && o.res[2].value > 0 ? ', with ' + R(o, 2, F) + ' still left at the end.' : '.'); },
    'rule-of-72': function (v, o, F) { return v.mode === 'rate' ? 'To double your money in ' + v.x + ' years you would need roughly ' + R(o, 0, F) + '% a year.' : 'At ' + v.x + '% a year, money roughly doubles in ' + R(o, 0, F) + ' years.'; },
    'rent-vs-buy': function (v, o, F) { return o.res[0].label + ' ' + R(o, 0, F) + ' after ' + v.hold + ' years, on these assumptions.'; },
    'gst': function (v, o, F) { return v.m === 'in' ? 'Of ' + C(v.a, F) + ' including GST at ' + v.r + '%, about ' + R(o, 1, F) + ' is tax and the price before tax is ' + R(o, 0, F) + '.' : 'Adding ' + v.r + '% GST to ' + C(v.a, F) + ' makes the total ' + R(o, 2, F) + ', of which ' + R(o, 1, F) + ' is tax.'; },
    'discount': function (v, o, F) { return 'You pay ' + R(o, 0, F) + ' and save ' + R(o, 1, F) + ', which is a real discount of ' + R(o, 2, F) + '.'; },
    'percentage': function (v, o, F) { var r = R(o, 0, F); switch (v.m) { case 'of': return v.x + '% of ' + v.y + ' is ' + r + '.'; case 'is': return v.x + ' is ' + r + ' of ' + v.y + '.'; case 'chg': return 'From ' + v.x + ' to ' + v.y + ' is a change of ' + r + '.'; case 'inc': return v.x + ' increased by ' + v.y + '% is ' + r + '.'; case 'dec': return v.x + ' decreased by ' + v.y + '% is ' + r + '.'; default: return o.res[0].label + ' is ' + r + '.'; } },
    'ratio': function (v, o, F) { return 'In simplest form the ratio is ' + R(o, 0, F) + '.'; },
    'profit-margin': function (v, o, F) { return 'You make ' + R(o, 0, F) + ' on each sale, a margin of ' + R(o, 1, F) + ' and a markup of ' + R(o, 2, F) + '.'; },
    'breakeven': function (v, o, F) { return 'You need to sell about ' + R(o, 0, F) + ' units, or ' + R(o, 1, F) + ' in sales, before you start making a profit.'; },
    'salary': function (v, o, F) { return 'Earning ' + C(v.a, F) + ' per ' + (PER[v.per] || 'period') + ' works out to about ' + R(o, 1, F) + ' a month, ' + R(o, 2, F) + ' a week and ' + R(o, 4, F) + ' an hour (' + R(o, 0, F) + ' a year).'; },
    'tip': function (v, o, F) { return 'Each person pays ' + R(o, 0, F) + ', including a tip of ' + R(o, 1, F) + ' on the bill. The total is ' + R(o, 2, F) + '.'; },
    'currency': function (v, o, F) { return 'At this rate you would receive about ' + R(o, 0, F) + (o.res[2] && o.res[2].value > 0 ? ' after fees.' : '.'); },
    'commission': function (v, o, F) { return 'You would earn ' + R(o, 0, F) + ' in commission on ' + C(v.s, F) + ' of sales, an effective rate of ' + R(o, 1, F) + '.'; },
    'invoice': function (v, o, F) { return 'The invoice comes to ' + R(o, 0, F) + ': ' + R(o, 1, F) + ' before tax, less ' + R(o, 2, F) + ' discount, plus ' + R(o, 3, F) + ' tax.'; },
    'roas': function (v, o, F) { return 'Every rupee, dollar or euro spent on ads brings back about ' + R(o, 0, F) + ' in revenue. You break even at ' + R(o, 2, F) + ', and profit after ad spend is ' + R(o, 3, F) + '.'; },
    'bmr': function (v, o, F) { return 'Your body burns about ' + R(o, 0, F) + ' calories a day at complete rest.'; },
    'tdee': function (v, o, F) { return 'To keep your weight steady you need about ' + R(o, 0, F) + ' calories a day. To lose about half a kilo a week, aim for around ' + R(o, 1, F) + '.'; },
    'ideal-weight': function (v, o, F) { var a = o.res.map(function (r) { return r.value; }); return 'The common formulas suggest roughly ' + F('kg', Math.min.apply(null, a)) + ' to ' + F('kg', Math.max.apply(null, a)) + ' for your height. These are rough guides, not targets.'; },
    'body-fat': function (v, o, F) { return 'Your estimated body fat is about ' + R(o, 0, F) + '. Tape-measure methods are approximate.'; },
    'water': function (v, o, F) { return 'A general guide is about ' + R(o, 0, F) + ' litres of water a day, around ' + R(o, 1, F) + ' glasses.'; },
    'macros': function (v, o, F) { return 'On ' + v.kcal + ' calories a day: about ' + R(o, 0, F) + ' g carbohydrate, ' + R(o, 1, F) + ' g protein and ' + R(o, 2, F) + ' g fat.'; },
    'whr': function (v, o, F) { return 'Your waist-to-hip ratio is ' + P(o, 0, 2, F) + ', which falls in the ' + lc(R(o, 1, F)) + ' risk band.'; },
    'hr-zones': function (v, o, F) { return 'Your estimated maximum heart rate is about ' + R(o, 0, F) + ' beats per minute. Your training zones are in the table below.'; },
    'heat-index': function (v, o, F) { return 'With the humidity, it feels like about ' + P(o, 0, 1, F) + ' °C (' + P(o, 1, 1, F) + ' °F).'; },
    'due-date': function (v, o, F) { return 'Your estimated due date is ' + R(o, 0, F) + '. Today you would be about ' + R(o, 1, F) + ' along. Only about 1 in 20 babies arrive on the exact date.'; },
    'pace': function (v, o, F) { return 'That is a pace of ' + R(o, 0, F) + ' per km, or ' + R(o, 1, F) + ' per mile. A 10K at this pace takes about ' + R(o, 5, F) + '.'; },
    'bsa': function (v, o, F) { return 'Your body surface area is about ' + P(o, 0, 2, F) + ' m².'; },
    'sleep': function (v, o, F) { return v.m === 'wake' ? 'To wake at ' + v.t + ', try falling asleep at ' + R(o, 1, F) + ' (5 cycles) or ' + R(o, 0, F) + ' (6 cycles).' : 'If you fall asleep at ' + v.t + ', aim to wake at ' + R(o, 1, F) + ' (5 cycles) or ' + R(o, 0, F) + ' (6 cycles).'; },
    'waist-height': function (v, o, F) { return 'Your waist-to-height ratio is ' + P(o, 0, 2, F) + ', in the ' + lc(R(o, 1, F)) + ' range.'; },
    'gpa': function (v, o, F) { return 'Your GPA is ' + P(o, 0, 2, F) + ' across ' + P(o, 1, 1, F) + ' credits.'; },
    'cgpa': function (v, o, F) { return 'Your CGPA is ' + P(o, 0, 2, F) + ' across ' + P(o, 2, 1, F) + ' credits, roughly ' + R(o, 1, F) + ' as a percentage.'; },
    'cgpa-percent': function (v, o, F) { return 'The converted value is ' + R(o, 0, F) + '. Universities use different rules, so check yours.'; },
    'weighted-grade': function (v, o, F) { return 'You have ' + R(o, 0, F) + ' so far. You would need about ' + R(o, 2, F) + ' on the remaining part to reach your target.'; },
    'attendance': function (v, o, F) { return 'Your attendance is ' + R(o, 0, F) + '. You can still miss about ' + R(o, 1, F) + ' more classes and stay above the required ' + v.req + '%.'; },
    'marks': function (v, o, F) { return 'You scored ' + R(o, 1, F) + ', which is ' + R(o, 0, F) + ' and a ' + lc(R(o, 2, F)) + ' division.'; },
    'study-planner': function (v, o, F) { return 'You need about ' + P(o, 0, 1, F) + ' hours a day over ' + R(o, 3, F) + ' study days to cover ' + P(o, 1, 1, F) + ' hours of work.'; },
    'grade-needed': function (v, o, F) { return 'You need about ' + R(o, 0, F) + ' on the final to reach ' + v.goal + '%. Reachable on these numbers: ' + lc(R(o, 1, F)) + '.'; },
    'calculator': function (v, o, F) { return 'The answer is ' + R(o, 0, F) + '.'; },
    'scientific': function (v, o, F) { return 'The answer is ' + R(o, 0, F) + '.'; },
    'fraction': function (v, o, F) { return 'The result is ' + R(o, 0, F) + ' (about ' + P(o, 2, 4, F) + ' as a decimal).'; },
    'quadratic': function (v, o, F) { return o.res.length > 1 ? 'The solutions are x = ' + R(o, 0, F) + ' and x = ' + R(o, 1, F) + '.' : 'The solution is ' + R(o, 0, F) + '.'; },
    'linear-system': function (v, o, F) { return 'The two lines cross at x = ' + R(o, 0, F) + ' and y = ' + R(o, 1, F) + '.'; },
    'graph': function (v, o, F) { return 'Between x = ' + v.x0 + ' and x = ' + v.x1 + ', y goes from about ' + R(o, 0, F) + ' to ' + R(o, 1, F) + '.'; },
    'prime': function (v, o, F) { return o.res[0].label === 'Prime' ? v.n + ' is a prime number.' : v.n + ' is not prime. Its prime factors are ' + R(o, 1, F) + '.'; },
    'gcd-lcm': function (v, o, F) { return 'The greatest common divisor is ' + R(o, 0, F) + ' and the least common multiple is ' + R(o, 1, F) + '.'; },
    'statistics': function (v, o, F) { return 'Across ' + R(o, 3, F) + ' values the mean is ' + R(o, 0, F) + ' and the median is ' + R(o, 1, F) + '. A typical value sits about ' + P(o, 8, 2, F) + ' from the mean.'; },
    'permutation': function (v, o, F) { return 'Choosing ' + v.r + ' from ' + v.n + ': ' + R(o, 0, F) + ' ways when order does not matter, and ' + R(o, 1, F) + ' when it does.'; },
    'sequence': function (v, o, F) { return 'Term number ' + v.n + ' is ' + R(o, 0, F) + ', and the first ' + v.n + ' terms add up to ' + R(o, 1, F) + '.'; },
    'matrix': function (v, o, F) { return 'The determinant of A is ' + R(o, 0, F) + '. Other results are listed below.'; },
    'roman': function (v, o, F) { return String(v.x) + ' is ' + R(o, 0, F) + '.'; },
    'random': function (v, o, F) { return 'Your random result is ' + R(o, 0, F) + '. Press Calculate again for a new one.'; },
    'average': function (v, o, F) { return 'The average is ' + R(o, 0, F) + ' across ' + R(o, 1, F) + ' values.'; },
    'area-shapes': function (v, o, F) { return 'The area is ' + R(o, 0, F) + (o.res[1] ? ' and the perimeter is ' + R(o, 1, F) : '') + ', in the units you entered.'; },
    'volume-shapes': function (v, o, F) { return 'The volume is ' + R(o, 0, F) + (o.res[1] ? ' and the surface area is ' + R(o, 1, F) : '') + ', in the units you entered.'; },
    'pythagoras': function (v, o, F) { return 'The three sides are ' + R(o, 0, F) + ', ' + R(o, 1, F) + ' and ' + R(o, 2, F) + ', and the area is ' + R(o, 3, F) + '.'; },
    'scientific-notation': function (v, o, F) { return 'In scientific notation that is ' + R(o, 0, F) + '.'; },
    'date-difference': function (v, o, F) { return 'The gap is ' + R(o, 0, F) + ', or ' + R(o, 1, F) + ' days in total.'; },
    'date-add': function (v, o, F) { var d = o.res[2] && o.res[2].value; return 'That date is ' + R(o, 0, F) + (typeof d === 'number' ? (d > 0 ? ', which is ' + d + ' days from today.' : d < 0 ? ', which was ' + (-d) + ' days ago.' : ', which is today.') : '.'); },
    'age': function (v, o, F) { return 'The age is ' + R(o, 0, F) + ', which is ' + R(o, 1, F) + ' days. The next birthday is on ' + R(o, 3, F) + '.'; },
    'countdown': function (v, o, F) { return o.res[0].label + ' ' + R(o, 0, F) + '.'; },
    'working-days': function (v, o, F) { return o.res[0].label + ': ' + R(o, 0, F) + (o.res[1] ? ', out of ' + R(o, 1, F) + ' calendar days' : '') + '. Holidays you list are excluded.'; },
    'day-of-week': function (v, o, F) { return 'That date falls on a ' + R(o, 0, F) + ', in ISO week ' + R(o, 1, F) + '.'; },
    'time-zone': function (v, o, F) { return 'The converted time is ' + R(o, 0, F) + ', which is ' + R(o, 1, F) + ' in UTC.'; },
    'time-duration': function (v, o, F) { return 'The total is ' + R(o, 0, F) + ', or ' + P(o, 1, 2, F) + ' hours in decimal.'; },
    'week-number': function (v, o, F) { return 'There are ' + R(o, 0, F) + ' days (about ' + P(o, 1, 1, F) + ' weeks) to go, and the target is a ' + R(o, 3, F) + '.'; },
    'unix-time': function (v, o, F) { return 'That moment is ' + R(o, 0, F) + ' in UTC.'; },
    'unit-converter': function (v, o, F) { return o.res[0].label + ' ' + R(o, 0, F) + '.'; },
    'number-base': function (v, o, F) { return 'In binary that is ' + R(o, 1, F) + ', in octal ' + R(o, 2, F) + ' and in hexadecimal ' + R(o, 3, F) + '.'; },
    'color': function (v, o, F) { return R(o, 0, F) + ' is ' + R(o, 1, F) + '. For text on this colour, ' + lc(R(o, 6, F)) + ' reads best.'; },
    'shoe-size': function (v, o, F) { return 'That is roughly UK/India ' + R(o, 0, F) + ', US men\'s ' + R(o, 1, F) + ', US women\'s ' + R(o, 2, F) + ' and EU ' + R(o, 3, F) + '. Brands vary, so try before you buy.'; },
    'text-case': function (v, o, F) { return 'Your text has ' + R(o, 0, F) + ' words and ' + R(o, 1, F) + ' characters, ' + (parseFloat(R(o, 5, F)) < 1 ? 'less than a minute to read.' : 'about ' + R(o, 5, F) + ' to read.'); },
    'fuel-cost': function (v, o, F) { return 'The trip needs about ' + P(o, 1, 1, F) + ' litres of fuel and costs about ' + R(o, 0, F) + ', or ' + R(o, 2, F) + ' per km.'; },
    'mileage': function (v, o, F) { return 'That is ' + P(o, 0, 1, F) + ' km per litre, or ' + P(o, 1, 1, F) + ' litres per 100 km.'; },
    'speed-distance-time': function (v, o, F) { return o.res[0].label + ' works out to ' + R(o, 0, F) + '.'; },
    'trip-split': function (v, o, F) { return 'Splitting ' + R(o, 0, F) + ' equally, each person pays ' + R(o, 1, F) + '. The table shows who should pay whom.'; },
    'ev-charge': function (v, o, F) { return 'Charging takes about ' + R(o, 0, F) + ' and costs about ' + R(o, 3, F) + '.'; },
    'fuel-vs-ev': function (v, o, F) { return 'The EV costs about ' + R(o, 4, F) + ' a year to run against ' + R(o, 3, F) + ' for petrol, a saving of about ' + R(o, 0, F) + '.'; },
    'carbon-trip': function (v, o, F) { return 'This trip adds about ' + P(o, 0, 1, F) + ' kg of CO₂. A tree absorbs roughly that much in ' + P(o, 1, 1, F) + ' years of growth, on average.'; },
    'uptime-sla': function (v, o, F) { return 'At ' + v.a + '% availability you can be down for ' + R(o, 0, F) + ' a month, or ' + R(o, 1, F) + ' a year.'; },
    'composite-sla': function (v, o, F) { return 'Together the system is up ' + R(o, 0, F) + ' of the time, which allows about ' + R(o, 1, F) + ' of downtime a year.'; },
    'error-budget': function (v, o, F) { return 'You have used ' + R(o, 1, F) + ' of your error budget, burning at ' + R(o, 2, F) + ' the planned rate. It would last about ' + R(o, 3, F) + '.'; },
    'cidr': function (v, o, F) { return R(o, 0, F) + ' has ' + R(o, 4, F) + ' usable addresses, from ' + R(o, 5, F) + ' to ' + R(o, 6, F) + '.'; },
    'subnet-split': function (v, o, F) { return 'Splitting into ' + R(o, 1, F) + ' subnets (' + R(o, 0, F) + ') leaves ' + R(o, 2, F) + ' usable hosts in each.'; },
    'transfer-time': function (v, o, F) { return 'At this speed the transfer takes about ' + R(o, 0, F) + '.'; },
    'bdp': function (v, o, F) { return 'To keep this link full you need a window of about ' + P(o, 1, 1, F) + ' MB in flight.'; },
    'raid': function (v, o, F) { return v.l + ' gives ' + P(o, 0, 1, F) + ' TB usable out of ' + P(o, 1, 1, F) + ' TB raw. Fault tolerance: ' + lc(R(o, 3, F)) + '. RAID is not a backup.'; },
    'k8s-resources': function (v, o, F) { return 'You need about ' + R(o, 2, F) + ' node' + (o.res[2].value === 1 ? '' : 's') + ', and ' + R(o, 3, F) + ' is the limiting resource.'; },
    'cron': function (v, o, F) { return 'This schedule runs ' + R(o, 0, F) + ' times on a day that matches. The next runs are listed below.'; },
    'password-entropy': function (v, o, F) { return 'This password has about ' + R(o, 0, F) + ' of entropy and is rated ' + lc(R(o, 2, F)) + '. Average brute-force time at your guess rate: ' + R(o, 1, F) + '.'; },
    'cloud-cost': function (v, o, F) { return 'Your cloud bill is about ' + R(o, 0, F) + ' a month, or ' + R(o, 1, F) + ' a year once growth is included.'; },
    'littles-law': function (v, o, F) { return 'At this load you need about ' + R(o, 1, F) + ' servers, each handling around ' + P(o, 2, 0, F) + ' requests at peak.'; },
    'backup-size': function (v, o, F) { return 'You need about ' + P(o, 0, 0, F) + ' GB (' + P(o, 3, 1, F) + ' TB) of storage for ' + R(o, 1, F) + ' full backups and ' + R(o, 2, F) + ' incrementals.'; }
  };
  // fallback for any calculator without its own sentence
  G.sayFor = function (c, v, o, F) {
    var f = (G.INFO[c.id] && G.INFO[c.id].say) || G.SAY[c.id];
    if (f) return f(v, o, F);
    var r = o.res.filter(function (x) { return x.hero; })[0] || o.res[0];
    return r ? r.label + ': ' + (typeof r.value === 'string' ? r.value : F(r.kind, r.value)) + '.' : null;
  };

  // ---- what-if nudges: each one re-runs the real formula with one input changed.
  function ch(A, o0, over, idx) { var o1 = A(over); if (!o1 || !o1.res || !o1.res[idx] || !o0.res[idx]) return null; var d = o1.res[idx].value - o0.res[idx].value; return isFinite(d) ? d : null; }
  function nud(list, v, A, F, specs) {
    var o0 = A({}); if (!o0) return list;
    specs.forEach(function (sp) {
      var over = sp.over(v); if (!over) return;
      var d = ch(A, o0, over, sp.idx); if (d == null || Math.abs(d) < sp.min(o0)) return;
      if (sp.good === 'down' ? d >= 0 : d <= 0) return;
      list.push({ t: sp.text(Math.abs(d), v, o0), s: over });
    });
    return list;
  }
  function pctMin(idx, k) { return function (o0) { return Math.abs(o0.res[idx].value) * (k || 0.005); }; }
  function C0(F) { return function (x) { return F('cur', x); }; }
  G._nud = { nud: nud, pctMin: pctMin };

  G.NUDGE = {
    'emi': function (v, A, F) {
      var yrs = v.u === 'm' ? v.n / 12 : v.n;
      return nud([], v, A, F, [
        { over: function (v) { return v.rate > 1 ? { rate: Math.round((v.rate - 0.5) * 100) / 100 } : null; }, idx: 1, good: 'down', min: pctMin(1), text: function (d) { return 'If the rate were 0.5 points lower, you would pay ' + F('cur', d) + ' less interest.'; } },
        { over: function (v) { return yrs > 3 ? (v.u === 'm' ? { n: v.n - 24 } : { n: v.n - 2 }) : null; }, idx: 1, good: 'down', min: pctMin(1), text: function (d) { return 'Choosing a tenure 2 years shorter would cut the interest by ' + F('cur', d) + ', with a higher EMI.'; } }
      ]);
    },
    'loan-prepay': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { extra: v.extra + Math.max(500, Math.round(v.extra * 0.25 / 500) * 500) }; }, idx: 0, good: 'up', min: pctMin(0), text: function (d, v) { return 'Adding another ' + F('cur', Math.max(500, Math.round(v.extra * 0.25 / 500) * 500)) + ' a month would save about ' + F('cur', d) + ' more interest.'; } }]);
    },
    'sip': function (v, A, F) {
      return nud([], v, A, F, [
        { over: function (v) { return { m: Math.round(v.m * 1.1) }; }, idx: 0, good: 'up', min: pctMin(0), text: function (d) { return 'Raising your SIP by 10% could add about ' + F('cur', d) + ' to the final value.'; } },
        { over: function (v) { return { yrs: v.yrs + 2 }; }, idx: 0, good: 'up', min: pctMin(0), text: function (d) { return 'Staying invested 2 more years could add about ' + F('cur', d) + '.'; } }]);
    },
    'step-up-sip': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { step: v.step + 2 }; }, idx: 0, good: 'up', min: pctMin(0), text: function (d) { return 'Stepping up 2 points more each year could add about ' + F('cur', d) + '.'; } }]);
    },
    'sip-goal': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { yrs: v.yrs + 2 }; }, idx: 0, good: 'down', min: pctMin(0), text: function (d) { return 'Giving yourself 2 more years would lower the monthly SIP by about ' + F('cur', d) + '.'; } }]);
    },
    'lumpsum': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { yrs: v.yrs + 2 }; }, idx: 0, good: 'up', min: pctMin(0), text: function (d) { return 'Leaving it invested 2 more years could add about ' + F('cur', d) + '.'; } }]);
    },
    'compound-interest': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { add: Math.max(500, Math.round((v.add || v.P * 0.01) * 1.5 / 100) * 100) }; }, idx: 0, good: 'up', min: pctMin(0), text: function (d, v) { var a = Math.max(500, Math.round((v.add || v.P * 0.01) * 1.5 / 100) * 100); return 'Adding ' + F('cur', a) + ' every month would grow the final balance by about ' + F('cur', d) + '.'; } }]);
    },
    'fd': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { rate: Math.round((v.rate + 0.5) * 100) / 100 }; }, idx: 0, good: 'up', min: pctMin(0, 0.001), text: function (d) { return 'A rate 0.5 points higher would earn about ' + F('cur', d) + ' more.'; } }]);
    },
    'rd': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { m: Math.round(v.m * 1.1) }; }, idx: 0, good: 'up', min: pctMin(0), text: function (d) { return 'Depositing 10% more each month would add about ' + F('cur', d) + '.'; } }]);
    },
    'mortgage': function (v, A, F) {
      return nud([], v, A, F, [
        { over: function (v) { return v.rate > 1 ? { rate: Math.round((v.rate - 0.5) * 100) / 100 } : null; }, idx: 5, good: 'down', min: pctMin(5), text: function (d) { return 'If the rate were 0.5 points lower, total interest would drop by about ' + F('cur', d) + '.'; } },
        { over: function (v) { return v.down < 80 ? { down: v.down + 5 } : null; }, idx: 0, good: 'down', min: pctMin(0), text: function (d) { return 'Putting 5% more down would lower the monthly payment by about ' + F('cur', d) + '.'; } }]);
    },
    'cc-payoff': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { pay: Math.round(v.pay * 1.25 / 100) * 100 }; }, idx: 1, good: 'down', min: pctMin(1), text: function (d) { return 'Paying 25% more each month would save about ' + F('cur', d) + ' in interest.'; } }]);
    },
    'loan-eligibility': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { yrs: v.yrs + 5 }; }, idx: 0, good: 'up', min: pctMin(0), text: function (d) { return 'A tenure 5 years longer could raise the loan you qualify for by about ' + F('cur', d) + ', but costs more interest overall.'; } }]);
    },
    'retirement': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { ret: v.ret + 2 }; }, idx: 3, good: 'down', min: pctMin(3), text: function (d) { return 'Retiring 2 years later would lower the monthly SIP you need by about ' + F('cur', d) + '.'; } }]);
    },
    'fire': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { save: Math.round(v.save * 1.1) }; }, idx: 1, good: 'down', min: function () { return 0.5; }, text: function (d) { return 'Saving 10% more each month would reach your number about ' + (Math.round(d * 10) / 10) + ' years sooner.'; } }]);
    },
    'swp': function (v, A, F) {
      return nud([], v, A, F, [{ over: function (v) { return { w: Math.round(v.w * 0.9 / 100) * 100 }; }, idx: 2, good: 'up', min: pctMin(2, 0.0001), text: function (d) { return 'Withdrawing 10% less would leave about ' + F('cur', d) + ' more at the end.'; } }]);
    },
    'password-entropy': function (v, A, F) { return []; }
  };
})(typeof window !== 'undefined' ? window.G : globalThis.G);
