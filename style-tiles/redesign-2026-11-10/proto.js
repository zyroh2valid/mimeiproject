/* Style-frame prototype for workspaces 2 and 3 (moodboard round v11).
   Injected into the running site by capture.mjs; nothing in src/ loads it.
   Every number on a tile is read from the course, the clock or the store. */
window.__proto = async function (palette) {
  const w = window.ossuary, st = w.state;
  const course = await import('/src/data/course.js');
  const { KEYMAP } = await import('/src/core/keys.js');
  const { GROUPS, LESSONS, GOALS } = course;
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const ws = w.wm.activeWs();
  const root = document.documentElement;
  root.dataset.proto = palette;
  document.querySelectorAll('.pt-col, .pt-row').forEach(n => n.remove());

  const lesson = w.lesson() || course.writtenLessons()[0];
  const gi = GROUPS.findIndex(g => g.id === lesson.g);
  const prog = w.progress(), nights = w.nights();
  const reached = (id, i) => (st.goals[id] || []).includes(i);
  const hm = s => { const m = Math.floor(s / 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
  const pinned = new URLSearchParams(location.search).get('time');
  const now = new Date();
  const clock = pinned || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const date = now.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

  const billboard = () => `
    <section class="pt pt-bill">
      <small>unit ${ROMAN[gi]} · lesson ${lesson.n}</small>
      <h3>${GROUPS[gi].label}</h3>
      <p>${lesson.title}</p>
      <footer><span>${lesson.mins} min</span><span>${(GOALS[lesson.id] || []).length} checkpoints</span></footer>
    </section>`;

  const holo = () => `
    <section class="pt pt-holo">
      <i class="holo-mark" aria-hidden="true"></i>
      <div class="holo-txt"><b>mimei</b><span>未明 · before dawn</span></div>
      <div class="holo-num"><b>${prog.cps}</b><span>/ ${prog.totalCps} checkpoints</span></div>
    </section>`;

  const tower = () => {
    let rows = 1;
    const cols = GROUPS.map((g, i) => {
      const wins = LESSONS.filter(l => l.kind === 'lesson' && l.g === g.id && !l.soon)
        .flatMap(l => (GOALS[l.id] || []).map((_, k) => `<i class="${reached(l.id, k) ? 'lit' : ''}"></i>`));
      rows = Math.max(rows, Math.ceil(wins.length / 2));
      return `<div class="tw${i === gi ? ' here' : ''}" title="${g.label}"><div class="tw-w">${wins.join('')}</div><span>${ROMAN[i]}</span></div>`;
    }).join('');
    return `<section class="pt pt-tower"><header><small>the course</small><small>${prog.done} / ${prog.total} lessons</small></header><div class="tw-row" style="--rows:${rows}">${cols}</div></section>`;
  };

  const tonight = () => {
    const pct = Math.min(100, nights.tonight / Math.max(1, nights.goal) * 100).toFixed(1);
    const days = nights.week.nights.map(d => `<i class="${d.on ? 'on' : ''}${d.now ? ' now' : ''}">${d.letter}</i>`).join('');
    return `
    <section class="pt pt-night">
      <header><small>tonight</small><small>${date}</small></header>
      <div class="nt-clock">${clock}</div>
      <div class="nt-bar"><i style="width:${pct}%"></i></div>
      <div class="nt-row"><span>${hm(nights.tonight)} studied</span><span>goal ${hm(nights.goal)}</span></div>
      <div class="nt-week">${days}</div>
    </section>`;
  };

  const sign = (kicker, l, verb) => `
    <section class="pt pt-sign">
      <small>${kicker} · ${l.n}</small>
      <h3>${l.title}</h3>
      <footer><span>${l.mins} min</span><span>${verb} →</span></footer>
    </section>`;

  const keys = () => {
    const want = ['Switch workspace', 'Launcher', 'Cycle through', 'Previous / next lesson', 'Search the course', 'Leave a man page'];
    const rows = KEYMAP.filter(r => want.some(t => r.d.startsWith(t)))
      .map(r => `<li><span>${r.k.map(k => `<kbd>${k}</kbd>`).join('')}</span><em>${r.d.split(' — ')[0].split(' (')[0]}</em></li>`).join('');
    return `<section class="pt pt-keys"><header><small>keys</small></header><ul>${rows}</ul></section>`;
  };

  const pages = () => {
    const tools = LESSONS.filter(l => l.kind === 'tool');
    const cur = course.cheatFor(lesson.id);
    const rows = tools.map((t, i) => {
      const g = GROUPS.findIndex(x => x.id === t.g);
      return `<li class="${t === cur ? 'here' : ''}"><span>${String(i + 1).padStart(2, '0')}</span><em>${t.title.replace(' cheatsheet', '')}</em><b>${ROMAN[g] || ''}</b></li>`;
    }).join('');
    return `<section class="pt pt-pages"><header><small>man pages</small><small>${tools.length}</small></header><ul>${rows}</ul></section>`;
  };

  const col = (cls, html, host) => {
    const d = document.createElement('div');
    d.className = `pt-col ${cls}`;
    d.innerHTML = html;
    host.appendChild(d);
    return d;
  };

  if (ws === 2) {
    const stage = document.querySelector('#study .rd-stage');
    const all = course.writtenLessons();
    const next = all[all.indexOf(all.find(l => l.id === lesson.id)) + 1] || all[0];
    const left = col('pt-l', billboard() + '<section class="pt pt-outline"><header><small>this lesson</small></header></section>' + tonight(), stage);
    left.querySelector('.pt-outline').appendChild(document.querySelector('#study .rd-outline'));
    col('pt-r', holo() + tower() + sign('next', next, 'open'), stage);
  } else if (ws === 3) {
    w.wm.open('tty');
    const seat = document.getElementById('seat');
    col('pt-m', pages() + keys(), seat).classList.add('pt-row');
    col('pt-r', holo() + tower() + tonight() + sign('resume', lesson, 'alt 2'), seat);
  }
};
