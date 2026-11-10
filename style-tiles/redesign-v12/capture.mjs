/* Takes the v12 style frames: the running site with one direction's proto.css and proto.js injected.
   Nothing in src/ or styles/ is touched. See README.md here.

     node style-tiles/redesign-v12/capture.mjs <dir> [--port 8940] [--shots ws2,ws3] [--final] [--clip x,y,w,h] [--dom]

   A shot is ws2 or ws3, then any of: -ice | -late (the scene), -drawer (ws2: the scripts drawer out),
   @WxH (the viewport, 1440x900 if left out). For example: ws2,ws3,ws2-ice,ws2@1280x800                */
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.join(here, '..', '..');
const args = process.argv.slice(2);
const dir = args[0];
if (!dir || dir.startsWith('--')) { console.log('usage: capture.mjs <dir> [--port n] [--shots ws2,ws3] [--final] [--clip x,y,w,h] [--dom]'); process.exit(1); }
const opt = (k, d) => { const i = args.indexOf('--' + k); return i > 0 ? args[i + 1] : d; };
const has = k => args.includes('--' + k);
const port = +opt('port', 8940);
const shots = opt('shots', 'ws2,ws3').split(',').filter(Boolean);
const final = has('final');
const clip = opt('clip', '').split(',').map(Number);
const wantClip = clip.length === 4 && clip.every(Number.isFinite);
const outDir = final ? path.join(root, 'style-tiles', 'shots') : path.join(root, 'tools', '_out', 'v12', dir);
fs.mkdirSync(outDir, { recursive: true });
const file = name => path.join(here, dir, name);

const B = `http://127.0.0.1:${port}`;
const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', root], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 1200));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/local/bin/google-chrome', args: ['--no-sandbox'] });

/* a little progress, so the frames have something real to show: lesson 1.0 finished, one checkpoint
   of 2.1, 25 minutes tonight and a study night yesterday */
const seed = () => {
  if (sessionStorage.getItem('v12-seeded')) return;
  sessionStorage.setItem('v12-seeded', '1');
  const pad = n => String(n).padStart(2, '0');
  const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const d = new Date();
  if (d.getHours() < 5) d.setDate(d.getDate() - 1);
  const y = new Date(d); y.setDate(y.getDate() - 1);
  localStorage.setItem('ossuary-1', JSON.stringify({
    done: ['1.0'], goals: { '1.0': [0, 1, 2], '2.1': [0] }, nights: { [key(d)]: 1500, [key(y)]: 2400 },
  }));
};

