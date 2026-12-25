# Moonfall

One cause: the moon broke, centuries ago, and pieces of its shell came down in a high mountain valley, all travelling the same way.
The heather and pines have grown back round them and the broken faces still glow. Land axes: X east, Y north, Z up, metres; the
valley falls from the pass (+x) to the lake (z 0). The thinking and Rhys's picks are in `claude/moonfall-land-first.md` in the project.

Run in this order (python3 with numpy, scipy, opencv, scikit-image, pillow, embreex; bpy only for the moon in the sky):

1. `python3 sky.py` : the broken moon alone, from `still.py`'s scene (the approved stills' renderer) to `data/moon.npy`. Only when the moon changes.
2. `python3 tex.py` : the moon, the crystal, the crust and the ground's grain, to `assets/moonfall/*.webp`. Only when they change.
   `python3 scans.py` : the scanned surfaces (Poly Haven, CC0; fetched into `data/scans/`), to `cliff.webp`, `slate.webp`, `moor.webp`.
   `python3 clumps.py` : grass and heather clumps, to `clumps.webp` (the heather is drawn there; needs cairocffi).
   `python3 trees.py` (30 s; needs gcc for `ras.c`) : three spruces grown from scanned fir twigs (Poly Haven, CC0), to `bough.webp` + `trees.json` (near:
   real boughs) and `tree.webp` (far: the same trees from eight sides and from above, turned to the eye in the shader).
3. `python3 bake.py` (70 s; `module` writes only the course module and index) : `src/course/moonfall.js` and the rest of `assets/moonfall/`.

`land.py` is the valley, the pieces (`SH`), the cracks and the golf laid into them (`HL`, `HO`); `words.py` the targets, card words and
tips tees; `shards.py` the pieces as triangles. `node look.mjs [holes] --v=game,tee,land,green [--pose=x,y,up,u,v,w,fov]` renders the game
to `out/`; `node keel.mjs` flies the 6th. After a bake: `node --test tests/moonfall.test.mjs`, `tools/review/tips.mjs moonfall`,
`quickplay.mjs moonfall`, `flyover.mjs moonfall --write`, the tile and `menubg.mjs --write`.

`node lie.mjs hole:x,z:lie` renders the player's own view of a ball lying at a spot, to see it isn't lost in the heather.

Traps:
- **A spruce stays inside .2 * (1 - z)^.75 of its height** (`env` in trees.py): that is the crown `clear` in bake.py and the test keep off the
  moon's pieces. A wider tree needs both changed and the course baked again.
- **Scans give relief and grain, the shader the colours.** Rock goes on a face the way it stands (`rockOn`: from the side on walls, from above
  on flat tops). Laid on from above it smears down every wall, as the first build did. Work it out only where it shows (`ns`, `w1`...):
  that halved what the scans cost.
- The clumps part round the ball and on the line from it to the eye (`bl`, set in `eye()` in moon-world.js).
- **A tree stands only where its whole crown is clear of every piece** (`clear` in bake.py: distance to the pieces' surfaces, and nothing
  overhead; none on a skid trail, in a crack or in a boulder). The test walks every pine. Rhys asked for this on 23 December 2026.
- **The Keel's place is tuned** (`S6`, `CL6` in land.py). Its low edge is on the green side and the floor falls to the pool, so what
  counts is its height over the ball, not over the ground under it. Further from the tee an ordinary iron sneaks in under the front
  edge; lower and the punch hits. Run `keel.mjs` after moving it, the pool or the floor.
- Each hole has its own map at 1 m; the rest of the valley is one map at 4 m, and only the hole being played is drawn from its own.
- The slab on the 3rd, the shell on the 8th and the dish on the 2nd are ground in the hole's map (`ov`), with the open ground under
  them as a second layer (`U`). They are left out of the solid pieces the ball bounces off (`LAID` in moon-land.js).
- Positions are packed in 16 bits from each chunk's floor corner: scale by the far corner less that, or one corner wraps round.
- The colours live in `still.py` and `src/course/moon-shaders.js`; the shader is the one to go by.
