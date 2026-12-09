/* Screenshot helper: serves the workspace over HTTP (so webfonts load via CORS)
   and captures desktop / tablet / mobile views with the system Edge. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const PW = 'C:/Users/hivba/AppData/Local/npm-cache/_npx/e41f203b7505f1fb/node_modules/playwright';
const { chromium } = require(PW);

const ROOT = 'C:/proeckt/zBurGan';
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  });
});

const shots = [
  { name: 'desktop', width: 1440, height: 900, dsf: 1 },
  { name: 'laptop', width: 1180, height: 800, dsf: 1 },
  { name: 'tablet-1024', width: 1024, height: 768, dsf: 1 },
  { name: 'tablet', width: 834, height: 1112, dsf: 1 },
  { name: 'mobile-600', width: 600, height: 900, dsf: 1 },
  { name: 'mobile', width: 390, height: 844, dsf: 2 }
];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({ channel: 'msedge' });
const out = path.join(ROOT, 'shots');
fs.mkdirSync(out, { recursive: true });

for (const s of shots) {
  const ctx = await browser.newContext({
    viewport: { width: s.width, height: s.height },
    deviceScaleFactor: s.dsf,
    reducedMotion: 'no-preference'
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto(base, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await wait(1800); // let the entrance sequence finish

  await page.screenshot({ path: path.join(out, `${s.name}-fold.png`) });

  // still frame of the whole page: drop the js-gated entrance states
  await page.evaluate(() => document.documentElement.classList.remove('js'));
  await wait(120);
  await page.screenshot({ path: path.join(out, `${s.name}-full.png`), fullPage: true });

  // sticky header state
  await page.evaluate(() => window.scrollTo(0, 900));
  await wait(500);
  await page.screenshot({ path: path.join(out, `${s.name}-scrolled.png`) });
  await page.evaluate(() => window.scrollTo(0, 0));

  // mobile menu open
  if (s.width <= 900) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.click('.burger');
    await wait(500);
    await page.screenshot({ path: path.join(out, `${s.name}-menu.png`) });
  }

  // form validation state
  await page.evaluate(() => document.getElementById('contacts').scrollIntoView());
  await wait(400);
  await page.click('.form__submit');
  await wait(300);
  await page.screenshot({ path: path.join(out, `${s.name}-form.png`) });

  const info = await page.evaluate(() => {
    const de = document.documentElement;
    const h1 = document.querySelector('.hero__title');
    return {
      scrollW: de.scrollWidth,
      clientW: de.clientWidth,
      h1Size: getComputedStyle(h1).fontSize,
      h1Lines: Math.round(h1.getBoundingClientRect().height / parseFloat(getComputedStyle(h1).lineHeight)),
      status: document.querySelector('.form__status')?.textContent
    };
  });
  console.log(s.name, JSON.stringify(info), errors.length ? 'ERRORS: ' + errors.join(' | ') : 'no-errors');
  await ctx.close();
}

await browser.close();
server.close();
