/* kanban's own probe: dumps the inner HTML of the parts being restyled, so the CSS is not written blind.
   node style-tiles/redesign-v12/kanban/probe.mjs [--port 8941]                                         */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.join(here, '..', '..', '..');
const args = process.argv.slice(2);
const pi = args.indexOf('--port');
const port = pi >= 0 ? +args[pi + 1] : 8941;
const outDir = path.join(root, 'tools', '_out', 'v12', 'kanban');
fs.mkdirSync(outDir, { recursive: true });

const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${port}/index.html?noboot&fx=3&scene=night&time=23:47#/2.1`);
  await page.waitForFunction(() => window.ossuary && !document.body.classList.contains('booting'));
  await page.waitForTimeout(1200);
  await page.addScriptTag({ path: path.join(here, '..', 'base.js') });
  const grab = sels => page.evaluate(list => list.map(s => {
    const el = document.querySelector(s);
    return `\n===== ${s} =====\n` + (el ? el.outerHTML.replace(/\s+/g, ' ').slice(0, 6000) : '(none)');
  }).join('\n'), sels);
  let out = '### ws2\n' + await grab(['#bar', '.rd-head', '.rd-outline', '.quest-head', '.doc > section.step:nth-of-type(2)']);
  const facts = await page.evaluate(async () => { const f = await window.__base(); return JSON.stringify({ ...f, units: f.units.map(u => ({ ...u, lessons: u.lessons.length })), keymap: undefined }, null, 1); });
  out += '\n\n### facts\n' + facts;
  await page.evaluate(() => window.ossuary.wm.go(3));
  await page.waitForTimeout(800);
  out += '\n\n### ws3\n' + await grab(['#bar-task', '#win-man .win-bar', '#win-man .man-head', '#win-man .man-doc', '#win-man .win-foot', '#win-tty .win-bar', '#win-tty .tty']);
  out += '\n\n### styles\n' + await page.evaluate(() => {
    const cs = (s, props) => { const el = document.querySelector(s); if (!el) return s + ': none'; const c = getComputedStyle(el); return s + ': ' + props.map(p => `${p}=${c.getPropertyValue(p)}`).join('; '); };
    return [
      cs('#wall', ['z-index', 'position']), cs('#shell', ['z-index', 'position', 'display', 'padding']), cs('#seat', ['z-index', 'position', 'overflow']),
      cs('#bar', ['z-index', 'position']), cs('.fx-layers', ['z-index', 'display']), cs('#scan', ['opacity', 'background-image', 'mix-blend-mode']),
      cs('#grain', ['opacity']), cs('#glare', ['opacity', 'background-image']), cs('#win-man', ['z-index', 'position', 'overflow', 'left', 'top', 'width', 'height']),
      cs('#study', ['z-index', 'position']), cs('#leap', ['z-index', 'display', 'opacity', 'pointer-events']), cs('#boot', ['z-index', 'display', 'opacity', 'visibility']),
    ].join('\n');
  });
  fs.writeFileSync(path.join(outDir, 'probe.txt'), out);
  console.log('wrote', path.relative(root, path.join(outDir, 'probe.txt')), out.length, 'chars');
} finally {
  await browser.close();
  server.kill();
}
