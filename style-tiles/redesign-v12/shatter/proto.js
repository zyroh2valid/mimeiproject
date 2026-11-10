/* v12 · SHATTER: glass and moon. Style frame for workspaces 2 and 3.
   Everything here is drawn (canvas and SVG) from a seeded random, so a frame repeats exactly.
   The only image used is the site's own 未 mark. Every number shown comes from `facts`. */
(() => {
'use strict';

const S = 2;                                  // the canvases are drawn at twice the CSS size
const TAU = Math.PI * 2;
const NS = 'http://www.w3.org/2000/svg';
const C = { ink: [3, 6, 14], navy: [9, 20, 40], steel: [93, 127, 168], ice: [207, 230, 255], hot: [255, 255, 255] };

/* ── small tools ─────────────────────────────────────────────────────────── */
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const clampi = (i, n) => (i < 0 ? 0 : i >= n ? n - 1 : i);
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix3 = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${clamp(a).toFixed(3)})`;
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const sv = (name, attrs, parent) => { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
const rect = el => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
const f1 = n => (Math.round(n * 10) / 10);

function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.gauss = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}

function Perlin(seed) {
  const r = rng(seed), p = new Uint8Array(512), a = [];
  for (let i = 0; i < 256; i++) a.push(i);
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; }
  for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
  const grad = (h, x, y, z) => { const hh = h & 15, u = hh < 8 ? x : y, v = hh < 4 ? y : (hh === 12 || hh === 14) ? x : z; return ((hh & 1) ? -u : u) + ((hh & 2) ? -v : v); };
  const n3 = (x, y, z) => {
    let X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    x -= X; y -= Y; z -= Z; X &= 255; Y &= 255; Z &= 255;
    const u = fade(x), v = fade(y), w = fade(z);
    const A = p[X] + Y, AA = p[A] + Z, AB = p[A + 1] + Z, B = p[X + 1] + Y, BA = p[B] + Z, BB = p[B + 1] + Z;
    return lerp(
      lerp(lerp(grad(p[AA], x, y, z), grad(p[BA], x - 1, y, z), u), lerp(grad(p[AB], x, y - 1, z), grad(p[BB], x - 1, y - 1, z), u), v),
      lerp(lerp(grad(p[AA + 1], x, y, z - 1), grad(p[BA + 1], x - 1, y, z - 1), u), lerp(grad(p[AB + 1], x, y - 1, z - 1), grad(p[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  };
  const fbm = (x, y, z, oct, gain = .5) => { let s = 0, am = .5, n = 0; for (let i = 0; i < oct; i++) { s += am * n3(x, y, z); n += am; am *= gain; x *= 2.02; y *= 2.02; z *= 2.02; } return s / n; };
  const billow = (x, y, z, oct, gain = .5) => { let s = 0, am = .5, n = 0; for (let i = 0; i < oct; i++) { s += am * Math.abs(n3(x, y, z)); n += am; am *= gain; x *= 2.02; y *= 2.02; z *= 2.02; } return s / n; };
  return { n3, fbm, billow };
}

/* three box passes, close to a gaussian; returns a new field */
function blurField(src, w, h, rad) {
  const r = Math.max(1, Math.round(rad)), n = 2 * r + 1, b = new Float32Array(w * h);
  let a = src;
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < h; y++) {
      const o = y * w; let acc = 0;
      for (let i = -r; i <= r; i++) acc += a[o + clampi(i, w)];
      for (let x = 0; x < w; x++) { b[o + x] = acc / n; acc += a[o + clampi(x + r + 1, w)] - a[o + clampi(x - r, w)]; }
    }
    const c = pass === 0 ? new Float32Array(w * h) : a;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let i = -r; i <= r; i++) acc += b[clampi(i, h) * w + x];
      for (let y = 0; y < h; y++) { c[y * w + x] = acc / n; acc += b[clampi(y + r + 1, h) * w + x] - b[clampi(y - r, h) * w + x]; }
    }
    a = c;
  }
  return a;
}

const pathOf = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); };
const radial = (ctx, x, y, r, stops, W, H) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); for (const [o, c] of stops) g.addColorStop(o, c); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
/* draw into a spare full-size layer, then lay it down with a blur, an alpha and a blend */
function layer(ctx, W, H, blur, alpha, comp, draw) {
  const c = mk(W * S, H * S), x = c.getContext('2d'); x.scale(S, S); draw(x);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (blur) ctx.filter = `blur(${blur * S}px)`;
  ctx.globalAlpha = alpha; ctx.globalCompositeOperation = comp || 'source-over'; ctx.drawImage(c, 0, 0); ctx.restore();
}

/* ── the sky ─────────────────────────────────────────────────────────────── */
function paintBackdrop(ctx, W, H, glows) {
  const g = ctx.createLinearGradient(0, 0, W * .3, H);
  g.addColorStop(0, '#02040a'); g.addColorStop(.5, '#040a18'); g.addColorStop(1, '#02040a');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, a] of glows) radial(ctx, x, y, r, [[0, `rgba(26,52,104,${a})`], [.5, `rgba(12,28,62,${a * .5})`], [1, 'rgba(9,20,40,0)']]);
  ctx.restore();
}

function paintStars(ctx, W, H, seed, n) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = Math.pow(r(), 1.3) * H, s = .3 + Math.pow(r(), 7) * 1.0, a = .1 + Math.pow(r(), 3) * .7;
    ctx.fillStyle = `rgba(${200 + (r() * 55 | 0)},${224 + (r() * 31 | 0)},255,${a.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
  }
}

/* a cratered ball lit from one side: terrain and craters go into a height field, the light is worked
   out for each pixel */
function makeMoon(R, Ld, seed) {
  const N = Math.round(R * S), size = 2 * N + 6, c = mk(size, size), x = c.getContext('2d');
  const cx = size / 2, cy = size / 2, nz = Perlin(seed), r = rng(seed + 7);
  const hgt = new Float32Array(size * size), alb = new Float32Array(size * size);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const sx = (px + .5 - cx) / N, sy = (py + .5 - cy) / N, s2 = sx * sx + sy * sy; if (s2 >= 1) continue;
    const sz = Math.sqrt(1 - s2), i = py * size + px;
    const mare = sstep(-.03, .19, nz.fbm(sx * 1.5 + 2.3, sy * 1.5 - 1.1, sz * 1.5 + 4.2, 4));
    const mid = nz.fbm(sx * 5.5, sy * 5.5, sz * 5.5 + 9, 4), fine = nz.fbm(sx * 22, sy * 22, sz * 22 + 3, 3);
    alb[i] = .72 - .36 * mare + .14 * mid + .08 * fine;
    hgt[i] = .011 * mid + .004 * fine - .012 * mare;
  }
  for (let k = 0; k < 560; k++) {
    const a = r() * TAU, rr = Math.sqrt(r()) * .985, ux = Math.cos(a) * rr, uy = Math.sin(a) * rr, uz = Math.sqrt(1 - rr * rr);
    const rad = .008 + .15 * Math.pow(r(), 5), dep = (.45 + .8 * r()) * (rad < .03 ? 1.3 : 1), fresh = r() < .25 ? .12 : 0;
    const pr = rad * N * 1.75 + 2;
    const x0 = Math.max(1, Math.floor(cx + ux * N - pr)), x1 = Math.min(size - 2, Math.ceil(cx + ux * N + pr));
    const y0 = Math.max(1, Math.floor(cy + uy * N - pr)), y1 = Math.min(size - 2, Math.ceil(cy + uy * N + pr));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const sx = (px + .5 - cx) / N, sy = (py + .5 - cy) / N, s2 = sx * sx + sy * sy; if (s2 >= 1) continue;
      const sz = Math.sqrt(1 - s2), dx = sx - ux, dy = sy - uy, dz = sz - uz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) / rad;
      if (d > 1.75) continue;
      const i = py * size + px, lip = Math.exp(-((d - 1) * (d - 1)) / .03);
      hgt[i] += rad * dep * (.55 * (d < 1 ? d * d - 1 : 0) + .22 * lip);
      alb[i] += fresh * lip - (d < 1 ? .03 : 0);
    }
  }
  const img = x.createImageData(size, size), D = img.data, K = N * 1.9;
  for (let py = 1; py < size - 1; py++) for (let px = 1; px < size - 1; px++) {
    const sx = (px + .5 - cx) / N, sy = (py + .5 - cy) / N, s2 = sx * sx + sy * sy; if (s2 >= 1) continue;
    const sz = Math.sqrt(1 - s2), i = py * size + px;
    let nx = sx - (hgt[i + 1] - hgt[i - 1]) * .5 * K, ny = sy - (hgt[i + size] - hgt[i - size]) * .5 * K, nzz = sz;
    const il = 1 / Math.hypot(nx, ny, nzz); nx *= il; ny *= il; nzz *= il;
    const l = nx * Ld[0] + ny * Ld[1] + nzz * Ld[2], l0 = sx * Ld[0] + sy * Ld[1] + sz * Ld[2];
    let v = alb[i] * Math.max(0, l) * 1.3 * sstep(-.12, .22, l0);
    v = v / (1 + v * .3);
    const limb = Math.pow(1 - sz, 3.5) * sstep(-.1, .5, l0), amb = .026 + .03 * alb[i];
    const o = i * 4, edge = clamp((1 - Math.sqrt(s2)) * N / 1.5);
    D[o] = clamp(v * .8 + limb * .5 + amb * .45) * 255; D[o + 1] = clamp(v * .89 + limb * .62 + amb * .7) * 255; D[o + 2] = clamp(v + limb * .8 + amb * 1.1) * 255; D[o + 3] = edge * 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}
