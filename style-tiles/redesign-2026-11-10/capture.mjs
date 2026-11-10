/* Takes the v11 style frames: the running site (python3 -m http.server 8928) with proto.css and
   proto.js injected. The store is seeded with a little progress so the tiles have something to show:
   lesson 1.0 finished, one checkpoint of 2.1, 25 minutes tonight and a study night yesterday. */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const out = path.join(here, '..', 'shots');
const B = 'http://127.0.0.1:8928';
const server = spawn('python3', ['-m', 'http.server', '8928', '--bind', '127.0.0.1', '--directory', path.join(here, '..', '..')], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox'] });

const seed = () => {
  if (sessionStorage.getItem('v11-seeded')) return;
  sessionStorage.setItem('v11-seeded', '1');
  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const d = new Date();
  if (d.getHours() < 5) d.setDate(d.getDate() - 1);
  const y = new Date(d); y.setDate(y.getDate() - 1);
  let s = {};
  try { s = JSON.parse(localStorage.getItem('ossuary-1')) || {}; } catch { s = {}; }
  s.done = ['1.0'];
  s.goals = { '1.0': [0, 1, 2], '2.1': [0] };
  s.nights = { [key(d)]: 1500, [key(y)]: 2400 };
  localStorage.setItem('ossuary-1', JSON.stringify(s));
};

const report = [];
for (const palette of ['district', 'violet']) {
  for (const ws of [2, 3]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(seed);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(`${B}/index.html?noboot&fx=3&scene=night&time=23:47#/2.1`);
    await page.waitForTimeout(1800);
    if (ws !== 2) { await page.evaluate(n => window.ossuary.wm.go(n), ws); await page.waitForTimeout(700); }
    await page.addStyleTag({ path: path.join(here, 'proto.css') });
    await page.addScriptTag({ path: path.join(here, 'proto.js') });
    await page.evaluate(p => window.__proto(p), palette);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(900);
    const name = `v11-${palette}-ws${ws}`;
    await page.screenshot({ path: path.join(out, name + '.jpg'), type: 'jpeg', quality: 88 });
    report.push({ name, errors, progress: await page.evaluate(() => window.ossuary.progress()), tonight: await page.evaluate(() => window.ossuary.nights().tonight) });
    await ctx.close();
  }
}
await browser.close();
server.kill();
console.log(report.map(r => `${r.name} errors=${r.errors.length} cps=${r.progress.cps} tonight=${r.tonight}`).join('\n'));
