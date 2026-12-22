# tools/trouble: Trouble Shooters

The mini game's design tools and its check. The record is in the project: `claude/status-greenkeepers-nightmare.md`,
`claude/status-team-triage-wildfire.md`, `claude/trouble-shooters-picks-2026-12-12.md`, `claude/status-trouble-shooters-dam.md`.

- `check.mjs`: `node tools/trouble/check.mjs [greenkeeper] [wildfire] [--w=844 --h=390] [--screen=9x12]` renders each scene in the
  game (start screen, play, with trouble grown, the fix coming in and its burst, after a shot, the ending; `--only=wide` for the wide view) into `tools/review/out/trouble_*.png` and
  prints the draw cost, an Ideal shot at every spot (a `!` marks one that doesn't land on its spot) and what a shot at
  the most urgent trouble did. No server needed.
- `bake/`: the three places as they are now (22 December 2026): modelled, lit and rendered once as pictures with depth, and the
  moving parts' meshes. Its README says how. **The scenes are drawn there, not in the game's code.**
- `greenkeeper/`, `wildfire/`, `dam/`: the grey-boxes Rhys approved (12 December 2026; the dam's on 13 December, its third round: a mirrored canyon with two ledges, `scene.html?view=tee|tee2|over|aerial`), as they were made: `course.js` (the
  ground, spots and links; the game's copy is `src/minigames/trouble/<scene>.js`), `scene.html` (the 3D grey-box, three.js
  from `vendor/`), `shoot.mjs` (`node shoot.mjs "tee,view=tee,1688,780"`), `odds.mjs` (hit odds with the game's physics
  and `amateurMiss`), `book.py` (the printable book; needs cairocffi), and `wildfire/beacon.mjs` (the beacon's options). The dam's `odds.mjs` also flies the barge's hopper at several sizes.
- `greybox/`: the approved renders from the tee and over the shoulder, and the books: the layouts, kept as the record of what
  Rhys approved. The look has moved on from them.
