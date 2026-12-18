# On a Roll: tools

The co-op snowball game (`on-a-roll.html`). Rules in `src/minigames/roll-logic.js`, scene in `src/minigames/scenes/roll-snowfield.js`.

- `odds.mjs`: whole runs through the rules with the game's flights and the amateur miss. `node tools/minigames/on-a-roll/odds.mjs [--runs=40] [--gap=20] [--diff=amateur] [--k=1]`.
- `greybox/`: grey-box book 1 (Rhys approved it as the place to start, 18 December 2026). `scene.html` is the grey-box scene (three.js, opened through `shoot.mjs` with Playwright), `course.js` its layout, `sim.mjs` the first flight study (a 2D shove model and the shield from 14 m ledges), `book.py` the book's pages, `runs*.json` the study's results, `g_*.jpg`/`t_*.jpg` its renders.
- `out/on-a-roll-greybox-book-1.pdf` and `out/greybox-tee.png`: the book and the grey-box's tee render. Keep the game's tee view at least as good as that render.
- `node tools/roll/check.mjs` renders the game headlessly and plays it (see CLAUDE.md).

The grey-box was made under the working name "Big Push"; Rhys named the game On a Roll.
