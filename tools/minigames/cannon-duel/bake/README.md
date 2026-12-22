# Cannon Duel's three places, rendered once

Redrawn on 22 December 2026 (Rhys on Shape It's: "This looks way better. Please do this for the other cannon duel"; he
saw a look test of all three first and picked: build all three, replace the old ones). Cannon Duel's camera never moves,
so each place is modelled and lit here in as much detail as it needs and shown in the game as pictures with depth. It is
Shape It's method (`tools/minigames/shape-it/bake/`, whose `bl.py` this uses) with one more idea: **every part that can
fall or move is a picture of its own**, with its own depth.

**The cause of each place, which everything in it follows from:**

- **The hill forts** (`land.py`, `forts.py`): a river cut down through a limestone plateau in stages. Its bend left one
  steep spur with water round three sides, and their fort is quarried from it and stands on it; the cut-off bluff across
  the water is yours. The inside of the bend was let down slowly, so the village is there; the outside is cliff.
- **The pirate bay** (`pirate.py`): a volcano's top fell in and the sea broke through one side. The islands are what is
  left of its rim, the bay is its crater, and the sun goes down in the breach. The port keeps to the lee of the rim.
- **Space battleships** (`space.py`): a moon broke up over a cloudy world. Its pieces are strung out in a ring that the
  two fleets fight along, and what is left of it hangs over them with a bite out of it.

**The rules' boxes (`src/minigames/duel/scenes.js`) are the brief for every piece**: each fort piece fills its box, her
masts and upper works fill theirs, her hull pieces are the parts of the hull the boxes cover. `land.rule()` is the
game's own ground under their fort. Change a box and the piece has to be baked again.

## The pictures

| | drawn from | what |
|---|---|---|
| the place | both eyes | everything that never changes, your deck included |
| their parts | the stance's eye, at twice the size | each piece standing, `_x` fallen, the gun; they are scaled about their feet for the shooter's level |
| your parts | both eyes | your towers, walls, rails, shrouds, pillars, guns, standing and `_x` fallen |
| `lift` | both eyes | what to multiply your deck by once your things are gone (their shade, and the gallery's lamps) |

The eyes are `duelcam` in `dl.py` and `DUEL_EYES` in `src/minigames/scenes/duel-plates.js`; change them together, and with
`STANCE` in `duel/scenes.js`. A part is baked with everything else there but unseen, so its shade and bounced light are
right and nothing covers it; depth sorts them out in the game. Flags are left out (`flagrec`) and flown live.

In the depth picture's B channel: 2 water, 4 a warning light, 6 a flame.

## Running it

`sh get.sh` fetches the scans (skies, stone, tiles, boards, trees, the cannon, the pinnace her hull is cut from, lunar
rocks: all CC0 from Poly Haven, polyhaven.com), then `sh build.sh` (about two hours on two cores with no GPU) or
`sh build.sh forts`. A bake skips parts already in `out/bake/`; `only=keep,keep_x` does just those. A plain bake is the parts; the place and the lift are `only=plate,lift`, a run of their own because of the memory.
To redo only a piece of a place (its depth unchanged): `only=patch patch=wide:x0,x1,y0,y1` (shares of the picture, y from the
bottom), then `python3 patch.py <place> wide x0 x1 y0 y1` and pack.

**Traps:** a part lights itself with the ground hidden (`BARE`), or its foot comes out black at another size; their pieces
throw no shade on the place, because at another level they are another size; a sea seen flat needs its mirror shine off,
or the sun burns a white column down it (worst on a projector).

For a quick look: `python3 forts.py tee out/look 1280 720 24 exr exp=.85 [mid|late]` then `python3 post.py forts out/look`.
`tex/`, `md/` and `out/` aren't in the repo. Needs bpy 5, scipy, scikit-image, OpenEXR, opencv.
