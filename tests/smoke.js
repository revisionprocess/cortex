/* CORTEX browser smoke test (Playwright). Plays a full compressed session with
 * a random-tapping bot, then visits every screen and reports console errors.
 * Usage: python3 -m http.server 8123 &  then  node tests/smoke.js [shotsDir] */
'use strict';
const { chromium, devices } = require('playwright');
const out = process.argv[2] || null;
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('http://localhost:8123/index.html?dur=7');
  const shot = async (n) => { if (out) await page.screenshot({ path: out + '/' + n + '.png' }); };
  await page.waitForTimeout(400); await shot('01-home');
  await page.click('.screen.active [data-act="quick"]');
  let shots = 0;
  const seen = new Set();
  for (let step = 0; step < 2500; step++) {
    const scr = await page.evaluate(() => document.body.dataset.screen);
    if (scr === 'scr-results') break;
    if (scr === 'scr-intro') {
      if (!seen.has('intro')) { seen.add('intro'); await shot('02-intro'); }
      await page.click('#go'); await page.waitForTimeout(2600); continue;
    }
    if (scr === 'scr-game') {
      const name = await page.evaluate(() => { const e = document.querySelector('#chname'); return e ? e.textContent : ''; });
      if (name && !seen.has(name) && shots < 30) {
        await page.waitForTimeout(150);
        seen.add(name); shots++;
        await shot('g-' + name.replace(/\W+/g, '_'));
      }
      await page.evaluate(() => {
        const pick = (sel) => { const a = Array.from(document.querySelectorAll(sel)); return a.length ? a[Math.floor(Math.random() * a.length)] : null; };
        const fire = (el) => { el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); el.click(); };
        const el = pick('#opts .opt') || pick('.keypad .key:not(.key-del)') || pick('.mgrid .mg') || pick('.tgrid .tg') || pick('.big-btn') || pick('.codepad .key');
        if (el) fire(el);
      });
      await page.waitForTimeout(120);
      continue;
    }
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(1800);
  await shot('03-results');
  const total = await page.evaluate(() => document.querySelector('#cscount') && document.querySelector('#cscount').textContent);
  console.log('Session finished. Score shown:', total);
  await page.evaluate(() => window.scrollTo(0, 900));
  await shot('03b-results-lower');
  if (await page.$('#review:not([disabled])')) { await page.click('#review'); await page.waitForTimeout(300); await shot('04-review'); await page.click('#back'); }
  await page.click('.screen.active [data-act="home"]');
  await page.click('.screen.active [data-act="progress"]'); await page.waitForTimeout(300); await shot('05-progress');
  await page.click('.screen.active [data-act="home"]');
  await page.click('.screen.active [data-act="practice"]'); await page.waitForTimeout(200); await shot('06-practice');
  await page.click('.screen.active [data-cat="memory"]'); await page.click('#pstart'); await page.waitForTimeout(300);
  await page.click('#go'); await page.waitForTimeout(2600);
  await shot('07-practice-play');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200); await shot('08-pause');
  await page.click('#quit');
  await page.click('.screen.active [data-act="settings"]'); await page.waitForTimeout(200);
  await page.click('.screen.active [data-theme="dark"]'); await page.click('.screen.active [data-act="home"]'); await page.waitForTimeout(300); await shot('09-home-dark');
  console.log('Microgames seen:', Array.from(seen).filter((x) => x !== 'intro').length);
  console.log(errors.length ? 'ERRORS:\n' + errors.join('\n') : 'No console errors.');
  await browser.close();
  process.exit(errors.length ? 1 : 0);
})();
