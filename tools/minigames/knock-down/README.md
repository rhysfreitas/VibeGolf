# The knock-down game: concept tools

A physics knock-down mini game (it takes the Glass Tower slot; no name yet): builds of timber, rock, crates, powder kegs and hung buckets stand on pads across a gorge, your ball brings them down, and the goblins on them are what you are after. Solo is an endless run on a ball bank; versus is a race to clear builds. Rhys's picks and the status are in the project's `claude/status-knock-down.md`. Nothing here is part of the game: these are the tools behind the grey-box books. `cannon-es` (the rigid-body engine the prototype uses) is installed here only (`npm install` in this folder).

The first scene is the Cliffside mine. The books, of 17 and 18 December 2026, are in `out/`: book 1 (the scene, five small samples), book 2 (bigger builds that fall from the bottom), book 3 (powder kegs, ropes, goblins, twelve generated builds, the balance of the levels and the rules), book 4 (the builds made irregular: uneven storeys and bays, rock storeys, crib bases, huts, A-frames, ramps and braces) and **book 5** (mix-and-match builds in four sizes, boulder chutes, rock steps, gates, walls and pyramids, rotten and iron-bound timber, hung camps, a sameness check, three hand-made set pieces, and the ball bank on a run that grows).

**Book 6** (18 December, `book6.py`) adds counterweighted arms: a catapult, a see-saw and a swinging log, each set off by cutting its tie rope, knocking out its prop or hitting the arm.

