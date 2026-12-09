/* Compares the same metrics on the local copy and on the published page. */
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
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const local = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ channel: 'msedge' });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

for (const [label, url] of [['local', local], ['live', 'https://hivbayat.github.io/zBurgan/']]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await wait(1500);
  const m = await page.evaluate(() => {
    const p = document.querySelector('.hero__lead');
    const cs = getComputedStyle(p);
    const r = p.getBoundingClientRect();
    const probe = document.createElement('span');
    probe.style.cssText = 'position:absolute;visibility:hidden;font:inherit';
    probe.textContent = '0000000000';
    p.appendChild(probe);
    const ch = probe.getBoundingClientRect().width / 10;
    probe.remove();
    return {
      width: Math.round(r.width),
      height: Math.round(r.height),
      maxWidth: cs.maxWidth,
      fontSize: cs.fontSize,
      lineHeight: cs.lineHeight,
      fontFamily: cs.fontFamily,
      ch: Math.round(ch * 100) / 100,
      loadedFonts: [...document.fonts].filter((f) => f.status === 'loaded').length
    };
  });
  console.log(label, JSON.stringify(m));
  await ctx.close();
}

await browser.close();
server.close();
