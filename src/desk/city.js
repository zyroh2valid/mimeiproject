/* ════════════════════════════════════════════════════════════════════════════
   MIMEI · DESK/CITY
   The city as the desk: one rendered picture of a city at night (made in
   Blender). The city is the course:
   one window per unit on the dark tower right of the centre, climbing floor
   by floor from the street.

     · a finished unit's window burns cold, the unit you are in is the one
       warm lamp, the rest stay dark. Each light was rendered with the city,
       haze and glow included, and is laid over the picture with the screen
       blend (data/city.js), so it sits in the picture, not on it
     · the window itself is the lesson button. Arrow keys light the
       selected unit separately from the warm progress lamp.
     · the city moves. The two sharks of light swim round it in slow ovals
       (the far one round the pink tower and behind it, the near one out over
       the avenue and back inside the picture), their light travels over the
       roofs and streets under them, and the traffic flows. All of it was
       rendered with the city (its air, its glow, the towers that stand
       before a shark) and comes as two films that play round and round: the
       traffic's (a short loop) and, over it, the sharks' (a long one). A
       film is not shown: each of its frames is two layers, one that the city
       without sharks and cars (the stage) is multiplied by and one that is
       laid over that as light (the traffic's is added; the sharks' with the
       screen blend: where a shark's light falls on the traffic it adds less
       the brighter it is there already, as it does in the rendered picture).
       So whatever stands still is the picture
       itself, as sharp as it was rendered, and only what moves went through
       a film. The stage and the films are fetched after the picture is up,
       and the moving city comes up over it. Where they cannot be had the
       picture stays: it is the films' first frame
     · motion: 'full', 'calm' or 'still'. Full: the city moves. Calm: it
       moves slower. Still: the picture as it was rendered, nothing more
       fetched, a lamp switches where it would fade and the bracket jumps
       where it would glide
     · Night and Late show this one city

   It keeps the interface ui/desktop.js used of the views before it.
   ════════════════════════════════════════════════════════════════════════════ */

import { clamp, clock, clockRunning, onFrame } from './clock.js';
import { CITY } from '../data/city.js';

const MIN_ASPECT = 1.6;                 // the picture's box is never narrower than 16:10: on a narrower desk its left is cropped
const MAX_W = 3840;                     // the most pixels across the page draws
const FADE = .7;
const FILM_IN = 1.4;                    // seconds: the moving city comes up over the still picture
const CALM = 1.4;                       // 'calm': whatever moves takes this much longer
const UNITS = CITY.units.length;
const make = (cls, html = '') => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; return e; };
const load = async src => { const i = new Image(); i.decoding = 'async'; i.src = src; await i.decode(); return i; };

export class World {
  /**
   * root: the element holding .cr-backs and .cr-fronts
   * sign, ring: the desk's real button and keyboard focus on the selected room
   * onEvent({type, ...}): for the sound
   */
  constructor(root, { motion = 'full', onEvent = null, sign = null, ring = null } = {}) {
    this.host = make('city-host', '<canvas class="city"></canvas>');
    this.marks = make('city-marks');
    this.tag = make('lamp-readout', '<div class="city-t"></div><div class="city-f"></div>');
    this.tag.setAttribute('aria-hidden', 'true');
    root.parentElement.querySelector('.cr-hud').append(this.tag);
    this.until = 0;
    this.root = root; this.x0 = 0; this.clear = 0; this.brBox = [0, 0, 0, 0]; this.tagBox = [0, 0, 0, 0];
    root.querySelector('.cr-backs').append(this.host);
    root.querySelector('.cr-fronts').append(this.marks);
    this.canvas = this.host.querySelector('canvas'); this.ctx = null;
    this.sign = sign; this.ring = ring; this.onEvent = onEvent;
    this.pic = null; this.lights = null; this.scene = null; this.missing = []; this.motion = motion;
    this.film = null; this.asked = false; this.rest = null; this.bare = null; this.cut = false;
    this.w = 0; this.h = 0; this.s = 1; this.ox = 0; this.oy = 0;
    this.act = 0; this.wasAct = -1; this.wake = 1; this.frames = 0; this.dirty = true;
    this.page = null; this.unit = 0; this.k = 0; this.blank = true;
    this.done = []; this.here = -1; this.box = [0, 0, 0, 0]; this.tagW = 0; this.tagH = 0; this.last = ''; this.lastBr = '';
    /* each unit's two lights, 0..1: what is drawn now, and what it is going to */
    this.cold = new Float32Array(UNITS); this.warm = new Float32Array(UNITS); this.told = false;
    onFrame((t, dt) => this.frame(t, dt));
    /* the desk's size changes with the window, and from nothing to the screen when the desk is shown again:
       a city that finished loading while another workspace was up is fitted and painted on coming back */
    new ResizeObserver(() => this.fit()).observe(root);
  }