function paintMoon(ctx, M) {
  const L = M.light, il = 1 / Math.hypot(L[0], L[1], L[2]), Ld = [L[0] * il, L[1] * il, L[2] * il];
  /* the glow off the lit limb */
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const gx = M.x + Ld[0] * M.r * .25, gy = M.y + Ld[1] * M.r * .25, g = ctx.createRadialGradient(gx, gy, M.r * .82, gx, gy, M.r * 1.5);
  g.addColorStop(0, 'rgba(120,165,235,.34)'); g.addColorStop(.25, 'rgba(70,110,180,.16)'); g.addColorStop(1, 'rgba(20,40,80,0)');
  ctx.fillStyle = g; ctx.fillRect(M.x - M.r * 2, M.y - M.r * 2, M.r * 4, M.r * 4); ctx.restore();
  const c = makeMoon(M.r, Ld, M.seed || 5);
  ctx.drawImage(c, M.x - c.width / S / 2, M.y - c.height / S / 2, c.width / S, c.height / S);
}

/* cloud wisps: billowed noise for the body, lit from each burst (the side facing a light is bright) */
function makeClouds(W, H, lights, seed, cover) {
  const q = 3, cw = Math.ceil(W / q), ch = Math.ceil(H / q), nz = Perlin(seed), den = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const px = x * q, py = y * q, cv = cover(px, py); if (cv <= .01) continue;
    const wx = nz.fbm(px * .0023, py * .0023, 1.7, 3), wy = nz.fbm(px * .0023 + 31.4, py * .0023 + 12.9, 4.2, 3);
    const u = px * .004 + wx * 1.5, v = py * .0062 + wy * 1.5;
    const puff = nz.billow(u, v, 9.1, 5, .56) * 2.3, wisp = nz.fbm(u * 2.2 + 5, v * .9, 2.2, 4) * .5 + .5;
    den[y * cw + x] = sstep(0, .42, puff * .72 + wisp * .38 - (1 - cv) * .95 - .05);
  }
  const c = mk(cw, ch), x2 = c.getContext('2d'), img = x2.createImageData(cw, ch), D = img.data;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const i = y * cw + x, d = den[i]; if (d <= .004) continue;
    const px = x * q, py = y * q; let lum = .05;
    for (const L of lights) {
      const dx = L.x - px, dy = L.y - py, dist = Math.hypot(dx, dy) + .001, ux = dx / dist, uy = dy / dist;
      const s1 = den[clampi(y + Math.round(uy * 3), ch) * cw + clampi(x + Math.round(ux * 3), cw)];
      const s2 = den[clampi(y + Math.round(uy * 8), ch) * cw + clampi(x + Math.round(ux * 8), cw)];
      lum += L.i / (1 + (dist / L.r) * (dist / L.r)) * (.2 + .8 * Math.exp(-(s1 * 1.1 + s2 * .9) * 1.7));
    }
    const col = lum < .3 ? mix3([10, 22, 46], C.steel, lum / .3) : lum < .75 ? mix3(C.steel, C.ice, (lum - .3) / .45) : mix3(C.ice, C.hot, clamp((lum - .75) / .35));
    const o = i * 4; D[o] = col[0]; D[o + 1] = col[1]; D[o + 2] = col[2]; D[o + 3] = 255 * clamp(d * (.2 + lum * 1.25));
  }
  x2.putImageData(img, 0, 0);
  return c;
}
function paintClouds(ctx, W, H, lights, seed, cover, alpha = 1) {
  const c = makeClouds(W, H, lights, seed, cover);
  ctx.save(); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = alpha;
  ctx.filter = `blur(${1.2 * S}px)`; ctx.drawImage(c, 0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = alpha * .35; ctx.filter = `blur(${7 * S}px)`; ctx.drawImage(c, 0, 0, W, H);
  ctx.restore();
}

/* ── a burst: shards, rays, sheets of light and fine debris flying out of one white-hot point ── */
function shardShape(kind, L, w, r) {
  const h = w / 2;
  if (kind === 'needle') {
    const k = r.range(.05, .3);
    return r() < .5
      ? [[0, 0], [L * k, -h], [L, h * r.range(-.4, .4)], [L * (k + r.range(.02, .25)), h * r.range(.5, 1)]]
      : [[0, -h * r.range(.2, 1)], [L, h * r.range(-.3, .3)], [L * r.range(.02, .2), h]];
  }
  if (kind === 'blade') {
    const t = r();
    if (t < .4) return [[0, -h * r.range(.3, 1)], [L, h * r.range(-.5, .5)], [L * r.range(0, .45), h]];
    if (t < .8) return [[0, h * r.range(-.4, .4)], [L * r.range(.15, .5), -h], [L, h * r.range(-.6, .6)], [L * r.range(.3, .75), h]];
    return [[0, -h], [L * r.range(.6, .9), -h * r.range(.5, 1)], [L, h * r.range(-.2, .6)], [L * r.range(.1, .4), h]];
  }
  const n = r() < .6 ? 3 : 4, pts = [];
  for (let i = 0; i < n; i++) { const a = (i + r.range(-.3, .3)) / n * TAU + Math.PI; pts.push([L / 2 + Math.cos(a) * L / 2 * r.range(.6, 1), Math.sin(a) * h * r.range(.6, 1)]); }
  return pts;
}

function genBurst(B) {
  const r = rng(B.seed), reach = B.reach * B.s, tw = B.lobes.reduce((s, l) => s + l[2], 0) + B.uniform;
  const ang = () => { let t = r() * tw; for (const l of B.lobes) { t -= l[2]; if (t < 0) return l[0] + r.gauss() * l[1]; } return r() * TAU; };
  const out = { shards: [], rays: [], sheets: [], specks: [] };
  const push = (kind, a, d0, L, w, z, tilt) => {
    const mid = d0 + L * .5, prox = clamp(1 - mid / reach), q = r();
    /* shards behind the light show a lit face; shards in front of it are silhouettes with bright rims */
    let tone;
    if (z < -.25) tone = q < .5 ? .3 + r() * .55 : .06 + r() * .25;
    else if (z < .45) tone = q < .16 ? .45 + r() * .5 : q < .5 ? .1 + r() * .25 : r() * .1;
    else tone = q < .08 ? .3 + r() * .3 : r() * .08;
    tone = clamp(tone * (.35 + prox * 1.1) + prox * prox * .22);
    out.shards.push({
      kind, x: B.x + Math.cos(a) * d0, y: B.y + Math.sin(a) * d0, o: a + tilt, L, w, z, prox, tone,
      pts: shardShape(kind, L, w, r), band: r.range(.18, .7), bandW: r.range(.05, .2), bandS: r(), rim: r.range(.45, 1),
      alpha: tone > .5 ? r.range(.4, .8) : r.range(.84, .98), split: r.range(.25, .75), t2: r.range(.15, .7), swap: r() < .5,
    });
  };
  for (let i = 0; i < B.n.needle; i++) {
    const a = ang(), z = r.range(-1, 1), sc = B.s * (.75 + .45 * (z + 1) / 2);
    const L = Math.min(reach * 1.5, sc * 130 * Math.exp(r.gauss() * .6 + .7)), w = clamp(L * r.range(.012, .034), 1.6, 15);
    push('needle', a, sc * r.range(12, 110), L, w, z, r.gauss() * .05);
  }
  for (let i = 0; i < B.n.blade; i++) {
    const a = ang(), z = r.range(-1, 1), sc = B.s * (.7 + .6 * (z + 1) / 2);
    const L = sc * clamp(60 * Math.exp(r.gauss() * .6 + .35), 26, 330), w = clamp(L * r.range(.07, .26), 5, 58 * sc);
    push('blade', a, sc * (20 + 270 * Math.pow(r(), 1.5)), L, w, z, r() < .2 ? r.range(-1.3, 1.3) : r.gauss() * .2);
  }
  for (let i = 0; i < B.n.chip; i++) {
    const a = r() < .75 ? ang() + r.gauss() * .12 : r() * TAU, z = r.range(-1, 1), sc = B.s * (.7 + .6 * (z + 1) / 2);
    const L = sc * r.range(5, 44), w = L * r.range(.3, .9);
    push('chip', a, sc * (10 + reach * .95 * Math.pow(r(), 1.7)), L, w, z, r() * TAU);
  }
  for (let i = 0; i < B.n.ray; i++) {
    const a = ang() + r.gauss() * .05, L = reach * (.16 + 1.3 * Math.pow(r(), 2.6));
    out.rays.push({ a, L, w: r.range(1.2, 5.5) * B.s * (L > reach * .7 ? 1.5 : 1), al: r.range(.25, .9), r0: r.range(3, 22) * B.s });
  }
  for (let i = 0; i < B.n.sheet; i++) out.sheets.push({ a: ang(), L: reach * r.range(.5, 1.3), w0: r.range(3, 14) * B.s, w1: r.range(30, 150) * B.s, sk: r.range(-.6, .6), al: r.range(.05, .14) });
  for (let i = 0; i < B.n.speck; i++) {
    const a = r() < .7 ? ang() + r.gauss() * .12 : r() * TAU, d = reach * 1.2 * Math.pow(r(), 2.1) + 6 * B.s;
    out.specks.push({ x: B.x + Math.cos(a) * d, y: B.y + Math.sin(a) * d, a, s: .3 + Math.pow(r(), 5) * 1.5, al: clamp((1 - d / (reach * 1.2)) * r.range(.3, 1.4)), k: r(), len: r.range(4, 18) });
  }
  out.shards.sort((p, q) => p.z - q.z);
  return out;
}

function drawShard(ctx, s, dim = 1) {
  const P = s.pts, n = P.length, a = s.alpha;
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.o);
  /* two facets: a quad folds along its long diagonal, a triangle along a line to its tip */
  let facets, ridge, upper, lower;
  if (n === 4) { facets = [[P[0], P[1], P[2]], [P[0], P[2], P[3]]]; ridge = [P[0], P[2]]; upper = [P[0], P[1], P[2]]; lower = [P[2], P[3], P[0]]; }
  else { const m = [lerp(P[0][0], P[2][0], s.split), lerp(P[0][1], P[2][1], s.split)]; facets = [[P[0], P[1], m], [m, P[1], P[2]]]; ridge = [m, P[1]]; upper = [P[0], P[1]]; lower = [P[1], P[2], P[0]]; }
  const tones = s.swap ? [s.tone * s.t2, s.tone] : [s.tone, s.tone * s.t2];
  const fill = t => {
    const g = ctx.createLinearGradient(0, 0, s.L, 0);
    const near = mix3(C.ink, C.ice, clamp(t * 1.25) * dim), mid = mix3(C.ink, C.steel, clamp(t * 1.1 + .05) * dim), far = mix3(C.ink, C.navy, clamp(.3 + t)), band = mix3(mid, C.ice, s.bandS * (.22 + t * .6) * dim);
    const b0 = clamp(s.band - s.bandW, .02, .9), b1 = clamp(s.band, b0 + .01, .94), b2 = clamp(s.band + s.bandW * .35, b1 + .01, .97);
    g.addColorStop(0, rgba(near, a)); g.addColorStop(b0, rgba(mid, a)); g.addColorStop(b1, rgba(band, a)); g.addColorStop(b2, rgba(mid, a * .96)); g.addColorStop(1, rgba(far, a * .9));
    return g;
  };
  pathOf(ctx, P); ctx.fillStyle = fill(tones[0]); ctx.fill();
  pathOf(ctx, facets[1]); ctx.fillStyle = fill(tones[1]); ctx.fill();
  ctx.globalCompositeOperation = 'lighter';
  if (s.tone > .5) {                                         // a face that catches the light glows
    const g = ctx.createLinearGradient(0, 0, s.L, 0); g.addColorStop(0, rgba(C.ice, (s.tone - .42) * .9 * dim)); g.addColorStop(1, rgba(C.steel, 0));
    pathOf(ctx, P); ctx.fillStyle = g; ctx.fill();
  }
  const e = clamp(s.rim * (.22 + s.prox * 1.05) + s.tone * .4) * dim, eg = ctx.createLinearGradient(0, 0, s.L, 0);
  eg.addColorStop(0, rgba(C.hot, e)); eg.addColorStop(.6, rgba(C.ice, e * .55)); eg.addColorStop(1, rgba(C.steel, e * .22));
  ctx.strokeStyle = eg; ctx.lineJoin = 'miter'; ctx.lineWidth = clamp(.55 + s.w * .016, .55, 1.3);
  const line = pts => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke(); };
  line(upper); ctx.globalAlpha = .5; line(ridge); ctx.globalAlpha = .22; line(lower);
  ctx.restore();
}

