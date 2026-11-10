/* kanban (看板, "signboard"): the sign district. A v12 style frame for workspaces 2 and 3.
   Night, street level, between towers. This file paints the street behind the glass (towers, window
   light, fog, wet ground) and builds the signs that stand in it: a scanline hologram of the 未 mark,
   the rings round it (one tick for each checkpoint), one iridescent LED column that is the way to the
   next lesson, vertical neon on the tower faces and, on workspace 3, the man pages as sign plates.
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
    const mw = Math.round(h * img.naturalWidth / img.naturalHeight), mh = h;
    const padX = 64, padT = 46, drop = 20, padB = 64;
    const cw = mw + padX * 2, ch = padT + mh + drop + padB;
    const bx = cw / 2, by = padT + mh + drop;                       // the projector's lens, in this canvas
    const MW = Math.round(mw * dpr), MH = Math.round(mh * dpr);
    const mc = document.createElement('canvas'); mc.width = MW; mc.height = MH;
    const mx = mc.getContext('2d'); mx.imageSmoothingQuality = 'high'; mx.drawImage(img, 0, 0, MW, MH);
    const A = mx.getImageData(0, 0, MW, MH).data;
    const CW = Math.round(cw * dpr), CH = Math.round(ch * dpr);
    const out = new ImageData(CW, CH), D = out.data;
    const R = mul(seed);
    const slices = [[.135, 7, 15, 1.12], [.305, 4, -10, 1], [.47, 11, 24, 1.15], [.615, 5, -17, 1], [.8, 9, 9, 1.1]].map(s => [s[0] * mh, s[1] * h / 404, s[2] * h / 404, s[3]]);
    const drops = [.22, .56, .71].map(f => Math.round(f * mh));
    const sliceAt = y => { for (const s of slices) if (y >= s[0] && y < s[0] + s[1]) return s; return null; };
    const ncol = Math.ceil(cw / pitch);
    for (let ci = 0; ci < ncol; ci++) {
      const xc = (ci + .5) * pitch;
      const hot = R() < .1, dead = R() < .07;
      const gain = dead ? .26 : hot ? 1.18 : .64 + .36 * R();
      const tail0 = (.14 + .28 * R()) * (hot ? 1.7 : 1), lam = (hot ? 1.9 : 1) * (9 + 24 * R()), tint = R();
      const x0 = Math.round(ci * pitch * dpr), x1 = Math.min(CW, Math.round((ci + 1) * pitch * dpr));
      let carry = 0;
      for (let yd = 0; yd < CH; yd++) {
        const y = yd / dpr, my = y - padT;
        const s = sliceAt(my);
        const sx = xc - padX - (s ? s[2] : 0);
        let a = 0;
        if (sx >= 0 && sx < mw && my >= 0 && my < mh) a = A[(Math.min(MH - 1, Math.round(my * dpr)) * MW + Math.min(MW - 1, Math.round(sx * dpr))) * 4 + 3] / 255;
        // the light runs on down the line under every stroke, further toward the foot
        const lamY = lam * (1 + 2.6 * sstep(.5, 1.02, my / mh));
        const ink = a > .35;
        carry = ink ? tail0 : carry * Math.exp(-1 / (lamY * dpr));
        const tail = ink ? 0 : carry * (1 - sstep(by - 16, by + 2, y));
        // the cone from the lens
        let beam = 0;
        if (y < by + 1) {
          const half = lerp(8, mw / 2 + 24, clamp((by - y) / (by - padT + 34)));
          const dn = Math.abs(xc - bx) / half;
          if (dn < 1) beam = (.04 + .2 * Math.exp(-(by - y) / 40)) * (1 - dn * dn) * sstep(0, 90, y);
        }
        let v = a * (s ? s[3] : 1), kind = 0;                        // 0 ink, 1 tail, 2 beam
        if (tail > v) { v = tail; kind = 1; }
        if (beam > v) { v = beam; kind = 2; }
        if (v < .004) continue;
        v *= gain;
        if (drops.includes(Math.round(my))) v *= .22;
        if ((yd / Math.max(1, Math.round(dpr))) % 2 < 1) v *= .9;
        const t = clamp(.04 + .96 * sstep(.08, 1, my / mh));
        const c = kind === 0 ? mixc(WHITE, CYAN, t * (.5 + .34 * tint) * (s ? .3 : 1)) : kind === 1 ? mixc(CYAN, ICE, tint * .7) : mixc(CYAN, WHITE, .25);
        for (let xd = x0; xd < x1; xd++) {
          const u = ((xd + .5) / dpr - ci * pitch) / pitch;
          const prof = u < .5 ? 1 : u < .72 ? .4 : .05;
          const o = (yd * CW + xd) * 4;
          D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = clamp(v * prof * (kind === 0 ? .96 : 1)) * 255;
        }
      }
    }
    const lc = document.createElement('canvas'); lc.width = CW; lc.height = CH; lc.getContext('2d').putImageData(out, 0, 0);
    // the mark tinted, for the glow it throws
    const tc = document.createElement('canvas'); tc.width = MW; tc.height = MH;
    const tx = tc.getContext('2d'); tx.drawImage(mc, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = rgba(CYAN); tx.fillRect(0, 0, MW, MH);

    const [cv, ctx] = canvas(cw, ch, dpr);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.filter = `blur(${28 * dpr}px)`; ctx.globalAlpha = .5; ctx.drawImage(tc, padX, padT, mw, mh);
    ctx.filter = `blur(${8 * dpr}px)`; ctx.globalAlpha = .36; ctx.drawImage(tc, padX, padT, mw, mh);
    ctx.restore();
    ctx.drawImage(lc, 0, 0, cw, ch);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = `blur(${1.4 * dpr}px)`; ctx.globalAlpha = .4; ctx.drawImage(lc, 0, 0, cw, ch); ctx.restore();
    // the lens: a flat flare where the beam leaves the projector
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.translate(bx, by); ctx.scale(1, .2);
    let g = ctx.createRadialGradient(0, 0, 0, 0, 0, 92); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.18, 'rgba(190,246,246,.6)'); g.addColorStop(1, 'rgba(127,233,228,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 92, 0, 7); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    g = ctx.createRadialGradient(bx, by, 0, bx, by, 26); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.3, 'rgba(170,244,244,.4)'); g.addColorStop(1, 'rgba(127,233,228,0)');
    ctx.fillStyle = g; ctx.fillRect(bx - 26, by - 26, 52, 52);
    ctx.restore();
    return { cv, cw, ch, bx, by, mw, mh, padX, padT, tinted: tc };
  }

  /* ── the LED column: a slow iridescent swirl on a round screen ───────────── */
  function buildColumn({ w = 68, h = 286, dpr = 1, seed = 5 } = {}) {
    const pad = 30, capH = 13, baseH = 11, sh = h - capH - baseH;
    const cw = w + pad * 2, ch = h + pad * 2;
    const SW = Math.round(w * dpr), SH = Math.round(sh * dpr);
    const sc = document.createElement('canvas'); sc.width = SW; sc.height = SH;
    const sx = sc.getContext('2d'), im = sx.createImageData(SW, SH), D = im.data;
    const stops = [[0, PINK], [.18, VIOLET], [.38, SKY], [.5, hex('#eaf6ff')], [.6, YELLOW], [.76, PINK], [.9, VIOLET], [1, PINK]];
    const pal = t => { t -= Math.floor(t); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const a = stops[i - 1], b = stops[i]; return mixc(a[1], b[1], (t - a[0]) / (b[0] - a[0])); } return PINK; };
    const k = 1.9 / w;
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
      const px = x / dpr * k, py = y / dpr * k * .8;
      const n1 = fbm(px, py, seed), n2 = fbm(px + 5.2, py + 1.3, seed);
      const qx = px + 1.8 * (n1 - .5), qy = py + 1.8 * (n2 - .5);
      const n3 = fbm(qx * 1.2 + 1.7, qy * 1.2 + 9.2, seed), n4 = fbm(qx * 1.2 + 8.3, qy * 1.2 + 2.8, seed);
      const t = fbm(px + 2.8 * (n3 - .5), py + 2.8 * (n4 - .5), seed + 1);
      let c = pal(t * 2.7 + .4 * n1 + .08);
      const vein = Math.abs(((t * 12) % 1) - .5); if (vein < .045) c = mixc(c, [255, 255, 255], (.045 - vein) / .045 * .55);
      const u = (x + .5) / SW, edge = 1 - .62 * Math.pow(Math.abs(2 * u - 1), 2.4), sheen = .16 * Math.exp(-Math.pow((u - .3) / .09, 2));
      const o = (y * SW + x) * 4;
      D[o] = clamp(c[0] * edge + 255 * sheen, 0, 255); D[o + 1] = clamp(c[1] * edge + 255 * sheen, 0, 255); D[o + 2] = clamp(c[2] * edge + 255 * sheen, 0, 255); D[o + 3] = 255;
    }
    sx.putImageData(im, 0, 0);
    const [cv, ctx] = canvas(cw, ch, dpr);
    const x0 = pad, y0 = pad + capH;
    ctx.save(); ctx.filter = `blur(${15 * dpr}px)`; ctx.globalAlpha = .5; ctx.drawImage(sc, x0 - 3, y0, w + 6, sh); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0 - 5, w, sh + 10, 9); ctx.clip();
    ctx.drawImage(sc, x0, y0 - 5, w, sh + 10);
    ctx.fillStyle = 'rgba(2,6,10,.1)'; for (let y = y0 - 5; y < y0 + sh + 5; y += 2) ctx.fillRect(x0, y, w, 1);   // the rows of the LED face
    ctx.restore();
    // the cap and the plinth: dark, each with a rim of light
    ctx.fillStyle = '#02080a'; ctx.beginPath(); ctx.roundRect(x0 - 5, pad, w + 10, capH, [8, 8, 2, 2]); ctx.fill();
    ctx.fillStyle = 'rgba(214,250,252,.3)'; ctx.fillRect(x0 - 3, pad + capH - 1, w + 6, 1);
    ctx.fillStyle = 'rgba(214,250,252,.14)'; ctx.fillRect(x0 - 2, pad + 1, w + 4, 1);
    ctx.fillStyle = '#02080a'; ctx.beginPath(); ctx.roundRect(x0 - 6, y0 + sh, w + 12, baseH, [2, 2, 3, 3]); ctx.fill();
    ctx.fillStyle = 'rgba(214,250,252,.22)'; ctx.fillRect(x0 - 4, y0 + sh, w + 8, 1);
    return { cv, cw, ch, pad, w, h, screen: sc };
  }

  /* ── towers ─────────────────────────────────────────────────────────────── */
  const BODY = [[9, 36, 43], [6, 26, 32], [4, 18, 23], [2, 10, 13]];     // far to near
  const FOG = [14, 58, 66];
  const WIN = ['#d6f8f5', '#f4fbff', '#7fe9e4', '#a6d4ff', '#bdeef0', '#d6f8f5'];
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
    const wa = [.4, .6, .85, 1][d], lit = t.lit != null ? t.lit : [.14, .13, .13, .1][d];
    const ns = r() * 100, style = t.style || (r() < .28 ? 'dash' : 'dot');
    // the blocks, bottom up: the shaft, then narrower blocks set back above it ([inset left, inset right, height])
    const sbs = t.setbacks || [], sbH = sbs.reduce((n, s) => n + s[2], 0);
    const blocks = [[t.x, t.w, t.top + sbH, bot]];
    { let bx = t.x, bw = t.w, yy = t.top + sbH; for (const [l, rr, h] of sbs) { bx += l; bw -= l + rr; blocks.push([bx, bw, yy - h, yy]); yy -= h; } }
    blocks.forEach(([x, w, top, bottom]) => {
      const g = ctx.createLinearGradient(0, top, 0, Math.max(top + 1, bottom));
      g.addColorStop(0, rgba(body)); g.addColorStop(1, rgba(mixc(body, FOG, d < 3 ? .42 : .1)));
      ctx.fillStyle = g; ctx.fillRect(x, top, w, bottom - top);
      L.clearRect(x, top, w, bottom - top);
      // ribs and dark floors: just enough structure to read as a facade
      if (d >= 1) {
        ctx.fillStyle = `rgba(170,232,238,${[0, .018, .024, .03][d]})`;
        const rib = px * (2 + (r() * 3 | 0));
        for (let rx = x + rib; rx < x + w - 2; rx += rib) ctx.fillRect(Math.round(rx), top, 1, bottom - top);
        ctx.fillStyle = `rgba(0,3,5,${d === 3 ? .5 : .28})`;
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
            L.fillStyle = q3 < (t.warm != null ? t.warm : .045) ? '#ffd9a6' : WIN[(q3 * 97 % 1 * WIN.length) | 0];
            if (style === 'dash') L.fillRect(wx, wy, px - 1.5, Math.max(1, dot * .62)); else L.fillRect(wx, wy, dot, dot * (q2 < .3 ? 1.5 : 1));
          } else if (d >= 2 && q2 < .6) {
            ctx.fillStyle = `rgba(150,222,228,${d === 3 ? .05 : .04})`; ctx.fillRect(wx, wy, dot, dot);
          }
        }
      }
    });
    // a side face, seen at a slant: its roof line falls away from the corner
    if (t.side) {
      const [dir, sw, tone] = t.side, [x, w, top] = blocks[0];
      const sx = dir > 0 ? x + w : x - sw, fall = sw * .2;
      const c = tone > 1 ? mixc(body, [44, 118, 128], tone - 1) : mixc(body, [0, 2, 3], 1 - tone);
      const path = c2 => { c2.beginPath(); if (dir > 0) { c2.moveTo(sx, top); c2.lineTo(sx + sw, top + fall); c2.lineTo(sx + sw, bot); c2.lineTo(sx, bot); } else { c2.moveTo(sx + sw, top); c2.lineTo(sx, top + fall); c2.lineTo(sx, bot); c2.lineTo(sx + sw, bot); } c2.closePath(); };
      path(ctx); ctx.fillStyle = rgba(c); ctx.fill();
      L.save(); L.globalCompositeOperation = 'destination-out'; L.globalAlpha = 1; path(L); L.fillStyle = '#000'; L.fill(); L.restore();
      const spx = Math.max(2.5, px * .55), cols = Math.floor((sw - 3) / spx), rows = Math.floor((bot - top - 8) / py);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const q = r(), q2 = r();
        if (q > lit * .9) continue;
        const u = (i + .5) / cols, wx = dir > 0 ? sx + 2 + i * spx : sx + sw - 2 - (i + 1) * spx, off = fall * (dir > 0 ? (wx - sx) / sw : (sx + sw - wx) / sw);
        L.globalAlpha = wa * (.35 + .5 * q2) * (1 - .4 * u); L.fillStyle = WIN[(q2 * 53 % 1 * WIN.length) | 0];
        L.fillRect(wx, top + 6 + j * py + off, Math.max(1, dot * .6), dot);
      }
    }
    // the roof: a parapet line, plant, a mast
    const [tx, tw, ttop] = blocks[blocks.length - 1];
    ctx.fillStyle = `rgba(170,232,238,${[.05, .07, .1, .13][d]})`; ctx.fillRect(tx, ttop, tw, 1);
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
    // light from the signs catching one edge
    if (t.rim) {
      const [side, a] = t.rim, [x, w, top] = blocks[0], reach = Math.min(w, 46);
      const g = ctx.createLinearGradient(side > 0 ? x + w : x, 0, side > 0 ? x + w - reach : x + reach, 0);
      g.addColorStop(0, `rgba(150,238,236,${a})`); g.addColorStop(1, 'rgba(150,238,236,0)');
      ctx.fillStyle = g; ctx.fillRect(side > 0 ? x + w - reach : x, top, reach, bot - top);
      ctx.fillStyle = `rgba(200,248,250,${Math.min(.5, a * 2.4)})`; ctx.fillRect(side > 0 ? x + w - 1 : x, top, 1, bot - top);
    }
  }
  /* a random run of towers across the frame, for the layers that only have to be there */
  function skyline(R, x0, x1, gy, depth, { w = [50, 100], rise = [200, 520], gap = [-6, 26], skip = [] } = {}) {
    const out = [];
    for (let x = x0; x < x1;) {
      const tw = lerp(w[0], w[1], R()), top = gy - lerp(rise[0], rise[1], Math.pow(R(), 1.3)), mid = x + tw / 2;
      const sb = R() < .45 ? [[tw * (.08 + .2 * R()), tw * (.08 + .2 * R()), 14 + R() * 46]] : [];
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
    g.addColorStop(0, '#01070a'); g.addColorStop(.36, '#03131a'); g.addColorStop(.72, '#07232b'); g.addColorStop(1, '#0b3038');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, gy);
    for (let i = 0; i < 10; i++) {                                    // banks of fog
      const x = R() * W, y = gy - 30 - R() * 320, rr = 170 + R() * 280;
      const f = ctx.createRadialGradient(x, y, 0, x, y, rr); f.addColorStop(0, 'rgba(18,70,80,.3)'); f.addColorStop(1, 'rgba(18,70,80,0)');
      ctx.fillStyle = f; ctx.fillRect(x - rr, y - rr, 2 * rr, 2 * rr);
    }
    for (let d = 0; d <= 3; d++) {
      for (const t of towers) if (t.depth === d) drawTower(ctx, L, t, gy);
      if (d < 3) {                                                    // fog between the layers; it dims their light too
        const f = ctx.createLinearGradient(0, 0, 0, gy);
        f.addColorStop(0, 'rgba(9,40,48,0)'); f.addColorStop(.5, `rgba(10,44,52,${[.16, .1, .06][d]})`); f.addColorStop(1, `rgba(13,56,64,${[.52, .4, .26][d]})`);
        ctx.fillStyle = f; ctx.fillRect(0, 0, W, gy);
        L.save(); L.globalCompositeOperation = 'destination-out'; L.globalAlpha = 1; L.fillStyle = `rgba(0,0,0,${[.4, .26, .12][d]})`; L.fillRect(0, 0, W, gy); L.restore();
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
    g = ctx.createLinearGradient(0, gy - 70, 0, gy); g.addColorStop(0, 'rgba(60,170,180,0)'); g.addColorStop(1, 'rgba(70,190,198,.15)');
    ctx.fillStyle = g; ctx.fillRect(0, gy - 70, W, 70);
    ctx.restore();
    // the windows, and their bloom
    ctx.drawImage(lv, 0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = `blur(${2.6 * dpr}px)`; ctx.globalAlpha = .75; ctx.drawImage(lv, 0, 0, W, H); ctx.restore();

    // the wet ground: everything above it again, squeezed, smeared and broken by ripples
    const gh = H - gy;
    const snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; snap.getContext('2d').drawImage(cv, 0, 0);
    g = ctx.createLinearGradient(0, gy, 0, H); g.addColorStop(0, '#05181e'); g.addColorStop(.22, '#020c10'); g.addColorStop(1, '#010507');
    ctx.fillStyle = g; ctx.fillRect(0, gy, W, gh);
    ctx.save(); ctx.beginPath(); ctx.rect(0, gy, W, gh); ctx.clip();
    const reach = 250;
    for (const [dy, a, bl] of [[0, .6, 1.6], [4, .3, 3], [9, .22, 5], [16, .14, 8]]) {
      ctx.save(); ctx.globalAlpha = a; ctx.filter = `blur(${bl * dpr}px)`; ctx.globalCompositeOperation = dy ? 'lighter' : 'source-over';
      ctx.translate(0, gy + gh + dy); ctx.scale(1, -1);
      ctx.drawImage(snap, 0, (gy - reach) * dpr, W * dpr, reach * dpr, 0, 0, W, gh);
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'screen';
    for (const m of mirrors) {                                        // a lit thing standing on the ground, upside down under itself
      ctx.save(); ctx.globalAlpha = m.a || .8; ctx.filter = `blur(${(m.blur || 3) * dpr}px)`;
      ctx.translate(0, m.base + m.len); ctx.scale(1, -1);
      ctx.drawImage(m.bmp, 0, 0, m.bmp.width, m.bmp.height, m.x, 0, m.w, m.len);
      ctx.restore();
    }
    for (const s of smears) {                                         // a light higher up: a streak straight down
      ctx.save(); ctx.filter = `blur(${(s.blur || 5) * dpr}px)`;
      const f = ctx.createLinearGradient(0, gy, 0, gy + (s.len || gh)); f.addColorStop(0, rgba(s.c, s.a)); f.addColorStop(.5, rgba(s.c, s.a * .45)); f.addColorStop(1, rgba(s.c, 0));
      ctx.fillStyle = f; ctx.fillRect(s.x, gy - 2, s.w, (s.len || gh) + 2); ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 46; i++) {                                    // ripples: dark breaks, then a few glints
      const y = gy + 2 + Math.pow(R(), 1.4) * (gh - 3), x = R() * W, w = 60 + R() * 420;
      ctx.fillStyle = `rgba(1,5,7,${.2 + R() * .4})`; ctx.fillRect(x - w / 2, Math.round(y), w, 1 + (R() < .3 ? 1 : 0));
    }
    for (let i = 0; i < 70; i++) {
      const y = gy + 2 + R() * (gh - 3), x = R() * W, w = 6 + R() * 34;
      ctx.fillStyle = `rgba(190,244,246,${.03 + R() * .09})`; ctx.fillRect(x, Math.round(y), w, 1);
    }
    g = ctx.createLinearGradient(0, gy, 0, H); g.addColorStop(0, 'rgba(1,5,7,0)'); g.addColorStop(1, 'rgba(1,5,7,.5)');
    ctx.fillStyle = g; ctx.fillRect(0, gy, W, gh);
    ctx.fillStyle = 'rgba(150,236,236,.2)'; ctx.fillRect(0, gy, W, 1);     // the kerb line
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
  /* a projector on a roof: a low dark housing with a lit slot */
  function projector(ctx, L, x, y) {
    ctx.fillStyle = '#010608'; ctx.beginPath(); ctx.moveTo(x - 30, y + 9); ctx.lineTo(x - 22, y + 1); ctx.lineTo(x + 22, y + 1); ctx.lineTo(x + 30, y + 9); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 40, y + 9, 80, 3);
    L.clearRect(x - 40, y - 2, 80, 16);
    L.globalAlpha = 1; L.fillStyle = '#f4fbff'; L.fillRect(x - 14, y, 28, 1.5);
    L.fillStyle = '#7fe9e4'; L.globalAlpha = .7; L.fillRect(x - 36, y + 10, 4, 1); L.fillRect(x + 32, y + 10, 4, 1); L.globalAlpha = 1;
  }

  /* ── a ring seen in perspective, carrying a count: one tick each, the reached ones lit ── */
  function ring(back, front, { id, cx, cy, rx, ry, rot = 0, n, on, label, at = 90, tick = 4, tickOn = 9 }) {
    const ph = rot * Math.PI / 180, cp = Math.cos(ph), sp = Math.sin(ph), rad = a => a * Math.PI / 180;
    const P = a => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [cx + rx * c * cp - ry * s * sp, cy + rx * c * sp + ry * s * cp]; };
    const isFront = a => Math.sin(rad(a)) > 0;
    const poly = (a0, a1) => { let d = ''; const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) / 3)); for (let i = 0; i <= steps; i++) { const [x, y] = P(lerp(a0, a1, i / steps)); d += (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2); } return d; };
    const chars = label ? label.replace(/<[^>]+>/g, '').length : 0;
    const gap = label ? ((chars * 7.6) / 2 + 9) / rx * 180 / Math.PI : 0;           // degrees left open either side of the label's middle
    // the line: the front arc broken for the label, the back arc whole
    front.append(sv('path', { class: 'rl', d: poly(at - gap, 0) }), sv('path', { class: 'rl', d: poly(180, at + gap) }));
    back.append(sv('path', { class: 'rl', d: poly(180, 360) }));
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
  function sign(host, { x, y, text, size = 16, cls = 'v neon', c, g, right }) {
    const s = el('p', 'kb-sign ' + cls); s.textContent = text; s.lang = 'ja'; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = `${right != null ? 'right:' + right : 'left:' + x}px;top:${y}px;font-size:${size}px;${c ? '--c:' + c + ';' : ''}${g ? '--g:' + g + ';' : ''}`;
    host.append(s); return s;
  }
  const place = (node, x, y) => { node.style.left = Math.round(x) + 'px'; node.style.top = Math.round(y) + 'px'; return node; };
  const paneW = W => Math.min(972, W - 468);

  /* ══ WORKSPACE 2 ══════════════════════════════════════════════════════════ */
  function street2(facts, o, mark) {
    const W = o.vw, H = o.vh, dpr = window.devicePixelRatio || 1;
    const gy = H - 66, paneR = 14 + paneW(W);
    const wallL = paneR + 58, wallR = W - 42;                         // the two towers the hologram stands between
    const hx = Math.round((wallL + wallR) / 2), roofY = 516;          // the projector's lens
    const R = mul(2026);

    const holo = buildHolo(mark, { h: 404, dpr, seed: 11 });
    const col = buildColumn({ w: 68, h: 286, dpr, seed: 5 });
    const colX = hx + 132, colBase = gy + 15;                         // the column stands on the wet ground, nearer than the towers

    const towers = [
      ...skyline(R, -30, W + 30, gy, 0, { w: [38, 84], rise: [210, 560], gap: [-4, 18] }),
      ...skyline(R, -30, W + 30, gy, 1, { w: [56, 120], rise: [170, 500], gap: [0, 60], skip: [[hx - 70, hx + 60]] }),
      ...skyline(R, -40, paneR - 60, gy, 2, { w: [90, 170], rise: [260, 640], gap: [30, 150] }),
      { x: paneR + 34, w: 104, top: 214, depth: 2, seed: 3, setbacks: [[14, 22, 46]], rim: [1, .1], mast: true, beacon: true, mastAt: .3 },
      { x: hx + 62, w: 132, top: 150, depth: 2, seed: 9, setbacks: [[30, 18, 60], [10, 30, 30]], rim: [-1, .12], side: [1, 40, .5] },
      { x: -44, w: 54, top: -30, depth: 3, seed: 4, bare: true },
      { x: paneR - 76, w: 134, top: -30, depth: 3, seed: 5, bare: true, rim: [1, .16], lit: .08 },
      { x: wallR, w: 90, top: 92, depth: 3, seed: 6, rim: [-1, .16], mast: true, beacon: true, mastAt: .34, mastH: 22, lit: .09 },
      { x: hx - 106, w: 212, top: roofY + 12, depth: 3, seed: 8, bare: true, lit: .12, style: 'dot' },
    ];
    const glows = [
      { x: hx, y: roofY - 210, r: 330, c: CYAN, a: .2, sx: .8 },
      { x: hx, y: roofY - 6, r: 190, c: WHITE, a: .26, sy: .45 },
      { x: colX, y: colBase - 150, r: 170, c: PINK, a: .16, sx: .8 },
      { x: colX, y: colBase - 60, r: 120, c: VIOLET, a: .12 },
      { x: paneR + 20, y: 170, r: 150, c: WHITE, a: .1 },
    ];
    const smears = [
      { x: hx - 96, w: 192, c: CYAN, a: .2, blur: 9 },
      { x: hx - 20, w: 40, c: WHITE, a: .34, blur: 5 },
      { x: paneR + 14, w: 26, c: WHITE, a: .2, blur: 4 },
      { x: wallR + 12, w: 16, c: CYAN, a: .16, blur: 4 },
    ];
    const mirrors = [{ bmp: col.screen, x: colX - col.w / 2 - 3, w: col.w + 6, base: colBase, len: H - colBase + 26, a: .85, blur: 3 }];
    const city = paintCity({ W, H, dpr, gy, towers, glows, smears, mirrors, seed: 7, draw: (ctx, L) => projector(ctx, L, hx, roofY) });

    const st = el('div'); st.id = 'kb-street'; st.dataset.ws = '2';
    const back = ringLayer(W, H, 'back'), front = ringLayer(W, H, 'front');
    holo.cv.className = 'kb-holo'; place(holo.cv, hx - holo.bx, roofY - holo.by);
    col.cv.className = 'kb-col'; place(col.cv, colX - col.cw / 2, colBase - col.pad - col.h);
    st.append(city, back, holo.cv, front, col.cv);

    const p = facts.progress, u = facts.unit;
    ring(back, front, { id: 'kb-r1', cx: hx, cy: roofY - 4, rx: 172, ry: 37, n: p.totalCps, on: i => i < p.cps, label: `<tspan class="n">${p.cps}</tspan> / ${p.totalCps} CHECKPOINTS` });
    ring(back, front, { id: 'kb-r2', cx: hx, cy: roofY - 4, rx: 104, ry: 22, n: u.cps, on: i => i < u.reached, label: `UNIT ${u.roman} · <tspan class="n">${u.reached}</tspan> / ${u.cps}`, tick: 5, tickOn: 10 });

    sign(st, { x: paneR + 16, y: 104, text: '未明', size: 30, cls: 'v neon mincho' });
    sign(st, { x: paneR + 21, y: 236, text: '月光夜学', size: 12, cls: 'v frame small', c: '#7fe9e4' });
    sign(st, { right: 12, y: 176, text: '眠らない街', size: 13, cls: 'v neon mincho', c: '#a6d4ff', g: 'rgba(166,212,255,.7)' });
    sign(st, { x: hx - 92, y: roofY + 44, text: '第二章', size: 15, cls: 'v box' });
    sign(st, { x: hx - 58, y: roofY + 46, text: u.jp, size: 34, cls: 'v neon', c: '#eafffd' });
    sign(st, { x: paneR + 78, y: 610, text: 'ルアウ', size: 11, cls: 'v neon small far', c: '#ff8fd8', g: 'rgba(255,95,200,.8)' });
    sign(st, { right: 16, y: 470, text: '夢', size: 13, cls: 'v neon far', c: '#ffe66b', g: 'rgba(255,230,107,.7)' });

    if (facts.next) {
      const n = facts.next, pl = el('div', 'kb-plate');
      pl.innerHTML = `<span class="jp" lang="ja" aria-hidden="true">次</span><span class="k">Next <i>·</i> ${esc(n.n)} <i>·</i> ${n.mins} min</span><b>${esc(n.title)}</b>`;
      pl.style.cssText = `right:${W - (colX - col.w / 2 - 14)}px;top:${colBase - 62}px;`;
      st.append(pl);
    }
    return st;
  }

  /* ══ WORKSPACE 3 ══════════════════════════════════════════════════════════ */
  function street3(facts, o, mark) {
    const W = o.vw, H = o.vh, dpr = window.devicePixelRatio || 1;
    const gy = H - 66;
    const manR = 14 + 680, ttyL = W - 14 - 440, ttyTop = 32 + 300;
    const hx = ttyL + 220, roofY = ttyTop - 14;
    const R = mul(4051);
    const holo = buildHolo(mark, { h: 228, dpr, seed: 23 });
    const ix = manR + 30, iw = ttyL - manR - 60;                      // the tower that carries the index
    const towers = [
      ...skyline(R, -30, W + 30, gy, 0, { w: [38, 84], rise: [210, 560], gap: [-4, 18] }),
      ...skyline(R, -30, W + 30, gy, 1, { w: [56, 120], rise: [170, 520], gap: [0, 60], skip: [[hx - 90, hx + 90]] }),
      ...skyline(R, -40, manR - 60, gy, 2, { w: [90, 170], rise: [260, 640], gap: [30, 150] }),
      { x: ttyL - 6, w: 92, top: 132, depth: 2, seed: 3, setbacks: [[10, 24, 40]], rim: [1, .12] },
      { x: W - 96, w: 120, top: 104, depth: 2, seed: 9, setbacks: [[26, 10, 44]], rim: [-1, .12], mast: true, beacon: true },
      { x: -44, w: 54, top: -30, depth: 3, seed: 4, bare: true },
      { x: ix, w: iw, top: 112, depth: 3, seed: 12, lit: .1, setbacks: [[18, 26, 34]], mast: true, beacon: true, mastAt: .7, mastH: 26, rim: [1, .1] },
    ];
    const glows = [
      { x: hx, y: roofY - 130, r: 230, c: CYAN, a: .2 },
      { x: hx, y: roofY - 4, r: 150, c: WHITE, a: .24, sy: .45 },
      { x: ix + iw / 2, y: 230, r: 190, c: WHITE, a: .1 },
    ];
    const smears = [{ x: ix + 14, w: iw - 28, c: WHITE, a: .16, blur: 8 }, { x: ix + iw / 2 - 30, w: 60, c: CYAN, a: .2, blur: 5 }];
    const city = paintCity({ W, H, dpr, gy, towers, glows, smears, seed: 9, draw: (ctx, L) => projector(ctx, L, hx, roofY) });
    const st = el('div'); st.id = 'kb-street'; st.dataset.ws = '3';
    const back = ringLayer(W, H, 'back'), front = ringLayer(W, H, 'front');
    holo.cv.className = 'kb-holo'; place(holo.cv, hx - holo.bx, roofY - holo.by);
    st.append(city, back, holo.cv, front);
    const p = facts.progress, sh = facts.sheets, at = Math.max(0, sh.findIndex(s => s.here));
    ring(back, front, { id: 'kb-r1', cx: hx, cy: roofY - 10, rx: 168, ry: 21, n: p.totalCps, on: i => i < p.cps, label: `<tspan class="n">${p.cps}</tspan> / ${p.totalCps} CHECKPOINTS` });

    // the man pages down the tower face
    const ul = el('ol', 'kb-index');
    ul.innerHTML = sh.map(s => `<li class="${s.here ? 'on' : ''}"><span class="n">${pad2(s.n)}</span><span class="t">${esc(s.title)}</span><span class="jp" lang="ja">${esc(s.jp)}</span></li>`).join('');
    ul.style.cssText = `left:${ix + 14}px;top:212px;width:${iw - 28}px;`;
    st.append(ul);
    sign(st, { x: ix + 14, y: 168, text: '説明書', size: 17, cls: 'box', c: '#04090b' });
    sign(st, { x: ix + iw / 2 - 16, y: 640, text: '索引', size: 32, cls: 'v neon mincho' });
    sign(st, { x: ttyL + 10, y: 176, text: '端末', size: 15, cls: 'v frame', c: '#7fe9e4' });
    sign(st, { right: 16, y: 150, text: '眠らない街', size: 13, cls: 'v neon mincho', c: '#a6d4ff', g: 'rgba(166,212,255,.7)' });
    void at;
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
