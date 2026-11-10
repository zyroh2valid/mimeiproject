# v12 style frames: workspaces 2 and 3

**What this is.** MIMEI is a no-build static site (plain ES modules and CSS) that teaches Roblox
Luau, dressed as a small Linux desktop with four workspaces: 1 the desk (a crane over a night city;
not touched here), 2 the lessons (one reading pane of glass), 3 the manual and the terminal,
4 settings. `DESIGN.md` §2–§5 has more if you need it.

**The job.** Still images of new looks for workspaces 2 and 3, made by injecting CSS and JS into
the running site, so the real lesson and real numbers show. Each direction owns one folder here
(`<dir>/proto.css`, `<dir>/proto.js`, plus any assets it makes).
**Never edit anything under `src/`, `styles/`, `tests/`, `content/`, `assets/` or `index.html`.**

## The owner's taste and what they have said

The nine images that "represent me and my taste the most" (read the ones your brief names):

| file (`moodboard/v6-lunar/`) | what is in it |
| --- | --- |
| `01-hologram-dancer-billboard-city.jpg` | a giant scanline hologram between teal-black towers; white brand billboards with a mirrored echo; one small red sign |
| `02-aerial-city-ring-roads-blue-red.jpg` | towers from above in blue fog, glowing ring structures, vertical neon signs |
| `03-winged-skull-filigree-blue.jpg` | winged skull, ice-blue filigree, grey grunge splatter, handwritten script, on black |
| `04-rose-skull-scrollwork-violet.jpg` | skull with a violet rose, black ink scrollwork as a corner ornament, violet watercolour, on white |
| `05-dragon-kanji-2000s-digital-art.jpg` | 2000s digital art on white: glossy black forms, kanji in circles, pale bands, thin interface bars |
| `06-teal-plaza-towers-night.jpg` | calm teal night, lit towers with white brand names, a plaza |
| `07-neo-akiba-anime-billboards.jpg` | a wall of vertical neon signs, yellow, magenta and cyan |
| `08-iridescent-led-columns-rain.jpg` | iridescent LED columns on a wet plaza, pink reflections |
| `09-glass-shatter-moon.jpg` | shattered glass bursting from white-hot light, a moon, thin HUD lines |

Also theirs, secondary (`moodboard/v5-chrome-soft-club/`): `01-chrome-engine.jpg` (liquid chrome),
`05-cyan-anime-glitch.jpg` (cyan-on-black glitch text), `07-spades-vector.jpg` (vector scrollwork).

What they have told us, in order:

- The current workspaces 2 and 3 are "boring, too empty, way too plain" and "do not feel like me.
  I want some personality."
- Clean glass: no pixel-art or retro-computer window chrome.
- A first round of info tiles was too busy ("pull back a little"). Of four tiles (a unit billboard,
  a hologram of the 未 mark, course-progress towers, a clock) they kept **only the hologram**.
- A solid red "next lesson" tile was rejected: "it stands out too much".
- Now: "GO ALL OUT. Break the rules if you have to."

How to read that: they respond to **art and atmosphere, not dashboards**. Every reference is a
picture. So the reading stays on clean glass, and the personality comes from art behind and around
the glass and one or two hero pieces. Few or no info widgets. Timid is a failure; unreadable is too.

## The harness

```
node style-tiles/redesign-v12/capture.mjs <dir> --port <port> [--shots ws2,ws3] [--final] [--clip x,y,w,h] [--dom]
```

- A shot is `ws2` or `ws3`, then any of `-ice` / `-late` (scene), `-drawer` (ws2, scripts drawer
  out), `@WxH` (viewport; 1440x900 if left out). Example: `--shots ws2,ws3,ws2-ice`.
- Stills go to `tools/_out/v12/<dir>/<shot>.jpg` (scratch, gitignored). With `--final` they go to
  `style-tiles/shots/v12-<dir>-<shot>.jpg`.
- `--clip x,y,w,h` also saves `<shot>-clip.jpg`, a 2x crop of that box (CSS pixels), to check detail.
- `--dom` writes `dom-<shot>.txt`: the page's structure with every box.
- It starts its own server on the port and stops it. Use only your own port.

