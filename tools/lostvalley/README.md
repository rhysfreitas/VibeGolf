# The Lost Valley: the land first, then the golf

Makes `src/course/lostvalley.js` (what the ball plays on) and `assets/valley/` (what is drawn). Neither is edited by hand.
Axes: x east, y north, metres. Valley floor about 6, the tabletop 80, the gorge bed about -26, river -28. The whole place is
1,760 by 1,720 m.

| Step | Command | What it does |
|---|---|---|
| 1 | edit `land.py` | the land: a tableland cracked along two sets of joints and weathered (`NW`: how much, none round the 8th, some round the 9th), the gorge the falls cut back along them, a slab that fell and leans, blocks let down like a stair, blades standing on end |
| 2 | edit `golf.py` | the golf: fairways, greens and bunkers as irregular outlines (`FW`, `GRN`, `BK` for holes 1 to 7), rounded and made to wander in `land.py` (`mown`), five tees a hole (the fifth is the tips), targets (`TG`), what each hole's sand does (`IDEA`), the blades (`SHARD`) |
| 3 | `python3 golf.py; python3 land.py` | yardages, then a map with the golf on it, `out/map0.jpg`, and the heights (seconds; look here first) |
| 4 | `sh build.sh` | the rock as one 3D shape (`mesh.c`), what a ball meets metre by metre, and the course module (2 minutes): enough for the tests and `shots.mjs` |
| 5 | `node shots.mjs [holes]` | every tee's shots at every target with the game's clubs, rock solid, then the best club on to the pin |
| 6 | `python3 bake.py [holes]` | what is drawn (3 minutes for all; `0` is the shared `land.bin`), then the module again with the trees the ball can hit |
| 7 | `node look.mjs 4 9 [--v=game,land,green]` | quick pictures in the game, `out/look-*`, with triangle counts |
| 8 | `node probe.mjs 4 game 818 229` | what is at a pixel of one of those |

After a bake, from the repo root: `node --test tests/lostvalley.test.mjs tests/ptero-flight.test.mjs`,
`node tools/review/flyover.mjs lostvalley --write`, `node tools/review/thumbs.mjs --final lostvalley && python3 tools/review/thumbs.py`,
`node tools/review/menubg.mjs --write`.

How it fits together: `mesh.c` with a fifth argument writes `data/cols.f32`: for every metre, whether a ball stands on low
ground (0), on top of its level (1) or on a wall (2), how high, and what rock hangs over it. `module.py` samples each hole's
ground from that, so the ball meets the rock that is drawn. `simp.mjs` makes meshes light with distance (needs `meshoptimizer`:
`npm i meshoptimizer --prefix /tmp/mo`, or set `MESHOPT`). `plants.py` keeps every plant out of the tees' shots at their targets
(`inway`). `atlas.mjs` photographs the near trees for the far ones. Textures in `assets/valley/tex/` are Poly Haven scans (CC0:
marble_cliff_01, cliff_side, forest_ground_04, river_small_rocks) and the canyon's sky, turf and tufts. Python needs numpy, scipy,
scikit-image, opencv, shapely, Pillow.

Traps met: a tee raised on its own stands on a mound, so the land comes up to it over several times its height (`fine`), and a
tall tee's slope then blocks the next one's view; a forward tee straight ahead hides the ground beyond it; light written as
64-bit numbers by accident shows as a chequerboard; ground may only be dropped under rock that is really drawn there.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec.
