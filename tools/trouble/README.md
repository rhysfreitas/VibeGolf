# tools/trouble: Trouble Shooters

The mini game's design tools and its check. The record is in the project: `claude/status-greenkeepers-nightmare.md`,
`claude/status-team-triage-wildfire.md`, `claude/trouble-shooters-picks-2026-12-12.md`.

- `check.mjs`: `node tools/trouble/check.mjs [greenkeeper] [wildfire] [--w=844 --h=390]` renders each scene in the
  game (start screen, play, with trouble grown, after a shot, the wide view) into `tools/review/out/trouble_*.png` and
  prints the draw cost, an Ideal shot at every spot (a `!` marks one that doesn't land on its spot) and what a shot at
  the most urgent trouble did. No server needed.
- `greenkeeper/`, `wildfire/`: the grey-boxes Rhys approved on 12 December 2026, as they were made: `course.js` (the
  ground, spots and links; the game's copy is `src/minigames/trouble/<scene>.js`), `scene.html` (the 3D grey-box, three.js
  from `vendor/`), `shoot.mjs` (`node shoot.mjs "tee,view=tee,1688,780"`), `odds.mjs` (hit odds with the game's physics
  and `amateurMiss`), `book.py` (the printable book; needs cairocffi), and `wildfire/beacon.mjs` (the beacon's options).
- `greybox/`: the approved renders from the tee and over the shoulder, and the two books. **A scene in the game must
  look at least as good as its grey-box's tee render**: port the scene, don't redraw it from a description.
