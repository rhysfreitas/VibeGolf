# Rimeholm Glacier (Rimeholm, land first)

One cause: a glacier squeezes down between two mountains, tears open where it bends, breaks over a buried cliff and ends in a
wall of ice above a bay, where the sea ice has caught a ship. The nine follow it from top to bottom. Land axes: X east, Y north,
Z up, metres, 0 at the bay. The picks behind it are in `claude/rimeholm-land-first.md` in the project. It replaced the first
Rimeholm (in git at `d999b3b`) the same day.

Run in this order (python3 with numpy, scipy, opencv, scikit-image, fast-simplification; gcc):

1. `gcc -O3 -march=native -ffast-math -fno-finite-math-only -fopenmp -shared -fPIC rt.c -o rt.so -lm` : the still renderer, also
   used to work out light.
2. `python3 land.py` (50 s): the ice, the mountains, the bay, and the golf cut into them. The golf is in `spec.py` (lines, tees,
   `TIPS`, greens and their contour, snow bridges, sand) and `words.py` (targets, card words, what each hole's sand is for).
   A map to look at: `out/shade.jpg`.
3. `python3 things.py` (40 s): the ship, the mammoth and its pane of clear ice, the camp, marker flags, boulders, bergs.
4. `python3 tex.py`, then `python3 bake.py tex` (30 s; without `tex` it keeps the scans' picture; `module` writes only the module):
   `src/course/glacier.js` and `assets/glacier/`.

`node look.mjs [holes] --v=game,tee,land,green` renders the game to `out/`. After a bake: `node --test tests/glacier.test.mjs`,
`tools/review/design.mjs glacier`, `tips.mjs`, `flyover.mjs glacier --write`, the tile and `menubg.mjs --write`.

Traps: a target must sit on fairway or the bake stops; the ground's colours live in `rt.c` and in `src/course/glacier-shaders.js`
both; the pack ice is drawn by the water's shader from the kind map (no mesh); boulders are kept out of the way of every tee
shot (`seen` in things.py) and the ball passes through them; the surface `bayice` is in `src/physics.js`.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. Where `form` is null the surface is still `GREENS` in `spec.py`; the 4th and 8th are not in it. `untex.py` makes `data/tex.npz` from the shipped picture when the scans are not to hand.
