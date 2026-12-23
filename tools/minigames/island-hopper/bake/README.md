# Island Hopper's Lotus Pond and Glowwood: the pictures behind them

23 December 2026. Rhys asked for a second scene; he saw drafts of a lotus pond, a wood of glowing mushrooms and sea turtles with
islands on their backs, from the game's own cameras, and took the first two. Today's Sky Islands stay as they are.

**The cause of each place, which everything in it follows from**

- **The Lotus Pond** (`lotus.py`): a stone tank a temple forgot. The rains filled it, the lotus took it over, and every leaf
  climbed for the light, so they stand at every height over the black water.
- **The Glowwood** (`glow.py`): the oldest tree in the wood came down one winter, and by summer the ring had come up where it
  fell. The only lights are the ones that grow.

**What is a picture and what isn't.** You slide through the world and the next three islands are different every hop, so those,
and what grows round them, are live (`src/minigames/scenes/hop-plates.js`, `hop-lotus.js`, `hop-glow.js`). The picture is
the rest, and keeps out of the cone the next ones can stand in: 33 degrees either side as far as 262 m, except low on the
water or down in the ferns (`free` in lotus.py). Change the bands or angles in `island-logic.js` and that has to be looked at.

- `ih.py` the two eyes (the page's stance: 6 m back, 4.2 up, 50 degrees; the projector's), light, plants' helpers. They match
  `HOP_EYES` in hop-plates.js: change them together.
- `air.py` the haze and the film, the same numbers as `air` in hop-lotus.js and hop-glow.js (a test compares them).
- `pack.py` haze, glow and film over a render, then `assets/plates/ih_<place>_<eye>.webp` and `_z.png` (blue 8 = the pond).
- `discs.py` the faces of a live leaf and a live cap (`ih_leaf.webp`, `ih_cap.webp`): how the surface leans, veins, warts.

**Running it.** `python3 getm.py m:fern_02 m:tree_small_02 m:island_tree_02 m:grass_medium_01 m:moss_01 t:mossy_rock t:bark_brown_02
t:forest_leaves_02` (all CC0, polyhaven.com), then `sh build.sh` (about an hour and a half on two cores, no GPU; `PLACES=glow`
for one, `SPP=10` for a rough one). For a look: `python3 lotus.py wide q 900 360 10; python3 pack.py lotus wide q q.png`.
`tex/`, `md/` and `out/` aren't in the repo. Needs bpy 5, scipy, OpenEXR, opencv.
