# Halcyon Ring, land first

One cause: the builders of this ring made its glass hull first, hung a garden inside on white ribs, and never closed the middle.
A chasm runs the length of the course with stars at the bottom, and every hole uses it, or something hung in it.

Axes: x across the ring (the rim walls at -450 and 450), y along it, z up from the ring's floor, metres. Everything is worked out
with the ring laid flat; the page bends it for each hole (`circ` in `src/course/ring-land.js`).

`sh all.sh` runs the lot (about a minute; python3 with numpy, scipy, shapely, opencv, scikit-image; gcc):

| Step | What it does |
|---|---|
| `spec.py` | The golf: lines, tees, tips (`TIPS`, `TZ`), fairways, greens, sand, targets (`TG`), words (`TXT`). Run it for the yardages |
| `land.py` | The land as a height map at half a metre and the lawns hung over the chasm; `out/shade.jpg` is a quick plan |
| `things.py game` | Walls, copings, the gate, the glasshouse, the cradle, villas, trees. Without `game` it also makes the still renderer's leaves |
| `bake.py` | `src/course/halcyon.js` and `assets/ring/`; `python3 bake.py module` writes the module only |
| `rt.c`, `scene.py` | The still renderer, used here to work out the light, the sky, Earth and the far floor |
| `node look.mjs [holes] --v=game,tee,land,green` | Pictures in the game, to `out/` |

After a bake: `node --test tests/halcyon.test.mjs`, `node tools/review/design.mjs halcyon`, `tips.mjs`, `flyover.mjs halcyon --write`,
the tile (`thumbs.mjs --final halcyon`, `thumbs.py`) and `menubg.mjs --write`.

To turn the tips on: put `COURSE.tipsSet` first in `teeSets` and each hole's `tips` into its `tees` and `yards`; the ground there is
already level. For a mown pad add the spots to `te` in `land.py`.

Traps: a fairway ball only keeps rolling on ground steeper than about 22% (the 2nd's bank and chute); glass shows from a tee only
when the tee stands at the lip; an edge drawn clean needs its line in `cuts.json` (`ringw` in `things.py`); a target must sit on
fairway (the bake says so when one doesn't); surfaces under a hung lawn come from the masks, so mow it in `spec.py`'s `fw`.

**Greens and the sand beside them** are in `greens.json` (outline, bunkers, tilt, the one idea in the surface, flags), drawn by `tools/greens/greens.py`; its
README says how. Fairway sand is still in the course's own spec. The 1st and 6th hang over the chasm, so their surfaces go with their decks (`s` in `decks.json`, read by `ring-land.js`).