  emit(e) { if (this.onEvent) { try { this.onEvent(e); } catch (_) { /* the picture never waits on the sound */ } } }

  /** The picture fills its box, which is never narrower than 16:10: on a narrower desk the left of the city is cropped, so the tower keeps its place from the right edge. */
  fit() {
    const W = this.root.clientWidth, H = this.root.clientHeight, w = Math.max(W, Math.round(H * MIN_ASPECT));
    if (!W || !H) return;
    this.viewport = W; this.x0 = W - w; this.w = w; this.h = H;
    this.host.style.width = this.marks.style.width = `${w}px`;
    this.s = Math.max(w / CITY.w, H / CITY.h);
    this.ox = (w - CITY.w * this.s) / 2; this.oy = (H - CITY.h * this.s) / 2;
    /* drawn at the screen's own pixels, so the picture is as sharp as the screen can show it */
    const r = Math.min(devicePixelRatio || 1, MAX_W / w), cw = Math.round(w * r), ch = Math.round(H * r);
    if (this.canvas.width !== cw || this.canvas.height !== ch) { this.canvas.width = cw; this.canvas.height = ch; }
    if (this.pic) this.room();
    if (this.sky) this.alignSky();
    this.dirty = true; this.cut = false; this.last = ''; this.lastBr = '';
  }

  /** Load the picture and draw it. Throws when this machine cannot show it (the desk then shows the plain button). */
  async start(k) {
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    if (!this.ctx) throw new Error('no canvas');
    const lights = load(CITY.lights).catch(() => null);
    this.pic = await load(CITY.src).catch(() => load(CITY.alt));
    this.lights = await lights;
    if (!this.lights) this.missing.push('lights');
    this.scene = k;
    this.fit();
    if (this.told) this.light(true);
    if (this.w) { this.paint(); this.place(clock.t); }      // not while the desk is away: fit() does both when it is shown
    if (this.viewport) this.roll();  // a direct lesson only needs the still for the return
    return this;
  }

  /* ── what moves ─────────────────────────────────────────────────────────── */
  /** Fetch the stage and the films (data/city.js `motion`), once, and only where something may move. A film is fetched whole before it
      plays, so it runs from memory, round and round, without asking the server again. */
  async roll() {
    const m = CITY.motion, net = navigator.connection;
    if (this.asked || !m || !this.pic || this.motion === 'still' || clock.manual || (net && net.saveData)) return;
    this.asked = true;
    try {
      if (!document.createElement('video').canPlayType(m.type)) throw new Error('this browser does not play the films');
      const [stage, ...blobs] = await Promise.all([load(m.stage), ...m.films.map(({ src }) => fetch(src).then(r => { if (!r.ok) throw new Error(`${src}: ${r.status}`); return r.blob(); }))]);
      const f = { vs: [], stage, a: 0, fresh: true };
      const vs = blobs.map(b => {
        const v = document.createElement('video');
        v.muted = true; v.loop = true; v.playsInline = true;
        v.playbackRate = this.motion === 'calm' ? 1 / CALM : 1;
        v.src = URL.createObjectURL(b);
        v.ontimeupdate = () => { if (!clockRunning()) v.pause(); };      // off the desk the clock stands (ui/desktop.js), and so do the films
        const seen = () => { f.fresh = true; v.requestVideoFrameCallback(seen); };
        if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(seen);
        return v;
      });
      await Promise.all(vs.map(v => v.play()));             // refused (a browser saving power) or not readable: the picture stays
      f.vs = vs; this.film = f;
      if (this.motion === 'still') vs.forEach(v => v.pause());
    } catch (e) { this.missing.push('films'); console.warn('desk: the city stays still', e); }
  }

  /** Night and Late are one city: the scene is only remembered (the sound follows it). */
  setScene(k) {
    if (k !== this.scene) { this.scene = k; this.emit({ type: 'mode', to: k }); }
    return Promise.resolve();
  }

  setMotion(m) {
    this.motion = m; this.dirty = true;
    const f = this.film;
    if (f) for (const v of f.vs) v.playbackRate = m === 'calm' ? 1 / CALM : 1;
    if (m !== 'still') this.roll(); else if (f) { f.a = 0; f.vs.forEach(v => v.pause()); this.cut = false; }      // still: the picture again, as it was rendered
  }

