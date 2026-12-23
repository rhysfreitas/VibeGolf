# Photo Finish's three places, rendered once

Redrawn on 22 December 2026 (Rhys picked all three from a look test; eye level stays where it is on the projector). The
camera never moves, so each place is modelled and lit here and shown in the game as a picture with depth, with what the
race changes as pictures of their own or drawn live. The method is Shape It's and Cannon Duel's; `bl.py`, `ts.py` and
`build.py` come from their bakes.

**What each place is, which everything in it follows from:**

- **The Derby** (`derby.py`): a printed tin racing toy left out on a pub's back table on a late, wet night.
- **Clown Splash** (`clown.py`): a travelling showman's hand-carved water-gun booth at dusk, lit by its own bulbs.
- **Lift-off** (`rocket.py`): a launch complex strung along a barrier island, the sun coming up out of the sea.

**The rules' numbers (`src/minigames/derby-logic.js`) are the brief:** rings, mouths, pads, lanes, slopes and the ground's
steps. Change one, or a scene's `stance`, and bake again.

| | drawn | what |
|---|---|---|
| the place, `pf_<place>_<eye>` | both eyes, 2700x1080 and 2560x1498 | all that never changes. The game's ball is left out |
| the Derby's parts | the stance's eye, larger | four rings, yours at the four levels' sizes; the horses, eight frames of the gallop, packed as one strip |
| Clown Splash's | the same | your clown with a mouth for each level; the four balloons, full (the game scales them) |
| Lift-off's | the same | each rocket bare and frosted; a fuel sphere a lane; the light on a pad's face at each stage's lean (`padlit`) |

Lift-off's pads stand at each player's own distances, so the game draws them itself (paint, times the baked light) with
their drums and shadows. The ground is one place for everybody (`hAt`), stepped where the stock distances want it.

The eyes are `eye()` in `pf.py`, `CAM` in `pack.py` and `eyesFor` in `src/minigames/scenes/derby-plates.js`: change them
together. In the depth picture's B channel: 2 water, 4 a warning light, 8 a bulb the game runs a light along.

## Running it

`sh get.sh`, then `sh build.sh` (about two hours on two cores with no GPU), or `sh build.sh clown`. One part:
`python3 clown.py only=c_t`, then `python3 pack.py clown parts`. A quick look: `python3 clown.py w 1100 s 6 lo`, in
`out/clown.png`. Needs bpy 5, scipy, scikit-image, cairocffi, OpenEXR, opencv.
