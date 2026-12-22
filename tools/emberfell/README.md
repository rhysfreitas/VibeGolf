# Emberfell: the volcano and the holes in it

The place first, then the golf (`docs/COURSE-DESIGN.md` Part 0). A lava lake filled the caldera, the mountain split, and the lake
drained to the sea, stopping at each level long enough to leave a mark. Course axes: x east, y north, z up, metres, 0 = the sea; a
1 m grid, 2600 x 1720, from (-200, -60).

`sh build.sh` builds everything but the textures (under two minutes; python3 with numpy, scipy, opencv, scikit-image, and gcc).
Working files go to `data/` (not in git).

| File | What it does |
|---|---|
| `spec.py` | **The nine holes**: lines, bold lines, fairway rows (`[x, y, left, right]` along play), greens, bunkers, four tees and the tips spot each, targets (`TG`), greens to go for (`GO`), words (`TXT`) |
| `land.py` | **The land** as one height map: the sea, the flank and rim, the split, the ledge, the lake and its arms, the rafts, the cone, the blade; then tees, greens and sand; then every steep cell of a 5.2 m honeycomb made a basalt column. `mow` smooths mown ground. `out/map0.png` is the map |
| `paint.py` | What the bare ground is made of, as a picture |
| `bake.py` | Writes `src/course/emberfell.js` and `assets/emberfell/*`: heights and surfaces, column shapes, lava and sea sheets, trees, tufts, rocks, light. `bake.py module` writes the module only |
| `textures.py`, `sky.py`, `plume.py` | The sky, the smoke, the lava's crust; and the rock, ground, turf and tuft scans (Poly Haven, CC0) from `tex/`, which is not in git |
| `nz.c`, `light.c`, `land_lib.py` | Noise, light, helpers |
| `steps.py` | Abrupt steps left in mown ground |
| `greens.json` | Every green's outline, surface and flags and the sand beside it, but the 4th's ring (`tools/greens/`) |
| `exp.py` then `node shots.mjs` | Flies the shots each hole is built round, with the game's physics |
| `node look.mjs [holes] [--v=game,tee,land,green]`, `sh sheet.sh game` | Pictures in the game, with the tee view's draws; nine on a sheet |

After a bake: `node --test tests/emberfell.test.mjs`, `node tools/review/design.mjs emberfell`, `node tools/review/tips.mjs
emberfell`, `node tools/review/flyover.mjs emberfell --write`, the tile (`thumbs.mjs --final emberfell`, `thumbs.py`) and the
background (`menubg.mjs --write`).