function drawCore(ctx, B, k = 1) {
  const s = B.s;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  radial(ctx, B.x, B.y, 470 * s, [[0, `rgba(70,110,180,${.3 * k})`], [.4, `rgba(40,70,130,${.12 * k})`], [1, 'rgba(9,20,40,0)']]);
  ctx.translate(B.x, B.y); ctx.rotate(B.tilt || -.5); ctx.scale(1.35, .8);
  radial(ctx, 0, 0, 200 * s, [[0, `rgba(190,220,255,${.75 * k})`], [.35, `rgba(120,165,235,${.32 * k})`], [1, 'rgba(60,100,170,0)']]);
  ctx.scale(1 / 1.35, 1 / .8);
  radial(ctx, 0, 0, 86 * s, [[0, `rgba(255,255,255,${k})`], [.3, `rgba(255,255,255,${.95 * k})`], [.6, `rgba(207,230,255,${.5 * k})`], [1, 'rgba(160,200,255,0)']]);
  ctx.restore();
}

function drawRays(ctx, B, G, k = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const y of G.rays) {
    const g = ctx.createLinearGradient(0, 0, y.L, 0);
    g.addColorStop(0, rgba(C.hot, y.al * k)); g.addColorStop(.22, rgba(C.ice, y.al * .7 * k)); g.addColorStop(1, rgba(C.steel, 0));
    ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(y.a);
    ctx.beginPath(); ctx.moveTo(y.r0, -y.w / 2); ctx.lineTo(y.L, 0); ctx.lineTo(y.r0, y.w / 2); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function drawSheets(ctx, B, G) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const y of G.sheets) {
    const g = ctx.createLinearGradient(0, 0, y.L, 0);
    g.addColorStop(0, rgba(C.hot, y.al * 2.2)); g.addColorStop(.3, rgba(C.ice, y.al)); g.addColorStop(1, rgba(C.steel, 0));
    ctx.save(); ctx.translate(B.x, B.y); ctx.rotate(y.a);
    ctx.beginPath(); ctx.moveTo(8, -y.w0 / 2); ctx.lineTo(y.L, -y.w1 / 2 + y.sk * y.w1); ctx.lineTo(y.L * .96, y.w1 / 2 + y.sk * y.w1); ctx.lineTo(8, y.w0 / 2); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
function drawSpecks(ctx, G, k = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const p of G.specks) {
    const al = p.al * k; if (al <= .02) continue;
    if (p.k < .12) {                                         // a streak of debris, flying out
      ctx.strokeStyle = rgba(C.ice, al * .8); ctx.lineWidth = Math.max(.5, p.s * .7);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(p.a) * p.len, p.y + Math.sin(p.a) * p.len); ctx.stroke();
    } else if (p.k > .972) {                                 // a glint
      const L = 5 + p.s * 5;
      ctx.strokeStyle = rgba(C.hot, clamp(al * 1.4)); ctx.lineWidth = .7;
      ctx.beginPath(); ctx.moveTo(p.x - L, p.y); ctx.lineTo(p.x + L, p.y); ctx.moveTo(p.x, p.y - L); ctx.lineTo(p.x, p.y + L); ctx.stroke();
      ctx.fillStyle = rgba(C.hot, clamp(al * 1.6)); ctx.beginPath(); ctx.arc(p.x, p.y, 1.1, 0, TAU); ctx.fill();
    } else { ctx.fillStyle = rgba(p.k > .6 ? C.hot : C.ice, al); ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, TAU); ctx.fill(); }
  }
  ctx.restore();
}