/* the structure of the page, with boxes, for anyone styling it blind */
const domOutline = () => {
  const sig = c => c.tagName.toLowerCase() + (c.id ? '#' + c.id : '') + (c.classList.length ? '.' + [...c.classList].join('.') : '');
  const leafy = el => /^(PRE|SVG|CANVAS|P|H1|H2|H3|BUTTON|KBD|TABLE|UL|OL|LABEL)$/i.test(el.tagName) && !el.matches('.ro-steps, .ro-cps');
  const walk = (el, depth) => {
    const kids = [...el.children].filter(c => !/^(SCRIPT|STYLE|LINK|META|TITLE)$/.test(c.tagName));
    let out = '', i = 0;
    while (i < kids.length) {
      let j = i;
      const s = sig(kids[i]);
      while (j + 1 < kids.length && sig(kids[j + 1]) === s) j++;
      const r = kids[i].getBoundingClientRect();
      const box = r.width && r.height ? `[${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}]` : '[not shown]';
      const text = kids[i].children.length ? '' : ` "${(kids[i].textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
      out += `${'  '.repeat(depth)}${s}${j > i ? ` x${j - i + 1}` : ''}  ${box}${text}\n`;
      if (depth < 9 && r.width && r.height && !leafy(kids[i]) && !(kids[i].matches('.step') && depth > 7)) out += walk(kids[i], depth + 1);
      i = j + 1;
    }
    return out;
  };
  return `html[data-scene=${document.documentElement.dataset.scene}][data-fx=${document.documentElement.dataset.fx}] body.${[...document.body.classList].join('.')}[data-ws=${document.body.dataset.ws}]\n` + walk(document.body, 1);
};

for (const shot of shots) {
  const m = /^ws([23])((?:-[a-z]+)*)(?:@(\d+)x(\d+))?$/.exec(shot);
  if (!m) { console.log('skipped (not a shot):', shot); continue; }
  const ws = +m[1], flags = m[2].split('-').filter(Boolean);
  const scene = flags.includes('ice') ? 'ice' : flags.includes('late') ? 'late' : 'night';
  const vw = +(m[3] || 1440), vh = +(m[4] || 900);
  const o = { ws, scene, dir, vw, vh };

  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: wantClip ? 2 : 1 });
  await ctx.addInitScript(seed);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', msg => { if (msg.type() === 'error') errors.push('console: ' + msg.text()); });
  await page.goto(`${B}/index.html?noboot&fx=3&scene=${scene}&time=23:47#/2.1`);
  await page.waitForFunction(() => window.ossuary && !document.body.classList.contains('booting'));
  await page.waitForTimeout(1200);
  if (ws !== 2) { await page.evaluate(n => window.ossuary.wm.go(n), ws); await page.waitForTimeout(700); }
  if (flags.includes('drawer')) { await page.keyboard.press('s'); await page.waitForTimeout(700); }

  await page.addStyleTag({ path: path.join(here, 'fonts.css') });
  await page.addStyleTag({ path: path.join(here, 'base.css') });
  await page.addScriptTag({ path: path.join(here, 'base.js') });
  await page.evaluate(() => window.__base());
  if (fs.existsSync(file('proto.css'))) await page.addStyleTag({ path: file('proto.css') });
  /* the page lays itself out again around whatever the direction changed (a frame has to pass at the
     other size, or the study's ResizeObserver sees no change) */
  await page.setViewportSize({ width: vw + 8, height: vh });
  await page.waitForTimeout(250);
  await page.setViewportSize({ width: vw, height: vh });
  await page.waitForTimeout(250);
  await page.evaluate(() => window.ossuary.wm.flush());
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__base());            // again: the outline is read after the layout settles
  if (fs.existsSync(file('proto.js'))) {
    await page.addScriptTag({ path: file('proto.js') });
    await page.evaluate(x => window.__proto && window.__proto(window.__facts, x), o);
  }
  await page.evaluate(() => window.ossuary.wm.flush());
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  await page.evaluate(x => window.__protoAfter && window.__protoAfter(window.__facts, x), o);
  await page.waitForTimeout(400);

  const name = final ? `v12-${dir}-${shot.replace('@', '-')}` : shot.replace('@', '-');
  await page.screenshot({ path: path.join(outDir, name + '.jpg'), type: 'jpeg', quality: 90, scale: 'css' });
  if (wantClip) {
    await page.screenshot({ path: path.join(outDir, name + '-clip.jpg'), type: 'jpeg', quality: 92, clip: { x: clip[0], y: clip[1], width: clip[2], height: clip[3] }, scale: 'device' });
  }
  if (has('dom')) fs.writeFileSync(path.join(outDir, `dom-${name}.txt`), await page.evaluate(domOutline));
  const check = await page.evaluate(() => ({ lamp: getComputedStyle(document.body).getPropertyValue('--lamp').trim(), geo: window.ossuary.study().geo, wins: window.ossuary.wm.rects().map(r => `${r.id} ${r.x},${r.y} ${r.w}x${r.h}`) }));
  console.log(`${path.relative(root, path.join(outDir, name + '.jpg'))}  errors=${errors.length}${errors.length ? ' ' + errors.slice(0, 3).join(' | ').slice(0, 400) : ''}  ${JSON.stringify(check)}`);
  await ctx.close();
}
await browser.close();
server.kill();
