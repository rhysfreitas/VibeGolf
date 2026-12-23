# Red Mesa: the land first, then the golf

Makes `src/course/canyon.js` (what the ball plays on) and `assets/canyon/` (what is drawn). Neither is edited by hand.
Run everything from this folder. Axes: x east, y north, metres; heights over the river.

| Step | Command | What it does |
|---|---|---|
| 1 | edit `land.py` | the land, as height functions: the river line and gorge, the old bed (bench), the ridge, the plateau, mesas, the kettle, the rockslide, talus |
| 2 | edit `spec.mjs`, `node spec.mjs` | the golf: lines, fairway bands, greens with contour, bunkers (each hole's sand has an `idea`), tees, targets; writes `holes.json`, `fins.json` |
| 3 | `python3 plan.py [holes]` | a plan of each hole on the land, `out/plan-N.png` (seconds; look here first) |
| 4 | `python3 bake.py module` | the course module only (about 40 s): enough for the tests, `design.mjs`, `relief.mjs`, `shots.mjs` |
| 5 | `python3 bake.py` | everything (about 100 s) |
| 6 | `node shots.mjs 9 canyon` | flies the game's own shots from a tee at a spot |
| 7 | `node look.mjs 5 7 [--v=game,land,green]` | quick pictures in the game, `out/look-*`, with triangle counts (software drawing, a minute a hole) |
| 8 | `node probe.mjs 5 green 818 229` | what is at a pixel of one of those pictures, in the canyon's own axes |

After a bake, from the repo root: `node --test tests/canyon.test.mjs`, `node tools/review/flyover.mjs canyon --write`,
`node tools/review/thumbs.mjs --final canyon && python3 tools/review/thumbs.py`, `node tools/review/menubg.mjs --write`.

The parts of the bake: `walls.py` (cliffs as grids at three finenesses, level beds shared by every wall), `arches.py`,
`plants.py` (scrub, trees, stones; big stones near play are solid), `light.py` (open sky and far sun shade, worked out from the
finished height map), `assets.py` (packs each hole). `stones.py` adds light versions of the scanned stones. The textures and stones in
`assets/canyon/tex/` and `boulders.json` are Poly Haven (CC0), made smaller. Python needs numpy, scipy, scikit-image and opencv.

Traps met: ground heights for the shade must be the finished ones (a green cut into a ridge baked black); where the rim
drops from one level to the next a buttress closes the corner; low ground away from the river is held above the water;
greens and tees push the rim back, except on 5 and 7, which play down on the floor.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. Where `form` is null the surface is still `ct` in `spec.mjs`; only the 2nd, 3rd, 7th and 9th are in it.