function paintBurst(ctx, W, H, B) {
  const G = genBurst(B), far = G.shards.filter(s => s.z < -.4), mid = G.shards.filter(s => s.z >= -.4 && s.z < .5), near = G.shards.filter(s => s.z >= .5);
  layer(ctx, W, H, 5, 1, 'lighter', x => drawSheets(x, B, G));
  layer(ctx, W, H, .8, .9, 'source-over', x => far.forEach(s => drawShard(x, s, .8)));
  drawCore(ctx, B, 1);
  layer(ctx, W, H, 5, .55, 'lighter', x => drawRays(x, B, G));
  drawRays(ctx, B, G, .9);
  mid.forEach(s => drawShard(ctx, s));
  drawCore(ctx, B, .32);                                     // the light spills over the nearest shards
  layer(ctx, W, H, 1.3, 1, 'source-over', x => near.forEach(s => drawShard(x, s)));
  drawSpecks(ctx, G);
  return G;
}

function bloom(ctx, canvas, amt = .5, rad = 14) {
  const b = mk(canvas.width / 4, canvas.height / 4), x = b.getContext('2d');
  x.filter = 'brightness(1.1) contrast(1.9)'; x.drawImage(canvas, 0, 0, b.width, b.height);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = amt;
  ctx.filter = `blur(${rad * S}px)`; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(b, 0, 0, canvas.width, canvas.height); ctx.restore();
}

function grain(ctx, canvas, seed, amt = .035) {
  const t = mk(256, 256), x = t.getContext('2d'), img = x.createImageData(256, 256), D = img.data, r = rng(seed);
  for (let i = 0; i < D.length; i += 4) { const v = r() * 255; D[i] = v * .9; D[i + 1] = v * .95; D[i + 2] = v; D[i + 3] = 255; }
  x.putImageData(img, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = amt;
  ctx.fillStyle = ctx.createPattern(t, 'repeat'); ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.restore();
}

/* the sky stays quiet behind running text: a dark band with feathered sides */
function calm(ctx, x0, y0, x1, y1, fl, fr, a = .9) {
  const w = x1 - x0, g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, 'rgba(2,4,10,0)'); g.addColorStop(clamp(fl / w), `rgba(2,4,10,${a})`); g.addColorStop(clamp(1 - fr / w), `rgba(2,4,10,${a})`); g.addColorStop(1, 'rgba(2,4,10,0)');
  ctx.fillStyle = g; ctx.fillRect(x0, y0, w, y1 - y0);
}

/* a big shard close to the lens: dark, soft, one lit edge */
function fgShard(ctx, pts, o) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = (o.blur || 0) * 3 + 6;
  const x0 = Math.floor(Math.min(...xs) - pad), y0 = Math.floor(Math.min(...ys) - pad), w = Math.ceil(Math.max(...xs) + pad) - x0, h = Math.ceil(Math.max(...ys) + pad) - y0;
  const c = mk(w * S, h * S), x = c.getContext('2d'); x.scale(S, S); x.translate(-x0, -y0);
  const A = pts[o.from || 0], Bp = pts[o.to == null ? 1 : o.to], g = x.createLinearGradient(A[0], A[1], Bp[0], Bp[1]);
  const t = o.tone || 0;
  g.addColorStop(0, rgba(mix3(C.ink, C.steel, .25 + t), o.alpha || .94)); g.addColorStop(.3, rgba(mix3(C.ink, C.navy, .5 + t), o.alpha || .94)); g.addColorStop(.62, rgba(mix3(C.ink, C.steel, .1 + t * .6), o.alpha || .94)); g.addColorStop(1, rgba(C.ink, o.alpha || .94));
  pathOf(x, pts); x.fillStyle = g; x.fill();
  if (o.fold) { pathOf(x, o.fold.map(i => pts[i])); x.fillStyle = 'rgba(1,2,6,.5)'; x.fill(); }
  x.globalCompositeOperation = 'lighter';
  for (const [i, j, al] of (o.rims || [])) {
    const eg = x.createLinearGradient(pts[i][0], pts[i][1], pts[j][0], pts[j][1]);
    eg.addColorStop(0, rgba(C.hot, al)); eg.addColorStop(.5, rgba(C.ice, al * .6)); eg.addColorStop(1, rgba(C.steel, al * .15));
    x.strokeStyle = eg; x.lineWidth = o.rimW || 1.6; x.beginPath(); x.moveTo(pts[i][0], pts[i][1]); x.lineTo(pts[j][0], pts[j][1]); x.stroke();
  }
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (o.blur) ctx.filter = `blur(${o.blur * S}px)`; ctx.drawImage(c, x0 * S, y0 * S); ctx.restore();
}

/* ── the 未 mark, poured in chrome ────────────────────────────────────────
   The mark's alpha becomes a height field (the brush softened, then given a hard edge again, then
   swollen), its slope gives a normal for each pixel, and the normal looks up a studio of hard black
   and white bands. A rim of light from the burst behind and a few hot points finish it. */
