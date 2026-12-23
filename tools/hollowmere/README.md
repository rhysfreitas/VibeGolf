# Hollowmere: the cave and the holes in it

The place first, then the golf (`docs/COURSE-DESIGN.md` Part 0). One river, five levels: the plateau (about 80-185 m
above the live river), the upper gallery (65-80), the Hollow's floor (22-50), the river caves (0-10), and the chasm it
cut on the way down. Course axes: x east, y north, z up, metres, z 0 = the live river.

`sh build.sh` builds everything (about 5 minutes; `SPP=24` for a draft). It needs python3 with numpy, scipy, opencv and
scikit-image, g++, and `npm i meshoptimizer` in this folder. Working files go to `data/` (not in git).

| File | What it does |
|---|---|
| `spec.py` | **The nine holes**: lines, bold lines, fairway bands, greens, bunkers, four tees each |
| `land.py` | **The land in plan**: `ROOMS` (each stretch of old river: width, height, floor), the ground of each level, the chasm, the swallow hole, the garden's heap, the Stair, the lakes, the plateau; then greens, tees and sand cut in |
| `cave.cpp`, `vol.py` | The rock as a 2 m volume (970 x 558 x 104): rooms, shafts to the sky, the geode, the wall with the eye, columns, stalactites |
| `mesh.py` | The rock's surface, and the light: lanterns, unseen fill over tees, greens and fairways, sun and sky, path traced into it |
| `props.py` | Plants where daylight reaches, vines off the lips, falls, crystals, fallen stones |
| `pack.py`, `vis.cpp`, `sunv.cpp`, `pack.mjs` | Packs it for the game: a 4 m volume, height and surface maps, light maps, the meshes in 48 m blocks at three levels of detail, and which blocks each hole can see |
| `emit.mjs` | Writes `src/course/hollowmere.js` and `props.bin`: frames, tees, outlines, targets, words (`W`), stones and trees that play |
| `views.py`, `poses.txt`, `stats.py` | Review poses (the haze notes come from these), and fairway slopes |

After a change: `node --test tests/hollowmere.test.mjs`, `node tools/review/design.mjs hollowmere`,
`node tools/review/playthrough.mjs hollowmere --render=120`, `node tools/review/flyover.mjs hollowmere --write`,
`node tools/review/menubg.mjs --write`.

The rock, ground, turf, plant and sky textures in `assets/hollowmere/*.webp` are Poly Haven scans (CC0), not made here.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. Four flags a green come from it.