What it does for each shot: seeds a little progress (lesson 1.0 finished, one checkpoint of 2.1,
25 minutes tonight); opens `/index.html?noboot&fx=3&scene=<scene>&time=23:47#/2.1`; goes to the
workspace; injects `fonts.css`, `base.css`, runs `base.js` (puts the earlier "District" build away
and fills `window.__facts`); injects `<dir>/proto.css`; lets the page lay itself out again; injects
`<dir>/proto.js` and awaits `window.__proto(facts, { ws, scene, dir, vw, vh })`; waits for fonts;
awaits `window.__protoAfter(facts, opts)` if you define it (for art that measures the page); shoots.

The CSS and JS are inlined into the page, so **asset URLs must be absolute from the site root**,
for example `url('/style-tiles/redesign-v12/<dir>/thing.svg')` or `/assets/crane/mark-snow.webp`.

`plain/` is the untouched base: see `plain-ws2.jpg`, `plain-ws3.jpg`, `dom-ws2.txt`, `dom-ws3.txt`.

## facts (all real: the course, the store, the clock, the page)

```
facts.ws, facts.scene, facts.clock ('23:47'), facts.date ('Tue 10 Nov')
facts.lesson   { id, n: '2.1', title: 'Your first variable', mins: 10, tag }
facts.unit     { roman: 'II', label: 'Variables', jp: '変数', cps: 19, reached: 1, lessons: [{ n, title, mins, done, cps, reached, here }] }
facts.units    the twelve units, same shape (index, roman, label, jp, here, cps, reached, lessons)
facts.steps    [{ n: 1, title: 'A box with a name on it', here, cleared, cps: [{ t, done }] }]   (the open lesson)
facts.cpsHere  { all: 3, reached: 1, words: ['Make three variables and print them', …] }
facts.prev, facts.next   { id, n, title, mins } or null
facts.progress { done: 1, total: 52, cps: 4, totalCps: 210 }
facts.nights   { tonight: 1500 (seconds), goal: 3600, week: { nights: [{ letter, on, now }], studied } }
facts.sheets   the man pages [{ n: 1, title: 'Variables', unit: 'II', jp, here }]
facts.keymap   [{ k: ['alt', '1–4'], d: 'Switch workspace' }, …]
```

## The page

- `html[data-scene=night|late|ice][data-fx]`, `body[data-ws=2|3]`.
- `#wall` (fixed, behind everything): `#wall-img` (the soft, blurred city), `.wall-drift` (a canvas
  of slow traffic lights), `.wall-veil`, `.wall-noise`. You may cover or replace all of it.
