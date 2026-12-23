# On a Roll: tools

The co-op snowball game (`on-a-roll.html`). Rules in `src/minigames/roll-logic.js`, scenes in `src/minigames/scenes/roll-*.js`.

- `bake/`: the three places as they are in the game since 22 December 2026, modelled and rendered once (README there). The grey-boxes below are history.

- `odds.mjs`: whole runs through the rules with the game's flights and the amateur miss. `node tools/minigames/on-a-roll/odds.mjs [--runs=40] [--gap=20] [--diff=amateur] [--k=1]`.
- `greybox/`: grey-box book 1 (Rhys approved it as the place to start, 18 December 2026). `scene.html` is the grey-box scene (three.js, opened through `shoot.mjs` with Playwright), `course.js` its layout, `sim.mjs` the first flight study (a 2D shove model and the shield from 14 m ledges), `book.py` the book's pages, `runs*.json` the study's results, `g_*.jpg`/`t_*.jpg` its renders.
- `out/on-a-roll-greybox-book-1.pdf` and `out/greybox-tee.png`: the book and the grey-box's tee render. Keep the game's tee view at least as good as that render.
- `greybox2/`: grey-box book 2 (18 December 2026): two more scenes Rhys picked from the scene ideas, the pinball table and the hamster's tank, look only (the rules don't change). `scene.html?s=pinball|hamster&view=tee|teeB|over|aerial|ball` draws each on the game's own ground (it imports `src/minigames/roll-logic.js` and `src/stance.js`, so the pit, wall, rings and tee camera are the game's); `node tools/minigames/on-a-roll/greybox2/shoot.mjs name,s=pinball;view=tee,1688,780 ...` renders views into `greybox2/out/` (not kept in the repo; it serves the repo itself); `python3 tools/minigames/on-a-roll/greybox2/book.py` writes the book. Rhys picked both ("Both together", the pinball "chrome but not so reflective", the hamster tumbling once when hit, the light as drawn); built into the game the same day as `src/minigames/scenes/roll-pinball.js` and `roll-hamster.js` on `roll-stage.js` (replaced on 22 December 2026, in git at `174cc58`).
- `out/on-a-roll-greybox-book-2.pdf`, `out/greybox-tee-pinball.png` and `out/greybox-tee-hamster.png`: book 2 and its two tee renders. A scene built from it keeps its tee view at least as good as its render.
- `node tools/roll/check.mjs` renders the game headlessly and plays it (see CLAUDE.md).

The grey-box was made under the working name "Big Push"; Rhys named the game On a Roll.
