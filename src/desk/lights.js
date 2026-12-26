import { CITY } from '../data/city.js';
import { smooth } from './clock.js';

const floors = CITY.units;
const cuts = floors.flatMap(u => [u.warm, u.cold]);
const left = Math.min(...cuts.map(c => c[4]));
const top = Math.min(...cuts.map(c => c[5]));
const width = Math.max(...cuts.map(c => c[4]+c[2])) - left;
const height = Math.max(...cuts.map(c => c[5]+c[3])) - top;
const bell = (t, peak, span) => Math.exp(-(((t - peak) / span) ** 2));

// Only repaint the light sheet's footprint. The actual desk and its Fold
// continue to run underneath, even during the longest response.
export function illuminate(ctx, world, journey, time, offset = 0) {
  const { source, next, kind, done, fresh } = journey;
  const handoff = kind === 'unit' || kind === 'course';
  const cool = smooth(.06, .82, time);
  const warm = smooth(.46, 1.32, time);
  ctx.save();
  ctx.translate(world.ox + offset, world.oy);
  ctx.scale(world.s, world.s);
  ctx.drawImage(world.pic, left, top, width, height, left, top, width, height);
  ctx.globalCompositeOperation = 'screen';
  const light = ([x, y, w, h, dx, dy], a) => {
    if (a < .002) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(world.lights, x, y, w, h, dx, dy, w, h);
  };
  floors.forEach(({ cold, warm: amber }, i) => {
    const wasCold = done.includes(i) && !fresh.includes(i);
    if (done.includes(i)) light(cold, wasCold ? 1 : cool);
    if (i === source && !wasCold) {
      light(amber, i === next ? 1 : 1 - cool);
      const echo = kind === 'leave' ? .22 : .8;
      light(amber, echo * bell(time, .09, handoff ? .26 : .32));
    }
    if (i === next && next !== source) {
      light(amber, warm);
      light(amber, .56 * bell(time, 1.25, .34));
    }
    if (kind === 'course') {
      // Reflected light climbs through the already completed rooms.
      light(cold, .94 * bell(time, .64 + i*.106, .32));
      light(amber, .44 * bell(time, .78 + i*.106, .25));
    } else if (fresh.includes(i)) {
      light(cold, .7 * bell(time, .79, .25));
    }
  });
  ctx.restore();
}
