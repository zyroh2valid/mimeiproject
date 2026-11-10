/* ════════════════════════════════════════════════════════════════════════════
   MIMEI · UI/DISTRICT
   Workspaces 2 and 3 are the district: the same soft city, now teal, with a
   rail of glass tiles down the right edge. Agreed in
   moodboard/v11-district/BUILD.md (from 08-cyber-city-billboards).

     the hologram   the 未 mark in standing light, with the checkpoints
                    reached in the course and in the unit being read;
     the pages      workspace 3 only: every man page, the open one lit;
     the sign       the one red light: the next lesson (workspace 2) or the
                    lesson to go back to (workspace 3).

   Every number is the course's or the learner's. The rail steps aside for
   the scripts drawer and the course overlay (styles/44-district.css), and
   is not there at all on a narrow screen: study.js asks railRoom().
   ════════════════════════════════════════════════════════════════════════════ */

import { GOALS, GROUPS, TOTAL_CPS, lessonById, nextLesson, writtenLessons } from '../data/course.js';
import { goalsOf, isDone, totalCps } from '../core/state.js';
import { activeWs, goWorkspace, onWM } from '../core/wm.js';
import { onFx } from '../core/effects.js';
import { escAttr as esc, onPaint } from './window.js';
import { currentLessonId, onLesson, onQuest, openLesson } from './session.js';
import { currentSheet, manSheets, onSheet, openMan } from './man.js';
import { motionNow, reducedOS } from './desktop.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const GAP = 14;
const p2 = n => String(n).padStart(2, '0');

let el = null, els = {}, key = '';

/** The room the rail takes off the right edge (its width and one gap), or 0 when it is not on screen. */
export const railRoom = () => (el && getComputedStyle(el).display !== 'none' ? el.offsetWidth + GAP : 0);

/* the lesson the tiles speak about: the one open, or the next one to do */
const lessonNow = () => {
  const l = lessonById(currentLessonId());
  return l && l.kind === 'lesson' ? l : nextLesson(isDone);
};
const reachedIn = l => Math.min(goalsOf(l.id).length, (GOALS[l.id] || []).length);

function facts() {
  const l = lessonNow();
  const gi = GROUPS.findIndex(g => g.id === l.g);
  const unit = writtenLessons().filter(x => x.g === l.g);
  const seq = writtenLessons(), i = seq.findIndex(x => x.id === l.id);
  return {
    l, gi,
    cps: totalCps(),
    unitGot: unit.reduce((n, x) => n + reachedIn(x), 0),
    unitAll: unit.reduce((n, x) => n + (GOALS[x.id] || []).length, 0),
    next: i >= 0 && i < seq.length - 1 ? seq[i + 1] : null,
  };
}

