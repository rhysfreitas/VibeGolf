# On a Roll's three places, rendered once

Redrawn on 22 December 2026 (Rhys, after Shape It and Cannon Duel: "can we work on the next minigame scene update for
fidelity like this?"; he saw a look test of all three, on a phone and on his projector, and picked: build all three,
replace the old ones, lower the ground in front of the ledges, the pinball's rings as floor lamps with no posts). The
camera never moves, so each place is modelled and lit here and shown in the game as a picture with depth
(`src/world/plate.js`), as in `tools/minigames/shape-it/bake/` and `cannon-duel/bake/`.

**The cause of each place, which everything in it follows from:**

- **The Snowfield** (`snow.py`): a warm spring melted out a lake under the glacier; it drained and the ice roof sank into
  the hollow. So the floor is flat, the rim is broken ice, and the old stone rings that stood on the shore are out again.
- **The Pinball Table** (`pin.py`, its art in `pinart.py`): the makers pressed a steel well into the playfield so a ball
  could be caught and rolled about, and laid the art, lamps, bumpers and rails out round it.
- **The Hamster's Tank** (`ham.py`): he dug the hollow himself, down through the shavings to the packed layer, and pushed
  his things out to the edges; a willow fence holds the sides up.

**The rules are the ground**: `rl.py` has `roll-logic.js`'s pit, banks, rim and rings in numpy. Change any of them, or
the page's stance or lens, and bake again. `eyecam` there and `ROLL_EYES` in `src/minigames/scenes/roll-plates.js` are the
two eyes; change them together.

## The pictures (`assets/plates/roll_<place>_*`)

| | what |
|---|---|
| `_wide`, `_screen` | the place with every ring dark and no big ball, from behind the ball and from the projector's eye |
| `_lit_<eye>`, `_next_<eye>` | seven tiles each: every ring as the one that counts, and as the next one; `roll.json` says where each goes |
| `_light` | a white ball standing in the middle of the pit: the light any live thing there takes |
| `_env` | what a mirror ball there sees (the pinball, the hamster's shell) |
| `roll_hamster_run` | him from 32 sides, four moments of a stride; `_shell.bin`, `_wheel.bin` are meshes |

Rings far enough apart are lit in one render (`GROUPS`), then cut apart in `pack.py` by what changed. The rings are the
same turned round, so the far ledge uses the same pictures (`TWIN` in `roll-logic.js`).

## Running it

`python3 getm.py ...` fetches the scans (all CC0 from Poly Haven, polyhaven.com: `t:` snow_02, rock_boulder_dry,
rock_face_04, wood_floor_deck, kitchen_wood, bark_willow; `h:` lythwood_room, qwantani_dusk_2_puresky; every
thing in the places is modelled in the scripts), `python3 pinart.py` draws the table's art, `room_soft.hdr` is lythwood_room blurred.
Then `sh bake.sh` (about two and a half hours on two cores, no GPU; what is already in `out/bake/` is skipped; `PLACES=pin`
does one; `quick` is a small rough run in seven minutes) and `python3 pack.py [quick] [snow|pin|ham]`.
For a look: `python3 snow.py tee|proj|ball|over name 1280 720 24` writes `out/name.png`.
`tex/`, `md/` and `out/` aren't in the repo. Needs bpy 5, scipy, OpenEXR, opencv.
