/* Takes the v11 stills from the real site (no injected styles). It starts its own server on 8929.
   The store is seeded with a little progress so the tiles have something to show: lesson 1.0
   finished and one checkpoint of 2.1.   node moodboard/v11-district/capture.mjs */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const B = 'http://127.0.0.1:8929';
const server = spawn('python3', ['-m', 'http.server', '8929', '--bind', '127.0.0.1', '--directory', path.join(here, '..', '..')], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));
const browser = await chromium.launch({ channel: process.env.CHROME ? undefined : 'chrome', executablePath: process.env.CHROME || undefined });

const seed = () => {
  if (sessionStorage.getItem('v11-seeded')) return;
  sessionStorage.setItem('v11-seeded', '1');
  localStorage.setItem('ossuary-1', JSON.stringify({ done: ['1.0'], goals: { '1.0': [0, 1, 2], '2.1': [0] } }));
};

const shots = [
  { name: 'district-night-ws2', ws: 2 },
  { name: 'district-night-ws2-drawer', ws: 2, keys: ['s'] },
  { name: 'district-night-ws3', ws: 3 },
  { name: 'district-ice-ws2', ws: 2, scene: 'ice' },
  { name: 'district-ice-ws3', ws: 3, scene: 'ice' },
  { name: 'district-night-ws2-1280', ws: 2, vp: { width: 1280, height: 800 } },
];
for (const s of shots) {
  const ctx = await browser.newContext({ viewport: s.vp || { width: 1440, height: 900 } });
  await ctx.addInitScript(seed);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`${B}/index.html?noboot&fx=3&scene=${s.scene || 'night'}&time=23:47#/2.1`);
  await page.waitForTimeout(1800);
  if (s.ws !== 2) { await page.evaluate(n => window.ossuary.wm.go(n), s.ws); await page.waitForTimeout(900); }
  for (const k of s.keys || []) { await page.keyboard.press(k); await page.waitForTimeout(900); }
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(here, s.name + '.jpg'), type: 'jpeg', quality: 88 });
  const r = await page.evaluate(() => ({ d: window.ossuary.district(), geo: window.ossuary.study().geo, wins: window.ossuary.wm.windowsOn(3) }));
  console.log(s.name, 'errors=' + errors.length, errors[0] || '', JSON.stringify(r));
  await ctx.close();
}
await browser.close();
server.kill();