const CHROME = [[-1, .04], [-.74, .1], [-.52, .46], [-.495, .05], [-.2, .02], [-.035, .02], [-.005, 1], [.12, .97], [.3, .56], [.46, .22], [.6, .07], [.625, .92], [.7, .96], [.725, .1], [.9, .04], [1, .22]];
const chromeLut = e => { for (let i = 1; i < CHROME.length; i++) if (e <= CHROME[i][0]) { const p = CHROME[i - 1], q = CHROME[i]; return lerp(p[1], q[1], (e - p[0]) / (q[0] - p[0])); } return CHROME[CHROME.length - 1][1]; };
const chromeRamp = v => (v < .25 ? mix3([1, 3, 9], [20, 38, 68], v / .25) : v < .55 ? mix3([20, 38, 68], [112, 150, 198], (v - .25) / .3) : v < .85 ? mix3([112, 150, 198], [214, 234, 255], (v - .55) / .3) : mix3([214, 234, 255], [255, 255, 255], (v - .85) / .15));

function chromeMark(img, hCss, o = {}) {
  const pad = 22 * S, mh = Math.round(hCss * S), mw = Math.round(mh * img.naturalWidth / img.naturalHeight), w = mw + pad * 2, h = mh + pad * 2, n = w * h;
  const c = mk(w, h), x = c.getContext('2d');
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(img, pad, pad, mw, mh);
  const src = x.getImageData(0, 0, w, h).data, a0 = new Float32Array(n);
  for (let i = 0; i < n; i++) a0[i] = src[i * 4 + 3] / 255;
  const k = hCss / 284, soft = blurField(a0, w, h, 1.5 * S * k), m = new Float32Array(n);
  for (let i = 0; i < n; i++) m[i] = sstep(.34, .54, soft[i]);
  const b1 = blurField(m, w, h, 2.2 * S * k), b2 = blurField(m, w, h, 5 * S * k), b3 = blurField(m, w, h, 10 * S * k), hf = new Float32Array(n);
  for (let i = 0; i < n; i++) hf[i] = .22 * b1[i] + .33 * b2[i] + .45 * b3[i];
  const out = x.createImageData(w, h), D = out.data, nz = Perlin(o.seed || 77), steep = 13 * S * k;
  const lx = (o.cx == null ? .5 : o.cx) * w, ly = (o.cy == null ? .5 : o.cy) * h, hv = [.36, -.48, .8], hl = 1 / Math.hypot(hv[0], hv[1], hv[2]);
  const glints = [];
  for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) {
    const i = y * w + xx, al = m[i]; if (al <= .004) continue;
    let nx = -(hf[i + 1] - hf[i - 1]) * .5 * steep, ny = -(hf[i + w] - hf[i - w]) * .5 * steep, nzz = 1;
    const il = 1 / Math.hypot(nx, ny, nzz); nx *= il; ny *= il; nzz *= il;
    /* which way the surface looks, bent a little by position and by noise: that is what makes it liquid */
    let e = -ny * .9 + nx * .42;
    e += .2 * nz.n3(xx * .009 / k, y * .009 / k, 3.3) + .26 * (y / h - .5) - .1 * (xx / w - .5) + .05 * Math.sin(xx * .05 / k + ny * 5);
    let v = chromeLut(clamp(e, -1, 1));
    if (nx > .3 && nx < .4 && e > .05) v = Math.max(v, .85 * sstep(.3, .32, nx) * (1 - sstep(.38, .4, nx)));   // a tall soft-box
    const col = chromeRamp(clamp(v));
    const dx = lx - xx, dy = ly - y, dist = Math.hypot(dx, dy) + .001, facing = clamp(.3 + .7 * (nx * dx / dist + ny * dy / dist));
    const rimv = Math.pow(1 - nzz, 2.2) * (.3 + 1.2 * facing) * (o.rim == null ? 1 : o.rim) / (1 + Math.pow(dist / (150 * S * k), 2) * .7);
    const sp = Math.pow(Math.max(0, (nx * hv[0] + ny * hv[1] + nzz * hv[2]) * hl), 140);
    const oo = i * 4;
    D[oo] = clamp(col[0] + 255 * (rimv * .85 + sp), 0, 255); D[oo + 1] = clamp(col[1] + 255 * (rimv * .93 + sp), 0, 255); D[oo + 2] = clamp(col[2] + 255 * (rimv + sp), 0, 255); D[oo + 3] = al * 255;
    if (sp > .86 && al > .95) glints.push([xx, y, sp]);
  }
  x.putImageData(out, 0, 0);
  /* a handful of hot points, well apart */
  glints.sort((p, q) => q[2] - p[2]);
  const picked = [];
  for (const g of glints) { if (picked.length >= (o.glints || 4)) break; if (picked.every(p => Math.hypot(p[0] - g[0], p[1] - g[1]) > 46 * S * k)) picked.push(g); }
  return { c, w, h, pad, glints: picked };
}
function paintMark(ctx, M, x, y) {
  const w = M.w / S, h = M.h / S;
  ctx.save(); ctx.shadowColor = 'rgba(0,2,8,.9)'; ctx.shadowBlur = 16 * S; ctx.drawImage(M.c, x, y, w, h);
  ctx.shadowBlur = 3 * S; ctx.shadowColor = 'rgba(0,1,5,1)'; ctx.drawImage(M.c, x, y, w, h); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [gx, gy] of M.glints) {
    const px = x + gx / S, py = y + gy / S;
    radial(ctx, px, py, 16, [[0, 'rgba(255,255,255,.95)'], [.2, 'rgba(207,230,255,.5)'], [1, 'rgba(120,170,255,0)']]);
    const g = ctx.createLinearGradient(px - 46, 0, px + 46, 0); g.addColorStop(0, 'rgba(207,230,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(207,230,255,0)');
    ctx.fillStyle = g; ctx.fillRect(px - 46, py - .5, 92, 1);
    const g2 = ctx.createLinearGradient(0, py - 20, 0, py + 20); g2.addColorStop(0, 'rgba(207,230,255,0)'); g2.addColorStop(.5, 'rgba(255,255,255,.75)'); g2.addColorStop(1, 'rgba(207,230,255,0)');
    ctx.fillStyle = g2; ctx.fillRect(px - .5, py - 20, 1, 40);
  }
  ctx.restore();
}

