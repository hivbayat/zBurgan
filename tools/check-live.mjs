/* Checks the published page in a real browser: title, fonts, console errors,
   layout overflow, and a screenshot of the live URL. */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PW = 'C:/Users/hivba/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright';
const { chromium } = require(PW);

const URL = process.argv[2] || 'https://hivbayat.github.io/zBurgan/';
const OUT = path.join('C:/proeckt/zBurGan/shots');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ channel: 'msedge' });

for (const [name, width, height] of [['live-desktop', 1440, 900], ['live-mobile', 390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 2 : 1 });
  const page = await ctx.newPage();
  const errors = [];
  const failed = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('requestfailed', (r) => failed.push(r.url() + ' :: ' + (r.failure()?.errorText || '')));

  const res = await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  // wait until the body face is really applied, not just requested
  await page.waitForFunction(
    () => document.fonts.check('16px "Golos Text"') && document.fonts.check('16px "Unbounded"'),
    null,
    { timeout: 30000 }
  ).catch(() => {});
  await wait(1200);

  const info = await page.evaluate(() => ({
    title: document.title,
    h1: document.querySelector('.hero__title')?.innerText.replace(/\s+/g, ' ').trim(),
    fonts: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family + ' ' + f.weight),
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
    logoLoaded: document.querySelector('.brand__img')?.complete && document.querySelector('.brand__img').naturalWidth > 0
  }));

  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(name, JSON.stringify({ status: res.status(), ...info, errors, failed }));
  await ctx.close();
}

await browser.close();
