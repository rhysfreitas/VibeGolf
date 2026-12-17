# The knock-down game: concept tools

A physics knock-down mini game (it takes the Glass Tower slot; no name yet): structures of timber, rock and crates stand on pads across a gorge, your ball brings them down, and the little miners on them (knockers) are what you are after. Solo is an endless run on a ball bank; versus is a race to clear three. Rhys's picks are in the project's `claude/status-knock-down.md`. **Nothing here is in the game.** Keep the name of the phone game that inspired it out of the game and these docs.

The first scene is the Cliffside mine. Grey-box book 1: `out/Knock-down-Cliffside-mine-grey-box-book-1.pdf`; **book 2**, bigger builds that fall from the bottom: `out/Knock-down-Cliffside-mine-grey-box-book-2.pdf` (both 17 December 2026).

**The data and rules here are book 2's.** Book 1 can't be rebuilt from them any more (its pads, samples and rules changed; its odds are kept as `out/odds-book1.json`, its five samples are still in `mine.js` `STRUCTS` without `big`).

## Book 2 (Rhys's notes on book 1: more pieces, not bigger pieces; a hit at the bottom of a tower should bring it down)

```
node legs.mjs               # legs.json: does each build stand, and what does a ball on each tower's legs do? (about 3 minutes)
ONLY=amateur,pro node odds.mjs 120 & ONLY=beginner,tour node odds.mjs 120 ; wait     # about 40 minutes on two cores
node odds.mjs merge && node geom.mjs
node tumble.mjs stk stacks landing 19 39 - - - 0,0.5,1.1,1.9,3,9
NODE_PATH=/opt/npm-tools/node_modules node shoot.mjs "b2-tee;view=tee&live=landing;1688;780" "b2-over;view=over&all=1;1400;800" ...   # the b2- list at the foot
python3 book2.py
```

- **Builds** (`STRUCTS` with `big`): the Twin Hoists, the Three Stacks, the Stamp Mill, the Row; 30 to 41 pieces, 35 to 51 m wide, 34 to 42 m tall, 6 or 7 knockers. `cluster({ towers, bridges, rockBase })` makes them: each tower one bay wide on two legs, bridges lying loose on ledges of the tower decks.
- **Pads:** four of 72 x 26 m at 105, 125, 147 and 168 yd.
- **Rules** (`mine.js` `SNAP`, `KEEP`, `CRUSH`, `GRAV`; `sim.mjs`): the ball breaks timber it strikes at 12 m/s or more and flies on with 65% of its speed (so a full shot breaks one piece and often two); timber that lands or is struck at 10 m/s or more breaks; the pieces fall at twice real gravity (the ball keeps real gravity); rock never breaks.
- **Found on the way:** a heavier ball is the wrong fix for a loaded support (`snap2.mjs`: 0, 4 and 16 of 24 at 1, 2.5 and 5.5 times the weight; 24 of 24 with breaking); a wide frame of bays has support to spare (a bottom hit brought down 8 to 19%); towers shoulder to shoulder prop each other; and **cannon-es put a slowly tipping tower to sleep**, so it stood on one leg: sleep is now only used to hold a build still before the first ball (`fire()` turns it off).


```
npm install                 # cannon-es, the rigid-body engine the prototype uses (this folder's own package.json; not part of the game)
node try.mjs                # does each sample structure stand by itself, and what does a hit on its weak point do?
ONLY=amateur,beginner node odds.mjs 300 & ONLY=pro,tour node odds.mjs 300 ; wait     # out/odds-<level>.json, about 25 minutes on two cores
node odds.mjs merge         # odds.json, with the ball bank and the race
node geom.mjs               # geom.json: the pads, the stock flights and the ground for the drawn profile
node tumble.mjs look lookout ledge 20.2 30 - - - 0,0.4,1.0,2.0,7     # out/poses-look.js: frames of one tumble (speed m/s, degrees down)
node tumble.mjs crat crates bench 19.5 36 - - - 0,0.4,1.0,2.0,7
NODE_PATH=/opt/npm-tools/node_modules node shoot.mjs "tee;view=tee&live=ledge;1688;780" ...    # out/<name>.png and .json; the full list is at the foot of this file
python3 book.py             # the book (needs cairocffi and Pillow)
```

