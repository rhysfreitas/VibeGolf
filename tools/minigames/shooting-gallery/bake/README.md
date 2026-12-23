# The Shooting Gallery's three places, rendered once

Redrawn place first on 22 December 2026, after Shape It. The tee never moves, so each scene is modelled and lit here in
as much detail as it needs, rendered once, and shown as a picture with its depth (`src/world/plate.js`). Every target is
a cut-out of the same render, live in front of it (`src/minigames/scenes/gallery-scene.js`).

**What made each place:**

- **Backwoods camp** (`camp.py`): a creek cut down through flat stone beds and left ledges, pool to pool. Dusk.
- **Old West town** (`west.py`): a wash cut red and white beds; the mine climbs the cliff, the trestle runs down past the saloon. Noon.
- **Mechanical carnival** (`fair.py`): one clockwork, its mainspring in the middle of the back wall, drives every row and ride. Night.

`gal.py` is what they share (props, timber, paint, the booth, plants, the eyes, `finish`), on Shape It's `bl.py`.
`land.py` cuts the camp's and the town's rock as a volume; `solids.py` reads the rock **the ball hits** off that same land.

## How a target is lifted out

Everything made between `grp('Name')` and `grp()` belongs to that target (`TT` does it by itself). `finish` renders:

| | |
|---|---|
| A | everything |
| B | the place with no targets: the game's picture |
| T | the targets alone, whatever stands in front cut out of them |
| M | what moves (a cart, a duck, the four coaster cars), each where it is easiest to see |

`pack.py` cuts each target out of T, and takes A minus B round it as its patch: its shadow and reflection, which go when
the target falls. One sheet a scene and eye.

A prop's front stands on its target's own line from the tee. `finish` prints any prop whose middle is off its target
(`off its mark`): move the prop, or the target in `src/minigames/gallery/<scene>.js`. `data.mjs` hands the game's
targets to the scripts, so **a moved target needs its scene rendered again** (a test says so).

## Two eyes

| eye | where | size |
|---|---|---|
| `wide` | 4.5 m behind the ball, 1.6 m up (the game's stance) | 2700 x 1080 |
| `screen` | the projector's: over the ball, level | 2560 x 1460 |

They are in `eyecam` (gal.py), `EYE` (pack.py) and `EYES` (gallery-scene.js): change them together. A material's
`pass_index` says what moves in the game: 1 falling water, 6 a lit window, 7 the pools, 8 bulbs, 9 the hitting mat.

## Running it

`python3 get.py` fetches the models and textures (`lib/`, `tex/`, not in the repo), checks every model's licence as its
page stands today and writes `assets/credits.json`. Then `sh build.sh` (about three hours on two cores, no GPU; one
render at a time). A quick look: `python3 camp.py wide .35 8` and `python3 pack.py backwoods --eye=wide`. Check it with
`node tools/gallery/check.mjs --scene=...` (`--screen=9x12`), then `node tools/review/menubg.mjs --write`.
