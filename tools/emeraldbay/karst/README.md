# Emerald Bay: the land first, then the golf

Makes `src/course/karst.js` (what the ball plays on) and `assets/karst/` (what is drawn). Neither is edited by hand.
Axes: x east, y north, metres; heights over low water. High tide is 2.4.

| Step | Command | What it does |
|---|---|---|
| 1 | edit `land.py` | the land: a limestone tableland, what rain rotted out of it (shafts, a sinkhole, a cave with no roof), what the sea left (stacks, benches, a sandbar, a ring of sand round a blue hole) |
| 2 | edit `golf.py` | the golf: lines, fairway bands (x, y, left, right), greens, bunkers, tees, targets (`TG`), what each hole's sand does (`IDEA`) |
| 3 | `python3 land.py` | a map with the golf on it, `out/map0.jpg`, and the heights (30 s; look here first) |
| 4 | `sh build.sh` | the rock as one 3D shape (`mesh.c`: caves, arches, undercuts), what hangs over what, and the course module (2 minutes): enough for the tests and `shots.mjs` |
| 5 | `node shots.mjs [holes] [--tide=high]` | every tee's shots at every target with the game's clubs, roofs and walls solid, then the best club on to the pin |
| 6 | `python3 bake.py [holes]` | what is drawn (4 minutes for all; `0` is the shared `land.bin`), then the module again with the trees the ball can hit |
| 7 | `node look.mjs 4 9 [--v=game,land,green]` | quick pictures in the game, `out/look-*`, with triangle counts |
| 8 | `node probe.mjs 4 game 818 229` | what is at a pixel of one of those |

After a bake, from the repo root: `node --test tests/karst.test.mjs`, `node tools/review/flyover.mjs karst --write`,
`node tools/review/thumbs.mjs --final karst && python3 tools/review/thumbs.py`, `node tools/review/menubg.mjs --write`.

How it fits together: `module.py` samples each hole's ground from the same functions; `stand()` says whether a spot is on the
low ground, up on the rock, or inside a wall, and `field.over` holds the rock over the low ground (terrain.js `overNormal`).
`vis.c` finds what can be seen from a hole; `simp.mjs` makes that light with distance in one piece (needs `meshoptimizer`:
`npm i meshoptimizer --prefix /tmp/mo`, or set `MESHOPT`). `plants.py` is the jungle, palms, grass and stalactites;
`atlas.mjs` photographs the near trees for the far ones; `textures.py` made the pictures in `assets/karst/tex/` from Poly
Haven scans (CC0: marble_cliff_01/_04/_05, aerial_beach_01, coral_ground_02). Python needs numpy, scipy, scikit-image, opencv, Pillow.

Traps met: the sea has no bed drawn, its colour comes from a height picture, so a gap in the ground shows sea; the light grid
must be filled from the low ground, or the space under a leaning wall counts as rock; a tee over a drop shows its green only
with the lip two metres in front of the ball (the 8th); everything `land.py` writes to `data/` must be fresh before `./mesh`.
The palm frond in `assets/karst/tex/` was redrawn by hand after `textures.py` (thinner leaflets), so rerunning it brings the old one back.
`node tide.mjs 3` shows a hole at high tide.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. Where `form` is null the surface is still `CT` in `land.py`; the 1st and 8th are not in it.
