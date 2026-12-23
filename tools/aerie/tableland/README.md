# The Aerie: how it is made

One tableland, drawn first; the golf laid into it. Course axes: x east, y north, z up, metres; the cloud tops are near -110.

| Step | What it does |
|---|---|
| `sh build.sh` | about a minute: `golf.py` (outlines of the pieces, lines, greens, tees, tips, targets, sand ideas) → `land.py` (heights, tees and greens levelled in) → `mesh.c` (the rock, three layers of surface nets) → `module.py` (`src/course/aerie.js`) |
| `python3 bake.py [holes]` | about 200 s for all nine: `assets/aerie/hole-N.bin` (rock and ground lighter with distance, mown edges, plants), `land.bin` (once; `0` asks for it), then the module again with the pines a ball can hit. `light.c` works out the shade, `vis.c` what each hole can see, `simp.mjs` thins the meshes |
| `node clouds.mjs` | the sea of cloud and its height, after `bake.py 0` (it needs the land's shade on it) |
| `node atlas.mjs` | the far pines' cards, after a change to `src/course/aerie-plants.js` |

Needs python3 with numpy, scipy, shapely, opencv, scikit-image, Pillow; gcc; playwright; `npm i meshoptimizer --prefix /tmp/mo`.

Looking: `node look.mjs [holes] --v=game,tee,land,green --tee=hawk` (pictures in `out/`), `node shots.mjs [holes]` (the clubs
from every tee to every target in the game's physics), `node prof.mjs hole tee target` (heights along a line), `node
probe.mjs hole view x y` (what is at a pixel).

After any change: `node tools/review/flyover.mjs aerie --write`, `thumbs.mjs --final aerie` and `thumbs.py`,
`menubg.mjs --write`, `npm test`.

Traps
- The game's eye is low. A tee more than about 6 m behind a lip can't see the drop, so `land.py` walks each tee up to its lip
  (`LIPS`, `BACK`) and puts the others on mounds.
- `samp(edge)` is negative inside a piece. The rock rounds off about a metre under the ground at the edge; `skirt` covers it.
- `golf.py` draws rough outlines with corners. `land.py` makes them natural: `flow` (fairways, greens, sand), `worn` and `bend` (the pieces; one warp for all, so both sides of a crack still match, held still round greens, tees and landing spots).
- Clipped ground must be welded before it is thinned, or every edge triangle is locked and the hole doubles in size.
- Scanned rock: Poly Haven (CC0).

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. The 4th and 6th are not in it.
