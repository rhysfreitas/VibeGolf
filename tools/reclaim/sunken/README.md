# The Reclaim: Sunken City

The land-first Reclaim (`course.html?c=sunken`), built beside the old one on 22 December 2026. One city for all nine
holes: a buried river came back up under it, and the golf is laid through what that did. The ideas and the hole notes are
in the project's `claude/reclaim-land-first.md`.

Course axes: x east, y north, z up, metres; streets are at about 5, the river at -34. Everything is on a 1 m grid,
1640 x 1320, from (-420, -60).

| Step | What it does |
|---|---|
| `python3 spec.py` | The golf: lines, fairways, greens, sand, tees, targets (`TG`), greens to go for (`GO`), the words (`TXT`) |
| `python3 land.py` | The ground as height maps: river, sunken streets, station, crack, heap, flood, loop, creek, stadium; and the decks that lie over it (`DK`) |
| `gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC ao.c -o ao.so -lm` | once: the light tracer |
| `python3 city.py` | Buildings, billboard, trees and plants (kept off every tee's line), and the light (about 95 s) |
| `python3 bake.py` | Writes `src/course/sunken.js` and `assets/sunken/*.bin` (about 15 s); `python3 bake.py module` the module only |
| `node look.mjs [holes] [--v=game,tee,land,green] [--ui=1] [--w= --h=]` | Pictures in the game, to `out/`, with the tee view's draws and triangles (`CHROME=` the browser) |

Don't hand-edit the module or the assets. `data/` and `out/` are not kept in git. The textures in `assets/sunken/*.webp`
are not made by these scripts.

After a bake: `node --test tests/sunken.test.mjs`, `node tools/review/design.mjs sunken` (its player reads the levels),
`node tools/review/flyover.mjs sunken --write`, the tile (`thumbs.mjs --final sunken`, `thumbs.py`) and the background
(`menubg.mjs --write`).

In the game: `sunken-land.js` (pure) reads the maps, gives the ball its ground at the level it is on (street, deck or
rooftop) and its solid walls; `sunken-world.js` draws it; `sunken-shaders.js` is the look, light already worked out.
