# The Reclaim

The land-first Reclaim (`course.html?c=sunken`), built on 22 December 2026 (the old Reclaim was retired
the same day; its tools and module are in git at `c02f8f8`). One city for all nine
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

The tips tees (Skyline) are `TIPS` in `spec.py`: planned, checked by `node tools/review/tips.mjs sunken`, and switched
off. To turn them on, add each spot last in its hole's `tees` (the first is the hole's own zero), the set last in `bake.py`'s
`SETS` and first in its `teeSets`, and a fifth angle for the 8th's yards; have `land.py` skip the levelled pad for the ones
that stand on a deck (1, 4, 7, 9), as it does for the back tees; then run land, city and bake: the mown pad, the level
ground and the trees kept off its line all come from `tees`.

Don't hand-edit the module or the assets. `data/` and `out/` are not kept in git. The textures in `assets/sunken/*.webp`
are not made by these scripts.

After a bake: `node --test tests/sunken.test.mjs`, `node tools/review/design.mjs sunken` (its player reads the levels),
`node tools/review/flyover.mjs sunken --write`, the tile (`thumbs.mjs --final sunken`, `thumbs.py`) and the background
(`menubg.mjs --write`).

In the game: `sunken-land.js` (pure) reads the maps, gives the ball its ground at the level it is on (street, deck or
rooftop) and its solid walls; `sunken-world.js` draws it; `sunken-shaders.js` is the look, light already worked out.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. The 7th is not in it: its green is part of the bridge (`land.py`).