- `#bar` (32px): `#brand` (mark and name), `#workspaces .ws` (`.num`, `.ws-name`), `#bar-task`
  (ws2: the lesson's steps `.bs`; ws3: the windows `.bw`), `#bar-cps`, `#bar-clock`, two buttons.
- Workspace 2: `#study` fills the screen under the bar. `.rd-world` holds two weather canvases
  (rain in the margins; hide them if they fight your art). `.rd-stage > .rd-read.glass` is the pane
  (995px wide; its place is `width: var(--pw)` and `transform: translateX(var(--px))`, so override
  those with `!important` to move it). Inside: `.rd-head` (`.rd-n`, `.rd-t`, `.rd-cp`,
  `.rd-sbtn`), then `.rd-body`, a grid of `.rd-outline` (236px: `.ro-title`, `.ro-steps > .ro-s >
  .ro-step` with `.n .t .ok`, `.ro-cps .ro-cp`, the glowing `.ro-lamp` on the current step, and
  `.ro-foot` with `.ro-tonight`, `.ro-nav`, `.ro-course`) and `#st-scroll > .doc` (the lesson:
  `.quest-head` with `.kicker`, `h1` and the facts line; `section.step` with `h2`, `p`,
  `figure.code` (`.code-head`, `pre`, tokens `.tok-k .tok-s .tok-n .tok-f .tok-c`), `.key-idea`,
  `.runbook`, `.probe`). `.rd-bench` is the closed scripts drawer: hide it.
- Workspace 3: `#seat` holds `#win-man` and `#win-tty` (`.win`, the one in front has `.focus`),
  placed by inline left/top/width/height. Move them with `!important`, or pad `#shell` and the
  harness re-tiles them into what is left. Each has `.win-bar` (`.dots`, `.win-t`) and
  `.win-body`. The manual: `.man > .man-head (.l .m .r)`, `.man-body > .man-doc` (`h1`, `h2`,
  `p`, `figure.code`, `.tbl table`), `.man-foot`. Read `dom-ws3.txt` for the terminal.
- The site's own tokens you can lean on: `--fg`, `--fg-2`, `--fg-3`, `--fg-4`, `--line`, `--pane`,
  `--lamp` (the warm light on the current step and the focused window), `--c-ui` (Inter),
  `--c-mono` (IBM Plex Mono). On workspace 2 the study sets its own copies on `#study.study`.

## Hard rules

1. **Reading comes first.** Lesson and manual body text stay 15px or more, on a calm surface, with
   strong contrast (aim for 7:1). Art never sits behind running text at a strength that hurts it.
   Nothing overlaps, nothing is clipped, no stray scrollbars.
2. **Real data only.** Anything that looks like a number or a fact comes from `facts`. Decorative
   sign words are fine when they are plainly atmosphere (use the Japanese list below). No lorem
   ipsum, no real-world brand names or logos.
3. **No big red.** Red, if it appears at all, is a 2–4px beacon dot or a hairline.
4. **Original art only.** Draw everything with CSS, SVG or canvas. Do not embed the reference
   images, `assets/skull-garden.jpg`, or anything downloaded other than fonts. The project's own
   mark (`/assets/crane/mark-snow.webp`: the 未 kanji in white brush on transparent, 240x284;
   `mark-slate.webp` is the dark one) and city plates (`/assets/crane/city-night.webp` sharp,
   `/assets/walls/city-night.webp` blurred; `-ice` and `-late` too) may be used.
5. **Clean glass.** No retro-computer or pixel-art chrome.
6. **Everything still works by eye.** Workspace 2 keeps the bar, the pane's head, the steps and
   checkpoints, and the lesson. Workspace 3 keeps the bar, the manual and the terminal. Restyle,
   move and reshape them as you like.
7. Stills only, but design for slow motion and say in your report what would move.
8. Stay in your own folder and your own port. Do not commit, stash or check anything out, and never
   kill processes by name (other people's browsers and servers are running beside yours).

Shell: the sandbox rejects command substitution (`$(…)`, backticks) and heredocs piped into an
interpreter. Write files with the Write tool and run them as plain commands.

## Japanese words (checked; do not invent others)

未明 before dawn (the brand) · 夜明け前 before daybreak · 月光夜学 moonlight night school ·
眠らない街 the city that never sleeps · ルアウ Luau · 授業 lesson · 第二章 chapter two ·
手順 steps · 現在地 you are here · 次 next · 前 previous · 目次 contents · 進捗 progress ·
済 done · 完了 complete · 今夜 tonight · 説明書 manual · 端末 terminal · 索引 index ·
検索 search · 実行 run · 出力 output · ヒント hint · 案内 guide · 月 moon · 夜 night · 龍 dragon ·
骨 bone · 薔薇 rose · 翼 wing · 硝子 glass · 破片 shard · 夢 dream.
Units: 準備 set up · 変数 variables · 条件分岐 decisions · ループ loops · 関数 functions ·
テーブル tables · 世界 the world · イベント events · プレイヤー players · 通信 client and server ·
保存 saving · 卒業制作 hero project (`facts.units[i].jp`).

## Fonts (in `fonts.css`, all SIL OFL)

Latin: `Cinzel` (carved Roman capitals, 400–900), `Unbounded` (wide Y2K, 200–900), `Anta` and
`Michroma` (sharp sci-fi), `Doto` (LED dot matrix, 100–900: only on things that are literally
signs, sparingly), `Herr Von Muellerhoff` (formal script, 26px or more), `La Belle Aurore`
(handwriting), `Pirata One` (blackletter). Already in the site: `Inter`, `IBM Plex Mono`,
`Instrument Serif` (and its italic), `Space Grotesk`, `JetBrains Mono`.
Japanese (kana plus the kanji above and about 150 more): `Dela Gothic One` (heavy sign face),
`Shippori Mincho` (800, elegant), `Zen Antique` (antique), `DotGothic16` (dot sign face),
`Noto Sans JP` (500, small captions). They cover Japanese only, so list a Latin face beside them.
More: `node style-tiles/redesign-v12/fetch-fonts.mjs --one "Family:wght@700" <dir>/x.woff2 ["text"]`,
then declare your own `@font-face` with an absolute URL.
