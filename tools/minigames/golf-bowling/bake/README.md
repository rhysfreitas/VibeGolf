# Golf Bowling's two places, rendered once

Built on 22 December 2026 (Rhys, after a look test of each: "This looks good. Can we do a second scene?", then "Both").

**The cause of each place, which everything in it follows from:**

- **The Toy Room** (`room.py`, with `lane.py`, `toys.py`, `furn.py`): Saturday morning, and a kid has turned the bedroom
  into a bowling alley with everything in reach. The runner is the lane, plywood off the easel the pin deck, building planks
  the rails, pillows the backstop, a painted box the sign, books the stand, soft toys and peg people the crowd, and the
  train brings the balls back. Everything is x30.
- **Starlite Lanes** (`neon.py`, with `street.py`): the interstate passed a desert town by, so the town laid old alley boards
  down its dead main street and lit the biggest lane in the desert to make cars stop. Dusk, just after rain. True size: the
  pins are 9 m fibreglass roadside giants with a neon collar in place of each stripe.

It is Shape It's method (`tools/minigames/shape-it/bake/`, whose `bl.py` this uses, with Trouble Shooters' `ts.py` and
Spot Claim's `sc.py`): a place modelled and lit offline and shown as a picture with its depth. As in Tumble Tower the camera
moves, so there is a picture from the tee and one from in front of the pins, and the game flies between their depths.

**Four lanes** (85, 110, 130, 150 yd): the deck, its marks, the backstop and the sign stand at the lane's own distance.
`LANE=130 python3 room.py ...` builds the place for one.

| picture (`assets/plates/bowling/`) | drawn from | what |
|---|---|---|
| `_wide`, `_screen` | the stance's eye, the projector's | the place with the 110 yd deck, no pins |
| `_wide_<lane>`, `_screen_<lane>` | the same | only what another lane has different, laid over |
| `_close_<lane>` | in front of that lane's pins | one for both, wide enough for a phone and a projector |
| `_floor_<lane>` | straight above | the lane, for the ground passing under the glide |
| `_<lane>_env.bin`, `.json` | among the pins | the light all round, which is what lights the live pins |

The eyes are in `eyes.py` and in `EYES` in `src/minigames/scenes/bowling-place.js`: change them together, and with the stance
in `golf-bowling.js`. Change the stance, the glide's end, a lane length or anything in a place, and it has to be baked again.

**What is live** (`bowling-place.js`): the pins, the ball, the sweep, the train, the dust and the moths. `export.py` writes a
pin's paint and the train's cars. They match the pictures because they get the bake's light and go through the bake's film
(`film.png`: Blender's AgX, medium high contrast, read off as a cube by `pack.py`) and the same air. The floods on the pins and
the room's sun and windows are written in both places: `neon.py` / `room.py` and `LIGHT` in bowling-place.js. A pin's
outline is `prof` here and `PROF` there.

## Running it

`pip install bpy OpenEXR opencv-python-headless scipy cairocffi`, `sh get.sh`, then `sh build.sh` (about two and a half hours on two
cores, no GPU) or `sh build.sh neon`. A bake skips pictures already in `out/bake/`. Quick looks: `LANE=85 python3 neon.py look 8 close
wide`. Then `node tools/minigames/golf-bowling/check.mjs` (`--screen=9x12` for the projector), `npm test`, and
`node tools/review/menubg.mjs --write`.

**Traps:** `PYTHONHASHSEED=0`, or the books' colours change from run to run. The lamps no camera sees are shown to the light
probe, or the pins miss half their light. A picture's depth goes by the pixel, and from the tee one row of the far boards is four
metres deep, so anything live that lies on the ground is counted 4.5% nearer than it is (`NEARER`).

`tex/`, `lib/` and `out/` aren't in the repo.
