# The knock-down game: concept tools

A physics knock-down mini game (it takes the Glass Tower slot; no name yet): builds of timber, rock, crates, powder kegs and hung buckets stand on pads across a gorge, your ball brings them down, and the goblins on them are what you are after. Solo is an endless run on a ball bank; versus is a race to clear builds. Rhys's picks and the status are in the project's `claude/status-knock-down.md`. Nothing here is part of the game: these are the tools behind the grey-box books. `cannon-es` (the rigid-body engine the prototype uses) is installed here only (`npm install` in this folder).

The first scene is the Cliffside mine. The books, all 17 December 2026, are in `out/`: book 1 (the scene, five small samples), book 2 (bigger builds that fall from the bottom), book 3 (powder kegs, ropes, goblins, twelve generated builds, the balance of the levels and the rules), book 4 (the builds made irregular: uneven storeys and bays, rock storeys, crib bases, huts, A-frames, ramps and braces) and **book 5** (mix-and-match builds in four sizes, boulder chutes, rock steps, gates, walls and pyramids, rotten and iron-bound timber, hung camps, a sameness check, three hand-made set pieces, and the ball bank on a run that grows).

**The data and rules here are book 5's** (`book5.py`). Earlier books can't be rebuilt from them: book 4's builds, odds and portraits are kept in `out/b4/`, book 3's in `out/b3/`, and the tools for books 1 and 2 are in the repo's history at commit `858bd9a` (book 1's odds are kept as `out/odds-book1.json`).

## Files

- `mine.js`: the scene and the rules as data, loaded by the page and by Node (`globalThis.MINE`): the ground, the four pads (72 x 26 m at 105, 125, 147 and 168 yd), the materials, `make(recipe)` (a recipe is towers of unequal storeys on optional rock steps, bridges or ramps with an optional hung bucket or platform, items, extra pieces (leaning `rot`, boulders `ball`, `str` rotten or tough) and fixed `ground`), the forms (`gate`, `wall`, `pyramid`, `chute`), `compose(R, tier)` (mix and match), `SETS` (the hand-made set pieces), the `TEMPLATES` `s1` to `s4` (by size) and `set`, `build(template, seed)` (ids are `s2-4`, `set-1`), `sized(build, level)` (with `TIER`, the size small builds are drawn at), the rule numbers (`BALL`, `SNAP`, `KEEP`, `CRUSH`, `GRAV`, `KEG`, `ROPE`, `FLAT`) and the four `LEVELS`.
- `sim.mjs`: the tumble in cannon-es, with every rule listed at its top.
- `gen.mjs`: makes builds from the templates and keeps the ones that pass its checks (listed at its top: fits and stands, a best way in that works, bottom legs that work, a skyline that is not level), then picks three of each tier and the set pieces with the sameness check; `builds.js` is its output (don't hand-edit): the twelve builds the book shows, each with its best way in and every way in tested with six balls.
- `try.mjs TEMPLATE SEED`: one build: does it stand, and what does a ball on each way in do. `ropes.mjs`: twelve balls through every rope.
- `odds.mjs`: episodes with the game's own flight (`src/physics.js`, `amateurMiss`) scattered for each level, then the ball bank and the race.
- `meta.mjs` → `builds.json` (what the book needs), `tumble.mjs` → `out/poses-NAME.js` (a recorded tumble), `scene.html` + `shoot.mjs` (the dressed grey-box and its headless renderer), `book3.py` (the PDF).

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
- A hung bucket does not swing; broken pieces vanish (the game would show splinters); a blast is drawn as a glow.
- Engine faults found and worked round: a sleeping body is solved as fixed on first contact (everything is woken when a ball is fired); sleep is off after the first ball, since it froze slowly tipping towers.
