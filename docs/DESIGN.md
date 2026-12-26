# The design of MIMEI

How MIMEI looks and behaves, and why.

## The idea

You sit on a rooftop with the course open beside Roblox Studio. The city in
front of you is the desktop, and it is also the course: each of the twelve
units is one window on a single dark tower. Learning lights the tower.

未明 (*mimei*) means the hours before dawn. The course begins at night, and
the sun rises when all twelve units are complete.

Three rules follow from that:

1. **Nothing lies over the city.** The desk has a clock, one lit window and a
   workspace switch that hides until you need it. No panels, no halos.
2. **Light has meaning on the tower.** Amber is where you are. Cold blue is
   finished. Dark is still ahead.
3. **Copy is plain English.** The Linux flavour lives in the frames, the
   terminal and the manual. A beginner never needs jargon to learn.

## Four workspaces

| | Workspace | What it holds |
|---|---|---|
| `01` | Desk | The city, the clock and your current window |
| `02` | Lessons | One lesson, its outline, its map and its scripts |
| `03` | Manual | Cheatsheets as man pages, a terminal and the course files |
| `04` | Settings | Motion, sound, tonight's goal, progress and keys |

Workspaces 2 to 4 look like a customised tiling Linux desktop: see-through
tiles with gaps, a title strip on each, and one fixed-width face. The wall
behind them is the same city, out of focus.

## The city

The city is a still picture rendered in Blender, 1920 × 1080, with two films
on top: traffic that repeats every 27 seconds, and two sharks of light that
take 80 seconds to swim one round.

The films hold only what changes. Each frame carries two layers, one that
darkens the still picture and one that adds light to it. Buildings stay as
sharp as they were rendered, and only the moving parts go through video.

The steel beams at the foot of the pink tower stand at different depths. They
line up into the 未 mark from this rooftop.

## Through the glass

Opening a lesson never cuts to a new page. The lit window lifts off the tower
as a pane of glass, travels towards you, and lands exactly where the lesson
tile is. Going back reverses it, and the tower shows what you finished.

## Colour

| Colour | Hex | Meaning |
|---|---|---|
| Night | `#05070c` | The ground under everything |
| Lamp | `#ffb46b` | Where you are |
| Iris | `#b29aff` | Focus inside a lesson |
| Ice | `#91dce9` | Secondary accent inside a lesson |

The manual and settings use the pink of the main tower for focus, with sage
for anything that is merely chosen.

## Type

- **M PLUS 1 Code** for lessons, the manual, the terminal and settings.
- **Inter** for the clock and the desk.

Every font is served from this repository, so no third party sees the reader.

## Motion and sound

- **Full** moves the city, **Calm** slows it, and **Still** shows the picture
  as it was rendered. Reduced motion in your system settings always means Still.
- The films load after the picture is on screen, and never under Still or a
  browser's data saver.
- If frames run slow, the site lowers its own effects and says so in the log.
- Sound is off until you turn it on. It is generated in the browser: wind,
  distant traffic and the ring of the glass. Lessons keep only the wind.

## Access

- Every action works from the keyboard, and focus is always visible.
- Text meets a contrast of at least 4.5:1 on the solid surfaces.
- Checkpoints, answers and window changes are announced to screen readers.
- Automated accessibility checks run on every workspace.

## Progress

Progress is checkpoints and nothing else: no points, no ranks. It lives in your
browser, survives a reload, and can be exported to one file and imported again.

## Under the hood

There is no framework and no build step. The app is plain JavaScript modules
and CSS, and the lessons are Markdown files read when the page opens. That is
why it needs a web server, even a local one: browsers block those reads when a
page is opened straight from disk.
