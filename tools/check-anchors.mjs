/* Anchor check: scrolls through the menu the way a visitor does and reports
   where each section heading actually lands under the sticky header. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PW = 'C:/Users/hivba/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright';
const { chromium } = require(PW);

const ROOT = 'C:/proeckt/zBurGan';
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ channel: 'msedge' });

for (const width of [1440, 390]) {
  const ctx = await browser.newContext({ viewport: { width, height: width > 900 ? 900 : 844 } });
  const page = await ctx.newPage();
  await page.goto(base, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await wait(1200);

  for (const target of ['#works', '#contacts']) {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await wait(200);
    if (width <= 900) {
      await page.click('.burger');
      await wait(400);
    }
    await page.click(`.nav__link[href="${target}"]`);
    await wait(1400);

    const info = await page.evaluate((sel) => {
      const section = document.querySelector(sel);
      const heading = section.querySelector('.h2');
      return {
        scrollY: Math.round(window.scrollY),
        headingTop: Math.round(heading.getBoundingClientRect().top),
        headingText: heading.textContent.trim().slice(0, 20),
        headerH: Math.round(document.querySelector('.head').getBoundingClientRect().height),
        menuOpen: document.querySelector('.nav').classList.contains('is-open'),
        locked: document.documentElement.classList.contains('is-locked')
      };
    }, target);

    console.log(width, target, JSON.stringify(info));
    if (width === 1440) {
      await page.screenshot({ path: path.join(ROOT, 'shots', `anchor-${target.slice(1)}.png`) });
    }
  }
  await ctx.close();
}

await browser.close();
server.close();
