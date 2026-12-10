# Zombie look test

`zombie-look.html` (not linked from any menu) is the look test for the new zombies game
(the project's `claude/brief-zombies-look-test.md`): realistic zombies at the window, a pack at
150 yd, a horde of 40 and the attack that ends a run, for Rhys to judge on his phone before the
game is built. Code in `src/zombie-look/`, assets in `assets/zombies/` (credits and licence there).

## The models

From the **Microsoft Rocketbox Avatar Library** (MIT, https://github.com/microsoft/Microsoft-Rocketbox):
six realistic rigged avatars (3ds Max Biped, 80 bones, 6,800–8,300 triangles) and motion-captured
clips that share the skeleton by bone name. Rocketbox has no attack or fall clips: the reaching
arms, the lunge's lean, the slack jaw and the head turning to you are added in code
(`Zombie.pose` in `src/zombie-look/zombies.js`). Gotchas found on the way:

- The clips carry a rotation track for their own armature node (`ZombieAnim`). three binds a track
  whose node it can't find **to the model's root**, which turned every zombie sideways: only tracks
  for bones the avatar has are kept (`prepTemplate`).
- The pelvis's position in the clips is the animation skeleton's: it's shifted onto each avatar's own.
- The walks are in place (Rocketbox's motion extraction); each clip's travel in m/s is measured off its
  helper (`anims.json`) and the game moves the zombie at that speed times the playback rate.
- The FBX meshes carry vertex colours that three multiplies into the textures: stripped.

## The pipeline (`pipeline/`)

`build.sh` runs it all (set `RB` to the Rocketbox checkout's `Assets` folder, `BPY` to a Python with
`pip install bpy`; about a minute an avatar):

1. `dump_avatar.py` (Blender): the avatar's rest mesh per triangle corner (UV, position, normal,
   material) and its bones.
2. `zombify.py` (numpy, Pillow): rasterises each material's UV layout into a map of 3D positions and
   paints the zombie as functions of where each texel is on the body: grey-green pallor with veins,
   bruising and dead patches over the original's detail; eyeballs (found as the sphere round each
   eye bone) clouded milky; sunken sockets; a torn cheek on two in three; blood from the mouth down
   the chin and the shirt front (fresh near the mouth, browner lower), on the hands and in old
   splashes (never on the face); wounds on skin and torn, frayed holes in cloth; mud climbing from
   the feet. Body 1024 px, head 512, normals 512, a roughness map 256 (wet blood shines), hair a
   64-colour palette PNG with its colour flooded into the transparent area (or mips bleed white).
3. `export_avatar.py` (Blender): the GLB with the near mesh and a **far** mesh on the same skeleton:
   decimated to 14% (about 1,000 triangles), colours sampled from the textures into the vertices,
   hair cards dropped, one material. The game swaps them at 26 m (`LOD_NEAR`).
4. `slim.mjs` (glTF-Transform): models deduped, welded, quantised; clips cut to rotations (and the
   pelvis's position) and resampled.
5. `export_anims.py` (Blender): the clips into one GLB, idles trimmed to 10 s, speeds to JSON.

## Checking

- `node tools/zombie-look/check.mjs [--sizes=844x390,667x375,1280x720] [--views=…] [--zoom] [--who=i]`:
  renders each view headlessly and prints draws, triangles, animation ms and the download.
- `node tools/zombie-look/dbg.mjs '<json shots>'`: one-off renders (any camera), `CLEAN=1` without the HUD.
- `python3 tools/zombie-look/sheet.py <renders> <out.pdf> <check.json>`: the contact sheet (white pages).

Hooks: `window.__zl` (`show(view)`, `who(i)`, `zoom(on)`, `cam(pos, look, fov)`, `stats()`), and
`__advance(s, n)` under `__lowq`.