/* ── the HUD (SVG): hairlines, ticks, micro-text, kanji in rings, the light on the panes' edges ── */
function Hud(svg) {
  const defs = sv('defs', {}, svg);
  const f = sv('filter', { id: 'sh-soft', x: '-10%', y: '-10%', width: '120%', height: '120%' }, defs); sv('feGaussianBlur', { stdDeviation: 3.2 }, f);
  const ice = o => `rgba(207,230,255,${o})`;
  const h = {
    svg, defs,
    line: (x1, y1, x2, y2, o = .5, w = 1) => sv('line', { x1, y1, x2, y2, stroke: ice(o), 'stroke-width': w }, svg),
    hline: (x1, x2, y, o = .5) => sv('line', { x1, y1: Math.round(y) + .5, x2, y2: Math.round(y) + .5, stroke: ice(o), 'stroke-width': 1, class: 'crisp' }, svg),
    vline: (x, y1, y2, o = .5) => sv('line', { x1: Math.round(x) + .5, y1, x2: Math.round(x) + .5, y2, stroke: ice(o), 'stroke-width': 1, class: 'crisp' }, svg),
    path: (d, o = .5, w = 1, extra = {}) => sv('path', Object.assign({ d, fill: 'none', stroke: ice(o), 'stroke-width': w }, extra), svg),
    text: (x, y, s, cls = '', extra = {}) => { const t = sv('text', Object.assign({ x, y, class: cls }, extra), svg); t.textContent = s; return t; },
    dot: (x, y, r = 1.6, o = 1) => sv('circle', { cx: x, cy: y, r, fill: `rgba(255,255,255,${o})` }, svg),
    node: (x, y, r = 3.5, o = .9) => { sv('circle', { cx: x, cy: y, r, fill: 'rgba(2,4,10,.6)', stroke: ice(o), 'stroke-width': 1 }, svg); return sv('circle', { cx: x, cy: y, r: 1.2, fill: '#fff' }, svg); },
    /* a corner bracket: dx, dy say which way its arms run */
    corner: (x, y, dx, dy, len = 10, o = .7) => sv('path', { d: `M${x + dx * len} ${y}H${x}V${y + dy * len}`, fill: 'none', stroke: ice(o), 'stroke-width': 1, class: 'crisp' }, svg),
    /* ticks along a horizontal or vertical run */
    ticks: (x, y, n, step, len, vertical, o = .4, every = 0, longLen = 0) => {
      let d = '';
      for (let i = 0; i < n; i++) { const L = every && i % every === 0 ? longLen : len; d += vertical ? `M${x} ${Math.round(y + i * step) + .5}h${L}` : `M${Math.round(x + i * step) + .5} ${y}v${L}`; }
      return sv('path', { d, fill: 'none', stroke: ice(o), 'stroke-width': 1, class: 'crisp' }, svg);
    },
    arc: (cx, cy, r, a0, a1, o = .5, w = 1, extra = {}) => {
      const p = a => [cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r], s = p(a0), e = p(a1);
      return sv('path', Object.assign({ d: `M${f1(s[0])} ${f1(s[1])}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${f1(e[0])} ${f1(e[1])}`, fill: 'none', stroke: ice(o), 'stroke-width': w }, extra), svg);
    },
  };
  return h;
}

/* a kanji in a thin ring, with a broken second ring round it */
function ringBadge(parent, cx, cy, r, kanji, o = {}) {
  const g = sv('g', {}, parent), chars = [...kanji], fs = o.fs || (chars.length > 1 ? r * .66 : r * 1.08);
  sv('circle', { cx, cy, r, fill: 'rgba(2,4,10,.6)', stroke: 'rgba(214,234,255,.92)', 'stroke-width': 1 }, g);
  const R2 = r + 5, len = TAU * R2;
  sv('circle', { cx, cy, r: R2, fill: 'none', stroke: 'rgba(207,230,255,.5)', 'stroke-width': 1, 'stroke-dasharray': `${f1(len * .3)} ${f1(len * .06)} ${f1(len * .04)} ${f1(len * .6)}`, transform: `rotate(${o.rot == null ? -70 : o.rot} ${cx} ${cy})` }, g);
  chars.forEach((ch, i) => { const t = sv('text', { x: cx, y: cy + (i - (chars.length - 1) / 2) * fs * 1.04 + fs * .36, class: 'k sh-k', 'font-size': f1(fs), 'text-anchor': 'middle' }, g); t.textContent = ch; });
  return g;
}

const chamfer = (R, c, inset = .5) => { const x = R.x + inset, y = R.y + inset, r = R.r - inset, b = R.b - inset; return [[x + c[0], y], [r - c[1], y], [r, y + c[1]], [r, b - c[2]], [r - c[2], b], [x + c[3], b], [x, b - c[3]], [x, y + c[0]]]; };
/* a pane's edge: a hairline all round, and white-blue light where it faces a burst */
function rimLight(h, poly, lights, id) {
  const d = 'M' + poly.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L') + 'Z';
  h.path(d, .2, 1);
  lights.forEach((L, i) => {
    const g = sv('radialGradient', { id: `${id}${i}`, gradientUnits: 'userSpaceOnUse', cx: L.x, cy: L.y, r: L.r }, h.defs);
    [[0, 1, '#ffffff'], [.36, 1, '#ffffff'], [.52, .72, '#cfe6ff'], [.76, .26, '#8fb4e4'], [1, 0, '#5d7fa8']].forEach(([o, a, c]) => sv('stop', { offset: o, 'stop-color': c, 'stop-opacity': a * L.i }, g));
    sv('path', { d, fill: 'none', stroke: `url(#${id}${i})`, 'stroke-width': 6, opacity: .55, filter: 'url(#sh-soft)' }, h.svg);
    sv('path', { d, fill: 'none', stroke: `url(#${id}${i})`, 'stroke-width': 1.5 }, h.svg);
  });
}

/* the course as a ruler: one tick for every checkpoint, a long tick and a numeral where a unit starts,
   the ones reached lit */
function courseRuler(h, facts, x, y0, y1) {
  const ticks = [];
  facts.units.forEach(u => u.lessons.forEach(l => { for (let j = 0; j < l.cps; j++) ticks.push({ u, l, on: j < l.reached }); }));
  if (!ticks.length) return;
  const step = (y1 - y0) / Math.max(1, ticks.length - 1);
  let off = '', on = '', unit = '', last = null, hereA = null, hereB = null;
  ticks.forEach((t, i) => {
    const y = Math.round(y0 + i * step) + .5;
    if (t.u !== last) { last = t.u; unit += `M${x - 13} ${y}H${x}`; h.text(x - 18, y + 4, t.u.roman, t.u.here ? 'hot' : 'dim', { 'text-anchor': 'end' }); }
    if (t.on) on += `M${x - 9} ${y}H${x}`; else off += `M${x - 4} ${y}H${x}`;
    if (t.l.here) { if (hereA == null) hereA = y; hereB = y; }
  });
  h.vline(x, y0, y1, .4);
  h.path(off, .42, 1, { class: 'crisp' }); h.path(unit, .75, 1, { class: 'crisp' });
  sv('path', { d: on, fill: 'none', stroke: '#fff', 'stroke-width': 1, class: 'crisp', style: 'filter: drop-shadow(0 0 3px rgba(160,200,255,.95))' }, h.svg);
  if (hereA != null) h.path(`M${x + 6} ${hereA - 2}h-3V${hereB + 2}h3`, .95, 1, { class: 'crisp' });
  return { n: ticks.length, hereY: hereA == null ? y0 : (hereA + hereB) / 2 };
}

/* ── the stage ───────────────────────────────────────────────────────────── */
const kit = {};
function stage(W, H) {
  document.querySelectorAll('.sh-sky, .sh-front, .sh-hud').forEach(n => n.remove());
  const sky = mk(W * S, H * S); sky.className = 'sh-sky'; (document.getElementById('wall') || document.body).appendChild(sky);
  const front = mk(W * S, H * S); front.className = 'sh-front'; document.body.appendChild(front);
  const svg = sv('svg', { class: 'sh-hud', width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }); document.body.appendChild(svg);
  const sx = sky.getContext('2d'), fx = front.getContext('2d'); sx.scale(S, S); fx.scale(S, S);
  return { sky, sx, front, fx, h: Hud(svg) };
}
const gauss2 = (px, py, x, y, r) => Math.exp(-((px - x) * (px - x) + (py - y) * (py - y)) / (r * r));

/* ═══ WORKSPACE 2: the lesson ═════════════════════════════════════════════ */
function dress2(facts) {
  const qh = document.querySelector('#study .quest-head');
  if (qh && !qh.querySelector('.sh-unit') && facts.unit) {
    const u = document.createElement('div'); u.className = 'sh-unit'; u.setAttribute('aria-hidden', 'true');
    const num = document.createElement('div'); num.className = 'num';
    const i = document.createElement('i'); i.textContent = 'UNIT'; const b = document.createElement('b'); b.textContent = facts.unit.roman;
    num.append(i, b); u.appendChild(num);
    const s = sv('svg', { width: 62, height: 62, viewBox: '0 0 62 62' }); ringBadge(s, 31, 31, 23, facts.unit.jp); u.appendChild(s);
    qh.appendChild(u);
  }
}

