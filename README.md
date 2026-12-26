<div align="center">

<img src="assets/crane/icon.png" width="72" alt="The MIMEI mark">

# MIMEI

**Learn Roblox Luau from zero, in a city that never sleeps.**

[**Open the live site**](https://zyroh2valid.github.io/mimeiproject/) · [Design](docs/DESIGN.md) · [Run it yourself](#run-it-yourself)

<a href="https://zyroh2valid.github.io/mimeiproject/"><img src="docs/media/city.webp" width="100%" alt="A cyberpunk city at night, with traffic on the avenue and two giant sharks of light swimming between the towers"></a>

</div>

MIMEI (未明, *the hours before dawn*) is a free course that starts with your first variable and ends with *Lava Rise*, a complete game you built yourself. The city is your desktop, and the lit windows on one tower are your course: **one window per unit**. You read here, then write every script in your own Roblox Studio.

<div align="center">
<table>
<tr>
<td align="center"><b>12</b><br>units</td>
<td align="center"><b>52</b><br>lessons</td>
<td align="center"><b>210</b><br>checkpoints</td>
<td align="center"><b>11</b><br>cheatsheets</td>
</tr>
</table>
</div>

## Open a window

Click the warm window. It lifts off the tower and becomes your lesson.

<img src="docs/media/open-a-window.webp" width="100%" alt="The lit window grows into a pane of glass and turns into the first lesson">

## Watch your progress light up

| Your unit glows amber, finished ones turn blue | Finish all twelve and the sun comes up |
|:---:|:---:|
| <img src="docs/media/progress.webp" alt="Three blue windows and one amber window on the tower"> | <img src="docs/media/first-light.webp" alt="All twelve windows lit under a pink dawn"> |

## Look around

| Lessons | Manual, terminal and files |
|:---:|:---:|
| <img src="docs/media/lesson.webp" alt="A lesson about for loops with a quick question"> | <img src="docs/media/manual.webp" alt="The variables cheatsheet beside a terminal and a file list"> |

- **Learn by doing.** Predict what a script prints, run it in Studio, then tick the checkpoint.
- **Keyboard first.** `Alt+1` to `Alt+4` switch workspaces and `Alt+Enter` finds anything.
- **Private.** No account and no tracking. Your progress stays in your browser, and you can export it.
- **Made to be comfortable.** Reduced motion, calm and still modes, and optional sound.

MIMEI is made for desktop screens.

## Run it yourself

You only need Python 3. There is nothing to build.

```sh
git clone https://github.com/zyroh2valid/mimeiproject.git
cd mimeiproject
./serve.sh
```

Then open <http://localhost:8925>. To run the tests, use `npm install` and `npm test` with Google Chrome installed.

<details>
<summary>What is in each folder</summary>

| Folder | Contents |
|---|---|
| `src/` | The app, in plain JavaScript modules |
| `styles/` | The look, in plain CSS |
| `content/` | The lessons and cheatsheets, in Markdown |
| `assets/` | The city, its films and the fonts |
| `tests/` | Playwright tests |
| `tools/` | Content checks and screenshots |
| `docs/` | The design document and previews |

</details>

## Credits

The city was rendered in Blender. Fonts are under the SIL Open Font License.

The code is [MIT](LICENSE.md). The city, the pictures and the lessons are all rights reserved.

<sub>MIMEI is an independent project. It is not affiliated with or endorsed by Roblox Corporation.</sub>
