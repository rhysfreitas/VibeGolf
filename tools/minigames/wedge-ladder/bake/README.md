# Wedge Ladder's two places, rendered once

22 December 2026. Rhys picked Wedge Ladder as the next game to redo, asked to keep its airfield and add a second scene
(the autumn temple court, from four sketches), kept today's camera, and picked "both" from the look test. The camera never
moves, so each place is modelled and lit here, rendered once from the eye, and shown in the game as a picture with its
depth (`src/world/plate.js`). What the game changes is live in front of it or behind it
(`src/minigames/scenes/wedge-stage.js`): the landing zones, the lit rung's lights, boards and number, the flags.

**The cause of each place, which everything in it follows from:**

- **Airfield** (`air.py`): a river swung away and left a dead-level bench and its old channel. The war laid a runway on
  the bench, slab by slab; mist lies in the channel, the woods stand on the banks the river cut, balloon crews use the far end.
- **Temple Court** (`temple.py`): a spring laid a level fan of gravel between two spurs. The monks led the water down each
  side, raked the gravel, and set a stone sill across it at each rung.

**Nothing in the play moved.** A strip 44 yd wide, level with you, rungs at 40 to 120 yd. Zone widths change with the
difficulty, so no zone edge is in the pictures: only a sill (temple) or a painted bar (runway) on the number itself.

Also live, so not in the pictures: the windsock (its pole is), falling leaves. In the pictures but moving there (the depth
file's blue channel, `kind` in wl.py): 3 the temple's water, 7 a balloon whose burner is lit (`airfield.js` `GLSL`, with the mist).

Two pictures a place: `wide` (2700 x 1080, the stance: 8 m back, 4.5 up, 36 degrees) and `screen` (2560 x 1498, the
projector's eye). The cameras are `wcam` in `wl.py` and `STANCE`, `EYES` in `wedge-stage.js`: change them together. The
boards' places are in both too (`board.at` in the scene files), and what a ball meets off the court (`groundAt` in `temple-court.js`).

## Running it

`pip install bpy OpenEXR opencv-python-headless scipy`, `python3 get.py` (Poly Haven, CC0), `sh build.sh` (about 12
minutes a picture on two cores, no GPU) or one: `sh build.sh air wide`. A quick look: `python3 air.py game out/air_game .6 10`
then `python3 pack.py look air game`. `tex/`, `models/` and `out/` aren't in the repo. Then, with the site served,
`node tools/minigames/wedge-ladder/check.mjs` (`--screen=9x12` for the projector), `npm test`, and
`node tools/review/menubg.mjs --write`. The shared helpers are the other bakes' own (`paths.py`).
