# Cloudrest, land first (the Fold)

One cause: a bed of stone was folded back and forth like a ribbon, stood on its edge, and a river sawed a gate through every fold.
The thinking behind the nine is in `claude/cloudrest-land-first.md` in the project. Axes: X true west, Y true south, Z up, metres;
0 is the river, the cloud lies at -22. Holes have a working number (`n`) and their place in the round (`no`; `NO` in spec.py).

Run in this order (python3 with numpy, scipy, opencv, scikit-image, shapely, cairocffi; gcc):

1. `gcc -O3 -march=native -ffast-math -fno-finite-math-only -fopenmp -shared -fPIC rt.c -o rt.so -lm`: the still renderer, also
   used to work out light. `python3 tex.py` (once): scanned pictures from the other courses, and the sky.
2. `python3 land.py main` (3 min), `python3 land.py far`, `python3 pins.py`: the fold, the river, the terraces and the golf laid
   into them. The golf is in `spec.py` (lines, tees, `TIPS`, greens, sand) and `words.py` (targets, card words).
   `python3 land.py shade` draws a map.
3. `python3 things.py` (1 min): the arch, monastery, bridges, falls; where the pines and bushes stand.
4. `python3 bake.py tex` (3 min; without `tex` it keeps the pictures, `module` writes only the module):
   `src/course/cloudfold.js` and `assets/fold/`.

`node look.mjs [holes] --v=game,tee,land,green` renders the game to `out/`. `shots.mjs`, `drives.mjs`, `misses.mjs`, `greens.mjs` and
`ledge5.mjs` fly balls over `data/` before a bake. `sh run.sh name 'commands'` runs a long job in the background.

Traps:
- A target must sit on fairway or the bake stops.
- Test a recovery with an ordinary wedge launch (30-40 degrees), not a lob: the Wafer's ledge passed at 50 and failed at 36.
- `field()` calls ground gone when it is more than 11 m under or 15 m over the hole's own grass within 48 m. A new ledge meant for
  play has to be mown somewhere, or sit inside that.
- Only cloth and the arch's layers are turned to face the light (`turn` in bake.py). Turning walls too made black triangles
  round the windows; not turning the arch made it grey.
- The rock's colours live in `rt.c` and `src/course/fold-shaders.js`.