  /* ── the windows ────────────────────────────────────────────────────────── */
  /** `done`: the indexes of the finished units; `here`: the unit you are in (-1: none). */
  units(done, here) {
    const first = !this.told;
    this.done = done.slice();
    const complete = done.length === UNITS;
    this.here = complete ? -1 : here;
    this.told = true;
    if (complete && !this.sky) {
      this.sky = new Image();
      this.sky.alt = '';
      this.sky.className = 'first-light';
      this.sky.src = 'assets/city/dawn.webp';
      this.host.append(this.sky);
      this.alignSky();
    }
    if (this.sky && !this.revealing) this.sky.style.opacity = complete ? '1' : '0';
    this.light(first);                    // the first time they are simply lit: the desk comes out of the dark with its lamps on
  }

  /** `now`: the lamps are set at once (the first time, and always when still); else frame() fades them. */
  light(now = false) {
    if (!this.pic) return;
    if (now || this.motion === 'still') {
      for (let i = 0; i < UNITS; i++) { this.warm[i] = i === this.here ? 1 : 0; this.cold[i] = i !== this.here && this.done.includes(i) ? 1 : 0; }
    }
    this.dirty = true;
  }

  /** A unit's window: its four corners in the box's css px. */
  at(i) { return CITY.units[i].quad.map(([x, y]) => [this.ox + x * this.s, this.oy + y * this.s]); }

  /* ── the name ───────────────────────────────────────────────────────────── */
  alignSky() {
    Object.assign(this.sky.style, {
      left: `${this.ox}px`, top: `${this.oy}px`, width: `${CITY.w * this.s}px`,
    });
  }

  show(page, kind = 'auto') {
    if (!page?.tag) return;
    this.blank = false;
    this.page = page;
    this.unit = clamp(page.tag.unit, 0, UNITS - 1);
    this.browsed = kind === 'wipe';
    this.until = this.browsed ? clock.t + 4 : 0;
    this.tag.querySelector('.city-t').textContent = page.tag.t;
    this.tag.querySelector('.city-f').textContent = page.id;
    this.room();
    if (this.viewport) this.place(clock.t);
    this.dirty = true;
  }

  room() {
    const { left, top, right, bottom } = this.tag.getBoundingClientRect();
    this.tagBox = [left, top, right, bottom].map(Math.round);
    this.last = '';
  }

  blink() { this.emit({ type: 'blink' }); }
  attach() { /* the button and the ring are placed by place(), every frame */ }
  /** The name stays right of this x, in the desk's css px (nothing sets it now: the desk has no bottom-left block). */
  set keepClear(px) { if (px !== this.clear) { this.clear = px; this.room(); } }

  /** The selected room in screen coordinates. */
  face() { const [l, t, r, b] = this.brBox; return [[l, t], [r, t], [r, b], [l, b]]; }

  /* ── the frame ──────────────────────────────────────────────────────────── */
  frame(t, dt) {
    if (!this.pic || !this.w) return;
    this.frames++;
    if (this.act !== this.wasAct) {
      this.wasAct = this.act;
      this.dirty = true;
    }
    if (this.sky && !this.revealing && this.here === -1) {
      const opacity = this.marks.style.opacity || '1';
      if (this.sky.style.opacity !== opacity) this.sky.style.opacity = opacity;
    }
    const still = this.motion === 'still', step = still ? 1 : dt / (this.motion === 'calm' ? FADE * 2 : FADE);
    for (let i = 0; i < UNITS; i++) {
      const w = i === this.here ? 1 : 0, c = i !== this.here && this.done.includes(i) ? 1 : 0;
      if (this.warm[i] !== w) { this.warm[i] = w > this.warm[i] ? Math.min(w, this.warm[i] + step) : Math.max(w, this.warm[i] - step); this.dirty = true; }
      if (this.cold[i] !== c) { this.cold[i] = c > this.cold[i] ? Math.min(c, this.cold[i] + step) : Math.max(c, this.cold[i] - step); this.dirty = true; }
    }
    if (still) this.k = 1; else if (!this.blank) this.k = clamp(this.k + dt / .6);
    const f = this.film;
    if (f && !still) {
      for (const v of f.vs) if (v.paused) v.play().catch(() => {});
      /* drawn again when either film shows a new frame, and with every frame of the page while it comes up */
      if (f.fresh || f.a < 1 || !f.vs[0].requestVideoFrameCallback) this.dirty = true;
      f.a = Math.min(1, f.a + dt / FILM_IN); f.fresh = false;
    }
    if (this.dirty) this.paint();
    this.place(t);
  }

