/* kanban (看板, "signboard"): the sign district. A v12 style frame for workspaces 2 and 3.
   Night, street level, between towers. This file paints the street behind the glass (towers, window
   light, fog, rain, wet ground) and builds the signs that stand in it: a scanline hologram of the 未
   mark, the rings round it (one tick for each checkpoint), one iridescent LED column that is the way
   to the next lesson, vertical neon on the tower faces and, on workspace 3, the man pages as plates.
   Everything is drawn here with canvas, SVG and DOM; the only picture loaded is the project's own mark.
   Every number comes from `facts`. The street is seeded, so a frame is the same every time. */
(() => {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const MARK = '/assets/crane/mark-snow.webp';

  /* ── small tools ───────────────────────────────────────────────────────── */
  const mul = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const sv = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pad2 = n => String(n).padStart(2, '0');
  const canvas = (w, h, dpr) => {
    const c = document.createElement('canvas');
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
    const x = c.getContext('2d'); x.scale(dpr, dpr);
    return [c, x];
  };
  const loadImg = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('kanban: could not load ' + src)); i.src = src; });
  const hash2 = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
  const vnoise = (x, y, s = 0) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return lerp(lerp(hash2(xi, yi, s), hash2(xi + 1, yi, s), u), lerp(hash2(xi, yi + 1, s), hash2(xi + 1, yi + 1, s), u), v);
  };
  const fbm = (x, y, s = 0) => .5 * vnoise(x, y, s) + .3 * vnoise(x * 2.03, y * 2.03, s + 3) + .2 * vnoise(x * 4.01, y * 4.01, s + 7);

  const WHITE = hex('#f4fbff'), CYAN = hex('#7fe9e4'), ICE = hex('#a6d4ff');
  const PINK = hex('#ff5fc8'), VIOLET = hex('#8a6bff'), SKY = hex('#5fd9ff'), YELLOW = hex('#ffe66b');

  /* ── the hologram: the mark drawn in vertical scanlines, white into cyan ──
     Each line is one column of light: bright where it crosses the brush strokes, running on down
     under them, with a few slices knocked sideways. A faint cone rises from the projector's lens. */
  function buildHolo(img, { h = 404, dpr = 1, seed = 11, pitch = 3 } = {}) {
    const mw = Math.round(h * img.naturalWidth / img.naturalHeight), mh = h, k = h / 404;
    const padX = 64, padT = 46, drop = Math.round(20 * k), padB = 64;
    const cw = mw + padX * 2, ch = padT + mh + drop + padB;
    const bx = cw / 2, by = padT + mh + drop;                       // the projector's lens, in this canvas
    const MW = Math.round(mw * dpr), MH = Math.round(mh * dpr);
    const mc = document.createElement('canvas'); mc.width = MW; mc.height = MH;
    const mx = mc.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.drawImage(img, 0, 0, MW, MH);
    const A = mx.getImageData(0, 0, MW, MH).data;
    const alpha = (sx, my) => (sx >= 0 && sx < mw && my >= 0 && my < mh ? A[(Math.min(MH - 1, Math.round(my * dpr)) * MW + Math.min(MW - 1, Math.round(sx * dpr))) * 4 + 3] / 255 : 0);
    const CW = Math.round(cw * dpr), CH = Math.round(ch * dpr);
    const out = new ImageData(CW, CH), D = out.data;
    const R = mul(seed);
    // slices knocked sideways: [top, height, shift, gain], in the mark's own pixels
    const slices = [[.118, 6, 13, 1.1], [.262, 3, -8, 1], [.452, 12, 26, 1.14], [.6, 4, -19, 1], [.742, 3, 11, 1], [.846, 9, -12, 1.1]].map(s => [s[0] * mh, s[1] * k, s[2] * k, s[3]]);
    const drops = [.205, .53, .7].map(f => Math.round(f * mh));
    const sliceAt = y => { for (const s of slices) if (y >= s[0] && y < s[0] + s[1]) return s; return null; };
    const ncol = Math.ceil(cw / pitch);
    for (let ci = 0; ci < ncol; ci++) {
      const xc = (ci + .5) * pitch;
      const hot = R() < .1, dead = R() < .07;
      const gain = dead ? .24 : hot ? 1.2 : .62 + .38 * R();
      const tail0 = (.13 + .27 * R()) * (hot ? 1.7 : 1), lam = (hot ? 1.9 : 1) * (9 + 24 * R()) * k, tint = R();
      const x0 = Math.round(ci * pitch * dpr), x1 = Math.min(CW, Math.round((ci + 1) * pitch * dpr));
      let carry = 0;
      for (let yd = 0; yd < CH; yd++) {
        const y = yd / dpr, my = y - padT;
        const s = sliceAt(my), sx = xc - padX - (s ? s[2] : 0);
        const a = alpha(sx, my);
        const ghost = s && a < .3 ? alpha(sx - s[2] * .8, my) * .34 : 0;     // the slice's after-image
        // the light runs on down the line under every stroke, further toward the foot
        const lamY = lam * (1 + 2.8 * sstep(.5, 1.02, my / mh));
        const ink = a > .35;
        carry = ink ? tail0 : carry * Math.exp(-1 / (lamY * dpr));
        const tail = ink ? 0 : carry * (1 - sstep(by - 16 * k, by + 2, y));
        let beam = 0;                                                   // the cone from the lens
        if (y < by + 1) {
          const half = lerp(8 * k, mw / 2 + 24, clamp((by - y) / (by - padT + 34)));
          const dn = Math.abs(xc - bx) / half;
          if (dn < 1) beam = (.035 + .2 * Math.exp(-(by - y) / (40 * k))) * (1 - dn * dn) * sstep(0, 90, y);
        }
        let v = a * (s ? s[3] : 1), kind = 0;                        // 0 ink, 1 tail, 2 beam, 3 after-image
        if (ghost > v) { v = ghost; kind = 3; }
        if (tail > v) { v = tail; kind = 1; }
        if (beam > v) { v = beam; kind = 2; }
        if (v < .004) continue;
        v *= gain;
        if (drops.includes(Math.round(my))) v *= .2;
        if ((yd / Math.max(1, Math.round(dpr))) % 2 < 1) v *= .9;
        const t = sstep(.26, 1.04, my / mh);
        const c = kind === 0 ? mixc([255, 255, 255], hex('#63e2dc'), t * (.62 + .34 * tint) * (s ? .25 : 1)) : kind === 1 ? mixc(CYAN, ICE, tint * .7) : kind === 3 ? ICE : mixc(CYAN, WHITE, .25);
        for (let xd = x0; xd < x1; xd++) {
          const u = ((xd + .5) / dpr - ci * pitch) / pitch;
          const prof = u < .5 ? 1 : u < .72 ? .34 : .04;
          const o = (yd * CW + xd) * 4;
          D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = clamp(v * prof * (kind === 0 ? .94 - .2 * t : 1)) * 255;
        }
      }
    }
    const lc = document.createElement('canvas'); lc.width = CW; lc.height = CH; lc.getContext('2d').putImageData(out, 0, 0);
    // the mark tinted, for the glow it throws
    const tc = document.createElement('canvas'); tc.width = MW; tc.height = MH;
    const tx = tc.getContext('2d'); tx.drawImage(mc, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = rgba(CYAN); tx.fillRect(0, 0, MW, MH);

    const [cv, ctx] = canvas(cw, ch, dpr);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.filter = `blur(${26 * dpr}px)`; ctx.globalAlpha = .34; ctx.drawImage(tc, padX, padT, mw, mh);
    ctx.filter = `blur(${7 * dpr}px)`; ctx.globalAlpha = .26; ctx.drawImage(tc, padX, padT, mw, mh);
    ctx.restore();
    ctx.drawImage(lc, 0, 0, cw, ch);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = `blur(${1.3 * dpr}px)`; ctx.globalAlpha = .42; ctx.drawImage(lc, 0, 0, cw, ch); ctx.restore();
    // the lens: a flat flare where the beam leaves the projector
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.translate(bx, by); ctx.scale(1, .2);
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 96 * k); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.18, 'rgba(190,246,246,.6)'); g.addColorStop(1, 'rgba(127,233,228,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 96 * k, 0, 7); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    g = ctx.createRadialGradient(bx, by, 0, bx, by, 26 * k); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, 'rgba(170,244,244,.4)'); g.addColorStop(1, 'rgba(127,233,228,0)');
    ctx.fillStyle = g; ctx.fillRect(bx - 26 * k, by - 26 * k, 52 * k, 52 * k);
    ctx.restore();
    return { cv, cw, ch, bx, by, mw, mh, padX, padT, tinted: tc };
  }

  /* ── the LED column: a slow iridescent swirl on a round screen ───────────── */
  function buildColumn({ w = 70, h = 300, dpr = 1, seed = 5 } = {}) {
    const pad = 30, capH = 15, baseH = 12, sh = h - capH - baseH;
    const cw = w + pad * 2, ch = h + pad * 2;
    const SW = Math.round(w * dpr), SH = Math.round(sh * dpr);
    const sc = document.createElement('canvas'); sc.width = SW; sc.height = SH;
    const sx = sc.getContext('2d'), im = sx.createImageData(SW, SH), D = im.data;
    const stops = [[0, PINK], [.2, VIOLET], [.36, SKY], [.46, hex('#eaf6ff')], [.56, YELLOW], [.7, PINK], [.86, VIOLET], [1, PINK]];
    const pal = t => { t -= Math.floor(t); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const a = stops[i - 1], b = stops[i]; return mixc(a[1], b[1], (t - a[0]) / (b[0] - a[0])); } return PINK; };
    const kx = 1.05 / w;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const px = x / dpr * kx, py = y / dpr * kx * .62;
      const n1 = fbm(px, py, seed), n2 = fbm(px + 5.2, py + 1.3, seed);
      const qx = px + 1.5 * (n1 - .5), qy = py + 1.5 * (n2 - .5);
      const n3 = fbm(qx * 1.1 + 1.7, qy * 1.1 + 9.2, seed), n4 = fbm(qx * 1.1 + 8.3, qy * 1.1 + 2.8, seed);
      const t = fbm(px + 2.2 * (n3 - .5), py + 2.2 * (n4 - .5), seed + 1);
      let c = pal(t * 2.3 + .5 * n1 + .1);
      const vein = Math.abs(((t * 7) % 1) - .5); if (vein < .04) c = mixc(c, [255, 255, 255], (.04 - vein) / .04 * .5);
      const u = (x + .5) / SW, edge = 1 - .64 * Math.pow(Math.abs(2 * u - 1), 2.4), sheen = .16 * Math.exp(-Math.pow((u - .3) / .09, 2));
      const o = (y * SW + x) * 4;
      D[o] = clamp(c[0] * edge + 255 * sheen, 0, 255); D[o + 1] = clamp(c[1] * edge + 255 * sheen, 0, 255); D[o + 2] = clamp(c[2] * edge + 255 * sheen, 0, 255); D[o + 3] = 255;
    }
    sx.putImageData(im, 0, 0);
    const [cv, ctx] = canvas(cw, ch, dpr);
    const x0 = pad, y0 = pad + capH;
    ctx.save(); ctx.filter = `blur(${16 * dpr}px)`; ctx.globalAlpha = .5; ctx.drawImage(sc, x0 - 3, y0, w + 6, sh); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0 - 6, w, sh + 12, 8); ctx.clip();
    ctx.drawImage(sc, x0, y0 - 6, w, sh + 12);
    ctx.fillStyle = 'rgba(2,6,10,.09)'; for (let y = y0 - 6; y < y0 + sh + 6; y += 2) ctx.fillRect(x0, y, w, 1);   // the rows of the LED face
    ctx.restore();
    // the cap (a sloped lid) and the plinth: dark, each with a rim of light
    ctx.fillStyle = '#02080a';
    ctx.beginPath(); ctx.moveTo(x0 - 6, pad + capH); ctx.lineTo(x0 - 6, pad + 7); ctx.quadraticCurveTo(x0 - 6, pad + 4, x0 - 2, pad + 3.4); ctx.lineTo(x0 + w + 1, pad); ctx.quadraticCurveTo(x0 + w + 6, pad, x0 + w + 6, pad + 4); ctx.lineTo(x0 + w + 6, pad + capH); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(214,250,252,.34)'; ctx.fillRect(x0 - 4, pad + capH - 1, w + 8, 1);
    ctx.fillStyle = '#02080a'; ctx.beginPath(); ctx.roundRect(x0 - 7, y0 + sh, w + 14, baseH, [2, 2, 3, 3]); ctx.fill();
    ctx.fillStyle = 'rgba(214,250,252,.24)'; ctx.fillRect(x0 - 5, y0 + sh, w + 10, 1);
    return { cv, cw, ch, pad, w, h, screen: sc };
  }

  /* ── towers ─────────────────────────────────────────────────────────────── */
  const BODY = [[15, 52, 60], [9, 37, 45], [5, 23, 29], [2, 11, 14]];    // far to near
  const FOG = [18, 66, 74];
  const WIN = ['#7fe9e4', '#9af3ee', '#d6f8f5', '#f4fbff', '#a6d4ff', '#7fe9e4', '#bdeef0'];
  function beacon(L, x, y, big) {
    L.save(); L.globalAlpha = 1;
    const g = L.createRadialGradient(x, y, 0, x, y, 6); g.addColorStop(0, 'rgba(255,59,48,.5)'); g.addColorStop(1, 'rgba(255,59,48,0)');
    L.fillStyle = g; L.fillRect(x - 6, y - 6, 12, 12);
    L.fillStyle = '#ff3b30'; L.beginPath(); L.arc(x, y, big ? 1.5 : 1.1, 0, 7); L.fill();
    L.restore();
  }
  function drawTower(ctx, L, t, gy) {
    const r = mul(((t.seed || 1) * 7919 + Math.round(t.x) * 13 + Math.round(t.w)) >>> 0);
    const d = t.depth, body = t.body || BODY[d], bot = t.bottom || gy;
    const px = t.px || [4, 5, 7, 9][d], py = t.py || [4, 5, 6, 8][d], dot = t.dot || [1, 1.4, 2, 2.4][d];
    const wa = [.5, .68, .88, 1][d], lit = t.lit != null ? t.lit : [.15, .14, .14, .1][d];
    const ns = r() * 100, style = t.style || (r() < .28 ? 'dash' : 'dot');
    // the blocks, bottom up: the shaft, then narrower blocks set back above it ([inset left, inset right, height])
    const sbs = t.setbacks || [], sbH = sbs.reduce((n, s) => n + s[2], 0);
    const blocks = [[t.x, t.w, t.top + sbH, bot]];
    { let bx = t.x, bw = t.w, yy = t.top + sbH; for (const [l, rr, h] of sbs) { bx += l; bw -= l + rr; blocks.push([bx, bw, yy - h, yy]); yy -= h; } }
    blocks.forEach(([x, w, top, bottom]) => {
      const g = ctx.createLinearGradient(0, top, 0, Math.max(top + 1, bottom));
      g.addColorStop(0, rgba(body)); g.addColorStop(1, rgba(mixc(body, FOG, d < 3 ? .4 : .12)));
      ctx.fillStyle = g; ctx.fillRect(x, top, w, bottom - top);
      L.clearRect(x, top, w, bottom - top);
      // ribs, dark floors and ledges: just enough structure to read as a facade
      if (d >= 1) {
        ctx.fillStyle = `rgba(170,232,238,${[0, .02, .028, .034][d]})`;
        const rib = px * (2 + (r() * 3 | 0));
        for (let rx = x + rib; rx < x + w - 2; rx += rib) ctx.fillRect(Math.round(rx), top, 1, bottom - top);
        ctx.fillStyle = `rgba(0,3,5,${d === 3 ? .5 : .3})`;
        for (let k = 0, n = 1 + (r() * 3 | 0); k < n; k++) ctx.fillRect(x, top + (bottom - top) * (.12 + .76 * r()), w, 2 + d);
      }
      const mxw = Math.max(2, px * .7), cols = Math.floor((w - 2 * mxw + (px - dot)) / px), rows = Math.floor((bottom - top - 7) / py);
      const ox = x + (w - (cols * px - (px - dot))) / 2, oy = top + 5;
      for (let j = 0; j < rows; j++) {
        const fr = r(), floorLit = fr < .035, floorDark = fr > .92;
        for (let i = 0; i < cols; i++) {
          const n = vnoise(i * .23 + ns, j * .15 + ns * .7, 3);
          const p = floorDark ? .008 : floorLit ? .72 : lit * (.12 + 2.7 * n * n);
          const wx = ox + i * px, wy = oy + j * py, q = r(), q2 = r(), q3 = r();
          if (q < p) {
            L.globalAlpha = wa * (.45 + .55 * q2) * (floorLit ? .6 : 1);
            L.fillStyle = q3 < (t.warm != null ? t.warm : .04) ? '#ffd9a6' : WIN[(q3 * 97 % 1 * WIN.length) | 0];
            if (style === 'dash') L.fillRect(wx, wy, px - 1.5, Math.max(1, dot * .62)); else L.fillRect(wx, wy, dot, dot * (q2 < .3 ? 1.5 : 1));
          } else if (d >= 1 && !floorDark) {                            // the dark windows: the grid still shows
            ctx.fillStyle = `rgba(150,222,228,${[0, .05, .075, .085][d] * (.5 + q2)})`;
            if (style === 'dash') ctx.fillRect(wx, wy, px - 1.5, Math.max(1, dot * .62)); else ctx.fillRect(wx, wy, dot, dot);
          }
        }
      }
      if (t.ledge) for (let ly = top + t.ledge * (.5 + r() * .5); ly < bottom - 20; ly += t.ledge) {
        ctx.fillStyle = 'rgba(0,3,5,.72)'; ctx.fillRect(x, ly, w, 5); L.clearRect(x, ly - 1, w, 7);
        ctx.fillStyle = 'rgba(170,232,238,.13)'; ctx.fillRect(x, ly - 1, w, 1);
      }
    });
    // a side face, seen at a slant: its roof line falls away from the corner
    if (t.side) {
      const [dir, sw, tone] = t.side, [x, w, top] = blocks[0];
      const sx = dir > 0 ? x + w : x - sw, fall = sw * .22;
      const c = tone > 1 ? mixc(body, [44, 118, 128], tone - 1) : mixc(body, [0, 2, 3], 1 - tone);
      const path = c2 => { c2.beginPath(); if (dir > 0) { c2.moveTo(sx, top); c2.lineTo(sx + sw, top + fall); c2.lineTo(sx + sw, bot); c2.lineTo(sx, bot); } else { c2.moveTo(sx + sw, top); c2.lineTo(sx, top + fall); c2.lineTo(sx, bot); c2.lineTo(sx + sw, bot); } c2.closePath(); };
      const g = ctx.createLinearGradient(0, top, 0, bot); g.addColorStop(0, rgba(c)); g.addColorStop(1, rgba(mixc(c, FOG, d < 3 ? .4 : .12)));
      path(ctx); ctx.fillStyle = g; ctx.fill();
      L.save(); L.globalCompositeOperation = 'destination-out'; L.globalAlpha = 1; path(L); L.fillStyle = '#000'; L.fill(); L.restore();
      const spx = Math.max(2.5, px * .55), cols = Math.floor((sw - 3) / spx), rows = Math.floor((bot - top - 8) / py);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const q = r(), q2 = r();
        const u = (i + .5) / cols, wx = dir > 0 ? sx + 2 + i * spx : sx + sw - 2 - (i + 1) * spx, off = fall * (dir > 0 ? (wx - sx) / sw : (sx + sw - wx) / sw);
        if (q > lit * .9) { ctx.fillStyle = `rgba(150,222,228,${.05 * (.5 + q2)})`; ctx.fillRect(wx, top + 6 + j * py + off, Math.max(1, dot * .6), dot); continue; }
        L.globalAlpha = wa * (.35 + .5 * q2) * (1 - .4 * u); L.fillStyle = WIN[(q2 * 53 % 1 * WIN.length) | 0];
        L.fillRect(wx, top + 6 + j * py + off, Math.max(1, dot * .6), dot);
      }
    }
    // the roof: a parapet line, plant, a mast
    const [tx, tw, ttop] = blocks[blocks.length - 1];
    ctx.fillStyle = `rgba(170,232,238,${[.06, .08, .11, .14][d]})`; ctx.fillRect(tx, ttop, tw, 1);
    if (!t.bare && ttop > 0) {
      for (let i = 0, n = 1 + (r() * 3 | 0); i < n; i++) {
        const bw = (4 + r() * 10) * (1 + d * .5), bh = (2 + r() * 5) * (1 + d * .4), bx = tx + 3 + r() * Math.max(1, tw - bw - 6);
        ctx.fillStyle = rgba(body); ctx.fillRect(bx, ttop - bh, bw, bh); L.clearRect(bx, ttop - bh, bw, bh);
      }
      if (t.mast || r() < .35) {
        const mxx = Math.round(tx + tw * (t.mastAt || (.2 + .6 * r()))), mh = (t.mastH || (10 + r() * 24)) * (1 + d * .3);
        ctx.fillStyle = rgba(mixc(body, [110, 176, 186], .3)); ctx.fillRect(mxx, ttop - mh, 1, mh);
        if (d >= 2) { ctx.fillRect(mxx - 2, ttop - mh * .62, 5, 1); ctx.fillRect(mxx - 1, ttop - mh * .82, 3, 1); }
        if (t.beacon) beacon(L, mxx + .5, ttop - mh - 1, d >= 2);
      }
    }
    // light from the signs catching one side of the face
    if (t.rim) {
      const [side, a, reach0] = t.rim, [x, w, top] = blocks[0], reach = Math.min(w, reach0 || 60);
      const g = ctx.createLinearGradient(side > 0 ? x + w : x, 0, side > 0 ? x + w - reach : x + reach, 0);
      g.addColorStop(0, `rgba(150,238,236,${a})`); g.addColorStop(1, 'rgba(150,238,236,0)');
      ctx.fillStyle = g; ctx.fillRect(side > 0 ? x + w - reach : x, top, reach, bot - top);
    }
  }
  /* a random run of towers across the frame, for the layers that only have to be there */
  function skyline(R, x0, x1, gy, depth, { w = [50, 100], rise = [200, 520], gap = [-6, 26], skip = [] } = {}) {
    const out = [];
    for (let x = x0; x < x1;) {
      const tw = lerp(w[0], w[1], R()), top = gy - lerp(rise[0], rise[1], R()), mid = x + tw / 2;
      const sb = R() < .5 ? [[tw * (.08 + .2 * R()), tw * (.08 + .2 * R()), 14 + R() * 46]] : [];
      if (!skip.some(([a, b]) => mid > a && mid < b)) out.push({ x: Math.round(x), w: Math.round(tw), top: Math.round(top), depth, seed: (R() * 1e6) | 0, setbacks: sb });
      x += tw + lerp(gap[0], gap[1], R());
    }
    return out;
  }

  /* ── the street: sky, fog, the towers back to front, their light, the wet ground ── */
  function paintCity({ W, H, dpr, gy, towers, glows = [], smears = [], mirrors = [], draw, seed = 7 }) {
    const [cv, ctx] = canvas(W, H, dpr);
    const [lv, L] = canvas(W, H, dpr);                              // window light, kept apart so it can bloom
    const R = mul(seed);
    let g = ctx.createLinearGradient(0, 0, 0, gy);
    g.addColorStop(0, '#01070a'); g.addColorStop(.34, '#03141a'); g.addColorStop(.7, '#07252d'); g.addColorStop(1, '#0c333b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, gy);
    for (let i = 0; i < 12; i++) {                                    // banks of fog
      const x = R() * W, y = gy - 30 - R() * 420, rr = 170 + R() * 280;
      const f = ctx.createRadialGradient(x, y, 0, x, y, rr); f.addColorStop(0, 'rgba(20,76,86,.3)'); f.addColorStop(1, 'rgba(20,76,86,0)');
      ctx.fillStyle = f; ctx.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
    }
    for (let d = 0; d <= 3; d++) {
      const [tc, tx] = canvas(W, H, dpr);
      for (const t of towers) if (t.depth === d) drawTower(tx, L, t, gy);
      ctx.save(); if (d < 2) ctx.filter = `blur(${[1.1, .45][d] * dpr}px)`; ctx.drawImage(tc, 0, 0, W, H); ctx.restore();
      if (d < 3) {                                                    // fog between the layers; it dims their light too
        const f = ctx.createLinearGradient(0, 0, 0, gy);
        f.addColorStop(0, 'rgba(9,40,48,0)'); f.addColorStop(.5, `rgba(10,46,54,${[.14, .1, .06][d]})`); f.addColorStop(1, `rgba(14,60,68,${[.5, .4, .26][d]})`);
        ctx.fillStyle = f; ctx.fillRect(0, 0, W, gy);
        L.save(); L.globalCompositeOperation = 'destination-out'; L.globalAlpha = 1; L.fillStyle = `rgba(0,0,0,${[.36, .24, .1][d]})`; L.fillRect(0, 0, W, gy); L.restore();
      }
    }
    // the street itself: a low line of shop light where the towers meet the ground
    for (let x = 0; x < W; x += 3 + R() * 10) {
      if (R() < .4) continue;
      const w = 2 + R() * 11, h = 1 + R() * 4;
      L.globalAlpha = .3 + R() * .55; L.fillStyle = R() < .1 ? '#ffd9a6' : WIN[(R() * WIN.length) | 0];
      L.fillRect(x, gy - 2 - R() * 10 - h, w, h);
    }
    L.globalAlpha = 1;
    if (draw) draw(ctx, L);                                           // things that stand on the roofs
    // sign light hanging in the wet air
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    for (const s of glows) {
      ctx.save(); ctx.translate(s.x, s.y); ctx.scale(s.sx || 1, s.sy || 1);
      const f = ctx.createRadialGradient(0, 0, 0, 0, 0, s.r); f.addColorStop(0, rgba(s.c, s.a)); f.addColorStop(.5, rgba(s.c, s.a * .32)); f.addColorStop(1, rgba(s.c, 0));
      ctx.fillStyle = f; ctx.beginPath(); ctx.arc(0, 0, s.r, 0, 7); ctx.fill(); ctx.restore();
    }
    g = ctx.createLinearGradient(0, gy - 80, 0, gy); g.addColorStop(0, 'rgba(60,170,180,0)'); g.addColorStop(1, 'rgba(70,190,198,.17)');
    ctx.fillStyle = g; ctx.fillRect(0, gy - 80, W, 80);
    ctx.restore();
    // the windows, and their bloom
    ctx.drawImage(lv, 0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = `blur(${2.6 * dpr}px)`; ctx.globalAlpha = .7; ctx.drawImage(lv, 0, 0, W, H); ctx.restore();

    // the wet ground: everything above it again, squeezed, smeared and broken by ripples
    const gh = H - gy;
    const snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; snap.getContext('2d').drawImage(cv, 0, 0);
    g = ctx.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#061b21'); g.addColorStop(.2, '#020d11'); g.addColorStop(1, '#010507');
    ctx.fillStyle = g; ctx.fillRect(0, gy, W, gh);
    ctx.save(); ctx.beginPath(); ctx.rect(0, gy, W, gh); ctx.clip();
    const reach = 300;
    for (const [dy, a, bl] of [[0, .7, 1.4], [5, .34, 3], [11, .24, 5], [20, .16, 8]]) {
      ctx.save(); ctx.globalAlpha = a; ctx.filter = `blur(${bl * dpr}px)`; ctx.globalCompositeOperation = dy ? 'lighter' : 'source-over';
      ctx.translate(0, gy + gh + dy); ctx.scale(1, -1);
      ctx.drawImage(snap, 0, (gy - reach) * dpr, W * dpr, reach * dpr, 0, 0, W, gh);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'screen';
    for (const m of mirrors) {                                        // a lit thing standing on the ground, upside down under itself
      for (const [dy, a, bl] of [[0, 1, m.blur || 2.5], [8, .5, 7]]) {
        ctx.save(); ctx.globalAlpha = (m.a || .8) * a; ctx.filter = `blur(${bl * dpr}px)`;
        ctx.translate(0, m.base + m.len + dy); ctx.scale(1, -1);
        ctx.drawImage(m.bmp, 0, 0, m.bmp.width, m.bmp.height, m.x, 0, m.w, m.len);
        ctx.restore();
      }
    }
    for (const s of smears) {                                         // a light higher up: a streak straight down
      ctx.save(); ctx.filter = `blur(${(s.blur || 5) * dpr}px)`;
      const f = ctx.createLinearGradient(0, gy, 0, gy + (s.len || gh)); f.addColorStop(0, rgba(s.c, s.a)); f.addColorStop(.5, rgba(s.c, s.a * .5)); f.addColorStop(1, rgba(s.c, s.a * .08));
      ctx.fillStyle = f; ctx.fillRect(s.x, gy - 2, s.w, (s.len || gh) + 2); ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 150; i++) {                                   // ripples: short dark breaks, closer together far away
      const u = Math.pow(R(), 1.7), y = gy + 2 + u * (gh - 3), w = (14 + R() * 90) * (.5 + 1.4 * u), x = R() * (W + w) - w;
      ctx.fillStyle = `rgba(1,5,7,${.18 + R() * .42})`; ctx.fillRect(x, Math.round(y), w, 1 + (u > .5 && R() < .4 ? 1 : 0));
    }
    for (let i = 0; i < 110; i++) {                                   // and glints
      const u = Math.pow(R(), 1.4), y = gy + 2 + u * (gh - 3), x = R() * W, w = (4 + R() * 22) * (.6 + u);
      ctx.fillStyle = `rgba(200,246,248,${.03 + R() * .1})`; ctx.fillRect(x, Math.round(y), w, 1);
    }
    g = ctx.createLinearGradient(0, gy, 0, H); g.addColorStop(0, 'rgba(1,5,7,0)'); g.addColorStop(1, 'rgba(1,5,7,.42)');
    ctx.fillStyle = g; ctx.fillRect(0, gy, W, gh);
    ctx.fillStyle = 'rgba(150,236,236,.16)'; ctx.fillRect(0, gy, W, 1);     // the kerb line
    ctx.restore();

    // a little grain, so the dark gradients do not band
    const nc = document.createElement('canvas'); nc.width = nc.height = 128;
    const nx = nc.getContext('2d'), ni = nx.createImageData(128, 128);
    for (let i = 0; i < ni.data.length; i += 4) { const v = R() * 255; ni.data[i] = ni.data[i + 1] = ni.data[i + 2] = v; ni.data[i + 3] = 10; }
    nx.putImageData(ni, 0, 0);
    ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = ctx.createPattern(nc, 'repeat'); ctx.fillRect(0, 0, W, H); ctx.restore();
    cv.className = 'kb-city';
    return cv;
  }
  /* a roof deck with a projector on it: parapet, rail, plant, and a low housing with a lit slot */
  function roofDeck(ctx, L, x, w, y, px) {
    ctx.fillStyle = '#010608'; ctx.fillRect(x - 3, y, w + 6, 6); L.clearRect(x - 3, y - 14, w + 6, 20);
    ctx.fillStyle = 'rgba(190,244,246,.3)'; ctx.fillRect(x - 3, y, w + 6, 1);
    ctx.fillStyle = 'rgba(150,222,228,.2)'; ctx.fillRect(x + 2, y - 7, w - 4, 1);                       // the rail
    for (let rx = x + 2; rx <= x + w - 2; rx += 13) ctx.fillRect(Math.round(rx), y - 7, 1, 7);
    ctx.fillStyle = '#020a0d'; ctx.fillRect(x + 10, y - 22, 30, 22); ctx.fillRect(x + w - 44, y - 15, 26, 15); ctx.fillRect(x + w - 36, y - 30, 2, 15);
    ctx.fillStyle = 'rgba(190,244,246,.16)'; ctx.fillRect(x + 10, y - 22, 30, 1); ctx.fillRect(x + w - 44, y - 15, 26, 1);
    L.globalAlpha = .9; L.fillStyle = '#ffd9a6'; L.fillRect(x + 16, y - 12, 3, 4); L.globalAlpha = 1;
    // the projector
    ctx.fillStyle = '#010608'; ctx.beginPath(); ctx.moveTo(px - 32, y); ctx.lineTo(px - 23, y - 9); ctx.lineTo(px + 23, y - 9); ctx.lineTo(px + 32, y); ctx.closePath(); ctx.fill();
    L.fillStyle = '#f4fbff'; L.fillRect(px - 15, y - 10, 30, 1.5);
    L.fillStyle = '#7fe9e4'; L.globalAlpha = .8; L.fillRect(px - 27, y - 3, 3, 1); L.fillRect(px + 24, y - 3, 3, 1); L.globalAlpha = 1;
  }
  /* rain: thin slanted strokes of light, a still of what would fall */
  function rainLayer(W, H, dpr, seed, zones) {
    const [cv, ctx] = canvas(W, H, dpr), R = mul(seed);
    ctx.lineCap = 'round';
    for (const [x0, x1, n] of zones) for (let i = 0; i < n; i++) {
      const x = lerp(x0, x1, R()), y = R() * H, len = 10 + R() * 34, near = R();
      ctx.strokeStyle = `rgba(206,244,248,${.04 + near * near * .16})`; ctx.lineWidth = .6 + near * .7;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * .1, y + len); ctx.stroke();
    }
    cv.className = 'kb-rain';
    return cv;
  }

  /* ── a ring seen in perspective, carrying a count: one tick each, the reached ones lit ── */
  function ring(back, front, { id, cx, cy, rx, ry, rot = 0, n = 0, on = () => false, label, at = 90, tick = 4, tickOn = 9, cls = '' }) {
    const ph = rot * Math.PI / 180, cp = Math.cos(ph), sp = Math.sin(ph), rad = a => a * Math.PI / 180;
    const P = a => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [cx + rx * c * cp - ry * s * sp, cy + rx * c * sp + ry * s * cp]; };
    const isFront = a => Math.sin(rad(a)) > 0;
    const poly = (a0, a1) => { let d = ''; const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 3)); for (let i = 0; i <= steps; i++) { const [x, y] = P(lerp(a0, a1, i / steps)); d += (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2); } return d; };
    const chars = label ? label.replace(/<[^>]+>/g, '').length : 0;
    const gap = label ? ((chars * 8.1) / 2 + 9) / rx * 180 / Math.PI : 0;           // degrees left open either side of the label's middle
    front.append(sv('path', { class: 'rl ' + cls, d: poly(at - gap, 0) }), sv('path', { class: 'rl ' + cls, d: poly(180, at + gap) }));
    back.append(sv('path', { class: 'rl ' + cls, d: poly(180, 360) }));
    // ticks run from the label's right end, round the back, to its left end
    const span = 360 - 2 * gap - 4, step = span / Math.max(1, n - 1);
    let fd = '', bd = '';
    for (let i = 0; i < n; i++) {
      const a = at - gap - 2 - i * step, [x, y] = P(a), lit = on(i), fr = isFront(((a % 360) + 360) % 360), h = lit ? tickOn : tick;
      if (lit) {
        const host = fr ? front : back;
        host.append(sv('path', { class: 'tk on', d: `M${x.toFixed(2)} ${y.toFixed(2)}v${-h}` }), sv('circle', { class: 'lamp', cx: x.toFixed(2), cy: (y - h - 1.5).toFixed(2), r: 1.7 }));
      } else if (fr) fd += `M${x.toFixed(2)} ${y.toFixed(2)}v${-h}`; else bd += `M${x.toFixed(2)} ${y.toFixed(2)}v${-h}`;
    }
    if (fd) front.append(sv('path', { class: 'tk', d: fd }));
    if (bd) back.append(sv('path', { class: 'tk', d: bd }));
    if (label) {
      const defs = front.querySelector('defs') || front.insertBefore(sv('defs'), front.firstChild);
      defs.append(sv('path', { id, d: poly(at + gap + 14, at - gap - 14) }));
      const t = sv('text'), tp = sv('textPath', { href: '#' + id, startOffset: '50%', 'text-anchor': 'middle' });
      tp.innerHTML = label; t.append(tp); front.append(t);
    }
  }
  const ringLayer = (W, H, cls) => sv('svg', { class: 'kb-rings ' + cls, width: W, height: H, viewBox: `0 0 ${W} ${H}` });

  /* ── DOM signs ──────────────────────────────────────────────────────────── */
  function sign(host, { x, y, text, html, size = 16, cls = 'v neon', c, g, right }) {
    const s = el('p', 'kb-sign ' + cls); if (html) s.innerHTML = html; else s.textContent = text; s.lang = 'ja'; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = `${right != null ? 'right:' + right : 'left:' + x}px;top:${y}px;font-size:${size}px;${c ? '--c:' + c + ';' : ''}${g ? '--g:' + g + ';' : ''}`;
    host.append(s); return s;
  }
  const place = (node, x, y) => { node.style.left = Math.round(x) + 'px'; node.style.top = Math.round(y) + 'px'; return node; };
  const paneW = W => Math.min(972, W - 468);

  /* ══ WORKSPACE 2 ══════════════════════════════════════════════════════════ */
  function street2(facts, o, mark) {
    const W = o.vw, H = o.vh, dpr = window.devicePixelRatio || 1;
    const gy = H - 84, paneR = 14 + paneW(W);
    const wallL = paneR + 58, wallR = W - 50;                         // the two towers the hologram stands between
    const hx = Math.round((wallL + wallR) / 2), roofY = 510;          // the projector's lens
    const R = mul(2026);

    const holo = buildHolo(mark, { h: 404, dpr, seed: 11 });
    const col = buildColumn({ w: 70, h: 300, dpr, seed: 5 });
    const colX = hx + 128, colBase = gy + 17;                         // the column stands on the wet ground, nearer than the towers
    const deckX = hx - 108, deckW = 216, deckY = roofY + 10;

    const towers = [
      ...skyline(R, -30, paneR, gy, 0, { w: [38, 84], rise: [300, 760], gap: [-4, 18] }),
      ...skyline(R, -30, paneR, gy, 1, { w: [56, 120], rise: [240, 640], gap: [0, 60] }),
      ...skyline(R, -40, paneR - 60, gy, 2, { w: [90, 170], rise: [260, 660], gap: [30, 150] }),
      // the street, far to near
      { x: hx - 176, w: 92, top: 92, depth: 0, seed: 21, setbacks: [[12, 20, 50]] },
      { x: hx + 64, w: 104, top: 58, depth: 0, seed: 22, setbacks: [[20, 12, 70], [8, 22, 40]] },
      { x: hx - 52, w: 76, top: 176, depth: 0, seed: 23 },
      { x: hx + 150, w: 70, top: 130, depth: 0, seed: 24 },
      { x: hx - 124, w: 80, top: 268, depth: 1, seed: 25, setbacks: [[10, 16, 30]] },
      { x: hx + 20, w: 70, top: 322, depth: 1, seed: 26 },
      { x: paneR + 30, w: 108, top: 210, depth: 2, seed: 3, setbacks: [[14, 22, 46]], rim: [1, .1], mast: true, beacon: true, mastAt: .3 },
      { x: hx + 58, w: 124, top: 146, depth: 2, seed: 9, setbacks: [[30, 18, 60], [10, 30, 30]], rim: [-1, .14], side: [1, 44, .45] },
      { x: -44, w: 54, top: -30, depth: 3, seed: 4, bare: true, ledge: 120 },
      { x: paneR - 76, w: 134, top: -30, depth: 3, seed: 5, bare: true, rim: [1, .15], lit: .08, ledge: 132 },
      { x: wallR, w: 90, top: 92, depth: 3, seed: 6, rim: [-1, .15], mast: true, beacon: true, mastAt: .3, mastH: 22, lit: .09, ledge: 150 },
      { x: deckX, w: deckW, top: deckY, depth: 3, seed: 8, bare: true, lit: .13, style: 'dot', rim: [1, .05, 200] },
    ];
    const glows = [
      { x: hx, y: roofY - 210, r: 320, c: CYAN, a: .13, sx: .8 },
      { x: hx, y: roofY - 6, r: 200, c: WHITE, a: .24, sy: .45 },
      { x: colX, y: colBase - 150, r: 170, c: PINK, a: .15, sx: .8 },
      { x: colX, y: colBase - 60, r: 120, c: VIOLET, a: .12 },
      { x: paneR + 20, y: 170, r: 150, c: WHITE, a: .1 },
    ];
    const smears = [
      { x: hx - 100, w: 200, c: CYAN, a: .22, blur: 10 },
      { x: hx - 22, w: 44, c: WHITE, a: .36, blur: 5 },
      { x: paneR + 14, w: 30, c: WHITE, a: .22, blur: 4 },
      { x: hx - 96, w: 44, c: WHITE, a: .2, blur: 4 },
      { x: wallR + 14, w: 16, c: ICE, a: .18, blur: 4 },
    ];
    const mirrors = [{ bmp: col.screen, x: colX - col.w / 2 - 4, w: col.w + 8, base: colBase, len: H - colBase + 40, a: .95, blur: 2.5 }];
    const city = paintCity({ W, H, dpr, gy, towers, glows, smears, mirrors, seed: 7, draw: (ctx, L) => roofDeck(ctx, L, deckX, deckW, deckY, hx) });

    const st = el('div'); st.id = 'kb-street'; st.dataset.ws = '2';
    const back = ringLayer(W, H, 'back'), front = ringLayer(W, H, 'front');
    holo.cv.className = 'kb-holo'; place(holo.cv, hx - holo.bx, roofY - holo.by);
    col.cv.className = 'kb-col'; place(col.cv, colX - col.cw / 2, colBase - col.pad - col.h);
    st.append(city, back, holo.cv, front, col.cv, rainLayer(W, H, dpr, 31, [[paneR - 10, W, 150], [0, paneR, 130]]));

    const p = facts.progress, u = facts.unit;
    ring(back, front, { id: 'kb-r0', cx: hx, cy: roofY - 196, rx: 178, ry: 40, rot: -13, cls: 'orbit' });
    ring(back, front, { id: 'kb-r1', cx: hx, cy: roofY - 2, rx: 176, ry: 38, n: p.totalCps, on: i => i < p.cps, label: `<tspan class="n">${p.cps}</tspan> / ${p.totalCps} CHECKPOINTS` });
    ring(back, front, { id: 'kb-r2', cx: hx, cy: roofY - 2, rx: 108, ry: 23, n: u.cps, on: i => i < u.reached, label: `UNIT ${u.roman} · <tspan class="n">${u.reached}</tspan> / ${u.cps}`, tick: 5, tickOn: 10 });

    sign(st, { x: paneR + 14, y: 100, text: '未明', size: 31, cls: 'v neon mincho' });
    sign(st, { x: paneR + 20, y: 236, text: '月光夜学', size: 12, cls: 'v frame small', c: '#7fe9e4' });
    sign(st, { right: 16, y: 172, text: '眠らない街', size: 14, cls: 'v neon mincho', c: '#cfe6ff', g: 'rgba(166,212,255,.7)' });
    sign(st, { x: deckX + 16, y: deckY + 34, html: `<small>第二章</small><b>${esc(u.jp)}</b>`, cls: 'chapter' });
    sign(st, { x: paneR + 82, y: 612, text: 'ルアウ', size: 12, cls: 'v neon small', c: '#ff9bdc', g: 'rgba(255,95,200,.8)' });
    sign(st, { right: 19, y: 470, text: '夢', size: 15, cls: 'v neon mincho', c: '#fff0a0', g: 'rgba(255,230,107,.75)' });

    if (facts.next) {
      const n = facts.next, pl = el('div', 'kb-plate');
      pl.innerHTML = `<span class="jp" lang="ja" aria-hidden="true">次</span><span class="k">Next <i>·</i> ${esc(n.n)} <i>·</i> ${n.mins} min</span><b>${esc(n.title)}</b>`;
      pl.style.cssText = `right:${W - (colX - col.w / 2 - 16)}px;top:${colBase - 64}px;`;
      st.append(pl);
    }
    return st;
  }

  /* ══ WORKSPACE 3 ══════════════════════════════════════════════════════════ */
  function street3(facts, o, mark) {
    const W = o.vw, H = o.vh, dpr = window.devicePixelRatio || 1;
    const gy = H - 84;
    const manR = 14 + 680, ttyL = W - 14 - 440, ttyTop = 32 + 300;
    const hx = ttyL + 220, roofY = ttyTop - 14;
    const R = mul(4051);
    const holo = buildHolo(mark, { h: 228, dpr, seed: 23 });
    const ix = manR + 30, iw = ttyL - manR - 60;                      // the tower that carries the index
    const towers = [
      ...skyline(R, -30, W + 30, gy, 0, { w: [38, 84], rise: [300, 760], gap: [-4, 18] }),
      ...skyline(R, -30, W + 30, gy, 1, { w: [56, 120], rise: [240, 600], gap: [0, 60], skip: [[hx - 90, hx + 90]] }),
      ...skyline(R, -40, manR - 60, gy, 2, { w: [90, 170], rise: [260, 660], gap: [30, 150] }),
      { x: ttyL - 6, w: 92, top: 132, depth: 2, seed: 3, setbacks: [[10, 24, 40]], rim: [1, .12] },
      { x: W - 96, w: 120, top: 104, depth: 2, seed: 9, setbacks: [[26, 10, 44]], rim: [-1, .12], mast: true, beacon: true },
      { x: -44, w: 54, top: -30, depth: 3, seed: 4, bare: true },
      { x: ix, w: iw, top: 112, depth: 3, seed: 12, lit: .1, setbacks: [[18, 26, 34]], mast: true, beacon: true, mastAt: .7, mastH: 26, rim: [1, .1] },
    ];
    const glows = [
      { x: hx, y: roofY - 130, r: 230, c: CYAN, a: .14 },
      { x: hx, y: roofY - 4, r: 150, c: WHITE, a: .22, sy: .45 },
      { x: ix + iw / 2, y: 230, r: 190, c: WHITE, a: .1 },
    ];
    const smears = [{ x: ix + 14, w: iw - 28, c: WHITE, a: .16, blur: 8 }, { x: ix + iw / 2 - 30, w: 60, c: CYAN, a: .2, blur: 5 }];
    const city = paintCity({ W, H, dpr, gy, towers, glows, smears, seed: 9, draw: (ctx, L) => roofDeck(ctx, L, hx - 90, 180, roofY + 10, hx) });
    const st = el('div'); st.id = 'kb-street'; st.dataset.ws = '3';
    const back = ringLayer(W, H, 'back'), front = ringLayer(W, H, 'front');
    holo.cv.className = 'kb-holo'; place(holo.cv, hx - holo.bx, roofY - holo.by);
    st.append(city, back, holo.cv, front, rainLayer(W, H, dpr, 33, [[manR, W, 260]]));
    const p = facts.progress, sh = facts.sheets;
    ring(back, front, { id: 'kb-r1', cx: hx, cy: roofY - 10, rx: 168, ry: 21, n: p.totalCps, on: i => i < p.cps, label: `<tspan class="n">${p.cps}</tspan> / ${p.totalCps} CHECKPOINTS` });

    // the man pages down the tower face
    const ul = el('ol', 'kb-index');
    ul.innerHTML = sh.map(s => `<li class="${s.here ? 'on' : ''}"><span class="n">${pad2(s.n)}</span><span class="t">${esc(s.title)}</span><span class="jp" lang="ja">${esc(s.jp)}</span></li>`).join('');
    ul.style.cssText = `left:${ix + 14}px;top:212px;width:${iw - 28}px;`;
    st.append(ul);
    sign(st, { x: ix + 14, y: 168, text: '説明書', size: 17, cls: 'box', c: '#04090b' });
    sign(st, { x: ix + iw / 2 - 16, y: 640, text: '索引', size: 32, cls: 'v neon mincho' });
    sign(st, { x: ttyL + 10, y: 176, text: '端末', size: 15, cls: 'v frame small', c: '#7fe9e4' });
    sign(st, { right: 16, y: 150, text: '眠らない街', size: 14, cls: 'v neon mincho', c: '#cfe6ff', g: 'rgba(166,212,255,.7)' });
    return st;
  }

  /* ── the page's own parts that need a hand ─────────────────────────────── */
  function billboard(facts) {
    const qh = document.querySelector('#study .quest-head');
    if (!qh) return;
    const h1 = qh.querySelector('h1'), meta = qh.querySelector('.qh-meta'), u = facts.unit, l = facts.lesson, c = facts.cpsHere;
    if (h1) h1.dataset.echo = h1.textContent.trim();
    if (meta) meta.innerHTML = `<span>Unit ${u.roman}</span><span class="jp" lang="ja">${esc(u.jp)}</span><span>${esc(u.label)}</span><i>·</i><span>${l.mins} minutes</span><i>·</i><span>${c.all} checkpoints</span>`;
  }

  window.__proto = async (facts, o) => {
    const wall = document.getElementById('wall');
    const old = document.getElementById('kb-street'); if (old) old.remove();
    const mark = await loadImg(MARK);
    wall.append(o.ws === 3 ? street3(facts, o, mark) : street2(facts, o, mark));
    if (o.ws === 2) billboard(facts);
  };

  /* after the fonts are in: fit the title to the billboard, and tell the glass where the billboard is */
  window.__protoAfter = async (facts, o) => {
    if (o.ws !== 2) return;
    const qh = document.querySelector('#study .quest-head'), h1 = qh && qh.querySelector('h1'), body = document.querySelector('#study .rd-body');
    if (!h1 || !body) return;
    const room = qh.clientWidth - 76;
    let size = 44; h1.style.setProperty('--kb-h1', size + 'px');
    while (size > 24 && h1.scrollWidth > room) { size -= 1; h1.style.setProperty('--kb-h1', size + 'px'); }
    const a = qh.getBoundingClientRect(), b = body.getBoundingClientRect();
    body.style.setProperty('--kb-bx', Math.round(a.left + a.width / 2 - b.left) + 'px');
    body.style.setProperty('--kb-by', Math.round(a.top + a.height / 2 - b.top) + 'px');
  };
})();
