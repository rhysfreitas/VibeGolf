# Shape It's three places, rendered once

Redrawn on 22 December 2026 (Rhys: do for the mini game scenes what "land first" did for the courses). Shape It's
camera never moves, so a scene only ever has to be right from where you stand. Each place is modelled and lit here in
as much detail as it needs, rendered once, and shown in the game as a picture with its depth (`src/world/plate.js`).
The ball, its tracer, the gates and the map are live and pass in front of it or behind it.

**The cause of each place, which everything in it follows from:**

- **The Fountains** (`land_f.py`, `fount.py`): a river cut a bowl through banded sandstone and the lake filled it. The
  hotel stands on the old river terrace across the far end, villas and a bell tower on the ledges, falls come off the
  rim where the side streams were left hanging, and your terrace is cut into the near rock.
- **Launch Bay** (`land_b.py`, `bay.py`): an asteroid whose ice boiled away along one crack. The canyon is the crack,
  blue ice still veins its walls, the yard's sheds sit on the ledges the ice left, and the hangar is cut into its side.
- **Cloud Fiesta** (`cloud.c`, `towers.h`, `deck.py`): a wall of cumulus with a jet of wind cut through it. The right
  wall is lit, the left stands in its own shade, and the cloud sea runs down the cut.

The line of play is kept open: nothing within 14 m of the line, 34 m up, out to 250 m (measured by flying every shape
with `simulate()`), and gates reach 25 m either side and 51 m up.

## Two pictures a place

| eye | where it stands | size | spans |
|---|---|---|---|
| `wide` | the stance: 3.2 m behind the ball, 1.55 m up, pitched down 6.3 degrees | 2700 x 1080 | 50 degrees tall, wide enough for any phone |
| `screen` | the projector's: over the ball, level (`src/stance.js` `screenView`) | 2560 x 1498 | 45 degrees either side |

The cameras are `platecam` in `bl.py` and `EYES` in `src/world/plate.js`: change them together. If the stance's numbers
(`src/stance.js`) or Shape It's field of view change, the `wide` pictures have to be rendered again.

`_z.png` holds the depth (R, G) and, in B, what each pixel is, for the parts the game moves: 1 falling water, 3 a rill,
4 a warning beacon, 5 a running light, 6 a glow (a Blender material's `pass_index`; 9 is the hitting mat, which
`pack.py` lifts a little). Fire is live: `fount.py ... baked` puts it back in the picture.

## Props

`props.py` renders each prop once in its scene's light (`assets/cards/`): the eight balloons and the fleet's atlas, the
novelty balloons, streamers, hoop, blimp, gate mast, ring, monitor, show board. Two things turn and bank in play, so
they are meshes with the light baked to their corners (`bakemesh`): the four ships (`bay.py ... export`, each lit in its
own slot) and the biplane. `jet.c` simulates one jet of droplets; the game loops sixteen moments of it.

The ships aren't in the bay's picture but their shade and shine on the floor are; `bay_lift` is what to multiply the
floor by with the slots empty, and the scene fades to it as a ship leaves.

## Running it

`sh get-textures.sh`, then `sh build.sh` (about an hour and a half on two cores, no GPU), or one place:
`sh build.sh fiesta`. `tex/` and `out/` aren't in the repo. Look at it with
`node tools/minigames/shape-it/check.mjs` (`--screen=9x12` for the projector's view), then
`node tools/review/menubg.mjs --write` for the menu's picture.
