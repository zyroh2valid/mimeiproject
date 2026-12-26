/* One window becomes the lesson. The glass is a temporary layer over a
   real workspace switch, not a second copy of the lesson or its controls. */
import { clock, lerp, onFrame, smooth } from './clock.js';
import { activeWs } from '../core/wm.js';

const slow = new URLSearchParams(location.search).has('slow');

export function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  return canvas.getContext('2d');
}

function outline(points) {
  const path = new Path2D();
  path.moveTo(...points[0]);
  for (let i = 1; i < 4; i++) path.lineTo(...points[i]);
  path.closePath();
  return path;
}

export function readingPane() {
  // Measure the actual tile, including its title strip. The outline, map
  // and scripts drawer can each change the destination.
  const { left, right, bottom } = document.getElementById('st-scroll').getBoundingClientRect();
  const { top } = document.querySelector('#study .rd-head').getBoundingClientRect();
  return [[left, top], [right, top], [right, bottom], [left, bottom]];
}

export function takeCity(world, w, h, scale) {
  // A phone sees just part of the wide desk. Sample exactly that part,
  // without the HUD. Only this one frame is held while the desk is hidden.
  const sharp = surface(w * scale, h * scale), soft = surface(w / 4, h / 4);
  const r = world.canvas.width / world.w;
  sharp.drawImage(world.canvas, -world.x0*r, 0, w*r, world.canvas.height,
    0, 0, sharp.canvas.width, sharp.canvas.height);
  soft.filter = 'blur(2.8px)';
  soft.drawImage(sharp.canvas, -5, -5, soft.canvas.width + 10, soft.canvas.height + 10);
  return { sharp: sharp.canvas, soft: soft.canvas };
}

function catchLight(ctx, source, k) {
  const path = outline(source);
  ctx.save();
  ctx.shadowColor = '#ffb46b';
  ctx.shadowBlur = 18;
  ctx.fillStyle = `rgba(255,205,150,${.54*k})`;
  ctx.fill(path);
  ctx.strokeStyle = `rgba(255,237,209,${k})`;
  ctx.lineWidth = 1.5;
  ctx.stroke(path);
  ctx.restore();
}

export function lift(ctx, city, source, target, w, h, k) {
  const travel = smooth(0, .76, k);
  const tilt = Math.sin(Math.PI * travel);
  const points = source.map(([x, y], i) => [
    lerp(x, target[i][0], travel) + w * tilt * (i < 2 ? .021 : -.018),
    lerp(y, target[i][1], travel) - h * tilt * (i === 1 || i === 2 ? .068 : .035),
  ]);
  const pane = outline(points);
  const focus = smooth(.08, .82, k);
  ctx.drawImage(city.sharp, 0, 0, w, h);
  ctx.globalAlpha = .92 * focus;
  ctx.drawImage(city.soft, 0, 0, w, h);
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(5,7,12,${.46*focus})`;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.clip(pane);
  // A slight displacement inside the pane and a larger one through the
  // bevel. The two images come back into register as the glass faces us.
  const d = Math.min(w, h) * .036 * tilt;
  ctx.drawImage(city.sharp, -1.9*d, -.4*d, w + 2*d, h + 2*d);
  ctx.globalAlpha = smooth(.07, .64, k);
  ctx.drawImage(city.soft, -1.9*d, -.4*d, w + 2*d, h + 2*d);
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(8,15,18,${.68*smooth(0, .69, k)})`;
  ctx.fillRect(0, 0, w, h);

  const [a, b, c] = points;
  const width = b[0] - a[0], sweep = a[0] + width * (1.4 - 1.9*travel);
  const glint = ctx.createLinearGradient(sweep, a[1], sweep + width*.62, a[1] + width*.23);
  glint.addColorStop(0, 'transparent');
  glint.addColorStop(.42, 'rgba(193,225,255,.09)');
  glint.addColorStop(.62, 'rgba(225,243,255,.23)');
  glint.addColorStop(.64, 'rgba(225,243,255,.04)');
  glint.addColorStop(1, 'transparent');
  ctx.fillStyle = glint;
  ctx.globalAlpha = tilt;
  ctx.fill(pane);
  // The original lamp hangs on in the lower lip as the rest goes cold.
  const radius = Math.min(width, 150) * .75;
  const lamp = ctx.createRadialGradient(...c, 0, ...c, radius);
  lamp.addColorStop(0, 'rgba(255,208,155,.86)');
  lamp.addColorStop(.3, 'rgba(255,164,88,.24)');
  lamp.addColorStop(1, 'rgba(255,164,88,0)');
  ctx.fillStyle = lamp;
  ctx.fill(pane);
  ctx.lineWidth = 2 + 10 * tilt;
  ctx.strokeStyle = '#000';
  ctx.globalCompositeOperation = 'destination-out';
  ctx.stroke(pane);
  ctx.globalCompositeOperation = 'destination-over';
  ctx.globalAlpha = 1;
  ctx.drawImage(city.sharp, -.25*d, -2*d, w + 3*d, h + 2*d);
  ctx.restore();

  const edge = ctx.createLinearGradient(...a, ...c);
  edge.addColorStop(0, '#f1fcff');
  edge.addColorStop(.27, 'rgba(161,213,255,.46)');
  edge.addColorStop(.62, 'rgba(207,231,250,.26)');
  edge.addColorStop(1, '#ffcf99');
  ctx.lineWidth = 1.15 + .6 * tilt;
  ctx.strokeStyle = edge;
  ctx.stroke(pane);
  if (k < .19) catchLight(ctx, points, 1 - smooth(0, .19, k));
  // Reveal the words through the glass first, then the neighbouring tiles.
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.globalAlpha = smooth(.65, .96, k);
  ctx.fillStyle = '#000';
  ctx.fill(pane);
  ctx.restore();
}

