import { clock, onFrame } from '../desk/clock.js';
import { defaults, Field } from './field.js';
import { state, save } from './state.js';
import { log } from './journal.js';

let field, timer, locationSound = 'inside';

function place(name) {
  locationSound = name;
  field?.place(name, { reading: state.readingSound });
}
function cue(name) {
  if (state.sound && !document.hidden) field?.cue(name);
}
function listen() {
  if (!state.sound || document.hidden) return;
  if (!field) {
    try {
      field = new Field(new AudioContext());
      field.place(locationSound, { reading: state.readingSound, immediate: true });
    } catch {
      log('warn', '[ ! ] Audio is unavailable in this browser.');
      return;
    }
  }
  field.c.resume().catch(() => {});
  field.level('master', defaults.master, .16);
  timer ??= setInterval(() => field.plan(), 1500);
}
function pause() {
  clearInterval(timer);
  timer = undefined;
  if (!field) return;
  field.cancel();
  field.master.gain.cancelScheduledValues(field.c.currentTime);
  field.master.gain.value = 0;
  field.c.suspend().catch(() => {});
}
const checkpoint = () => cue('check');
const desk = () => document.getElementById('desk');
const morning = () => desk().querySelector('.first-light')?.style.opacity === '1';
const speed = new URLSearchParams(location.search).has('slow') ? 3 : 1;

export const sound = {
  get on() { return !!state.sound; },
  set(on) {
    state.sound = !!on;
    save();
    if (state.sound) listen(); else pause();
  },
  reading(mode) {
    state.readingSound = mode;
    save();
    if (locationSound === 'inside') place('inside');
  },
  desk(on) {
    if (on && desk().dataset.return) return; // The glass is still in flight.
    if (!on && desk().classList.contains('leaping') && document.body.dataset.ws === '2') cue('glass');
    place(on ? (morning() ? 'dawn' : 'roof') : 'inside');
  },
  checkpoint, correct: checkpoint, summit: checkpoint,
  click() {}, open() {}, close() {}, tick() {}, scene() {}, event() {},
  report() {
    return { on: this.on, desk: document.body.dataset.ws === '1', place: locationSound,
      reading: state.readingSound, context: field?.c.state };
  },
};

export function initSound() {
  const unlock = () => {
    listen();
    removeEventListener('pointerdown', unlock, true);
    removeEventListener('keydown', unlock, true);
  };
  addEventListener('pointerdown', unlock, true);
  addEventListener('keydown', unlock, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (field) listen();
  });
  // Follow the visual clock, including slow frames. No delayed callback may
  // survive an interrupted trip, even when a different workspace takes focus.
  let finish;
  new MutationObserver(() => {
    finish?.();
    finish = null;
    const kind = desk().dataset.return;
    if (!kind) return;
    const start = clock.t;
    const full = window.ossuary.desk().motion === 'full' && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const steps = [
      [.33, () => place('roof')],
      [.8, () => cue('seat')],
    ];
    if (kind === 'lesson') steps.push([1.03, checkpoint]);
    if (kind === 'unit') steps.push([1.29, () => cue('unit')]);
    if (kind === 'course') steps.push([1.98, () => place('dawn')], [4.94, () => cue('bird')]);
    const off = onFrame(t => {
      if (!desk().dataset.return || !full) return;
      const elapsed = (t-start) / speed;
      while (steps.length && elapsed >= steps[0][0]) steps.shift()[1]();
    });
    finish = () => {
      off();
      const home = document.body.dataset.ws === '1';
      if (full && steps.length) field?.cancel();
      place(home ? (morning() ? 'dawn' : 'roof') : 'inside');
      if (!full && home && !document.hidden) {
        if (kind === 'course' && morning()) cue('bird');
        if (kind === 'unit') cue('unit');
      }
    };
  }).observe(desk(), { attributes: true, attributeFilter: ['data-return'] });
}
