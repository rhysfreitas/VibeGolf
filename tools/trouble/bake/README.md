# Trouble Shooters' three places, rendered once

Redrawn on 22 December 2026 (Rhys picked the game, all three scenes, "replace them", and painted rings for the dam's
bays). The camera never moves, so each place is modelled and lit here in as much detail as it likes, rendered once from
the eye, and shown in the game as a picture with its depth (`src/world/plate.js`). What comes, goes or moves is live in
front of it or behind it (`src/minigames/scenes/trouble-fx.js` and the three scene files).

**The cause of each place, which everything in it follows from:**

- **Greenkeeper's Nightmare** (`gk.py`, `gk_barn.py`): a glacier left a bowl with steps in it. The greens sit on the
  steps, a beck falls from the lip past the clubhouse to the tarn round the Island, crags stand where the ice cut.
- **Wildfire** (`wf.py`, `wf_pad.py`, `wf_parts.py`): a river cut down through flat beds of sandstone. Cliffs and benches
  follow the beds; the sectors are the grassy benches, the town is on the river flat.
- **The Dam** (`dm.py`, `dm_ledge.py`): a granite canyon with a narrow place, so that is where they built it. The canyon
  is a mirror image about its centre line (the second ledge), as the rules have it.

**Nothing in the play moved.** The spots, their sizes and distances are the game's own data. Each scene starts from that
data's ground (`dump.mjs` writes it out, before the land), keeps every spot as it is, models the land between them, and
`<scene>.py ... ground` writes the difference to `assets/trouble/<scene>.bin`, which the data module adds: the ground a
ball meets is the ground in the picture. `Land.sights` and `cap` (`ts.py`) keep land and plants under the lines from both
eyes to every spot.

## Two pictures a place

`wide` (2700 x 1080): the stance, 4.5 m behind the ball, 1.6 up, 46 degrees tall, wide enough for any phone. `screen`
(2560 x 1498): the projector's eye, over the ball, level. The cameras are `cam` in `ts.py` and `eyesFor` in
`trouble-scene.js`: change them together. A change to the stance, the field of view or a spot means rendering again.

`pack.py` finishes a render (haze by distance, film tone; `LOOK`) and packs it with its depth. **`LOOK` is also in
`trouble-scene.js`**, for the live parts: change both. `parts.py` bakes the live meshes in their scene's light (gopher,
mound, clod, mallet, tanker, windsock, water balloon, cement) and draws the marks (scorched ground, leaks, the breach).

## Running it

`pip install bpy OpenEXR opencv-python-headless scipy`, `sh get-textures.sh` (Poly Haven, CC0, and the cars), `sh build.sh` (about an
hour on two cores, no GPU) or one place: `sh build.sh wf`. Quick looks: `python3 wf.py wide out/x .35 12 lo` then
`python3 pack.py look out/x wf`. `tex/` and `out/` aren't in the repo. Then `node tools/trouble/check.mjs`
(`--screen=9x12` for the projector), `npm test`, and `node tools/review/menubg.mjs --write`.

A small change needs only its part of the picture: `BORDER` and `join.py` (its header says how), about a minute an eye.

**The cars at Wildfire's trailhead** (`cars.py`; Rhys, 22 December 2026: "find better car assets for the fire scene") are
three models from Sketchfab, by way of Objaverse, all CC Attribution: `assets/plates/CREDITS.md` names their authors and
must stay with the pictures.
