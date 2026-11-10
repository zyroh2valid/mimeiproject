/* v12 frames: the shared base. Injected by capture.mjs before a direction's proto.js.
   It puts the District build away and gathers the real numbers and words a frame may show.
   Nothing here is invented: it is read from the course, the store, the clock and the page. */
window.__base = async function () {
  const link = document.querySelector('link[href*="44-district"]');
  if (link) link.disabled = true;

  const w = window.ossuary, st = w.state;
  const course = await import('/src/data/course.js');
  const { KEYMAP } = await import('/src/core/keys.js');
  const man = await import('/src/ui/man.js');
  const { GROUPS, LESSONS, GOALS } = course;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  /* the units in Japanese, for signs (checked words, not machine guesses) */
  const JP = { g1: '準備', g2: '変数', g3: '条件分岐', g4: 'ループ', g5: '関数', g6: 'テーブル', g7: '世界', g8: 'イベント', g9: 'プレイヤー', g10: '通信', g11: '保存', g12: '卒業制作' };
  const reached = id => Math.min((st.goals[id] || []).length, (GOALS[id] || []).length);
  const brief = l => l && ({ id: l.id, n: l.n, title: l.title, mins: l.mins, tag: l.tag });

  const open = course.lessonById(w.study().lesson);
  const lesson = open && open.kind === 'lesson' ? open : course.nextLesson(id => st.done.includes(id));
  const seq = course.writtenLessons(), at = seq.findIndex(l => l.id === lesson.id);

  const units = GROUPS.map((g, i) => {
    const ls = LESSONS.filter(l => l.kind === 'lesson' && l.g === g.id && !l.soon).map(l => ({
      ...brief(l), done: st.done.includes(l.id), cps: (GOALS[l.id] || []).length, reached: reached(l.id), here: l.id === lesson.id,
    }));
    return {
      id: g.id, index: i, roman: ROMAN[i], label: g.label, jp: JP[g.id], here: g.id === lesson.g, lessons: ls,
      cps: ls.reduce((n, l) => n + l.cps, 0), reached: ls.reduce((n, l) => n + l.reached, 0),
    };
  });

  /* the open lesson's steps and checkpoints, as the outline shows them */
  const steps = [...document.querySelectorAll('#study .ro-step')].map(b => {
    const li = b.closest('.ro-s');
    return {
      n: +b.dataset.step, title: b.querySelector('.t').textContent.trim(), here: b.hasAttribute('aria-current'),
      cleared: li.classList.contains('cleared'),
      cps: [...li.querySelectorAll('.ro-cp')].map(c => ({ t: c.querySelector('.t').textContent.trim(), done: c.classList.contains('done') })),
    };
  });

  const sheet = man.currentSheet();
  const sheets = man.manSheets().map((s, i) => {
    const l = course.lessonById(s.id), u = units.find(x => l && x.id === l.g);
    return { id: s.id, n: i + 1, title: s.title.replace(/ cheatsheet$/, ''), unit: u ? u.roman : '', jp: u ? u.jp : '', here: s.id === sheet };
  });

  const pinned = new URLSearchParams(location.search).get('time');
  const now = new Date(), p2 = n => String(n).padStart(2, '0');
  const facts = {
    ws: w.wm.activeWs(),
    scene: document.documentElement.dataset.scene,
    lesson: brief(lesson),
    unit: units.find(u => u.here),
    units,
    steps,
    cpsHere: { all: (GOALS[lesson.id] || []).length, reached: reached(lesson.id), words: (GOALS[lesson.id] || []).map(g => g.t.replace(/<[^>]+>/g, '')) },
    prev: brief(at > 0 ? seq[at - 1] : null),
    next: brief(at >= 0 && at < seq.length - 1 ? seq[at + 1] : null),
    progress: w.progress(),                 // { done, total, cps, totalCps, streak }
    nights: w.nights(),                     // { tonight (s), goal (s), week: { nights: [{ letter, on, now }], studied } }
    sheets,
    keymap: KEYMAP,                         // [{ k: ['alt', '1–4'], d: 'Switch workspace' }, …]
    clock: pinned || `${p2(now.getHours())}:${p2(now.getMinutes())}`,
    date: now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
    ROMAN,
  };
  window.__facts = facts;
  return facts;
};
