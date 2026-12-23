# The Buried Kingdom, land first

One cause: a dune 38 m high marches with the wind over a kingdom. Everything the golf uses follows from what it has buried,
what it is burying and what it has scoured clean. Working axes: x with the wind, y left of it, metres, 0 at the river.

Run in this order (python3 with numpy, scipy, shapely, opencv, scikit-image, fast-simplification; gcc):

1. `gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC rt.c -o rt.so -lm` : the still renderer, also used to work out light.
2. `python3 land.py --base` (4 min; without `--base` 2.5), then `python3 land.py far` and `python3 land.py shade` (a map to look at,
   `out/shade.png`): the land and the golf cut into it. The golf is in `spec.py` (lines, tees, tips, greens, sand, targets, words).
   Not beside another big job: it needs about 5 GB.
3. `python3 things.py` (1 min): columns, pylons, the Sphinx, the temple, palms, grass, stones.
4. `python3 bake.py` (40 s; `tex` also writes the pictures, which needs `data/tex.npz` from `tex.py` and the scans it reads;
   `module` writes only the module): `src/course/buriedkingdom.js` and `assets/dune/`.

`node look.mjs [holes] --v=game,tee,land,green` renders the game to `out/`. After a bake: `node --test tests/buriedkingdom.test.mjs`,
`tools/review/design.mjs buriedkingdom`, `tips.mjs`, `flyover.mjs buriedkingdom --write`, the tile and `menubg.mjs --write`.

The scans behind the textures are from Poly Haven (CC0).

Traps: the 3rd carries `wrap` (auto-aim reads progress along the line); carved meshes come out of marching cubes with their normals
turned in (bake.py turns them); a target must sit on fairway or the bake stops; ground colours live in `rt.c` and in
`src/course/dune-shaders.js` both.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. `untex.py` makes `data/tex.npz` from the shipped pictures when the scans are not to hand.
