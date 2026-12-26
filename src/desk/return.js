import { clock, onFrame, smooth } from './clock.js';
import { surface, readingPane, takeCity, lift } from './leap.js';
import { illuminate } from './lights.js';
import { finishedUnits, unitIndex } from './pages.js';
import { GROUPS, lessonById } from '../data/course.js';
import { isDone, state } from '../core/state.js';
import { announce } from '../core/journal.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const slow = new URLSearchParams(location.search).has('slow');
let desk, trip, passing = false;
let previous, before;

export function connect(api) {
  desk = api;
  function visit() {
    const ws = desk.activeWs();
    if (ws === previous) return;
    previous = ws;
    if (ws === 2) {
      before = new Set(state.done);
      // Direct lesson links have never mounted the city.
      desk.prepare();
    }
  }
  desk.onWM(visit);
  visit();
}

function destination(lesson) {
  const groups = finishedUnits();
  const fresh = groups.filter(g => !state.unitsSeen.includes(g)).map(unitIndex);
  const complete = groups.length === GROUPS.length;
  const newlyDone = !before.has(lesson.id) && isDone(lesson.id);
  const kind = fresh.length ? (complete ? 'course' : 'unit') : newlyDone ? 'lesson' : 'leave';
  return {
    kind, fresh, done: groups.map(unitIndex), source: unitIndex(lesson.g),
    next: complete ? -1 : unitIndex(desk.hereStop().g),
  };
}

// The switch is delayed only until glass covers the real article. All
// entrances to the desk (bar, keyboard, end of lesson) take this same path.
export function depart(from, to, swap) {
  if (!desk || passing) return false;
  if (trip) {
    trip.stop(false);
    return false;
  }
  if (from !== 2 || to !== 1 || document.hidden || desk.opening()) return false;
  const lesson = lessonById(desk.lesson()), world = desk.world();
  if (!lesson || !world?.pic || !world.lights) return false;
  const route = destination(lesson);
  const mode = reduced.matches ? 'still' : world.motion;
  const full = mode === 'full';
  const duration = full ? .8 : mode === 'still' ? .28 : .44;
  const tail = !full ? 0 : { leave: .42, lesson: .98, unit: 1.8, course: 4.6 }[route.kind];
  const w = innerWidth, h = innerHeight;
  const start = clock.t, pane = readingPane();
  const host = document.getElementById('desk');
  const controls = new AbortController();
  let landed = false, cancelFrame, ctx, city, windowQuad;

  function commit() {
    if (landed) return;
    landed = true;
    passing = true;
    try { swap(); } finally { passing = false; }
    world.light(true);
    world.dirty = true;
    if (route.kind === 'course') announce('Course complete. All twelve floors are lit.');
    else if (route.kind === 'unit') {
      const units = route.fresh.map(i => GROUPS[i].label).join(', ');
      announce(`${units} complete. Next: ${desk.hereStop().title}.`);
    }
  }

  function stop(arrive = true) {
    if (trip?.stop !== stop) return;
    controls.abort();
    cancelFrame?.();
    if (arrive) commit();
    trip = null;
    ctx?.canvas.remove();
    world.revealing = false;
    if (world.sky) world.sky.style.opacity = world.done.length === GROUPS.length ? '1' : '0';
    world.dirty = true;
    host.classList.remove('returning');
    delete host.dataset.return;
    desk.holdCheck();
  }

  function render(t) {
    const elapsed = (t - start) / (slow && full ? 3 : 1);
    if (innerWidth !== w || innerHeight !== h || (full && (reduced.matches || world.motion !== 'full'))) {
      stop();
      return;
    }
    const p = Math.min(elapsed / duration, 1);
    if (!full) {
      ctx.canvas.style.opacity = String(1 - Math.abs(1 - 2*p));
      if (p >= .5) commit();
    } else if (p < 1) {
      // Unwrite the article into the same bevel that opened it. The city
      // fills the canvas before the reading tile is put away.
      lift(ctx, city, windowQuad, pane, w, h, 1-p);
      ctx.canvas.style.opacity = String(smooth(0, .23, p) * (1 - smooth(.91, 1, p)));
      if (p >= .37) commit();
    }
    if (p === 1 && ctx.canvas.isConnected) {
      commit();
      ctx.canvas.remove();
      city = null;
    }
    if (landed && full) {
      const s = elapsed - duration;
      const c = world.ctx, r = world.canvas.width / world.w;
      c.save();
      c.scale(r, r);
      illuminate(c, world, route, s);
      c.restore();
      if (world.revealing) {
        const first = route.kind === 'course';
        world.sky.style.opacity = String(first ? smooth(1.18, 4.42, s) : smooth(-.08, .38, s));
      }
    }
    if (elapsed >= duration + tail) stop();
  }

  trip = { stop };
  try {
    host.classList.add('returning');
    host.dataset.return = route.kind;
    world.fit();
    if (full) {
      world.frame(clock.t, 0);
      const scale = Math.min(devicePixelRatio, 1920/w, 1080/h);
      windowQuad = world.at(route.source).map(([x,y]) => [x + world.x0, y]);
      if (route.next === -1 && world.sky) {
        world.revealing = true;
        world.sky.style.opacity = '0';
      }
      const c = world.ctx;
      c.save();
      c.scale(world.canvas.width/world.w, world.canvas.width/world.w);
      illuminate(c, world, route, -1);
      c.restore();
      city = takeCity(world, w, h, scale);
      ctx = surface(w*scale, h*scale);
      ctx.scale(ctx.canvas.width/w, ctx.canvas.height/h);
    } else {
      ctx = surface(1, 1);
      ctx.fillStyle = '#070a12';
      ctx.fillRect(0, 0, 1, 1);
    }
    ctx.canvas.className = 'home-glass';
    ctx.canvas.setAttribute('aria-hidden', 'true');
    ctx.canvas.style.opacity = '0';
    document.body.append(ctx.canvas);
    const skip = () => stop();
    for (const event of ['keydown', 'pointerdown', 'resize', 'visibilitychange']) {
      addEventListener(event, skip, { capture: true, signal: controls.signal });
    }
    cancelFrame = onFrame(t => {
      try { render(t); }
      catch (err) { console.warn('Return interrupted', err); stop(); }
    });
    desk.holdCheck();
    return true;
  } catch (err) {
    console.warn('Return unavailable', err);
    stop(false);
    return false;
  }
}