function scene2(facts, o) {
  const W = o.vw, H = o.vh;
  const paneEl = document.querySelector('#study .rd-read'), R = rect(paneEl), ow = rect(document.querySelector('#study .rd-outline')).w;
  const core = { x: Math.round(R.r + (W - R.r) * .53), y: Math.round(R.y + 354) };
  const coreB = { x: Math.round(R.x * .5), y: Math.round(R.b - 42) };
  const moon = { x: 30, y: 62, r: 262, light: [.72, .36, .58], seed: 5 };
  paneEl.style.setProperty('--sh-lx', (core.x - R.r) + 'px'); paneEl.style.setProperty('--sh-ly', (core.y - R.y) + 'px');
  const { sky, sx, fx, h } = stage(W, H);

  /* the sky, back to front */
  paintBackdrop(sx, W, H, [[core.x, core.y, 620, .5], [moon.x + 200, moon.y + 120, 520, .34], [coreB.x, coreB.y, 380, .32]]);
  paintStars(sx, W, H, 11, 150);
  paintMoon(sx, moon);
  const lights = [{ x: core.x, y: core.y, r: 250, i: 1.25 }, { x: coreB.x, y: coreB.y, r: 150, i: .9 }, { x: moon.x + moon.r * .9, y: moon.y + moon.r * .5, r: 240, i: .34 }];
  paintClouds(sx, W, H, lights, 3, (px, py) => clamp(.78 * gauss2(px, py, core.x + 30, core.y - 60, 330) + .6 * gauss2(px, py, core.x - 60, core.y + 330, 260) + .62 * gauss2(px, py, moon.x + 310, moon.y + 150, 250) + .5 * gauss2(px, py, coreB.x + 60, coreB.y - 60, 240) + .12));
  const A = { seed: 9109, x: core.x, y: core.y, s: 1, reach: 470, tilt: -.6, uniform: 2.4,
    lobes: [[-2.3, .2, 3], [-1.25, .28, 2.6], [-.3, .2, 1.5], [.6, .24, 2.2], [1.5, .2, 2.8], [2.25, .2, 2.2], [3.05, .1, .7]],
    n: { needle: 36, blade: 66, chip: 130, sheet: 9, ray: 84, speck: 1150 } };
  const Bb = { seed: 4242, x: coreB.x, y: coreB.y, s: .5, reach: 360, tilt: -.8, uniform: 1.2,
    lobes: [[-1.05, .24, 3], [-.4, .2, 2.4], [-1.95, .2, 1.4], [.5, .2, 1]],
    n: { needle: 16, blade: 24, chip: 50, sheet: 3, ray: 44, speck: 420 } };
  paintBurst(sx, W, H, Bb);
  paintBurst(sx, W, H, A);
  bloom(sx, sky, .5, 14);
  calm(sx, R.x + ow - 30, R.y, R.r, R.b, 70, 130, .92);
  grain(sx, sky, 21, .03);

  /* in front of the glass: a few big soft shards, the chrome mark */
  fgShard(fx, [[R.r - 30, R.y + 12], [R.r + 46, R.y + 122], [R.r + 138, R.y + 186], [R.r + 84, R.y + 150]], { blur: 3.2, tone: .08, from: 2, to: 0, rims: [[2, 1, .75], [1, 0, .5]], fold: [0, 1, 3] });
  fgShard(fx, [[R.r - 28, R.b - 20], [W - 150, H + 6], [W + 8, H + 6], [W + 8, R.b - 48]], { blur: 6, tone: .04, from: 3, to: 1, rims: [[3, 0, .5]], fold: [0, 1, 2] });
  fgShard(fx, [[W + 6, R.y + 60], [W - 96, R.y + 6], [W + 6, R.y + 150]], { blur: 5, tone: .05, from: 1, to: 2, rims: [[1, 2, .4]] });
  fgShard(fx, [[-6, H + 6], [R.x + 20, R.b - 26], [44, H + 6]], { blur: 4, tone: .05, from: 1, to: 0, rims: [[1, 0, .55]] });

  const M = chromeMark(kit.mark, 284, { cx: .66, cy: .5, seed: 31, glints: 4 });
  const mx = core.x - M.w / S * .66, my = core.y - M.h / S * .5;
  paintMark(fx, M, mx, my);

  /* the HUD */
  rimLight(h, chamfer(R, [14, 34, 14, 26]), [{ x: core.x, y: core.y, r: 600, i: 1 }, { x: coreB.x, y: coreB.y, r: 240, i: .85 }], 'shp');

  /* right margin: a cross through the light, two arcs, the brand, the steps, the next lesson, the course */
  h.vline(core.x, R.y + 4, H - 10, .16); h.hline(R.r + 12, W - 40, core.y, .16);
  h.ticks(core.x - 3, R.y + 20, 9, 8, 7, true, .5); h.ticks(core.x - 3, H - 96, 9, 8, 7, true, .5);
  h.arc(core.x, core.y, 182, -164, -108, .6); h.arc(core.x, core.y, 182, 16, 72, .6);
  h.arc(core.x, core.y, 198, -180, 179.9, .22, 1, { 'stroke-dasharray': '1 7' });

  const bx = R.r + 44, by = R.y + 40;
  ringBadge(h.svg, bx, by, 17, '未');
  h.text(bx + 32, by - 3, 'MIMEI', 'wide hot'); h.text(bx + 32, by + 14, '未明 · BEFORE DAWN', 'dim');
  h.path(`M${bx + .5} ${by + 23}V${my + 30}L${mx + 62} ${my + 78}`, .5); h.dot(mx + 62, my + 78, 2);

  const cleared = facts.steps.filter(s => s.cleared).length, sx0 = core.x + 34, sy0 = core.y + 196;
  facts.steps.forEach((st, i) => sv('path', { d: `M${sx0 + i * 11 + 6} ${sy0}h4.5l-6 24h-4.5z`, fill: st.cleared ? '#fff' : 'rgba(2,4,10,.55)', stroke: 'rgba(224,240,255,.95)', 'stroke-width': st.here ? 1.5 : .9 }, h.svg));
  h.text(sx0 + facts.steps.length * 11 + 12, sy0 + 10, `STEPS ${cleared}/${facts.steps.length}`, ''); h.text(sx0 + facts.steps.length * 11 + 12, sy0 + 24, '手順', 'dim');

  if (facts.next) {
    const nx = R.r + 32, ny = R.b - 176, tx = core.x + 104, ty = ny - 46;
    const t1 = h.text(nx, ny - 9, 'NEXT', 'dim'), w1 = t1.getComputedTextLength();
    sv('path', { d: `M${nx + w1 + 6} ${ny - 17}l7 4l-7 4z`, fill: '#fff' }, h.svg);
    const t2 = h.text(nx + w1 + 22, ny - 9, `${facts.next.n} ${facts.next.title.toUpperCase()} · ${facts.next.mins} MIN`, 'hot'), w2 = t2.getComputedTextLength();
    const lx = Math.min(nx + w1 + 22 + w2 + 4, tx - 30);
    h.path(`M${nx} ${ny + .5}H${lx}L${tx} ${ty}`, .7); h.node(tx, ty, 3.5);
    h.ticks(nx, ny + 1, 12, 6, 4, false, .45);
    h.text(nx, ny + 20, '次', 'k', { 'font-size': 13 });
  }

  const ru = courseRuler(h, facts, W - 10, R.y + 30, R.b - 6);
  h.text(W - 8, R.y + 14, `${facts.progress.cps}/${facts.progress.totalCps}`, 'hot', { 'text-anchor': 'end' });

  /* left margin: the moon's name, the date and the clock running up the edge */
  const lm = Math.round(R.x / 2), limb = moon.y + Math.sqrt(Math.max(0, moon.r * moon.r - (lm - moon.x) * (lm - moon.x)));
  ringBadge(h.svg, lm, limb + 62, 16, '月', { rot: 120 });
  h.path(`M${lm + .5} ${limb + 40}V${limb + 4}`, .6); h.dot(lm + .5, limb + 2, 2);
  h.text(0, 0, `${facts.date.toUpperCase()} · ${facts.clock}`, '', { transform: `translate(${lm - 18} ${R.b - 150}) rotate(-90)` });
  h.text(0, 0, 'MOONLIGHT NIGHT SCHOOL', 'dim', { transform: `translate(${lm - 2} ${R.b - 150}) rotate(-90)` });
  [...'月光夜学'].forEach((ch, i) => h.text(lm + 22, limb + 118 + i * 18, ch, 'k', { 'font-size': 13, 'text-anchor': 'middle', opacity: .85 }));
  h.vline(lm + 8, limb + 100, R.b - 150, .22);

  /* the bar's scale */
  h.ticks(0, 33, Math.ceil(W / 8), 8, 3, false, .28, 10, 6);
  if (ru && ru.n !== facts.progress.totalCps) console.error('shatter: ruler has ' + ru.n + ' ticks, the course says ' + facts.progress.totalCps);
}