- `mine.js`: the scene's data, read by the page and by Node. The ground (`ground(x, z)`: your ledge, the gorge, the crag with its rock ledges, spires and far ridges), the five pads (`PADS`: x, yards out, height; 36 x 20 m benches with a sheer front), the materials (`MAT`), the five sample structures (`STRUCTS`, drawn in a pad's frame: u across, h up, w back; `ON` says which stands on which pad in the book), the level scales, the ball's size and weight to the structure (`BALL`) and the tee camera. Metres, the ball at the origin, -z downrange.
- `sim.mjs`: the tumble, in cannon-es, with the prototype's rules in its header (what breaks a crate, what puts a knocker out, when a structure counts as flattened). `createSim(structure)` → `fire(pos, vel)`, `run(seconds)`, `left()`, `flat()`, `poses()`.
- `odds.mjs`: an episode is one structure played to the end. Each ball is the game's flight (`physics.js`, `amateurMiss` scaled for the level) aimed at the weak point while it stands, then at the highest piece still standing; where it reaches the pad, the tumble takes over.
- `scene.html`: the dressed grey-box (three.js r147 from `vendor/`). `?view=tee|over|close|cast`, `&live=` the pad with a structure, `&all=1` the samples on every pad, `&poses=NAME&f=` a frame of a tumble, `&c=knocker|goblin|golem` the creature drawn.
- `book.py`: the six pages.

## What the prototype found

- **A sleeping body is solved as fixed on first contact**, so the ball bounced off a structure at rest. `fire()` wakes everything.
- **The ball arrives falling at 20 to 40 degrees** (a trimmed PW to a 5 iron, 104 to 168 yd), so a structure is attacked from in front and above; anything under an overhang deeper than its height above the target is shielded.
- **Loaded timber does not move.** A prop under a rock lintel stayed put at any sensible ball weight (the engine's mass ratios, and true to life). Weak points are bents that carry timber, broadside to the tee, 3.5 to 5.5 m wide.
- **Bents seen end on do nothing**: the ball pushes them along their length.
- **Single knockers left in the rubble made it a grind**, so a structure also counts as cleared when four fifths of its timber, crates and carts are down.
- The ball's weight to the structure is a free choice. At 36 (a bent is 30 to 60) any solid hit on a bent brings down what it carries.

## The renders in the book

```
"tee;view=tee&live=ledge;1688;780" "tee-fall;view=tee&poses=look&f=3;1266;585" "over;view=over&all=1;1400;800"
"p-winch;view=close&live=spur&lh=14&ch=25&cw=-76;640;520" "p-stack;view=close&live=landing&lh=11&ch=22&cw=-70;640;520"
"p-crates;view=close&live=bench&lh=10&ch=21&cw=-66;640;520" "p-lookout;view=close&live=ledge&lh=11&ch=22&cw=-70;640;520"
"p-trestle;view=close&live=terrace&lh=7&ch=20&cw=-74;640;520"
"s-look1;view=close&poses=look&f=1&lh=10&ch=22&cw=-72;640;430" (and f=2, 4, 5)   "s-crat1;view=close&poses=crat&f=1&lh=9&ch=21&cw=-68;640;430" (and f=3, 5)
"cast;view=cast;1000;420"
```

Book 2's renders:

```
"b2-tee;view=tee&live=landing;1688;780" "b2-over;view=over&all=1;1400;800"
C="lh=18&ch=25&cw=-82&cu=14&fov=40"
"b2-p-hoists;view=close&live=spur&$C;640;500" (and stacks on landing, mill on bench, row on terrace)
"b2-s1;view=close&poses=stk&f=1&$C;640;500" (and f=2, 3, 4, 6)
```

`out/size-options.png`: the tee view four ways (as book 1, structures 1.8x, 1.4x with a 33 degree lens, a 27 degree lens), shown to Rhys before he said he meant more pieces.
