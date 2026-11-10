# v11 · The district: workspaces 2 and 3

Agreed 10 Nov 2026, from two rounds of questions and one round of style frames
(`style-tiles/redesign-2026-11-10/`, stills in `style-tiles/shots/v11-*.jpg`).
What is on screen is in `DESIGN.md`; how it is built is in `HANDOFF.md`.

## The picks

- **What was wrong:** workspaces 2 and 3 were "boring, too empty, way too plain"
  and did not feel like the owner. No colour, one pane each, no character.
- **The image:** `v5-chrome-soft-club/08-cyber-city-billboards.jpg` is the one
  that represents them most: teal towers at night, a white scanline hologram, one
  red billboard.
- **Answers:** tiles, but pulled back from the first frames; clean glass with no
  pixel or retro chrome; the city stays soft; the one-look rule may be broken for
  these two workspaces; workspace 3 is used for the manual and the terminal.
- **Frames:** palette A (District) over B (Violet). Of the four tiles shown, only
  the **hologram** was kept: the unit billboard, the course towers and the
  tonight clock were dropped.

## What shipped

- **The colour** (`styles/44-district.css`, workspaces 2 and 3 only). Teal-black
  glass, aqua (`#7fe9e4`) for what is yours (the step you are on, the edge of the
  pane in front, the caret, keywords in code) and one red (`#d21f3c`) for the
  sign. The aqua takes the warm lamp's place here; the desk and settings keep the
  lamp. The soft city gets a teal wash. Ice is the same district by day (deep
  teal `#0b6f74` on light glass).
- **The rail** (`src/ui/district.js`, `#district`): a 300px column of glass tiles
  down the right edge, from 1240px wide.
  - **The hologram:** the 未 mark in scanline light with a slow sweep, a flicker
    and a red split edge, standing on a beam. Under it: checkpoints reached in the
    course, and in the unit being read with a meter.
  - **The man pages** (workspace 3): every cheatsheet, the open one lit; a click
    opens it.
  - **The sign:** the next lesson on workspace 2; begin or resume the lesson on
    workspace 3.
- **Workspace 2:** the reading pane keeps its width and moves left to make room.
  The scripts drawer and the course overlay take the rail's place. The lesson
  title is set in Instrument Serif.
- **Workspace 3:** the terminal opens beside the manual by default (a saved
  layout with the manual alone gets it once: `districtMig`). The windows tile in
  what the rail leaves.
- Panes have 14px corners on both workspaces.

## Rules that changed

- "No accent colour" and "Inter and IBM Plex Mono only" no longer hold on
  workspaces 2 and 3. They still hold on the desk and settings.
- Still true everywhere: every number is real, motion stops on Still, reduced
  motion and effects 0–1, nothing readable is under 11px.

## Stills

1440×900, Linux Chromium without a GPU, effects 3, with lesson 1.0 finished and
one checkpoint of 2.1 seeded (`node moodboard/v11-district/capture.mjs`):
`district-night-ws2`, `district-night-ws2-drawer`, `district-night-ws3`,
`district-ice-ws2`, `district-ice-ws3`, and `district-night-ws2-1280` (1280×800).

## Open for the next round

- Settings (workspace 4) and the launcher still wear the cab's white and lamp.
- The bar's clock still shows the real time and ignores `?time=`.
- The terminal is narrow at 1280 (about 340px) so the manual keeps its header.
- The visual baselines have to be written on the Mac, as before.
