# Eldergrove: the land first

Makes `src/course/fallenking.js` (what the ball plays on) and `assets/king/` (what is drawn). Neither is edited by hand.
Run everything from this folder. Axes: x east, y north, metres; heights over the lake (0). Forest about 42, gorge floor about -12.

| Step | Command | What it does |
|---|---|---|
| 1 | edit `land.py`, `python3 mk.py` | the land as height functions, the fallen trunk's top (`ktop`), the holes (`H`), tees (`TE`, `KT` on the trunk); `out/map0.png` (look here first) and every tee's yards and height |
| 2 | edit `words.py`, `python3 words.py` | each hole's card, targets and sand idea |
| 3 | `python3 props.py` | trees, ferns, stones, shade; kept off the lines and out of every tee's view |
| 4 | `python3 bake.py module` | the course module only (5 s): enough for `fly.mjs`, `stuck.mjs`, `design.mjs`, the tests |
| 5 | `python3 bake.py` | everything (10 s; `TEX=<folder of full-size pictures>` to remake `tex/`) |
| 6 | `node fly.mjs [holes]` | the usual, bold and second shots in the game's physics, wood and trees solid |
| 7 | `node stuck.mjs 24 [holes]` | every tee set played by the review player; the worst rounds stroke by stroke |
| 8 | `node look.mjs 2 6 [--v=game,land,green]` | quick pictures in the game, `out/look-*` (about 2 minutes a hole in software) |

After a bake, from the repo root: `node --test tests/fallenking.test.mjs`, `node tools/review/flyover.mjs fallenking --write`,
`node tools/review/thumbs.mjs --final fallenking && python3 tools/review/thumbs.py`, `node tools/review/menubg.mjs --write`.

`wood.py` is every root, rib, stilt, limb and deck once, as chains of points with a radius: the game draws them from
`land.bin` and the ball meets them as `wedge` rocks, so the two agree. Python needs numpy, scipy, scikit-image, opencv, Pillow.

Traps met: a hole's frame turns by quarter turns only, so the field, the drawn ground and the map share the same 2 m points
(no ball sinking into or floating over the ground); one height per spot means the 2nd (on the trunk) and the 6th and 9th (under
it) each carry their own ground, the trunk being ground on one and rock on the others; the trunk's flanks past the bark rim are
open air, since a ball that came to rest on them could not be played; a deck's ball stands near its front edge, or the
fixed view hides the green below; a curved chain of prisms sticks out 4 m behind each piece.
Pictures: Poly Haven (CC0), made smaller.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. The 2nd is not in it.