**The data and rules here are book 5's plus book 6's arms** (`book5.py`, `book6.py`). `builds.js`, `builds.json` and `odds.json` now also hold three arm builds (template `arm`), so `book5.py`'s tables would count them in the second size; book 5's own lists are kept as `out/builds-book5.js` and `out/odds-book5-<level>.json`. Earlier books can't be rebuilt from them: book 4's builds, odds and portraits are kept in `out/b4/`, book 3's in `out/b3/`, and the tools for books 1 and 2 are in the repo's history at commit `858bd9a` (book 1's odds are kept as `out/odds-book1.json`).

**Book 7** (18 December, `book7.py`, the game is now Tumble Tower) grey-boxes two more scenes with their own materials and builds, Rhys's picks: the **Ice citadel** and the **Demolition yard**. A scene keeps the mine's roles (a piece's `m` is what it does in a build: timber is what the ball breaks, stone what it doesn't, crate, keg, load, cart) and swaps what they are made of: `THEMES` in `mine.js` (friction, the ball speed that breaks the breakable role, how many hits it takes, the speed kept through it and through a crate, the crush speed, snow that soaks the ball, the keg's kick, no leaning pieces, cracked ground floors) and `SCENES` (each scene's ground and pads). Pick one with `THEME=ice|yard` for the node tools and `&scene=ice|yard` on `scene.html`; with neither it is the mine, unchanged (its builds, odds and the game's `builds.js` are byte-identical). `sim.mjs` reads the scene from `S.theme`. A scene's tools write their own files: `out/gen-<scene>-*.json`, `builds-<scene>.js` (`BUILDS_<scene>`), `out/odds-<scene>-<level>.json` and `odds-<scene>.json`.

```
THEME=ice node gen.mjs 14; THEME=ice node gen.mjs pick 0 & THEME=ice node gen.mjs pick 1; THEME=ice node gen.mjs pick merge
THEME=ice ONLY=beginner,amateur node odds.mjs 12 & THEME=ice ONLY=pro,tour node odds.mjs 12; THEME=ice node odds.mjs merge
THEME=ice node tumble.mjs ice-s3-2 s3-2 ward 20 30 - 0,0.4,1.0,2.0,6
NODE_PATH=/opt/npm-tools/node_modules node shoot.mjs "b7-ice-tee;scene=ice&view=tee&b=shelf:s1-1,gate:s2-1,ward:s3-2,keep:s4-1;844;390"
python3 book7.py
```

## Files

- `mine.js`: the scene and the rules as data, loaded by the page and by Node (`globalThis.MINE`): the ground, the four pads (72 x 26 m at 105, 125, 147 and 168 yd), the materials, `make(recipe)` (a recipe is towers of unequal storeys on optional rock steps, bridges or ramps with an optional hung bucket or platform, items, extra pieces (leaning `rot`, boulders `ball`, `str` rotten or tough) and fixed `ground`), the forms (`gate`, `wall`, `pyramid`, `chute`), `compose(R, tier)` (mix and match), `SETS` (the hand-made set pieces), the `TEMPLATES` `s1` to `s4` (by size) and `set`, `build(template, seed)` (ids are `s2-4`, `set-1`), `sized(build, level)` (with `TIER`, the size small builds are drawn at), the rule numbers (`BALL`, `SNAP`, `KEEP`, `CRUSH`, `GRAV`, `KEG`, `ROPE`, `FLAT`) and the four `LEVELS`.
- `sim.mjs`: the tumble in cannon-es, with every rule listed at its top.
- `gen.mjs`: makes builds from the templates and keeps the ones that pass its checks (listed at its top: fits and stands, a best way in that works, bottom legs that work, a skyline that is not level), then picks three of each tier and the set pieces with the sameness check; `builds.js` is its output (don't hand-edit): the twelve builds the book shows, each with its best way in and every way in tested with six balls.
- `try.mjs TEMPLATE SEED`: one build: does it stand, and what does a ball on each way in do. `ropes.mjs`: twelve balls through every rope.
- `odds.mjs`: episodes with the game's own flight (`src/physics.js`, `amateurMiss`) scattered for each level, then the ball bank and the race.
- `meta.mjs` → `builds.json` (what the book needs), `tumble.mjs` → `out/poses-NAME.js` (a recorded tumble), `scene.html` + `shoot.mjs` (the dressed grey-box and its headless renderer), `book3.py` (the PDF).

## Book 6's arms

`mine.js` has `ARMS` (`fling`, `tip`, `swing`: each adds one `arm` piece with the parts fixed to it, its pivot, what holds it and what a ball can hit, plus its post, prop, boulder, goblins and keg) and the template `arm` (seeds 1 to 6: catapult, see-saw, log, held by a rope then by a prop; from 7 mirrored). `sim.mjs` holds an arm rigid until it is set off, then hangs it on a hinge. `arms.mjs KIND HOLD TRIGGER [level]` tests one arm beside a plain tower.

```
ONLY=arm node gen.mjs ; node gen.mjs pick dry                      # eighteen arm builds through the checks; one of each kind is kept
node gen.mjs pick 0 & node gen.mjs pick 1 ; node gen.mjs pick merge  # (this re-tests every build; node rearm.mjs re-tests only the arm builds in builds.js)
BUILDS=arm-1,arm-5,arm-6 TAG=arm ONLY=amateur,tour node odds.mjs 16 & BUILDS=arm-1,arm-5,arm-6 TAG=arm ONLY=beginner,pro node odds.mjs 16
# then the arm builds' entries in out/odds-arm-<level>.json are added to out/odds-<level>.json (lv.builds and dist) and: node odds.mjs merge ; node meta.mjs
node tumble.mjs q1 arm-1 landing 20 30 arm 0,0.75,1.45,2.3,6       # aim at: arm (its rope, or the arm), basket, prop, or a piece index
node tumble.mjs q5 arm-5 bench 20 30 basket 0,0.3,0.7,1.3,6 ; node tumble.mjs q6 arm-6 spur 20 30 prop 0,0.6,1.45,2.1,9
# renders: shoot.mjs "b6-q1-0;view=close&live=landing&cu=3&ch=21&cw=-92&lh=10&fov=30&b=landing:arm-1&poses=q1&f=0;720;440" ... (frames 0, 2 to 5; q5 on bench cw=-88 lh=11; q6 on spur cw=-70 lh=12)
python3 book6.py
```

## A book, start to finish (book 5's numbers: 10 seeds a tier, 18 for tier 3, 16 runs of each build at each level)

```
ONLY=s1,s3,set node gen.mjs 10 & ONLY=s2,s4 node gen.mjs 10 ; ONLY=s3 node gen.mjs 18          # the candidates, about 8 minutes
node gen.mjs pick dry                                                                          # which builds the sameness check keeps
node gen.mjs pick 0 & node gen.mjs pick 1 ; node gen.mjs pick merge                           # builds.js, about 4 minutes
node meta.mjs
ONLY=beginner,amateur node odds.mjs 16 & ONLY=pro,tour node odds.mjs 16 ; node odds.mjs merge  # odds.json, about 12 minutes; the bank is run on a run that grows by tier
node tumble.mjs roll set-1 bench 19.8 24 <the chock's piece index> 0.3,3.2,4.6,5.4,6.4,8.6
NODE_PATH=/opt/npm-tools/node_modules xargs -d '\n' node shoot.mjs < out/shots5.txt            # the renders (then out/shots5b.txt, the small builds framed at their size)
python3 book5.py
```

`odds.mjs` takes `TUNE='{"beginner":{"r":1.8}}'` to try other level numbers, `BUILDS=pair2,mill1` to run some builds and `TAG=x` to write to `out/odds-x-<level>.json`; that is how the levels were balanced.

## The scene page

`scene.html?view=tee|over|close|cast` with `&b=spur:s1-2,terrace:set-3` (which build stands on which pad), `&live=` (the pad the close view looks at), `&lv=` (the level's size), `&poses=NAME&f=` (a frame of a recorded tumble), `&c=goblin|knocker|golem` (the creature; Rhys picked the goblin). The tee view takes `fov`, `back`, `pitch`; the close view `cu`, `ch`, `cw`, `lh`, `lu`, `fov`.

## What the prototype is not

- Not the game's physics: the game would need an engine chosen and measured on a phone (about 40 bodies a build). cannon-es is 340 kB as one ES module with no build step.
- An arm is rigid until it is set off and its beam can't break; a swinging log settles after one swing; the catapult's boulder has almost no friction (with normal friction cannon-es kept it stuck to the arm as the arm stopped).
- A hung bucket does not swing; broken pieces vanish (the game would show splinters); a blast is drawn as a glow.
- Engine faults found and worked round: a sleeping body is solved as fixed on first contact (everything is woken when a ball is fired); sleep is off after the first ball, since it froze slowly tipping towers.