export function leap({ world, curtain, dip, open }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const w = innerWidth, h = innerHeight;
  const scale = Math.min(devicePixelRatio, 1920 / w, 1080 / h);
  const still = reduced.matches || !world?.w || world.blank || world.motion === 'still';
  const ctx = !still && surface(w * scale, h * scale);
  const source = ctx && world.at(world.unit).map(([x, y]) => [x + world.x0, y]);
  const calm = world?.motion === 'calm';
  let city, target, opened = false;
  const start = clock.t;
  curtain.classList.add('on');
  if (ctx) {
    ctx.scale(ctx.canvas.width / w, ctx.canvas.height / h);
    curtain.classList.add('city-glass');
    curtain.append(ctx.canvas);
    curtain.style.opacity = '1';
  }

  function enter() {
    if (opened || activeWs() !== 1) return;
    opened = true;
    open();
    // No competing slide-in: both the article and its frame must be in
    // their actual reading positions when their pixels start to appear.
    if (ctx) document.getElementById('study').classList.remove('arrive', 'doc-in');
  }

  function paint(t) {
    if (activeWs() !== (opened ? 2 : 1)) return true;
    if (innerWidth !== w || innerHeight !== h || (ctx && (reduced.matches || world.motion === 'still'))) {
      enter();
      return true;
    }
    if (!ctx) {
      const cover = smooth(0, .16, t);
      dip(1 - cover);
      curtain.style.opacity = String(cover * (1 - smooth(.16, .36, t)));
      if (t >= .16) enter();
      return t >= .36;
    }
    if (slow && !calm) t /= 3;
    const light = smooth(0, .15, t);
    if (!opened) {
      dip(1 - light);
      world.marks.style.opacity = String(1 - light);
      ctx.clearRect(0, 0, w, h);
      catchLight(ctx, source, light);
      if (t < .15) return false;
      city = takeCity(world, w, h, scale);
      ctx.drawImage(city.sharp, 0, 0, w, h);
      catchLight(ctx, source, 1);
      enter();
      return false;
    }
    const k = Math.min(1, (t - .15) / (calm ? .42 : .88));
    if (calm) {
      ctx.drawImage(city.sharp, 0, 0, w, h);
      ctx.globalAlpha = smooth(0, .72, k);
      ctx.drawImage(city.soft, 0, 0, w, h);
      ctx.globalAlpha = 1;
    } else {
      // First layout runs on the next animation frame after goWorkspace.
      if (!target || k < .24) target = readingPane();
      lift(ctx, city, source, target, w, h, k);
    }
    curtain.style.opacity = String(1 - smooth(calm ? .14 : .73, 1, k));
    return k >= 1;
  }

  let off;
  return new Promise((resolve, reject) => {
    off = onFrame(t => {
      try { if (paint(t - start)) resolve(); }
      catch (error) { reject(error); }
    });
  }).finally(() => {
    off();
    if (ctx) {
      ctx.canvas.remove();
      world.marks.style.removeProperty('opacity');
    }
    curtain.style.opacity = '0';
    curtain.classList.remove('on', 'city-glass');
  });
}