/* ═══ WORKSPACE 3: the manual and the terminal ════════════════════════════ */
function dress3() {}

function scene3(facts, o) {
  const W = o.vw, H = o.vh;
  const man = rect(document.getElementById('win-man')), tty = rect(document.getElementById('win-tty'));
  const core = { x: Math.round(man.r + 204), y: Math.round(tty.y - 86) };
  const moon = { x: W - 44, y: 60, r: 236, light: [-.7, .5, .5], seed: 9 };
  const { sky, sx, fx, h } = stage(W, H);

  paintBackdrop(sx, W, H, [[core.x, core.y, 640, .5], [moon.x - 160, moon.y + 140, 520, .34]]);
  paintStars(sx, W, H, 12, 170);
  paintMoon(sx, moon);
  const lights = [{ x: core.x, y: core.y, r: 260, i: 1.25 }, { x: moon.x - moon.r * .8, y: moon.y + moon.r * .6, r: 240, i: .34 }];
  paintClouds(sx, W, H, lights, 8, (px, py) => clamp(.8 * gauss2(px, py, core.x + 60, core.y - 70, 340) + .6 * gauss2(px, py, moon.x - 300, moon.y + 120, 250) + .5 * gauss2(px, py, core.x - 80, core.y + 300, 240) + .12));
  const A = { seed: 7331, x: core.x, y: core.y, s: 1, reach: 470, tilt: -.4, uniform: 2.2,
    lobes: [[-.85, .26, 3], [-.2, .2, 2.4], [-2.6, .2, 2.4], [-1.75, .16, 1.2], [2.3, .2, 2.4], [1.2, .22, 2.2], [.5, .18, 1.6]],
    n: { needle: 38, blade: 70, chip: 140, sheet: 9, ray: 88, speck: 1250 } };
  paintBurst(sx, W, H, A);
  bloom(sx, sky, .5, 14);
  calm(sx, man.x, man.y, man.r, man.b, 10, 110, .9);
  grain(sx, sky, 22, .03);

  fgShard(fx, [[man.r - 26, man.b - 18], [man.r + 30, H + 6], [man.r + 150, H + 6], [man.r + 56, man.b - 70]], { blur: 5, tone: .05, from: 3, to: 1, rims: [[0, 3, .5]], fold: [0, 1, 3] });
  fgShard(fx, [[tty.r - 34, tty.y + 16], [W + 6, tty.y - 86], [W + 6, tty.y - 30]], { blur: 3.5, tone: .07, from: 1, to: 0, rims: [[0, 1, .6]] });

  rimLight(h, chamfer(man, [14, 34, 14, 26]), [{ x: core.x, y: core.y, r: 600, i: 1 }], 'shm');
  rimLight(h, chamfer(tty, [30, 12, 30, 12]), [{ x: core.x, y: core.y, r: 520, i: 1 }], 'sht');

  /* the index of man pages */
  const ix = man.r + 52, iy = man.y + 44, row = 19;
  h.text(ix, iy - 20, 'MAN PAGES', 'wide hot'); h.text(ix + 128, iy - 20, `${(facts.sheets.find(s => s.here) || { n: 1 }).n}/${facts.sheets.length}`, 'dim');
  h.vline(ix - 14, iy - 8, iy + row * (facts.sheets.length - 1) + 6, .35);
  facts.sheets.forEach((s, i) => {
    const y = iy + i * row;
    h.hline(ix - 14, ix - (s.here ? 2 : 8), y - 3, s.here ? 1 : .5);
    h.text(ix, y, String(s.n).padStart(2, '0'), s.here ? 'hot' : 'dim');
    h.text(ix + 30, y, s.title.toUpperCase(), s.here ? 'hot' : '');
    h.text(ix + 250, y, s.unit, 'dim', { 'text-anchor': 'end' });
    if (s.here) { h.path(`M${ix - 14} ${Math.round(y - 3) + .5}H${man.r + 1}`, .95); h.node(man.r, y - 2.5, 3.5); }
  });
  ringBadge(h.svg, ix + 290, iy - 2, 17, '索引');

  h.vline(core.x, man.y + 4, tty.y - 6, .16); h.hline(man.r + 10, W - 16, core.y, .16);
  h.arc(core.x, core.y, 150, -150, -96, .6); h.arc(core.x, core.y, 150, 30, 84, .6);
  const lmx = moon.x - moon.r * .72, lmy = moon.y + moon.r * .72;
  ringBadge(h.svg, lmx - 44, lmy + 36, 16, '月', { rot: 30 });
  h.path(`M${lmx - 32} ${lmy + 25}L${lmx - 4} ${lmy}`, .6); h.dot(lmx - 3, lmy - 1, 2);
  h.text(lmx - 70, lmy + 41, `${facts.clock} · ${facts.date.toUpperCase()}`, '', { 'text-anchor': 'end' });
  h.ticks(0, 33, Math.ceil(W / 8), 8, 3, false, .28, 10, 6);
}

/* ── the harness's two hooks ─────────────────────────────────────────────── */
window.__proto = async (facts, o) => {
  document.documentElement.classList.add('sh-on');
  const img = new Image(); img.src = '/assets/crane/mark-snow.webp'; await img.decode(); kit.mark = img;
  await Promise.all([
    document.fonts.load("400 20px 'Michroma'", 'NEXT 2.1 II'),
    document.fonts.load("500 11px 'IBM Plex Mono'", 'NEXT 2.1'),
    document.fonts.load("800 20px 'Shippori Mincho'", '未明月光夜学変数索引端末次手順'),
    document.fonts.load("500 11px 'Noto Sans JP'", '未明月光夜学変数索引端末次手順'),
  ]).catch(() => {});
  /* the frame is pinned at facts.clock, so the bar says the same */
  const clock = document.getElementById('bar-clock');
  if (clock) { const c2 = clock.cloneNode(true); c2.textContent = facts.clock; clock.replaceWith(c2); }
  if (o.ws === 2) dress2(facts); else dress3(facts);
};
window.__protoAfter = async (facts, o) => { if (o.ws === 2) scene2(facts, o); else scene3(facts, o); };
})();