function paint() {
  if (!el) return;
  const ws = activeWs();
  if (ws !== 2 && ws !== 3) return;
  const f = facts(), sheet = currentSheet();
  const k = `${ws}|${f.l.id}|${f.cps}|${f.unitGot}|${sheet}`;
  if (k === key) return;
  key = k;

  const unitName = f.gi >= 0 ? `unit ${ROMAN[f.gi]} · ${GROUPS[f.gi].label}` : 'the course';
  els.count.textContent = String(f.cps);
  els.of.textContent = `of ${TOTAL_CPS} checkpoints`;
  els.unitK.textContent = unitName;
  els.unitV.textContent = `${f.unitGot} / ${f.unitAll}`;
  els.meter.style.width = `${(f.unitAll ? f.unitGot / f.unitAll * 100 : 0).toFixed(1)}%`;
  els.holo.setAttribute('aria-label',
    `MIMEI. ${f.cps} of ${TOTAL_CPS} checkpoints reached in the course, ${f.unitGot} of ${f.unitAll} in ${unitName}.`);

  /* the sign: on to the next lesson from the study, back to the lesson from the manual */
  const to = ws === 2 ? f.next : f.l;
  els.sign.hidden = !to;
  if (to) {
    els.sign.dataset.go = to.id;
    els.signK.textContent = `${ws === 2 ? 'next' : isDone(to.id) || goalsOf(to.id).length ? 'resume' : 'begin'} · ${to.n}`;
    els.signT.textContent = to.title;
    els.signM.textContent = `${to.mins} min`;
    els.signGo.textContent = ws === 2 ? 'open →' : 'lessons →';
  }

  if (ws === 3) {
    const sheets = manSheets();
    els.pagesN.textContent = String(sheets.length);
    els.pages.innerHTML = sheets.map((s, i) => {
      const l = lessonById(s.id), g = l ? GROUPS.findIndex(x => x.id === l.g) : -1;
      return `<li><button type="button" data-sheet="${esc(s.id)}"${s.id === sheet ? ' aria-current="page"' : ''}>` +
        `<span class="n">${p2(i + 1)}</span><span class="t">${esc(s.title.replace(/ cheatsheet$/, ''))}</span>` +
        `<span class="u">${g >= 0 ? ROMAN[g] : ''}</span></button></li>`;
    }).join('');
  }
}
const repaint = () => { key = ''; paint(); };
const still = () => motionNow() === 'still' || reducedOS();

export function mountDistrict(host) {
  if (!host || el) return el;
  el = document.createElement('aside');
  el.id = 'district';
  el.setAttribute('aria-label', 'Your progress and shortcuts');
  el.innerHTML = `
    <section class="dz dz-holo" role="img">
      <div class="dz-beam" aria-hidden="true"><i class="dz-cone"></i><i class="dz-mark ghost"></i><i class="dz-mark"></i><i class="dz-base"></i></div>
      <div class="dz-id" aria-hidden="true"><b>mimei</b><span>未明 · before dawn</span></div>
      <div class="dz-count" aria-hidden="true"><b></b><span></span></div>
      <div class="dz-unit" aria-hidden="true"><span class="k"></span><span class="v"></span><i class="dz-meter"><i></i></i></div>
    </section>
    <nav class="dz dz-pages" aria-label="Man pages">
      <header><span>man pages</span><span class="n"></span></header>
      <ol></ol>
    </nav>
    <button type="button" class="dz dz-sign">
      <span class="k"></span><b class="t"></b><span class="f"><span class="m"></span><span class="go"></span></span>
    </button>`;
  host.appendChild(el);
  const q = s => el.querySelector(s);
  els = {
    holo: q('.dz-holo'), count: q('.dz-count b'), of: q('.dz-count span'),
    unitK: q('.dz-unit .k'), unitV: q('.dz-unit .v'), meter: q('.dz-meter i'),
    pages: q('.dz-pages ol'), pagesN: q('.dz-pages .n'),
    sign: q('.dz-sign'), signK: q('.dz-sign .k'), signT: q('.dz-sign .t'), signM: q('.dz-sign .m'), signGo: q('.dz-sign .go'),
  };

  els.sign.onclick = () => {
    const id = els.sign.dataset.go;
    if (activeWs() !== 2) goWorkspace(2);
    if (id && id !== currentLessonId()) openLesson(id);
  };
  els.pages.onclick = e => {
    const b = e.target.closest('button[data-sheet]');
    if (b) openMan(b.dataset.sheet);
  };

  const motion = () => el.classList.toggle('still', still());
  onFx(motion);
  motion();
  onWM(paint);
  onPaint(repaint);
  onQuest(repaint);
  onLesson(repaint);
  onSheet(repaint);
  paint();
  return el;
}

/** What the tests read. */
export const districtReport = () => ({
  shown: railRoom() > 0,
  room: railRoom(),
  cps: els.count ? +els.count.textContent : null,
  unit: els.unitV ? els.unitV.textContent : null,
  sign: els.sign && !els.sign.hidden ? els.sign.dataset.go : null,
  pages: els.pages ? els.pages.querySelectorAll('button').length : 0,
});
