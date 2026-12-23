# Tumble Tower's three places, rendered once

Redrawn on 22 December 2026 (Rhys, going on from Shape It: "rebuilding the scenes for minigames in a much higher fidelity
way"; he saw a look test of all three first and picked: build all three, replace the old ones, keep the mine's dark tunnel).

**The cause of each place, which everything in it follows from:**

- **The Cliffside mine** (`mine.py`): one vein of ore runs up a mountain that a river cut through. The miners followed the
  vein bench by bench, so the pads are log benches under it, with lamplit adits and stairs up the vein, a water wheel, a
  headframe and a ropeway. You hit from inside a timbered adit.
- **The Ice citadel** (`ice.py`): a glacier broke into steps going over a buried ridge. The citadel is cut from the tallest
  ice at its head and its blocks built the shelves. You hit from under an ice arch between two fires.
- **The Demolition yard** (`yard.py`): one long block of flats coming down from the front, a storey deeper each time. Each pad
  is a floor the machines have reached, on its own columns, and the rooms still stand open behind.

It is Shape It's method (`tools/minigames/shape-it/bake/`, whose `bl.py` this uses): a place modelled and lit offline and
shown as a picture with its depth. Two things are new here.

**The camera moves.** It glides in for each fall, so there is a picture from the tee and one from close in front of each pad,
and between them the game pulls both depths out into surfaces, flies through them and dissolves one into the other
(`src/minigames/scenes/tumble-place.js`). The close eye is always `CLOSE` from its pad; the lens makes up for a build's size.

**What tumbles stays live.** Builds are generated in many sizes and really fall, so pieces, bits and creatures are real 3D
(`src/minigames/scenes/tumble-kit.js`, the same shapes as `kit.py`). They match the pictures because they get the same light:
the bake's sun, the bake's view all round from the pad (`<scene>_sky.bin`), the bake's own colours and bumps (`_col`, `_nrm`: a
layer a material, 4 m across), and the same film curve (`post.py` `finish`, written again in tumble-place.js). Change one, change both.

| picture | drawn from | what |
|---|---|---|
| `_wide`, `_screen` | the stance's eye, the projector's | the place, nothing on any pad |
| `_wide_p`, `_screen_p` | the same | what is piled on the pads not in play, each pixel marked with its pad, laid over |
| `_c0` to `_c3` | in front of each pad | the place with that pad empty and the others piled |

The eyes are in `scene.py` (`bake`, `CLOSE`), `pack.py` (`eye`) and `tumble-place.js` (`TEE`, `CLOSE`); change them together,
and with the stance in `tumble-tower.js`. Pads, builds and the ground come out of the game itself (`dump.mjs` writes
`out/<scene>.json`), so move a pad and the place has to be baked again.

## Running it

`sh get.sh` fetches the scans (CC0, Poly Haven; the creatures, machines and buildings are modelled here), then `sh build.sh`
(about four hours on two cores with no GPU), or `sh build.sh ice`. A bake skips pictures already in `out/bake/`. For a quick look: `python3 ice.py tee 1280
720 12 lo` (or `fall`, `face`, `air`).

**Traps:** what stands on an idle pad must not use up the random numbers, or everything drawn after it moves between one picture
and the next (`rgs`, `rgb`). The stance's tilt depends on `ballAt` (0.88 here, not Cannon Duel's). A relief must be drawn before the live
things, not as a see-through object after them.

`tex/`, `out/` and `today/` aren't in the repo. Needs bpy 5, scipy, scikit-image, OpenEXR, opencv.
