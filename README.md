# Ganaka

Free calculators for everyone, by [EknathaLabs](https://eknathalabs.com). *Ganaka* is Sanskrit for "calculator".

122 calculators in 9 categories: Finance, Tax & Business, Health & Fitness, Education, Math, Date & Time, Converters, Travel, and Tech & DevOps.

- No sign-up, no ads, no tracking. Every calculation runs in your browser and nothing you type is sent anywhere.
- Works offline after the first visit (service worker).
- Light, Dark and New themes. Interface in English, Hindi, Telugu, Kannada, Tamil and Malayalam.
- Indian (lakh/crore) or international number grouping, and a currency symbol of your choice.
- Every calculator has its own URL (`/emi/`, `/sip/` ...) and its inputs are kept in the query string, so results can be shared as links.
- Sliders, currency prefixes and live digit grouping on the inputs. Default amounts follow the chosen currency (India-only tools such as income tax default to ₹ and lakh/crore).
- Animated charts with hover and keyboard tooltips, a Compare mode (scenario A vs B) and named saved scenarios kept on the device.
- Plain-language "What does this mean?", worked example and assumptions under each result, and short caution notes on high-risk tools.
- One plain-language sentence under every result ("Over 20 years you would repay ₹53.98 L ..."), what-if nudges, an odometer-style result, a sticky result bar on mobile, and a restrained celebration when a goal is met.
- Result actions: copy, share as image (1200x630 card) or WhatsApp, CSV, print. Every PDF, image, CSV and print carries a Ganaka watermark.
- Loan and SIP calculators: Play the schedule, bank-style amortization export (monthly, with yearly roll-up), inflation toggle ("in today's money"), rounding and precision control, and a visible assumptions diff against the defaults.
- Smart inputs (type `5L`, `2cr`, `1.5k`), scroll-driven reveals, page transitions between calculators and variable-font micro-animations, all off under reduced motion.
- India money tools: Home Loan Affordability & Eligibility (income, savings, loan-to-value), Capital Gains Tax (equity, property with indexation comparison, gold, debt funds) and Stamp Duty & Registration by state. Rates are in `G.CGT`, `G.STAMP` and `G.TAX` and are indicative: verify before relying on them.
- Show the formula: every result can open a step-by-step working with your own numbers (live substitution on the popular calculators, inputs list on the rest).
- Tax slab waterfall with tabs that morph between the new and old regime.
- Calculator of the day on the home page (same pick for everyone on the same date, works offline).
- Installable PWA with home-screen shortcuts (EMI, SIP, tax, capital gains, home loan, BMI) and a one-time install prompt from the second visit.
- Motion: whole-card shared-element transition, cursor glow, magnetic buttons, per-category icon animations, slider fling with optional tick sound (Settings), scroll progress ring, ambient category glow, category confetti, calm invalid-input states. All off under reduced motion.
- Open Graph preview image for every calculator (`assets/og/`).
- Print / Save as PDF gives a clean report with an inputs summary, a watermark and a footer.
- Accessible by design: keyboard, screen reader announcements, visible focus, reduced-motion support and an Animations switch in Settings.

## Deploy (GitHub Pages)

1. Push this folder as the root of a new repository.
2. Settings, Pages: deploy from the `main` branch, root folder.
3. Add a custom domain `ganaka.eknathalabs.com` and a DNS `CNAME` record pointing to your Pages host. GitHub creates the `CNAME` file for you.

The site is plain static files. The generated pages are already committed, so no build is needed to deploy.

## Rebuild after changing a calculator

```
cd _build
node build.js          # regenerates every page, sitemap and the service worker in the repo root
```

Requires Node 18 or newer. There are no npm dependencies. Set `GANAKA_BASE` if the site lives on another domain, for example `GANAKA_BASE=https://example.com node build.js`.

### Where things are

| Path | What |
|---|---|
| `_build/src/core.js` | Calculator registry, field builders, helpers and the safe expression parser (no `eval`) |
| `_build/src/c-*.js` | The calculators, one file per category |
| `_build/src/i18n.js` | Interface strings in six languages (new strings are English first; other languages fall back to English until translated) |
| `_build/src/content.js` | `G.INFO` (meaning, assumptions, one-line result sentence per calculator) and `G.CAUTION` (caution groups and which calculators use them) |
| `_build/src/say.js` | Result sentences for calculators without one in `G.INFO`, and the what-if nudge engine |
| `_build/src/c-india.js` | Home loan affordability, capital gains and stamp duty calculators, with the `G.CGT` and `G.STAMP` rate tables |
| `_build/src/more.js` | Content, nudges and formula-drawer steps (`G.FORMULA`) for the newer calculators, and registrations app.js merges in |
| `_build/src/extras.js` | Amortization/growth schedules, inflation settings and explainer cards |
| `_build/src/app.js`, `app.css` | The interface |
| `_build/og.js` | Dev-only: regenerates `assets/og/*.png` (needs the server running; compress afterwards) |
| `_build/build.js` | Generates one stub page per calculator (title, description, formula, structured data) so each is crawlable, then the sitemap, manifest and service worker |

### Adding a calculator

Add a `def({...})` block to the matching `c-*.js` file. Fields are `N` (number), `S` (select), `TX` (text), `TA` (text area), `DA` (date), `DT` (date and time), `CB` (checkbox) and `ROWS` (editable table). `calc(v)` returns `{res:[R(label, value, kind, {hero:1})], table, chart, note}` and calls `fail('message')` for bad input. Then run `node build.js`.

## Tests

Tests live in `_build/tests`. They need Playwright (`npm i -g playwright`, then `npx playwright install chromium`) and Python 3 with `numpy` and `python-dateutil` for the reference check.

```
python3 -m http.server 8765          # in the repo root, in a second terminal (tests use the Asia/Kolkata timezone and en-IN locale)
cd _build
node tests/test-ui.js                # every calculator renders with defaults, search, themes, language, URL state
node tests/test-audit.js             # overflow at 5 widths x 3 themes x 3 languages, contrast, keyboard, fonts, offline
node tests/test-interact.js          # comma input, errors, rows editor, no code execution, routing, copy link
node tests/fuzz.js                   # 17,850 random and extreme inputs: no crashes, no hangs, no NaN shown
node tests/test-features.js         # sentences, nudges, exports and watermark, share, play, inflation, rounding, smart input
node tests/test-december.js         # capital gains, stamp duty, affordability, formula drawer, waterfall, calculator of the day, manifest shortcuts, install prompt
node tests/test-visual.js            # screenshot diff vs tests/visual (Linux Chromium baselines; --update to regenerate; needs sharp)
node tests/dump.js > tests/dump.json && python3 tests/ref.py   # 426 checks against independent Python implementations
```

## Accuracy and limits

- Results are checked against independent implementations (Python standard library, numpy, dateutil, ipaddress) for about 100 representative cases. They are still estimates for planning, not professional advice.
- Indian income tax slabs live in the `G.TAX` object in `c-fin.js`, labelled with the financial year. Rates change. Check them against the Income Tax Department before relying on the result, and update `G.TAX` each Budget.
- Health calculators are general information only.
- Currency conversion uses a rate you type in, so the site never needs the network.
- Calculator names and field labels are in English. Only the interface (menus, buttons, messages) is translated, and those translations are first drafts that need review by native speakers.

## Licence

Add the licence you prefer. The code has no third-party runtime dependencies. Fonts (Poppins, Inter, JetBrains Mono, Noto Sans) are under the SIL Open Font License.