  /** The picture, and over it each lit window's light. Once the films run, the picture is the stage under each film's two layers, multiplied
      by `dim` and then lit by `add`, laid with the blend the film names (the traffic's, then the sharks': a shark hangs before the cars
      under it), and comes up over the still one. */
  paint() {
    const c = this.ctx, r = this.canvas.width / this.w, s = this.s * r, at = [this.ox * r, this.oy * r, CITY.w * s, CITY.h * s];
    const f = this.film && this.film.a > 0 ? this.film : null;
    c.save();
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (!f) c.drawImage(this.pic, ...at);
    else {
      /* the still picture and the stage at the screen's own pixels, kept once per size: a frame only copies the stage and lays the film's
         two layers over it (the page's finest scaling is slow on anything drawn with every frame) */
      if (!this.cut) {
        [this.rest, this.bare] = [this.pic, f.stage].map(pic => {
          const cv = document.createElement('canvas'), x = cv.getContext('2d', { alpha: false });
          cv.width = this.canvas.width; cv.height = this.canvas.height;
          x.imageSmoothingQuality = 'high'; x.drawImage(pic, ...at);
          return cv;
        });
        this.cut = true;
      }
      if (f.a < 1) c.drawImage(this.rest, 0, 0); else this.rest = null;
      c.globalAlpha = f.a; c.drawImage(this.bare, 0, 0);
      c.imageSmoothingQuality = 'medium';
      f.vs.forEach((v, i) => {
        c.globalCompositeOperation = 'multiply'; c.drawImage(v, 0, 0, CITY.w, CITY.h, ...at);
        c.globalCompositeOperation = CITY.motion.films[i].add; c.drawImage(v, 0, CITY.h + CITY.motion.gap, CITY.w, CITY.h, ...at);
      });
      c.globalCompositeOperation = 'source-over';
      c.imageSmoothingQuality = 'high';
    }
    if (this.lights) {
      c.globalCompositeOperation = 'screen';
      CITY.units.forEach((u, i) => {
        for (const [cut, a] of [[u.cold, this.cold[i]], [u.warm, this.warm[i]]]) {
          if (a < .004) continue;
          const [sx, sy, sw, sh, dx, dy] = cut;
          c.globalAlpha = a;
          c.drawImage(this.lights, sx, sy, sw, sh, at[0] + dx * s, at[1] + dy * s, sw * s, sh * s);
        }
      });
    }
    c.restore();
    this.dirty = false;
    this.highlight();
  }

  highlight() {
    if (this.blank || !this.lights) return;
    const home = this.unit === this.here;
    if (!this.act && (home || (this.here < 0 && !this.browsed))) return;
    // Use the original light pass, including the spill on the fins. When
    // browsing away from progress, distinguish that room from the amber one.
    const [x, y, w, h, dx, dy] = CITY.units[this.unit].warm;
    const c = this.ctx, r = this.canvas.width / this.w, scale = this.s * r;
    c.save();
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = home ? .65 : this.act ? 1 : .82;
    if (!home) c.filter = 'hue-rotate(235deg)';
    c.drawImage(this.lights, x, y, w, h, this.ox * r + dx * scale, this.oy * r + dy * scale, w * scale, h * scale);
    c.restore();
  }

  place(t) {
    if (this.blank) return;
    const reading = !this.lights || (t < this.until && this.wake > 0);
    if (reading !== this.reading) {
      this.reading = reading;
      this.tag.classList.toggle('browsing', reading);
    }
    if (this.last === this.unit) return;
    this.last = this.unit;
    const corners = this.at(this.unit);
    const xs = corners.map(([x]) => x + this.x0), ys = corners.map(([, y]) => y);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    this.brBox = [left, top, right, bottom].map(Math.round);
    // The accessible button covers just the room, with a little tolerance
    // for fingers. The old caption and connecting line have no hit area.
    const w = Math.max(48, right - left + 20), h = Math.max(48, bottom - top + 20);
    const x = clamp((left + right - w) / 2, 0, this.viewport - w);
    const y = clamp((top + bottom - h) / 2, 0, this.h - h);
    this.box = [x, y, x + w, y + h];
    if (this.ring) {
      const pad = 4;
      this.ring.querySelector('polygon').setAttribute('points',
        `${left-pad},${top-pad} ${right+pad},${top-pad} ${right+pad},${bottom+pad} ${left-pad},${bottom+pad}`);
    }
    Object.assign(this.sign.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
  }

  report() {
    return {
      scene: this.scene, layers: this.pic ? 1 : 0, motion: this.motion, frames: this.frames, missing: this.missing.slice(),
      lit: +this.k.toFixed(3), blank: this.blank, led: null, unit: this.unit, here: this.here, done: this.done.slice(),
      face: this.pic ? this.face() : null, br: this.brBox.slice(), tag: this.tagBox.slice(), wake: this.wake, x0: this.x0, t: null,
      lamps: { cold: Array.from(this.cold, v => +v.toFixed(2)), warm: Array.from(this.warm, v => +v.toFixed(2)) },
      drawn: [this.canvas.width, this.canvas.height],
      film: this.film ? { up: +this.film.a.toFixed(2), at: this.film.vs.map(v => +v.currentTime.toFixed(2)), on: this.film.vs.every(v => !v.paused) } : null,
    };
  }
}
