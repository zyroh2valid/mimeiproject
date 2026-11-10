/* v12 · relic — the reliquary (filigree and bone).
   Everything here is drawn: the filigree grows from spirals, the skull, the wings and the rose are
   original vector art, the grunge is seeded noise. Nothing is embedded or traced. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, D = Math.PI / 180;
  const INK = '#04060a', ICE = '#8fd0ee', ICE_LO = '#6fb6dc', ICE_HI = '#c4e8f8', BONE = '#e8eef2', VIO = '#8f6fd8', VIO_HI = '#c3a6ff';

  /* ── numbers, paths ───────────────────────────────────────────────────── */
  const seeded = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const n1 = v => Math.round(v * 10) / 10;
  const pt = p => n1(p[0]) + ' ' + n1(p[1]);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const poly = (pts, close) => 'M' + pts.map(pt).join('L') + (close ? 'Z' : '');
  /* a path that rounds every corner of a polyline */
  function soft(pts, close) {
    const n = pts.length;
    if (n < 3) return poly(pts, close);
    if (close) {
      let d = 'M' + pt(mid(pts[n - 1], pts[0]));
      for (let i = 0; i < n; i++) d += 'Q' + pt(pts[i]) + ' ' + pt(mid(pts[i], pts[(i + 1) % n]));
      return d + 'Z';
    }
    let d = 'M' + pt(pts[0]);
    for (let i = 1; i < n - 1; i++) d += 'Q' + pt(pts[i]) + ' ' + pt(mid(pts[i], pts[i + 1]));
    return d + 'L' + pt(pts[n - 1]);
  }
  /* a spline through hand-placed points; a third number softens (0) or keeps (1) the corner */
  function crCtl(pts, close, i) {
    const n = pts.length, P = k => pts[close ? (k + n) % n : Math.max(0, Math.min(n - 1, k))];
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const s1 = (p1[2] ?? 1) / 6, s2 = (p2[2] ?? 1) / 6;
    return [p1, [p1[0] + (p2[0] - p0[0]) * s1, p1[1] + (p2[1] - p0[1]) * s1], [p2[0] - (p3[0] - p1[0]) * s2, p2[1] - (p3[1] - p1[1]) * s2], p2];
  }
  function crPath(pts, close) {
    let d = 'M' + pt(pts[0]);
    const segs = close ? pts.length : pts.length - 1;
    for (let i = 0; i < segs; i++) { const c = crCtl(pts, close, i); d += 'C' + pt(c[1]) + ' ' + pt(c[2]) + ' ' + pt(c[3]); }
    return d + (close ? 'Z' : '');
  }
  function crSample(pts, close, per = 10) {
    const out = [], segs = close ? pts.length : pts.length - 1;
    for (let i = 0; i < segs; i++) {
      const [a, b, c, d] = crCtl(pts, close, i);
      for (let j = 0; j < per; j++) { const t = j / per, u = 1 - t; out.push([u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]); }
    }
    if (!close) out.push([pts[pts.length - 1][0], pts[pts.length - 1][1]]);
    return out;
  }
  /* a pen stroke through points: wf(t) is its half-width */
  function quill(pts, wf, sharp) {
    const n = pts.length, A = [], B = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], h = Math.atan2(b[1] - a[1], b[0] - a[0]), w = wf(n > 1 ? i / (n - 1) : 0);
      A.push([pts[i][0] - Math.sin(h) * w, pts[i][1] + Math.cos(h) * w]); B.push([pts[i][0] + Math.sin(h) * w, pts[i][1] - Math.cos(h) * w]);
    }
    const all = A.concat(B.reverse());
    return sharp ? poly(all, true) : soft(all, true);
  }
  const lozenge = (x, y, r, cls = 'h') => `<path class="${cls}" d="M${n1(x)} ${n1(y - r)}L${n1(x + r)} ${n1(y)}L${n1(x)} ${n1(y + r)}L${n1(x - r)} ${n1(y)}Z"/>`;

  /* ── the turtle: a line drawn by its curvature ────────────────────────── */
  function turtle(x, y, ang, segs) {
    const pts = [[x, y]], hs = [ang], ss = [0];
    let s = 0;
    for (const g of segs) {
      const kAt = t => g.r0 !== undefined ? 1 / (g.r0 + (g.r1 - g.r0) * t) : g.k0 + (g.k1 - g.k0) * t;
      let u = 0;
      while (u < g.L - 1e-6) {
        let ds = Math.min(2, Math.max(.3, .13 / Math.max(1e-4, Math.abs(kAt(u / g.L)))));
        ds = Math.min(ds, g.L - u);
        const k = kAt((u + ds / 2) / g.L);
        ang += k * ds / 2; x += Math.cos(ang) * ds; y += Math.sin(ang) * ds; ang += k * ds / 2;
        u += ds; s += ds; pts.push([x, y]); hs.push(ang); ss.push(s);
      }
    }
    return { pts, hs, ss, len: s, end: [x, y], ang };
  }
  const at = (tr, t) => { const s = t * tr.len; let i = 0; while (i < tr.ss.length - 1 && tr.ss[i] < s) i++; return { p: tr.pts[i], h: tr.hs[i] }; };
  /* a ribbon along a turtle line: wa on the side it turns toward, wb on the other */
  function band(tr, wa, wb = wa) {
    const A = [], B = [];
    for (let i = 0; i < tr.pts.length; i++) {
      const p = tr.pts[i], h = tr.hs[i], t = tr.len ? tr.ss[i] / tr.len : 0, nx = -Math.sin(h), ny = Math.cos(h), a = wa(t), b = wb(t);
      A.push([p[0] + nx * a, p[1] + ny * a]); B.push([p[0] - nx * b, p[1] - ny * b]);
    }
    return soft(A.concat(B.reverse()), true);
  }
  /* a spiral that shrinks by `ratio` each full turn */
  function curl(r0, turns, dir = 1, ratio = .45) {
    const a = -Math.log(ratio) / TAU, r1 = r0 * Math.pow(ratio, turns);
    return { L: (r0 - r1) / a, r0: dir * r0, r1: dir * r1 };
  }

  /* ── the filigree's words: leaf, scroll, vine, sprig ──────────────────── */
  const newG = () => ({ a: [], b: [], c: [] });
  const fin = G => G.a.join('') + G.b.join('') + G.c.join('');

  function addLeaf(G, o) {
    const len = o.len, bend = o.bend || 0;
    const tr = turtle(o.x, o.y, o.ang, [{ L: len, k0: bend / (2 * len), k1: 3 * bend / (2 * len) }]);
    const wid = o.wid ?? len * .25, lobes = o.lobes ?? (len > 17 ? 3 : 0), notch = o.notch ?? .4;
    const prof = t => wid * Math.pow(t, .55) * Math.pow(1 - t, .8) / .4015;
    const outer = t => prof(t) * (lobes ? 1 - notch * (1 - Math.pow(Math.abs(Math.sin(Math.PI * lobes * t)), .55)) : 1);
    const inner = t => prof(t) * .7;
    G.a.push(`<path class="f" d="${bend >= 0 ? band(tr, inner, outer) : band(tr, outer, inner)}"/>`);
    if (len > 9) G.b.push(`<path class="v" d="${poly(tr.pts.filter((_, i) => { const t = tr.ss[i] / tr.len; return t > .1 && t < .74; }))}"/>`);
    return tr;
  }

  function addScroll(G, rnd, o) {
    const dir = o.dir, w = o.w ?? 2;
    const tr = turtle(o.x, o.y, o.a, (o.pre || []).concat([curl(o.r, o.turns ?? 1.45, dir, o.ratio ?? .45)]));
    G.a.push(`<path class="f" d="${band(tr, t => w * (.7 + .3 * Math.min(1, t / .18)) * (1 - .72 * Math.pow(t, 1.4)))}"/>`);
    if (w >= 2.1) G.b.push(`<path class="k" d="${band(tr, t => (t > .05 && t < .6) ? w * .3 * Math.sin(Math.PI * (t - .05) / .55) : 0)}"/>`);
    G.c.push(`<circle class="h" cx="${n1(tr.end[0])}" cy="${n1(tr.end[1])}" r="${n1(Math.max(1, w * .92))}"/>`);
    const nl = o.leaves ?? 2, L0 = o.leaf ?? o.r * .9;
    for (let i = 0; i < nl; i++) {
      const q = at(tr, (o.lt0 ?? .1) + i * (o.ldt ?? .16));
      addLeaf(G, { x: q.p[0], y: q.p[1], ang: q.h - dir * (50 + rnd() * 14) * D, len: L0 * (1 - .28 * i) * (.9 + rnd() * .2), bend: dir * (1.1 + rnd() * .4) });
    }
    return tr;
  }

  /* a scroll placed by its heart: centre, first radius, where on that circle it starts; a stem may run to it */
  function curlAt(G, rnd, o) {
    const dir = o.dir, r = o.r, ph = o.phi * D, psi = Math.atan(-Math.log(o.ratio ?? .45) / TAU);
    const sx = o.cx + r * Math.cos(ph), sy = o.cy + r * Math.sin(ph), a = ph + dir * (Math.PI / 2 + psi), w = o.w ?? 2;
    if (o.from) {
      const [fx, fy, fa] = o.from, d = Math.hypot(sx - fx, sy - fy) * (o.tension ?? .4), fh = fa * D;
      const c1 = [fx + Math.cos(fh) * d, fy + Math.sin(fh) * d], c2 = [sx - Math.cos(a) * d, sy - Math.sin(a) * d];
      const pts = [], N = Math.max(8, Math.round(d * 1.2));
      for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; pts.push([u * u * u * fx + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * sx, u * u * u * fy + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * sy]); }
      const w0 = o.w0 ?? w * .5;
      G.a.push(`<path class="f" d="${quill(pts, t => w0 + (w * .7 - w0) * t)}"/>`);
    }
    return addScroll(G, rnd, { ...o, x: sx, y: sy, a });
  }

  /* a rinceau: the stem undulates; at each turn a scroll curls off into the hollow, with a leaf in the fork */
  function addVine(G, rnd, o) {
    let { x, y, a: ang, r, dir, n, decay = .86, w = 1.8, sweep = 128, bias = 0, turns = 1.4 } = o;
    for (let i = 0; i < n; i++) {
      const R = r * Math.pow(decay, i), ww = Math.max(.75, w * Math.pow(decay, i * .7)), Ra = R * 1.2;
      const th = ((i ? 1 : .5) * sweep + dir * bias) * D * (.94 + rnd() * .12);
      const arc = turtle(x, y, ang, [{ L: Ra * th, k0: dir / Ra, k1: dir / Ra }]);
      G.a.push(`<path class="f" d="${band(arc, t => ww * (1 - .12 * t))}"/>`);
      const q = at(arc, .5);
      addLeaf(G, { x: q.p[0], y: q.p[1], ang: q.h - dir * 58 * D, len: R * .78, bend: dir * 1.1 });
      addScroll(G, rnd, { x: arc.end[0], y: arc.end[1], a: arc.ang, r: R * .8, dir, w: ww * .95, turns, leaves: R > 9 ? 2 : 1, leaf: R * .7 });
      addLeaf(G, { x: arc.end[0], y: arc.end[1], ang: arc.ang - dir * 8 * D, len: R * .95, bend: -dir * .7 });
      x = arc.end[0]; y = arc.end[1]; ang = arc.ang; dir = -dir;
    }
    const rr = r * Math.pow(decay, n);
    const tip = addScroll(G, rnd, { x, y, a: ang, r: rr * .9, dir, w: Math.max(.7, w * Math.pow(decay, n * .7)), turns: 1.2, leaves: 1, leaf: rr * .6 });
    return tip;
  }

  /* a hanging stem, leaves in pairs, a drop and three beads at its end */
  function addSprig(G, rnd, o) {
    const k = o.k ?? 0, lf = o.leaf ?? 12, n = o.n ?? 4;
    const tr = turtle(o.x, o.y, o.a, [{ L: o.len, k0: k, k1: k * 1.5 }]);
    G.a.push(`<path class="f" d="${band(tr, t => (o.w ?? 1.1) * (1 - .6 * t))}"/>`);
    for (let i = 0; i < n; i++) {
      const q = at(tr, .12 + i * (.7 / n)), L = lf * (1 - .5 * i / n);
      for (const sd of [-1, 1]) addLeaf(G, { x: q.p[0], y: q.p[1], ang: q.h + sd * (42 - i * 3) * D, len: L, bend: -sd * .9, lobes: 0 });
    }
    addLeaf(G, { x: tr.end[0], y: tr.end[1], ang: tr.ang, len: lf * 1.15, wid: lf * .38, bend: 0, lobes: 0 });
    for (let i = 1; i <= 3; i++) G.c.push(`<circle class="h" cx="${n1(tr.end[0] + Math.cos(tr.ang) * (lf * 1.15 + i * 5))}" cy="${n1(tr.end[1] + Math.sin(tr.ang) * (lf * 1.15 + i * 5))}" r="${n1(1.5 - i * .32)}"/>`);
    return tr;
  }

  const rosette = (x, y, r) => {
    let s = `<circle class="f" cx="${x}" cy="${y}" r="${r}"/><circle class="k" cx="${x}" cy="${y}" r="${n1(r * .68)}" style="opacity:1"/>`;
    for (let i = 0; i < 6; i++) s += `<circle class="h" cx="${n1(x + Math.cos(i * TAU / 6) * r * .38)}" cy="${n1(y + Math.sin(i * TAU / 6) * r * .38)}" r="${n1(r * .2)}"/>`;
    return s + `<circle class="f" cx="${x}" cy="${y}" r="${n1(r * .16)}"/>`;
  };

  /* ── the corner piece: two arms of rinceau from a knot ────────────────── */
  /* local frame: the corner at 0,0; x runs along one edge, y along the other; the pane is the +,+ quarter */
  function cornerPiece(rnd, o = {}) {
    const G = newG(), r = o.r ?? 14;
    addVine(G, rnd, { x: 20, y: 5, a: 0, r, dir: 1, n: o.nx ?? 5, w: 1.9 });
    addVine(G, rnd, { x: 5, y: 20, a: 90 * D, r, dir: -1, n: o.ny ?? 5, w: 1.9 });
    addLeaf(G, { x: 3, y: 3, ang: 45 * D, len: r * 2.4, wid: r * .62, bend: 0, lobes: 4 });
    addLeaf(G, { x: 4, y: 3, ang: 14 * D, len: r * 1.7, bend: -.8, lobes: 3 });
    addLeaf(G, { x: 3, y: 4, ang: 76 * D, len: r * 1.7, bend: .8, lobes: 3 });
    addScroll(G, rnd, { x: 14, y: 2, a: 180 * D, r: r * .7, dir: 1, w: 1.8, turns: 1.3, leaves: 1 });
    addScroll(G, rnd, { x: 2, y: 14, a: 270 * D, r: r * .7, dir: -1, w: 1.8, turns: 1.3, leaves: 1 });
    G.c.push(`<circle class="h" cx="1" cy="1" r="2.6"/>`);
    return fin(G);
  }

  /* ── feathers and wings ───────────────────────────────────────────────── */
  function feather(o) {
    const k = o.bend / o.len;
    const tr = turtle(o.x, o.y, o.ang, [{ L: o.len, k0: k * .4, k1: k * 1.6 }]);
    const w = t => o.wid * Math.min(1, Math.pow(t / .14, .6)) * Math.pow(Math.max(0, 1 - Math.pow(t, 3)), .62);
    return `<path d="${band(tr, w)}" fill="${o.fill}" stroke="${INK}" stroke-width=".7" stroke-linejoin="round"/>`
      + `<path d="${band(tr, w, () => 0)}" fill="${INK}" opacity=".2"/>`
      + `<path d="${poly(tr.pts.filter((_, i) => tr.ss[i] / tr.len < .9))}" fill="none" stroke="${INK}" stroke-opacity=".6" stroke-width=".5"/>`;
  }
  /* a right wing, its shoulder at 0,0, rising up and out; three tiers */
  function wing(rnd) {
    const arm = u => { const v = 1 - u; return [2 * v * u * 30 + u * u * 86, 2 * v * u * -52 + u * u * -74]; };
    const tiers = [
      { n: 10, u0: 1, u1: .1, a0: -44, a1: 14, l0: 78, l1: 34, w: .13, fill: ICE_LO, bend: .24 },
      { n: 8, u0: .97, u1: .08, a0: -38, a1: 22, l0: 38, l1: 22, w: .2, fill: ICE, bend: .2 },
      { n: 7, u0: .92, u1: .06, a0: -30, a1: 32, l0: 18, l1: 13, w: .3, fill: ICE_HI, bend: .16 },
    ];
    let out = '';
    for (const T of tiers) {
      for (let j = T.n - 1; j >= 0; j--) {
        const f = j / (T.n - 1), u = T.u0 + (T.u1 - T.u0) * f, [x, y] = arm(u);
        const ang = (T.a0 + (T.a1 - T.a0) * Math.pow(f, 1.15) + (rnd() - .5) * 3) * D, len = (T.l0 + (T.l1 - T.l0) * f) * (.97 + rnd() * .06);
        out += feather({ x, y, ang, len, wid: len * T.w * .5, bend: T.bend, fill: T.fill });
      }
    }
    return out;
  }

  /* ── the skull: three-quarter view, no lower jaw. Drawn in a 1000 by 900 space ── */
  const SK = {
    out: [[480, 60], [360, 72], [250, 112], [152, 190], [86, 300], [62, 410], [78, 510], [122, 590], [168, 636, .7], [186, 684, .5], [214, 652, .5], [232, 626, .7], [290, 622], [340, 632, .7], [376, 672], [410, 716], [436, 752, .6], [500, 770], [570, 782], [650, 786], [730, 780], [790, 766], [830, 742, .6], [838, 700], [846, 660], [866, 620], [884, 580], [876, 548, .7], [868, 500], [876, 450], [892, 410, .7], [880, 360], [860, 300], [822, 222], [760, 150], [680, 100], [580, 68]],
    eyeN: [[372, 392, .8], [430, 360], [520, 350], [590, 368, .7], [612, 420], [606, 480], [578, 528, .8], [500, 546], [420, 534], [372, 492], [356, 440]],
    eyeF: [[712, 378, .8], [770, 362], [826, 378], [846, 430], [838, 490], [806, 532], [752, 540, .8], [712, 500], [700, 440]],
    nose: [[660, 548, .5], [628, 586], [604, 640], [612, 686, .6], [648, 678], [664, 696, .4], [682, 678], [716, 684, .6], [724, 640], [700, 588]],
    fossa: [[318, 400, .8], [280, 392], [226, 420], [192, 476], [188, 540], [214, 580], [280, 592], [330, 596, .7], [322, 540], [312, 470]],
    cheek: [[352, 640], [420, 632], [470, 660], [484, 720], [452, 756], [410, 716], [376, 672]],
    back: [[100, 330], [150, 440], [200, 520], [262, 580], [232, 626], [214, 652], [186, 684], [168, 636], [122, 590], [78, 510], [62, 410], [70, 340]],
    gum: [[436, 752], [500, 770], [570, 782], [650, 786], [730, 780], [790, 766], [830, 742]],
    teeth: [[442, 484, 46, 'm'], [487, 532, 50, 'm'], [536, 568, 50, 'p'], [571, 604, 52, 'p'], [608, 642, 64, 'c'], [646, 680, 54, 'i'], [684, 724, 60, 'i'], [728, 762, 58, 'i'], [766, 790, 50, 'i'], [793, 812, 54, 'c'], [815, 828, 40, 'p']],
  };
  function skull(rnd) {
    const gum = x => { const g = SK.gum; for (let i = 0; i < g.length - 1; i++) if (x <= g[i + 1][0]) return g[i][1] + (g[i + 1][1] - g[i][1]) * (x - g[i][0]) / (g[i + 1][0] - g[i][0]); return g[g.length - 1][1]; };
    const out = crPath(SK.out, true), dark = '#05070b', line = '#18212a';
    let s = `<defs><clipPath id="rq-sk-clip"><path d="${out}"/></clipPath>`
      + `<pattern id="rq-sk-h1" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-36)"><rect width="12" height="3.6" fill="#33424f"/></pattern>`
      + `<pattern id="rq-sk-h2" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(52)"><rect width="11" height="3.2" fill="#33424f"/></pattern></defs>`;
    s += `<path d="${out}" fill="${BONE}"/>`;
    s += `<g clip-path="url(#rq-sk-clip)">`;
    s += `<path d="${out}" fill="#aebfcc"/><path d="${out}" fill="url(#rq-sk-h1)"/><path d="${out}" fill="${BONE}" transform="translate(24 -20)"/>`;
    s += `<path d="${crPath(SK.back, true)}" fill="url(#rq-sk-h1)" opacity=".75"/>`;
    s += `<path d="${crPath(SK.fossa, true)}" fill="#8da2b2"/><path d="${crPath(SK.fossa, true)}" fill="url(#rq-sk-h2)"/>`;
    s += `<path d="${crPath(SK.cheek, true)}" fill="url(#rq-sk-h2)" opacity=".85"/>`;
    s += `</g>`;
    for (const k of ['eyeN', 'eyeF', 'nose']) s += `<path d="${crPath(SK[k], true)}" fill="${dark}"/>`;
    s += `<ellipse cx="190" cy="598" rx="9" ry="13" fill="${dark}"/>`;
    /* teeth */
    for (const [xa, xb, h, kind] of SK.teeth) {
      const ya = gum(xa) - 4, yb = gum(xb) - 4, w = xb - xa, cx = (xa + xb) / 2, yt = (ya + yb) / 2;
      const p = kind === 'c' ? [[xa, ya, .5], [cx, yt - 5], [xb, yb, .5], [xb + 1, yb + h * .55], [cx + w * .1, yt + h, .5], [xa - 1, ya + h * .6]]
        : kind === 'm' ? [[xa, ya, .5], [cx, yt - 4], [xb, yb, .5], [xb + 2, yb + h * .6], [xb - w * .12, yb + h, .7], [cx, yt + h * .9, .7], [xa + w * .12, ya + h, .7], [xa - 2, ya + h * .6]]
          : [[xa, ya, .5], [cx, yt - 5], [xb, yb, .5], [xb + 1.5, yb + h * .6], [xb - w * .14, yb + h, .6], [xa + w * .14, ya + h, .6], [xa - 1.5, ya + h * .6]];
      s += `<path d="${crPath(p, true)}" fill="${BONE}" stroke="${dark}" stroke-width="3.4" stroke-linejoin="round"/>`;
      s += `<path d="M${n1(xa - 1)} ${n1(ya + 2)}L${n1(xa - 3)} ${n1(ya - 16)}" stroke="${line}" stroke-width="2.6" stroke-linecap="round" opacity=".7"/>`;
    }
    /* the pen: sutures, the edges of planes, cracks */
    const pen = (pts, w, o = 1) => { s += `<path d="${quill(crSample(pts, false, 8), t => w * Math.sin(Math.PI * Math.min(1, t * 1.15 + .04)) + .6)}" fill="${line}" opacity="${o}"/>`; };
    const wig = (pts, amp) => pts.map((p, i) => [p[0] + (i % 2 ? amp : -amp), p[1] + (rnd() - .5) * amp]);
    pen(wig([[500, 62], [486, 100], [470, 138], [455, 176], [438, 214], [420, 252], [400, 290], [380, 326], [358, 360], [334, 388]], 5), 2.4, .8);
    pen([[380, 520], [356, 560], [344, 604], [340, 632]], 3.4);
    pen([[330, 392], [290, 360], [236, 362], [186, 400], [158, 450]], 2.2, .55);
    pen([[628, 398], [640, 470], [652, 548]], 2.4, .7);
    pen([[690, 410], [680, 480], [670, 548]], 2, .6);
    pen([[590, 566], [560, 610], [520, 640], [470, 652]], 2.4, .6);
    const crack = (x, y, ang, len, w) => {
      const pts = [[x, y]]; let a = ang, d = 0;
      while (d < len) { const st = 12 + rnd() * 22; a += (rnd() - .5) * 1.4; a += (ang - a) * .4; x += Math.cos(a) * st; y += Math.sin(a) * st; d += st; pts.push([x, y]); }
      s += `<path d="${quill(pts, t => w * (1 - t) + .5, true)}" fill="${dark}"/>`;
      return pts;
    };
    const c1 = crack(642, 84, 82 * D, 190, 4.6); crack(c1[3][0], c1[3][1], 140 * D, 70, 2.6);
    crack(468, 352, -100 * D, 90, 3.4);
    crack(150, 300, 20 * D, 110, 3);
    return s;
  }

  /* ── the rose ─────────────────────────────────────────────────────────── */
  function rose(rnd, R) {
    let s = `<defs>`;
    const grad = (id, r0, r1) => { s += `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${n1(r1)}"><stop offset="${n1(r0 / r1)}" stop-color="#2c1f58"/><stop offset="${n1(r0 / r1 + (1 - r0 / r1) * .55)}" stop-color="${VIO}"/><stop offset="1" stop-color="${VIO_HI}"/></radialGradient>`; };
    const rings = [[5, .5, 1, .8, .3], [5, .3, .74, .82, .3 + TAU / 10], [4, .14, .5, .95, .9], [3, .03, .3, 1.15, .2]];
    rings.forEach((g, i) => grad('rq-rose' + i, R * g[1], R * g[2]));
    s += `</defs>`;
    rings.forEach((g, gi) => {
      const [n, a0, a1, half, off] = g, r0 = R * a0, r1 = R * a1, m = 14;
      for (let i = 0; i < n; i++) {
        const a = off + i * TAU / n + (rnd() - .5) * .22, pts = [], lip = [], ph = rnd() * 6;
        const edge = u => r1 * (1 - .16 * u * u * u * u) * (1 + .05 * Math.sin(u * 4 + ph));
        for (let j = 0; j <= m; j++) { const u = j / m * 2 - 1; pts.push([Math.cos(a + u * half) * edge(u), Math.sin(a + u * half) * edge(u)]); }
        for (let j = m; j >= 0; j--) { const u = j / m * 2 - 1; pts.push([Math.cos(a + u * half * .9) * r0, Math.sin(a + u * half * .9) * r0]); }
        for (let j = 2; j <= m - 2; j++) { const u = j / m * 2 - 1; lip.push([Math.cos(a + u * half) * edge(u) * .9, Math.sin(a + u * half) * edge(u) * .9]); }
        s += `<path d="${soft(pts, true)}" fill="url(#rq-rose${gi})" stroke="#140e2a" stroke-width=".8" stroke-linejoin="round"/>`;
        s += `<path d="${soft(lip)}" fill="none" stroke="#e6dbff" stroke-opacity=".6" stroke-width=".6"/>`;
      }
    });
    const sp = turtle(R * .1, 0, 90 * D, [curl(R * .1, 1.5, 1, .5)]);
    s += `<path d="${poly(sp.pts)}" fill="none" stroke="#140e2a" stroke-width=".9" stroke-linecap="round"/>`;
    return s;
  }

  /* ── grunge: blots, spatter, drips ────────────────────────────────────── */
  function blob(rnd, cx, cy, r, k = .4, n = 13) {
    const pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (1 + (rnd() - .5) * 2 * k); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * (.7 + rnd() * .5)]); }
    return `<path d="${soft(pts, true)}"/>`;
  }
  function spatter(rnd, cx, cy, sx, sy, n, o = {}) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = Math.pow(rnd(), o.pow ?? 1.5), r = (o.r0 ?? .4) + Math.pow(rnd(), 5) * (o.r1 ?? 5);
      s += `<circle cx="${n1(cx + Math.cos(a) * d * sx)}" cy="${n1(cy + Math.sin(a) * d * sy)}" r="${n1(r)}" opacity="${n1(.3 + rnd() * .7)}"/>`;
    }
    return s;
  }
  const drip = (x, y, len, w) => `<path d="M${n1(x - w)} ${n1(y)}L${n1(x + w)} ${n1(y)}L${n1(x + w * .45)} ${n1(y + len)}L${n1(x - w * .45)} ${n1(y + len)}Z"/><circle cx="${n1(x)}" cy="${n1(y + len)}" r="${n1(w * .95)}"/>`;

  /* the filters and masks every layer shares */
  function defs(W, H) {
    return `<defs>
      <filter id="rq-wearF" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7" result="a"/>
        <feColorMatrix in="a" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -10 0 0 0 3.9" result="sp"/>
        <feTurbulence type="fractalNoise" baseFrequency=".03 .55" numOctaves="2" seed="4" result="b"/>
        <feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -16 0 0 5.2" result="sc"/>
        <feMerge><feMergeNode in="sp"/><feMergeNode in="sc"/></feMerge>
      </filter>
      <mask id="rq-wear" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#fff"/><rect width="${W}" height="${H}" filter="url(#rq-wearF)"/></mask>
      <filter id="rq-ragged" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="4" seed="21" result="t"/>
        <feDisplacementMap in="SourceGraphic" in2="t" scale="46" xChannelSelector="R" yChannelSelector="G" result="d"/>
        <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="9" result="g"/>
        <feColorMatrix in="g" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  9 0 0 0 -3.4" result="gm"/>
        <feComposite in="d" in2="gm" operator="in"/>
      </filter>
      <filter id="rq-wash" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="3" seed="5" result="t"/>
        <feDisplacementMap in="SourceGraphic" in2="t" scale="30" xChannelSelector="R" yChannelSelector="G"/>
        <feGaussianBlur stdDeviation="1.1"/>
      </filter>
      <radialGradient id="rq-halo"><stop offset="0" stop-color="${ICE}" stop-opacity=".1"/><stop offset="1" stop-color="${ICE}" stop-opacity="0"/></radialGradient>
    </defs>`;
  }

  /* ── the crest: wings, scrollwork, the skull, the rose. Origin at the skull's middle ── */
  function crestHalf(rnd) {
    const Gd = newG(), G = newG();
    curlAt(Gd, rnd, { cx: 134, cy: 78, r: 44, phi: 205, dir: -1, from: [36, 36, 15], w: 4.4, turns: 1.3, leaves: 3, leaf: 34 });
    curlAt(Gd, rnd, { cx: 66, cy: 176, r: 32, phi: 190, dir: 1, from: [4, 206, -20], w: 3.6, turns: 1.3, leaves: 3, leaf: 26 });
    curlAt(Gd, rnd, { cx: 152, cy: -14, r: 24, phi: 200, dir: 1, from: [84, 34, -40], w: 3.2, turns: 1.3, leaves: 2, leaf: 24 });
    curlAt(G, rnd, { cx: 118, cy: 26, r: 30, phi: 200, dir: 1, from: [38, 98, -8], w: 2.6, turns: 1.45, leaves: 3, leaf: 26 });
    curlAt(G, rnd, { cx: 100, cy: 126, r: 26, phi: 200, dir: -1, from: [38, 102, 14], w: 2.4, turns: 1.45, leaves: 3, leaf: 22 });
    curlAt(G, rnd, { cx: 104, cy: -42, r: 16, phi: 160, dir: 1, from: [89, 14, -98], w: 1.8, turns: 1.4, leaves: 2, leaf: 15 });
    curlAt(G, rnd, { cx: 168, cy: 42, r: 13, phi: 250, dir: 1, from: [128, -3, 22], w: 1.6, turns: 1.3, leaves: 1, leaf: 12 });
    curlAt(G, rnd, { cx: 34, cy: -93, r: 11, phi: 60, dir: -1, from: [37, -66, -78], w: 1.6, turns: 1.3, leaves: 1, leaf: 11 });
    curlAt(G, rnd, { cx: 30, cy: 168, r: 15, phi: 200, dir: 1, from: [0, 188, -38], w: 1.8, turns: 1.4, leaves: 2, leaf: 14 });
    curlAt(G, rnd, { cx: 56, cy: 198, r: 11, phi: 200, dir: -1, from: [18, 178, 28], w: 1.5, turns: 1.3, leaves: 1, leaf: 11 });
    for (const [a, l] of [[-44, 26], [2, 34], [46, 26]]) addLeaf(G, { x: 52, y: 100, ang: a * D, len: l, bend: a < 0 ? -.5 : .5, lobes: 3 });
    addSprig(G, rnd, { x: 170, y: 54, a: 94 * D, len: 84, leaf: 12, n: 4, k: .002 });
    return { deep: fin(Gd), main: fin(G) };
  }
  function crest(seed = 7) {
    const R = crestHalf(seeded(seed)), L = crestHalf(seeded(seed + 1));
    const Gc = newG(), rnd = seeded(seed + 2);
    addSprig(Gc, rnd, { x: 0, y: 192, a: 90 * D, len: 78, leaf: 15, n: 4 });
    for (const a of [62, 118]) addLeaf(Gc, { x: 0, y: 190, ang: a * D, len: 24, bend: a < 90 ? -.6 : .6, lobes: 3 });
    Gc.c.push(rosette(-22, 228, 5.5), rosette(22, 228, 5.5));
    const sk = .2, wingT = 'translate(52 -24) scale(1.12)';
    return `<g class="rq-deep rq-glow">${R.deep}<g transform="scale(-1 1)">${L.deep}</g></g>`
      + `<g class="rq-glow"><g transform="${wingT}">${wing(seeded(seed + 3))}</g><g transform="scale(-1 1) ${wingT}">${wing(seeded(seed + 4))}</g></g>`
      + `<g class="rq-glow">${R.main}<g transform="scale(-1 1)">${L.main}</g>${fin(Gc)}</g>`
      + `<g transform="translate(${-480 * sk} ${-440 * sk}) scale(${sk})">${skull(seeded(seed + 5))}</g>`
      + `<g transform="translate(-6 112)">${rose(seeded(seed + 6), 30)}</g>`;
  }

  /* ── small ornaments for the page ─────────────────────────────────────── */
  function flourish(w = 300) {
    const G = newG(), rnd = seeded(5);
    const tr = turtle(22, 9, 0, [{ L: w - 44, k0: 0, k1: 0 }]);
    G.a.push(`<path class="f" d="${band(tr, t => 1.05 * (1 - .92 * t))}"/>`);
    addScroll(G, rnd, { x: 24, y: 9, a: 180 * D, r: 6, dir: 1, w: 1.3, turns: 1.25, leaves: 0 });
    addLeaf(G, { x: 22, y: 9, ang: 150 * D, len: 12, bend: 1, lobes: 0 });
    G.c.push(lozenge(50, 9, 3.6));
    for (let i = 0; i < 3; i++) G.c.push(`<circle class="h" cx="${w - 16 + i * 5}" cy="9" r="${n1(1.3 - i * .3)}"/>`);
    return `<svg class="rq-art rq-rule" width="${w}" height="20" viewBox="0 0 ${w} 20">${fin(G)}</svg>`;
  }
  function fleuron() {
    const G = newG(), rnd = seeded(9);
    addScroll(G, rnd, { x: 11, y: 11, a: 180 * D, r: 4.6, dir: 1, w: 1.2, turns: 1.2, leaves: 0 });
    addLeaf(G, { x: 10, y: 11, ang: -12 * D, len: 16, wid: 5, bend: .7, lobes: 0 });
    addLeaf(G, { x: 10, y: 11, ang: 38 * D, len: 9, bend: -.6, lobes: 0 });
    return `<svg class="rq-art rq-fl" width="28" height="20" viewBox="0 0 28 20">${fin(G)}</svg>`;
  }
  function arrow(w = 150) {
    const G = newG(), rnd = seeded(3);
    const tr = turtle(8, 8, 0, [{ L: w - 30, k0: 0, k1: 0 }]);
    G.a.push(`<path class="f" d="${band(tr, t => .35 + .8 * t)}"/>`);
    addLeaf(G, { x: w - 24, y: 8, ang: 0, len: 16, wid: 4.6, bend: 0, lobes: 0 });
    addScroll(G, rnd, { x: w - 24, y: 8, a: 200 * D, r: 4.5, dir: 1, w: 1, turns: 1.1, leaves: 0 });
    addScroll(G, rnd, { x: w - 24, y: 8, a: 160 * D, r: 4.5, dir: -1, w: 1, turns: 1.1, leaves: 0 });
    for (let i = 0; i < 3; i++) G.c.push(`<circle class="h" cx="${n1(2 + i * 3)}" cy="8" r="${n1(.6 + i * .2)}"/>`);
    return `<svg class="rq-art" width="${w}" height="16" viewBox="0 0 ${w} 16">${fin(G)}</svg>`;
  }

  const layer = (host, id, before) => { const d = document.createElement('div'); d.id = id; d.className = 'rq-layer'; before ? host.insertBefore(d, before) : host.appendChild(d); return d; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ── workspace 2 ──────────────────────────────────────────────────────── */
  function ws2(facts) {
    const study = document.getElementById('study'), read = study.querySelector('.rd-read');
    const W = innerWidth, H = innerHeight, top = study.getBoundingClientRect().top, r = read.getBoundingClientRect();
    const col = { x0: r.right + 12, x1: W - 12 }, cx = Math.round((col.x0 + col.x1) / 2), cy = 268;
    const rnd = seeded(1903);
    const svg = (inner) => `<svg class="rq-art" width="${W}" height="${H - top}" viewBox="0 ${top} ${W} ${H - top}">${inner}</svg>`;

    /* behind the glass: halo, watermark, ink, a few lines of handwriting */
    const Gw = newG();
    curlAt(Gw, rnd, { cx: cx - 20, cy: cy + 250, r: 150, phi: 30, dir: 1, from: [cx + 230, cy + 520, 250], w: 10, turns: 1.2, leaves: 4, leaf: 90 });
    let blots = '';
    for (const [x, y, rr] of [[cx - 110, cy - 30, 60], [cx + 120, cy + 10, 52], [cx - 60, cy + 150, 46], [cx + 150, cy - 120, 30], [W - 30, H - 60, 70], [col.x0 + 40, top + 30, 34]]) blots += blob(rnd, x, y, rr, .45);
    let dots = spatter(rnd, cx - 120, cy - 10, 150, 130, 150) + spatter(rnd, cx + 130, cy + 20, 130, 150, 130) + spatter(rnd, cx, cy + 190, 190, 110, 120)
      + spatter(rnd, W - 40, H - 70, 150, 130, 110) + spatter(rnd, col.x0 + 50, top + 40, 110, 80, 60);
    for (const [x, y, l, w] of [[cx - 150, cy + 40, 90, 1.6], [cx + 164, cy + 60, 130, 1.3], [cx - 96, cy + 180, 60, 1.1], [W - 70, H - 150, 80, 1.5], [cx + 60, cy + 250, 44, 1]]) dots += drip(x, y, l, w);
    const words = [facts.steps[0] && facts.steps[0].title, facts.steps[3] && facts.steps[3].title, facts.cpsHere.words[2]].filter(Boolean);
    const hand = words.map((t, i) => `<text class="rq-hand" x="${cx - 176 + i * 16}" y="${cy + 262 + i * 27}">${esc(t)}</text>`).join('');
    const back = layer(study, 'rq-back', study.querySelector('.rd-stage'));
    back.innerHTML = svg(defs(W, H)
      + `<circle cx="${cx}" cy="${cy}" r="330" fill="url(#rq-halo)"/>`
      + `<g class="rq-wm">${fin(Gw)}</g>`
      + `<g class="rq-grunge" opacity=".5" filter="url(#rq-ragged)">${blots}</g>`
      + `<g class="rq-grunge" opacity=".62">${dots}</g>`
      + `<g transform="rotate(-8 ${cx} ${cy + 280})">${hand}</g>`);

    /* in front: the corner pieces and the crest */
    const tl = `<g class="rq-glow" transform="translate(${r.left} ${r.top})">${cornerPiece(seeded(11), { nx: 6, ny: 6 })}</g>`;
    const br = `<g class="rq-glow" transform="translate(${r.right} ${r.bottom}) scale(-1 -1)">${cornerPiece(seeded(12), { nx: 6, ny: 7 })}</g>`;
    const front = layer(study, 'rq-front');
    front.innerHTML = svg(`<g mask="url(#rq-wear)">${tl}${br}<g transform="translate(${cx} ${cy}) scale(1.02)">${crest(7)}</g></g>`)
      + `<div class="rq-cap" style="left:${col.x0}px;width:${col.x1 - col.x0}px;top:${cy + 372 - top}px">
           <p class="a"><span><b>${facts.progress.cps}</b> of <b>${facts.progress.totalCps}</b> checkpoints</span></p>
           <p class="b">Unit ${esc(facts.unit.roman)} · ${esc(facts.unit.label)} · ${facts.unit.reached} of ${facts.unit.cps}</p>
         </div>`
      + (facts.next ? `<div class="rq-next" style="left:${col.x0}px;width:${col.x1 - col.x0}px;top:${cy + 452 - top}px">
           <span class="s">next</span><span class="l"><b>${esc(facts.next.n)}</b>${esc(facts.next.title)}</span>${arrow(170)}
         </div>` : '');

    /* on the page: the rule under the title, a fleuron beside each heading */
    const h1 = study.querySelector('.quest-head h1');
    if (h1 && !study.querySelector('.quest-head .rq-rule')) h1.insertAdjacentHTML('afterend', flourish(320));
    study.querySelectorAll('.doc .step > h2').forEach(h => { if (!h.querySelector('.rq-fl')) h.insertAdjacentHTML('afterbegin', fleuron()); });
  }

  function ws3() { /* next */ }

  /* ── the sheet: the drawings alone, large, to be judged ───────────────── */
  function sheet() {
    const d = document.createElement('div');
    d.id = 'rq-sheet';
    d.innerHTML = `<svg class="rq-art" width="1440" height="900" viewBox="0 0 1440 900">${defs(1440, 900)}
      <g mask="url(#rq-wear)">
        <g transform="translate(10 40) scale(.74)">${skull(seeded(12))}</g>
        <g transform="translate(1130 330) scale(1.3)">${crest(7)}</g>
        <g class="rq-glow" transform="translate(780 60) scale(2)">${cornerPiece(seeded(11))}</g>
        <g transform="translate(830 620)">${rose(seeded(13), 90)}</g>
      </g></svg>`;
    document.body.appendChild(d);
  }

  window.__relic = { sheet };
  window.__proto = async (facts, opts) => { (opts.ws === 2 ? ws2 : ws3)(facts, opts); };
})();
