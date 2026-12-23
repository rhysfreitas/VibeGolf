# Wrecker's Reach, land first

One cause: a reef of tilted rock broke the sea and a spit of sand grew behind it; the reef takes ships, and the sand buries them.
The nine run out along the reef, over the great dune ridge and home by the lagoon to the old harbour. Land axes: X east, Y north,
Z up, metres, 0 at the sea. The thinking behind it is in `claude/wreckers-reach-land-first.md` in the project. The first
Wrecker's Reach (`tools/wreckersreach/`, one folder up) is off the menus and still opens at `?c=wreckersreach`.

Run in this order (python3 with numpy, scipy, opencv, scikit-image, shapely; gcc):

1. `gcc -O3 -march=native -ffast-math -fno-finite-math-only -fopenmp -shared -fPIC rt.c -o rt.so -lm` : the still renderer, also
   used to work out light.
2. `python3 land.py main` (3 min), `python3 land.py far` : the spit, the reef, the cut, the harbour and the golf laid into them.
   The golf is in `spec.py` (lines, tees, greens and their contour, sand, `TP`/`TIPS` the tips tees) and `words.py` (targets, card
   words). `python3 land.py shade` draws a map.
3. `python3 things.py` (20 s) : the ships, masts, harbour, timbered pits; where the dune grass, boulders and gulls are.
4. `python3 tex.py` (once), then `python3 bake.py tex` (1 min; without `tex` it keeps the pictures, `module` writes only the
   module): `src/course/reach.js` and `assets/reach/`.

`node look.mjs [holes] --v=game,tee,land,green` renders the game to `out/`. After a bake: `node --test tests/reach.test.mjs`,
`tools/review/design.mjs reach`, `tips.mjs reach`, `flyover.mjs reach --write`, the tile and `menubg.mjs --write`.

The wreck round the 6th green isn't in the bake: `src/course/reach-wreck.js` puts her in as the land loads. If the 6th's or 7th's
ground there changes, look at her again.

Traps:
- A target must sit on fairway or the bake stops.
- The 1st and 8th share one green. Each takes its pins within 26 m of its own flag.
- The game's ground is a metre a cell. A wall inside that (a timbered pit) can't be drawn by it: the turf is carried up to the
  timber (`PIT` in bake.py), the ground is cut away inside (`kind` 8, `discard` in the shader) and things.py draws the floor.
- Shade on the ground is traced at ground level and averaged (light.bin's third part). Working it out from heights, as the other
  courses do, turned the rigging's shadows into a brick pattern.
- The sky picture is the upper half of tex.py's, stretched to the horizon, because the approved stills showed it that way.
- The ground's colours live in `rt.c` and `src/course/reach-shaders.js`; the game's rock was changed after the stills (its beds
  read as planks), so the shader is the one to go by there.
- A mown bank only gathers a ball if it is short grass all the way: fly the misses (the 4th).
