# Quality checklist (run before saying a design change is done)

## Visual
- [ ] One focal point per section; heading hierarchy h1 → h2 → h3, exactly one h1 per page.
- [ ] Spacing on the 8px rhythm; sections use the standard padding; nothing touches the screen edge.
- [ ] Only brand colours; gold text only on plum or as `--gold-ink`.
- [ ] Text contrast ≥ 4.5:1 (≥ 3:1 for large headings); no light grey on cream.
- [ ] Buttons share radius, height (≥ 44px) and icon style.
- [ ] Images have aspect-ratio/size set (no layout shift) and real alt text; logos keep their shape.

## Responsive (Playwright screenshots)
- [ ] 320, 375, 820, 1366 and 1920px wide: no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth`).
- [ ] Mobile menu, sticky contact bar and floating buttons don't cover content or each other.
- [ ] Long names (brands, product types, Tamil place names) wrap gracefully.

## Motion
- [ ] Only `transform`/`opacity` animated; durations ≤ 800ms; no bounce.
- [ ] `prefers-reduced-motion` shows final state instantly.
- [ ] Content is visible without JavaScript (SEO build output) and after reveal animations run (scroll the page in tests, then check no `.reveal` lacks `.in`).

## Function & content
- [ ] No console errors; forms validate and show clear messages; all buttons lead somewhere real.
- [ ] Business content is editable from the admin panel; no invented facts, reviews, numbers or guarantees.
- [ ] `node tools/build-seo.js /tmp/out` builds without errors and page titles/headings still contain the keywords.

## Handy test snippet

```js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const w of [320, 375, 820, 1366, 1920]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    p.on('pageerror', e => errs.push(w + ': ' + e.message));
    await p.goto('http://localhost:8765/#/home'); await p.waitForTimeout(500);
    const H = await p.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y < H; y += 500) { await p.evaluate(y => scrollTo(0, y), y); await p.waitForTimeout(20); }
    console.log(w, 'hscroll:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    await p.screenshot({ path: `shot-${w}.png`, fullPage: true });
  }
  console.log('errors', errs); await b.close();
})();
```
Serve the site first: `python3 -m http.server 8765`.
