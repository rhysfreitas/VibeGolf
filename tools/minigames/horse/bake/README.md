# Golf HORSE's two places, rendered once

Drawn on 22 December 2026 (Rhys picked both from a look test: today's cul-de-sac redrawn, and a horse farm he chose as the
second scene). The camera never moves, so each place is modelled and lit here and shown in the game as a picture with its
depth (`src/world/plate.js`). What changes or moves is live in front of it (`src/minigames/scenes/horse-plates.js` for
both, `horse-street.js`, `horse-farm.js`).

**The cause of each place, which everything in it follows from:**

- **The cul-de-sac** (`street.py`, `houses.py`): a road laid up an old stream hollow, so it is flat and stops at the hill.
  Houses on the banks, woods on what was too steep to build on, the town's tank on the hilltop. Dusk, a block party.
- **The horse farm** (`farm.py`, `horse.py`): a creek laid the valley floor flat. Grass, lane and paddocks are on it, hay on
  the slopes, woods on the steep ground. Golden hour, from a hay barn's loft.

**The rules' numbers (`src/minigames/horse-logic.js`) are the brief:** rings, hoop, street, deck. `cam.mjs` writes them and
the stance out. The rings are the game's own: their size is the player's level. Change the hoop, the street, the deck or the
stance and render again. The ground stays within 35 cm of level wherever a ring can lie (`tests/horse.test.mjs`).

| file | what |
|---|---|
| `gh_<place>_wide`, `_screen` | the place from the stance (2700 x 1080) and from the projector's eye over the ball (2560 x 1498), with depth. In the depth's B channel: 2 water, 4 the tank's red light, 6 the lantern, 8 bulbs, 10 a television |
| `gh_<place>.bin` | the ground as drawn, every 2 m, so a wide miss lands on the bank you see (`hk.py` `ground`) |
| `gh_gallop.webp` | a grey galloping, eight moments of the stride on twelve headings (`gallop.py`); the game tints it |

The eyes are `eye` in `hk.py` and `EYES` in `horse-plates.js`: change them together. The finish (haze, bloom, film) is
`LOOK` in `pack.py`. The loft stands 0.6 m wider each side than the rules' deck, or a phone, which is wide, is walled in.

## Running it

`pip install bpy OpenEXR opencv-python-headless scipy scikit-image`, `sh get.sh`, then `sh build.sh` (about 75 minutes on two
cores with no GPU) or `sh build.sh farm`. A quick look: `K=.4 python3 farm.py wide 0 0 12`, `python3 pack.py farm wide look`,
in `out/farm_wide.jpg`. Then `node tools/minigames/horse/check.mjs`, `npm test` and `node tools/review/menubg.mjs game-horse --write`.

Textures, skies and small props are Poly Haven's (CC0). Houses, cars, trees, horses and the rest are modelled here.
