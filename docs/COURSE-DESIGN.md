# Course design: how we lay out a course

Read this before laying out a course or a hole. CLAUDE.md has the short version; `docs/COURSE-REGISTER.md` lists
what every course has already used; `docs/ART-PASS.md` is how a course gets its look.

**Everything here is a guideline (Rhys, 21 December 2026):** "I don't want to make hard rules that end up saying we have
to do things a certain way because I feel like that leads to sameness."

The order that has worked: draw the land first (Part 0), fill in the cards (Part 1), look over the nine (Part 2),
with the guidelines by topic in Part 3. Part 4 is the process, Part 5 the building notes and where each guideline
came from.

## What we're making

Courses that play like real golf in places that couldn't exist. In Rhys's words: still playable; grand fantasy
features that work with the scenery; holes that feel and play somewhat like real courses; every hole unique, with
an interesting feature and a story or goal; and sometimes a decision the layout really supports, such as a hard
path and an easy one, where the easy one may be longer but has less danger.

## How to use the guidelines

- **They are a memory, not a recipe.** Each one records something that made a hole better or went stale. Read them
  for ideas and for what to watch. A course doesn't have to meet them, and one that meets them all isn't good
  because of it.
- **The numbers are typical, not limits.** "Two a nine" or "2-5%" says what has worked or what real courses
  measure. If the place or the hole's idea wants something else, do that, and say so in a line so Rhys can see it was
  meant. Nobody needs permission.
- **If every hole is following the same guideline the same way, drop it for a while.** Following a rule nine times is
  how the last samenesses started (every fairway a spindle, then every fairway split; a lean on every landing area
  and level ground everywhere else).
- **The land and the hole's idea win** over any guideline that argues with them.
- **The review tools describe, they don't judge.** A line starting `!` means "worth a look", not "fix this". Don't
  reshape a good hole to clear one.

**The short list that isn't about style.** These catch a hole that is broken, so they stay as checks: every hole can be
finished from every tee; the pin sits where a putt can stop (3% or less, tested); tees aren't on a fairway and
nothing blocks the swing or the ball right over them; auto-aim's targets are on grass; nothing floats that isn't
meant to; a hero shot can really be hit (flown in the game's physics); and the intro flyover doesn't go through
things. Everything else is open.

# Part 0: the land first

Rhys, on the Rimrock look test (Red Mesa's 1st redrawn with a real canyon beside it): "This is exactly the look I
was thinking ... the canyon cliff actually plays with the hole so it feels just so much more real all around"; on
the courses as they stood: "the golf layout feels repetitive and doesn't have enough truly thought out and unique
features that makes every hole feel special". Then, on nine holes laid into one canyon: "I love what you did by
designing the place first and laying the golf into it second. I would say do that but have some slight forward
thinking towards what features could make interesting golf shots."

Before this the cards ran story, outline, then ground, so the land was fitted to the fairway. Now the place comes
first. **Order of work:**

1. **What made this place?** One cause, in a sentence (a river cut down through a mesa in four stages; a glacier
   retreated; a volcano's flank slid). Everything on the ground follows from it.
2. **Draw the land with no golf on it.** The main line first (the river, the flow, the ice edge), with bends a hole
   could sit inside; then what it left at each stage: the gorge, the benches, the spurs, a cut-off loop, an arch,
   a point bar under a cut bank, a side canyon. **Three or more levels**, and a way between them.
3. **Mark the shots the land offers** (this is the forward thinking). Walk the map and note every place where the
   ground asks a golf question. Nudge the land to make a good one better; be wary of a landform that the cause in
   step 1 wouldn't have made. Look for:
   - a corner to cut over a drop · a leap off an edge to a lower level · a climb up a ridge or a landform's spine ·
     a gap between two rocks to hit through · an arch everyone plays through "just because" · an arch or a notch as
     a hero line · a river that splits a low fairway from a high one · the inside of a bend as a landing area and
     the outside as the hazard · a bowl that gathers · a green on a point, under an overhang or on an island in a
     dry bed · a fall that is the aim point.
4. **Then lay the nine through it**, picking the best of those shots and joining them. A hole goes where its shot
   is, not where the last one ended plus 60 m (a short walk between holes is fine; the player never sees it).
5. **Then** the cards in Part 1, the forms, the dials and the checks. They finish a hole; they don't start one.

**What to look for in a finished course**

| # | Guideline | How to look |
|---|---|---|
| P1 | The land was drawn before any hole, and one cause explains it | the land map in the plan book, with no golf on it |
| P2 | The main landform does golf work on **every** shot of a hole: the carry, the side to miss on, the next shot's angle, the green's drop | the hole card's "The land's job" line, one entry a shot |
| P3 | The ground leans, rises and dips for a reason you can point at (it drains to the river; the neck is a saddle) | the hole card; `relief.mjs` |
| P4 | **Moving the hole to another course would mean redrawing the land.** If it wouldn't, the hole isn't special yet | read each card and ask |
| P5 | The nine uses every level of the place. Rhys: "I wouldn't want the entire course just along the rim." Spread the holes over the levels, some of them down in the main landform with it standing over them | the level column of the routing table |
| P6 | Two or three holes change level by a shot worth remembering (a leap, a long climb), and those are the big heights of the nine | the elevation flow drawing |
| P7 | You can see what the hole is about from its tee | the tee render |
| P8 | Another hole, or where you are going later, is in view from three or more tees | tee renders |
| P9 | Every hero shot is flown with the game's physics before it is drawn up: the gap's height and width at the ball's distance, the ball's height there, where it stops | a shots script like `tools/redmesa/canyon/shots.mjs` |

Two checks that caught real faults on the canyon: fly the shot **over its own tee's ground** (a ledge blocked its
own drive), and from **both lanes** of a split fairway (a wall blocked every shot off one of them).

The look that goes with it is in `docs/ART-PASS.md`, "The look standard".

# Part 1: the cards

Fill these in **before any shape is drawn**. They go in the plan book (the course card after the cover, each hole
card at the top of its page) and in the course's `holes.mjs`. A blank line is a prompt to think, not a
form to complete, and a hole can leave one empty. Lost Valley round 1 met every outline and slope guideline and still
read as rinse and repeat.

## The course card

| Line | What goes on it |
|---|---|
| **Hook** | The place, and the one piece of logic its fantasy obeys ("the clouds are a penalty area and islands drift", "lava plays as water"). Nothing too fantastical: no creature or magic that needs explaining. |
| **The land** | The cause of the place in one sentence, its levels, and the map of it with no golf on it (Part 0). |
| **Skeleton** | Par order, total par, where the big drop, the big climb, the drivable par 4, the long par 3 and the set pieces sit, how it opens and how it finishes. Checked against the register (see "Skeleton"). |
| **Classics** | The four or five classic hole types this course dresses in its theme, none of them the same set as another course's. |
| **Decisions** | Which two to four holes ask a real question, and of which type. Different types keep them fresh. |
| **Landmarks** | Two to four, with the tees and landing areas each is seen from, and the one planned reveal. |
| **Rhythm** | The opener, where the hardest holes sit, the breather, the finish. |
| **New and borrowed** | The kinds of set piece no course has used, and any taken from the register's over-used list (see "Sameness"). The fairway form of every par 4 and 5, side by side, so repeats show before anything is drawn. |

## The hole card

| Line | What goes on it |
|---|---|
| **Story** | One line. "The giant: a monkey-puzzle alone in the fairway at the corner." If the hole could sit on any course, it isn't done. |
| **The land's job** | What the main landform does on each shot, one entry a shot (Part 0, P2). Then the test: could this hole sit on another course without redrawing the land? |
| **Type** | The classic it is built on, or "original". Its **fairway form** from the sheet (`docs/fairway-forms.svg`): spindle, hourglass, fan, funnel, bowl, hook, split, island, broken, stepping stones, double, scalloped. Choose the form for the hole's story before setting any numbers. |
| **Feature and its job** | The feature, and what it does for the golf: hazard, aim point, frame, obstacle, lie-setter or helper (see "Features"). |
| **Dial** | **The one thing this hole pushes well past normal** (see "Dials"): its length, its width, its green's size or shape, its height, the scale of one hazard, a carry, its bend, its bunker count. Everything else stays realistic. One hole a nine pushes its dial past anything on a real course. |
| **The shots** | The tee shot it asks for (fade, draw, straight, low runner, high carry, a lay-up to a number) and the approach (high carry, run-up along the ground, bump into a bank, full wedge, long iron), and what hazard sits where (across, diagonal, down a side, in the centre, in front of the green, behind it). |
| **The sand's idea** | What the bunkering does, in one line, from the list in "Bunkers": the question it asks and who it asks. Or "no sand", and why the land doesn't need it. |
| **Green surround** | What a near miss finds: a tight mown run-off, a collection hollow, a bank that feeds, bunkers, rough, a drop. |
| **Decision** | The type and the two routes with their numbers (what the bold line gains, what each risks), or "none: one clear line". |
| **Miss map** | Where the small miss, the medium miss and the big miss finish on each side, and which side is the safe miss at the green. |
| **Tee view** | What is in front, in the middle and beyond; whether the landing area shows; the marker if it doesn't. |
| **Ground** | **The height form, chosen from `docs/height-forms.png`** (table top, hillside bench, valley carry, stepped, crest and run, hog's back, half-pipe, perched green, dip in front, fall-away; a par 3's: drop, uphill, across a gulf, level) and what it asks of the shot; the net height change; the fairway's lean and its purpose; the green's feature. A plain "ramp" or "level" is fine when the hole's interest is elsewhere. |

# Part 2: looking over the nine

Run `node tools/review/design.mjs <course>` (and `all` to compare courses), `node tools/review/alike.mjs <course>`
(and `all`) and `tools/review/analyse.mjs <course>`.
The plan-book tools (`tools/<course>/sample.mjs`) carry the same checks for a course that isn't in the engine yet.

A list of things worth a look, not a pass mark. Rows 2 (finishing) and 3 are the broken-hole checks; the rest are
guidelines, and a course can leave any of them for a reason.

| # | Guideline | How to look |
|---|---|---|
| 1 | The skeleton feels different from the other courses (par order, set-piece slots, opener, finish) | `design.mjs all`, the register |
| 2 | **Every hole can be finished from every tee set (a check).** One that plays worse than about +1.5 for the tool's player is worth a second look | `design.mjs` gate, `quickplay.mjs` |
| 3 | **Pins at 3% or less; tees off fairways; nothing overhead under 45 m at a tee; targets on fairway; nothing floats (checks)** | the course's tests |
| 4 | Room where each tee set's drive lands: 40 m or more is comfortable, 45–65 m typical from the back tees; a tight or a huge one can be the hole's idea | `analyse.mjs` |
| 5 | Forced carries a player can make: up to about 60% of that tee set's drive, with a way round for the ones who can't | `design.mjs` carry |
| 6 | Penalty ground (void, water, lava) on both sides of a landing area is there on purpose, with another way to play | the miss map, `design.mjs` penalties |
| 7 | A few decision holes, often two to four, of different types, that turn out to be real choices when played | `design.mjs` decisions |
| 8 | Some classics (four or five has worked), dressed in the theme | the course card |
| 9 | Every hole has a story and a feature with a job | the plan book |
| 10 | Some features help the ball, not only hurt it | the hole cards |
| 11 | You can see where to hit from the tee; blind tee shots are few and have a marker | `design.mjs` view, a tee render |
| 12 | Landmarks are seen from several tees and landing areas; one view is saved for a reveal | the landmark table, tee renders |
| 13 | Lengths spread (par 4s by 120 yd or so, par 3s 40, par 5s 50); par 3s facing different ways | `spread.mjs`, `design.mjs` rhythm |
| 14 | Holes face round the compass; bends go both ways; not too many straight holes | `design.mjs` rhythm |
| 15 | Neighbouring holes feel different: par, bend, fairway structure, height change | `design.mjs`, the hole cards |
| 16 | Height forms are mixed, with a few bold ones; plain holes, tee shots off a height and drop par 3s don't pile up | `relief.mjs` |
| 17 | The ground tilts along the whole fairway, not only where drives land, and not all alike; level stretches are there because the hole wants them | `relief.mjs`, `analyse.mjs` |
| 18 | Greens fall about 2–3.5% as a norm, most with a feature and several pin areas | `analyse.mjs` |
| 19 | Greens angled both ways, mostly longer than wide (few close to round), in a mix of outlines and styles, some with sand tucked against them | `analyse.mjs`, a close-up of each |
| 20 | Fairway width changes along a par 4/5 | `analyse.mjs` |
| 21 | Fairway bunkers have a job; bunker patterns don't repeat | `analyse.mjs` |
| 21b | The sand on a hole has an idea ("Bunkers with ideas"), and the ideas vary; one hole may be remembered for its sand and one have none | the hole cards |
| 22 | A tips tee in the data on every hole, switched off (`COURSE.tipsSet`, `hole.tips`), its spot ready | `tips.mjs`, the plan-book checks |
| 23 | Grand visuals by layering; edges that wander; chasms that catch the eye; big sand now and then | a review round |
| 24 | Fairway forms are mixed; any two that measure alike get a second look | `alike.mjs` |
| 25 | Kinds of feature don't repeat much, and a repeat does a different job | the hole cards |
| 27 | Dials: holes push different things past normal; now and then one goes past real golf | `spread.mjs`, the hole cards |
| 28 | A famous-hole set piece or two, themed and enlarged, not one another course is known for | the register |
| 29 | The shots asked for vary, tee shots and approaches | the hole cards |
| 30 | Hazard positions and green surrounds vary; a couple of diagonal hazards | the hole cards |
| 26 | It brings some kinds of set piece no other course has | the register, `alike.mjs all` |

# Part 3: the guidelines by topic

## Skeleton

Measured across the seven courses built or planned: every one is par 36 with two par 3s and two par 5s; every one
opens with a par 4; five of seven have a par 3 third; the last four (The Reclaim, Rimeholm, Emberfell, the Lost
Valley) all put an S-bend par 5 fourth, a drivable par 4 fifth or sixth, a cape right seventh or eighth and a
sidehill climb to a clubhouse ninth; The Reclaim and Emberfell have the same par order hole for hole. Each hole
was designed on its own merits and the nine was filled in the same order every time.

- **Start a course from its skeleton, and check it against the register** (`docs/COURSE-REGISTER.md`,
  `node tools/review/design.mjs all`). Against the other courses, look for a different
  par order and for set pieces landing in different slots (the big drop, the big climb, the drivable par 4,
  the S-bend or double-dogleg par 5, the long par 3, the cape).
- **Vary the card.** Par 35, 36 or 37. One to three par 3s and par 5s. A par 5 or a par 3 can open. Now and then
  two par 3s or two par 5s in a row as a set piece (once on a course, written on the course card); otherwise not.
- **Vary how it opens and finishes.** Used so far: a drop off a ledge to open (four courses) and a climb to the
  clubhouse to finish (all seven). **Mostly no clubhouse now** (Rhys, 22 December 2026): in a wild place one looks out of
  place, so Emberfell, the Aerie, Red Mesa, Hollowmere, The Reclaim, The Lost Valley and Eldergrove have none; Rimeholm
  Glacier, Emerald Bay, Wrecker's Reach and Halcyon Ring keep theirs because they belong there. Another climb to a
  clubhouse would want a good reason for now. Other finishes: downhill to a green beside water, a par 3 over the signature hazard, a
  reachable par 5, a green in an amphitheatre, an island green, a green under the landmark the round has been
  walking toward.
- A course already in review rounds keeps what Rhys has approved; change its skeleton only where that is cheap
  (swap two holes' order, turn a par 4 into a par 5 where the ground allows) and ask him first.

## Decisions

The old rule was "only a few real bold-or-safe choices", with no number and no test, and only Rimeholm marked its
bold lines in the data.

- **Two to four decision holes a nine** (Rhys's number), usually of different types, spread out, with one near the end. The other holes have one clear line: the interest there is the feature, the ground and the shot.
- **Types:**
  - *Bite off what you dare* (a cape): a diagonal carry from the tee, more carry for a shorter second.
  - *Drivable par 4*: 280–320 yd from the back tees, a green that takes a running shot from one side, real trouble
    for the miss, and a lay-up that leaves a full shot.
  - *Go or lay up*: a par 5 with a cross hazard across the second shot, or a green that only opens from one side.
  - *Split fairway*: one lane shorter or with the better angle, the other wider and safer, each 25 m or more.
  - *The long way round*: the easy path is longer (a club or two, or an extra shot) and has less danger. The
    direct path crosses or skirts the hole's signature hazard. Both paths are fairway all the way.
  - *Centre-line hazard*: a bunker, rock or tree in the middle; left and right play differently.
  - *The bottle*: wide short of the pinch, narrow beyond it; lay back or thread it.
  - *High road, low road*: an upper shelf with the view and the angle, a lower one that is easier to hit.
- **The bold line should pay.** It leaves 25 yd or more less, or opens the green (the approach comes in along the
  green's long axis instead of across a bunker), or reaches a par 5 in two. Otherwise it is only a harder way to
  play the same hole.
- **The safe line costs about half a stroke, not two.** Its trouble is rough, sand and a longer or blinder
  approach; it rarely has penalty ground on both sides. A weak player can always finish by it.
- **The risk is on the bold line and you can see it.** Both routes and the hazard that makes the choice are in
  the tee view (see "The view"), and both are `targets` in the data: the bold one carries `bold: true`. The hole
  card gives each route's numbers.
- **Measured.** `design.mjs --only=decisions --seeds=24` plays both routes for a long hitter (about 295 yd from
  the back tees) and a short one (the third tee set). A choice is real when the bold
  line pays for one of them and not for the other, or pays in strokes but at a clear risk of a penalty. If it pays
  for everyone at no risk it is simply the line; if it pays for no one it is a trap. (The tool's player is a
  decent amateur's scatter with no lie costs or wind, so read differences, not totals.)
- From the shape review, still true: design the hole from the green back. The green's open side decides the
  better side of the fairway; the fairway hazard sits on that side, so the good angle costs a risk.

## Classic hole types

Red Mesa was built on a Cape, a Redan, a Biarritz, a punchbowl and an Alps, and it is the course that plays most
like a real one. Pick four or five a course, dress them in the theme (the hazard is lava, the dune is a serac),
and don't repeat another course's set. The register lists which are used.

| Type | The idea |
|---|---|
| **Cape** | A diagonal carry from the tee over the hazard; the more you carry, the shorter the second. |
| **Redan** | A par 3 whose green is angled about 45° and falls away from front right to back left behind a deep front bunker; play to the high shoulder and let it feed. Reverse it for a fade. |
| **Biarritz** | A long par 3 (or a long approach) to a deep green with a swale across its middle. |
| **Eden** | A mid-length par 3 to a green tilted hard from back to front, bunkers short left and right, trouble long. |
| **Short** | A wedge or short iron to a big green ringed with sand, with a bowl or horseshoe ridge inside. |
| **Alps** | A blind approach over a hill to a green in a hollow, with a marker on the crest. |
| **Punchbowl** | A green sunk into level ground whose banks feed a near miss in. |
| **Road** | A drive that cuts a corner, then a green set at an angle with a deep pot at its front and a hazard hard behind it. |
| **Bottle** | A fairway that narrows in steps past staggered bunkers: wide if you lay back, tight if you go on. |
| **Channel** | A second fairway out across the hazard that shortens the hole for whoever carries to it. |
| **Leven** | A short par 4: the hazard is on the side of the fairway that opens the green; from the safe side the green hides behind a mound. |
| **Double Plateau** | A green with two raised shelves and a low middle. |
| **Hog's Back** | A fairway along a ridge that sheds anything off the centre line. |
| **Sahara** | A carry over a great waste of sand, blind or nearly, to a wide fairway beyond. |
| **Long** | A three-shot hole with a cross hazard set where the second shot wants to finish. |
| **Dell** | A par 3 whose green sits hidden behind a bank, played over a marker. |

## Features: the fantasy has a golf job

The rule was "every hole has a feature of its own". It said nothing about what the feature does, and almost every
feature built so far is a hazard.

- **A feature is better with a job a real course gives its landforms**, and a signature feature often
  has two.
  - *Hazard*: it costs a stroke or a lie (the lava, the Deep, the tar pit).
  - *Aim point*: the thing you pick your line off (a hornito on the crest, the longship's prow).
  - *Frame*: a backdrop that the green or the flag reads against, or a gate the tee shot is seen through (the
    frozen falls behind the shelf, the root arch).
  - *Obstacle*: you play over, under, through or round it (the Atrium's lobby, the natural arch, the pinnacle).
  - *Lie-setter*: it decides where the ball stops and how you stand (rimstone terraces, a lava bench).
  - *Helper*: it saves or feeds a ball: a wall that backstops a long approach, a bank that feeds to the pin, a
    speed slot down an old channel, a rim that holds a near miss at green level.
- **Include some helpers.** A course where the scenery only ever takes strokes plays harder than it looks
  and stops being fun; real courses are full of friendly slopes.
- **The feature shapes the play and is seen from the tee**, and ideally from other holes. Layer the view: the
  feature in front, the hazard round it, the landmark beyond.
- **Big enough to read on a phone.** The screen is about 390 px tall at a 50° field of view, so 1° is about 8 px.
  A feature that matters from the tee should stand 40 px or more: about 22 m tall at 250 m, 13 m at 150 m.
  The longship's bow was "still small at 100 m".
- **One logic per course.** The fantasy obeys a rule the player can learn (clouds are a penalty area; ice runs;
  facades soak a ball), falls have a source, nothing floats unless floating is the course's rule, and animals
  and props stay off the lines of play.

## Landmarks and sightlines

- **Two to four landmarks a course**, each seen from three or more tees or landing areas, from different sides.
  The course card carries the table (landmark by hole: seen from the tee, from the landing area, or not).
- **One planned reveal.** Hide the course's best view until one tee: Emberfell's caldera is first seen from the
  5th tee because a rampart closes the Notch from below. Check the hiding as carefully as the showing (the 4th
  tee once looked straight through the gap).
- **Every tee view has three layers**: something near (the feature, a tree, a rock), the hole, and the distance
  (a landmark, other holes, the skyline). Check from the tee render, not the plan.
- Chasms and crevasses read from the tee: a jagged outline, a raised lip on one side, walls you can see down
  into, and more of them as scenery, layered into the distance. Ridges, shelves and cliff edges wander at three
  scales (bays and prows tens of metres long, crags inside them, a broken crest); never a straight line or a
  regular zigzag.

## The view from the fixed camera

The game's camera stands 3.2 m behind the ball at eye height and never tilts. At a 50° field of view it shows
from about 19° above level to 31° below. It is easy to forget when drawing a plan.

- **The tee shot's target is in the frame and you can see it**: the landing area, and on a decision hole both
  routes and the hazard between them. `design.mjs` checks the angle and the sight line from the back tee.
- **Blind tee shots go stale after about two a nine**, each on purpose (an Alps, a crest), each with a marker on the line.
  Blind approaches count toward the same two.
- **A drive up to a table top or a shelf is not blind when its face and its top edge are in the frame** and
  something on top marks the line (the flag, a tree, a post on the lip). The player can see where the ball has
  to get to, which is what the guideline is for. The surface itself being out of sight is the point of the hole.
  The second shot from below the face is a blind approach, and counts.
- **A tee on a lip hides what is below it.** From 3.2 m behind a ball at the edge of a ledge, the ledge itself
  hides the ground in front. Set the pad so the lip is under the ball (a pad stops at a ledge's lip in the
  engine), or bring the landing area further out, and check the tee render.
- **The view sells the height.** A big drop needs something to read it by: a waterfall, a line of lanterns down
  the fairway, a lit green far below.

## Rhythm of the nine

- **A gentle opener**: wide, no forced carry, no penalty ground within a small miss, a view that sets up the
  course. The big drop off a ledge is a fine opener, but four courses have used it.
- **The hardest holes in the middle** (the 4th to the 7th), **a breather after the hardest**, and a finish with
  a decision or the course's set piece rather than simply its longest hole.
- **Spread the lengths** (numbers widened 12 November 2026: no par 4 on any course was over 457 yd, all 15
  par 5s were 490–560 and no par 3 was under 126). From the back tees: par 4s 120 yd or more from the shortest to
  the longest, no two within 15 yd of each other; par 3s 40 yd or more apart plays-like and facing different ways;
  two par 5s 50 yd or more apart, so one is reachable and one is three real shots. Approach clubs across the nine
  should run from a wedge to a long iron. `spread.mjs` measures it; see "Dials" for the edges worth touching.
- **Turn the compass.** Holes face three or more quarters, no three in a row the same way, so a set wind plays
  differently hole to hole.
- **Balance the bends and the shots.** Left and right bends within two of each other, three straight holes at
  most, and as many holes that favour a draw as a fade (the lean, the green's angle and the hazard side decide
  which a hole favours).
- **No two in a row alike**: not the same par and bend, the same fairway structure, the same kind of height
  change (a drop off a ledge, a long fall, terraces, a climb out of a bowl, a rise to the finish), or the same
  green feature.

## Misses, graded

"A miss should cost something" and "never overly hard" were both true and neither had a number. Measure a miss from
the line the hole asks for, at the distance the shot lands. A decent amateur's drive scatters about 13 yd to one
side for every standard deviation.

| Miss | From the line, at a drive's landing | It costs | What goes there |
|---|---|---|---|
| None | within 20 yd | nothing | fairway, 45–65 m wide |
| Small | 20–35 yd | a lie, never a stroke | first cut, rough, the low side of a lean, a worse angle |
| Medium | 35–55 yd | a shot, with a recovery back to the fairway | sand, waste, native ground, trees, rubble at a wall's foot |
| Big | beyond 55 yd | a penalty or a lost hole | void, water, lava, a crevasse |

- **Penalty ground on one side is usually enough.** Where clouds, lava, a chasm or water come within a medium miss
  on one side of a landing area, the other side has room to the same distance. Both
  sides at once is a very hard shot: save it for a hole that means it, with another way to play.
- **The bold line is the exception.** On a decision hole the bold route may have penalty ground at a small miss,
  on one side. The safe route normally doesn't.
- **Round a green**: penalty ground on one side as a rule of thumb, short grass or a bank on the other, and the hole card's
  miss map says which side is the safe miss. Match the surround to the shot in: a rim or bowl that holds a near
  miss after a long or blind approach, a false front or a run-off after a short one.
- **A wall that keeps a shank in play makes a bad shot free.** Cave walls and facades soak up some balls (they drop into rubble at
  the foot) and bounce the rest. Stalagmite stands, groves and fairway-lining sand sit where medium misses land,
  the way trees work on a parkland course.
- **Forced carries**: comfortable up to about 60% of that tee set's drive (its `minDrive`, or 150 yd for the
  forward set), and kinder with a way round on fairway. A par 3's tee shot is its carry, so there only the forward tees need
  the 60%, and there is no way round to find.
- If a hole already plays hard, ground that kicks toward trouble makes it harder still; leaning it away helps (see "Fairway ground").

## The playability gate

`node tools/review/design.mjs <course>` plays every hole from the back tees at full length and from the forward
tees with a player who hits it 80% as far, a decent amateur's scatter on every shot.

- **Every hole finishes, every time.** A hole the tool cannot finish, or a run of the same lie, is a layout bug,
  not bad luck.
- **A hole that plays worse than +1.5 to par is worth a second look** for that player, from either tee set, and the nine averages under
  +1 a hole. More than +2 usually means something is wrong. Under par is fine: the forward tees should be gentle. (The tool skips lie costs, stances, branches and wind, so the
  real game plays a little harder.)
- **Penalties**: under one for every three holes across the nine.
- Then the game itself: `tools/review/playthrough.mjs` on the holes that changed.

## Sameness: where repeats start to show

Rhys, after the rules review: "I was getting pretty frustrated that all the fairways seemed to be the same rough
shape with no interesting things about it or features to mix things up." And the limit he set: **there can be
some repeat, but not a lot.**

He was right, and it was measurable. `node tools/review/alike.mjs all` walks every par 4 and 5 fairway and
compares each with every other. On 11 November 2026, of 49 fairways across seven courses, 17 were one shape (a
spindle: narrow at the tee end, widest where drives land, narrow again), and no course had a fan, a funnel, a
bowl or a hook anywhere. The Reclaim had five spindles of seven and six pairs the check couldn't tell apart;
Emberfell three spindles and three hourglasses; Hollowmere four spindles. The cause was in the data: almost every
fairway began from the same numbers (`[60, 14, 14], [100, 22, 22], [150, 28, 28], [200, 32, 30]` ...) with the
hazards arranged round it. The Lost Valley's round 2 cured that by splitting or breaking every hole, which is
its own repeat: four splits and three broken fairways.

The earlier checks looked at one hole at a time. These look across the nine and across the courses.

**On one course**

| What | Where it starts to feel repeated |
|---|---|
| **Fairway form** | About two of a form, and not on neighbouring holes. A couple of plain strips (spindle, ribbon, uneven). Look twice at any pair the check measures as alike (under 0.25), mirror images included. |
| **Kind of feature** (a lone tree, a water crossing, a rock in the fairway, a cliff edge, an arch, a bridge, a fall) | About twice, and better if the second does a different job (see "Features"). |
| **Decision type** | About once. |
| **Green** | Up to about three of a style or a contour feature (tier, bowl, spine); an outline (kidney, peanut, L, clover ...) about once. |
| **Bunker pattern** | About once. "One each side of the landing area and two at the green" is a pattern. |
| **The main threat** | The same hazard on the same side on about three holes, spread out. |
| **Kind of height change, par and bend** | Different on neighbouring holes where the land allows (see "Rhythm"). |

**Against the other courses** (`docs/COURSE-REGISTER.md` keeps the counts)

- Aim to bring **a few kinds of set piece no course has used**, and go easy on the
  kinds already on three or more courses (today: a waterfall backdrop, a tee shot off a ledge, a punchbowl, a
  bridge, a chasm beside the fairway, a climb to the clubhouse, something to play through or under).
- Notice when its fairways or its classics start to match an earlier course's (`alike.mjs all`).

A repeat is fine, and sometimes right: a course's logic wants echoes (lava on most of
Emberfell's holes, the Deep seen from four of Hollowmere's). What this is watching for is the default: reaching for
the same shape or the same trick because it was the last one used.

## Dials: one pushed on every hole

The owner, 12 November 2026: "I am worried while we're generating holes that they're gonna end up being too
repetitive", and he wants "unique, fun to play holes with somewhat realistic features and somewhat bold or
exaggerated features". The forms above vary a hole's outline and its ground. Measured on 63 holes, the plain
numbers did not vary: 80% of greens were 475–650 m² (on two courses every green within about 10% of one size);
all 15 par 5s were 490–560 yd; no par 4 was over 457 yd; no par 3 under 126; 80% of fairways averaged 38–60 m
wide; nearly every green had one or two bunkers. Real courses run from 300 m² greens to 1,000, from 100 yd par 3s
to 620 yd par 5s, from 25 m chutes to 90 m fields. Our holes sat in the middle of every dial, because each hole's
numbers began as the last hole's.

- **A hole gets memorable by pushing one dial well past normal and keeping the rest realistic.** That is where "somewhat
  realistic, somewhat exaggerated" comes from: one thing about the hole is remarkable and the player can say
  what. Write it on the hole card. Different dials on different holes keep the nine varied.

| Dial | Normal | The edge of real golf | Past real golf |
|---|---|---|---|
| Par 3 length | 140–190 yd | 100–130, or 200–250 | under 100, over 270 |
| Par 4 length | 360–440 yd | 280–330 (drivable), or 465–500 | over 500 |
| Par 5 length | 510–560 yd | 470–505 (reachable), or 580–630 | over 640 |
| Fairway width | 45–65 m | 30–36 (tight), or 70–90 | over 95 |
| Green size | 450–650 m² | 300–400, or 800–1,100 | under 280, over 1,200 |
| Green shape and contour | one feature, 2–3.5% | a horseshoe, a 1.5 m tier, a 60 m depth | a bunker inside it, two holes sharing it |
| Height | 8–15 m, a moderate form | the bold height forms | a 60 m drop, a 10 m face |
| One hazard's scale | a 25–40 m bunker | a 150 m waste, a cross bunker the fairway's full width | 4,000 m² and more |
| Bunker count | one to three | none, or six and more | a field of twenty pots |
| Bend | 20–45° | dead straight, or 70–90° | a hairpin |
| A carry | under half the drive | 55–60% of it | (see "Forced carries") |

- **Every dial varies across the nine** (the owner, 12 November 2026: "we don't need to go to the extreme on tiny
  green and huge green, just variance and touching the extremes sometimes"). `node tools/review/spread.mjs
  <course>` flags a dial whose holes cluster, never a missing extreme:
  - greens: the biggest half as big again as the smallest or more, and not most of them within 10% of the middle one;
  - par 3s 40 yd or more from shortest to longest, par 4s 120 yd or more, par 5s 50 yd or more;
  - fairway mean widths 25 m or more from the tightest to the widest;
  - bunkers a hole: four or more between the fewest and the most, not most greens with the same number;
  - bends: 45° or more between the straightest hole and the sharpest.
- **The nine usually touches the edge of real golf on a few dials**, different ones (the check lists which). Not
  on every dial, and not the same three as the last course: the register records them.
- **About one hole a nine goes past real golf** (the owner's pick: "mostly real, one past it"). It is the
  hole people describe to a friend. It still has to be finishable.
- **The exceptions the dials need.** A tight hole (30–36 m where back-tee drives land) works well if
  both sides are soft for 20 m (first cut, rough, a bank, never a penalty) and every forward tee set still lands
  on 40 m. A tiny green wants a short approach and an open front; a huge one wants contour that splits it into
  parts. A very long hole is wide; a very short one is defended at the green.
- **Try not to start a hole's numbers from another hole's.** That is how the clusters happened, for fairways, for
  greens and for bunkers alike.

## Famous-hole set pieces

The classics list above is hole types. Real golf also has set pieces people know by sight, and no course here has
used most of them. **Two a course, dressed in the theme and made bigger than the original** (this is the natural
home for the hole that goes past real golf), none that another course has used: the register lists them.

| Set piece | What it is | Bolder here |
|---|---|---|
| **Island green** | A green with the hazard all round. | A short par 3 only; the island the theme's own (a floe, a slab over glass, a pillar). |
| **Postage stamp** | A very short par 3 to a tiny green ringed with trouble. | 100–120 yd, 250–300 m². |
| **Bunker in the green** | A pot inside the putting surface, so the pin has a front and a back. | A horseshoe green wrapped round a feature of the theme. |
| **Shared green** | One enormous green serving two holes. | 1,500 m² and more, two flags; seen from both holes. |
| **Shared fairway** | Two holes playing along one wide fairway in opposite directions. | 100 m wide; the other hole's bunkers are yours too. |
| **Church pews** | One long bunker crossed by rows of grass ridges. | 100 m long; the ridges are the theme's (ribs, girders, sastrugi). |
| **Hell bunker** | One vast, deep cross bunker where the second shot of a long hole wants to finish. | The fairway's full width, 3 m deep. |
| **The burn** | A narrow creek that wanders across the fairway and in front of the green. | It crosses the line three times. |
| **The wall** | A wall across the hole or tight behind the green; the ball plays off it. | A solid feature of the theme the ball banks off on purpose. |
| **The chute** | A tee shot down a narrow gap that opens to a wide fairway. | Through something: an arch, a colonnade, a cleft. |
| **The lone tree** | A single great tree in the middle of the fairway or guarding the green. | Used twice already (the giant, the fig): only as something else. |
| **Lion's mouth** | A bunker eating into the front of a green, which wraps round it. | The mouth is a real pit. |
| **Skyline green** | A green on a horizon with nothing behind it. | The edge of the world behind: void, glass, the lip of a fall. |
| **Sleepers** | Hazard and green faces shored with vertical timber. | Faces in the theme's material that kick a ball back. |

## The shots each hole asks for

Two holes with different shapes can still ask for the same two shots. Each hole card names the tee shot and the
approach it wants. The owner, 12 November 2026: "I don't think we need to have every nine have every shot, I
think we should have them call for some variability though."

- **Tee shots:** a fade, a draw, dead straight, a low runner (under something, or to use a slope), a high carry,
  a lay-up to a number, driver as hard as you like.
- **Approaches:** a high carry that stops, a run-up along the ground, a bump into a bank or off a kick plate, a
  full wedge, a long iron or wood, a shot from a hanging lie, a blind one over a marker.
- **Across a nine:** three or more kinds of tee shot and three or more kinds of approach; not leaning on one
  kind; neighbouring holes asking for something different; a hole that favours a fade
  and one that favours a draw, so neither shape owns the course. Not every kind on every nine.
- The shape a hole asks for comes from its ground and hazards (the lean, the bend, where the trouble is), not
  from a label on the card. If the card says "draw" and a straight ball does as well, the hole doesn't ask.

## Where the hazard sits, and what surrounds the green

- **Hazard positions:** across the line (a carry), diagonal to it (a carry the player chooses the length of),
  down one side, in the centre of the fairway, in front of the green, behind it, all round. **Mix the positions, and
  look for a couple of diagonals:** a diagonal hazard is what makes a player pick a line,
  and a course whose hazards all run down the sides only punishes a wide shot.
- **Green surrounds:** a tight mown run-off, a collection hollow, a bank that feeds the ball in, bunkers, rough,
  a drop, water or the theme's penalty. **About three of a kind in a nine is plenty**, so the recovery shots differ
  too: a putt from off the green, a bump up a bank, a splash from sand, a flop over a hollow.

## Fairway forms

`docs/fairway-forms.svg` (and `.png`) shows the twelve forms, each built from the plan tools' own pieces and named by the
check, so the picture, the builder and the measurement agree. `tools/review/forms.mjs` holds the data for each:
copy a piece list into a hole's `fw` and adjust.

| Form | What it is | What it asks |
|---|---|---|
| **Spindle** | Narrow, widest where drives land, narrow again. The stock shape. | Nothing much. One or two a nine is plenty. |
| **Hourglass (Bottle)** | Wide short of a pinch, tight beyond it. | Lay back to the wide part, or thread it. |
| **Fan** | Opens toward the green. | The longer the drive, the more room: it rewards the bold. |
| **Funnel** | Generous off the tee, closing all the way in. | The long drive is the hard one: it rewards restraint. |
| **Bowl** | One basin nearly as wide as it is long. | The ground does the work: where the ball feeds to decides the next shot. |
| **Hook** | Wraps round a hazard; the line to the green crosses it. | How much to cut off. |
| **Split** | Two lanes round a feature. | One shorter or with the angle, one wider. |
| **Island (doughnut)** | One fairway with a hole in it: a tree, a rock, a pot. | Left or right of it. |
| **Broken** | Cut in two by a cross hazard. | Lay up or carry. |
| **Stepping stones** | Islands of fairway through the hazard. | How many to skip. |
| **Double (Channel)** | A second fairway out across the hazard. | The carry to it shortens the hole. |
| **Scalloped** | Hazards bite in from alternate sides. | The line weaves; pick a side for each shot. |

- **The sheet shows each form in its plainest state, on a straight line. That is the starting point, not the
  hole.** A form is measured along the playing line, so it bends with the hole: any of them can be a dogleg,
  an S-bend or a cape, and the bend is chosen separately (see "Hole shape and outline"). Then give it character
  (Rhys, 11 November 2026): uneven edges, one side fuller than the other, the wide part off-centre, the
  ground's own lines showing in the outline. Two holes of one form should not look like the same drawing.
- **The exotic forms sparingly** (Rhys, 11 November 2026). A **bowl** about once a course, and not
  the round basin on the sheet: an irregular shape that follows its hollow. **Stepping stones** about once a course, as a few large stones (two to four, each a proper landing area of 40 m or more) so it still reads as a
  golf hole; many small ones are a mini game. Island, double and scalloped are the next most unusual: once or
  twice. The everyday variety comes from hourglass, fan, funnel, hook, split and broken, bent and shaped.
- **Choose the form from the hole's story, before any numbers.** Avoid starting a fairway by copying the last
  hole's knots. A spindle is fine when the hole's interest is elsewhere.
- **The plan tools draw all of them** (`tools/<course>/shapes.mjs` `makeFairway`). A piece is a ribbon
  (`{ e: [[s, L, R] ...] }`: its two edges at knots along the line), a free shape (`{ lobes: [[s, off, along,
  across, rot] ...] }`: a smooth union of ellipses placed by distance along the line and offset from it), or a
  cut-out (`{ bite: [...] }`: the same shapes removed from the rest). Bowls, hooks, stepping stones and the far
  half of a double fairway are lobes; an island in the middle and a scalloped edge are bites.
- **A form needs the ground to match.** A bowl is a real hollow; a hook's inside edge falls toward its hazard; a
  funnel's sides rise. A shape painted on flat ground is still a strip to play.
- **Every tee set still lands on enough fairway** (40 m, or two lanes of 25 m): a fan's narrow end and a
  funnel's are measured where each tee set's drive finishes, so move the tees to suit the form.
- Beyond the twelve, invent. The check names anything it doesn't know "uneven" and still compares it.

## Hole shape and outline

- Vary the shapes: doglegs both ways, a cape, an S-bend, a drivable par 4, a par 3 over water, a blind
  uphill par 3. Straight holes only now and then.
- **Check a dogleg's direction from the geometry, not the label.** The sign of the cross product of the
  two legs (with x east and z south, positive is a right turn). The Cenote was once labelled one way and
  built the other.
- A drivable par 4: 280–320 yd on the card from the back tees (the three built are 300 and 320), from a raised
  tee where the ground allows, a safe way round, and a bold line that really works (simulate a tour drive
  through it in a test). See "Decisions".
- **Vary the outlines of greens and fairways (agreed with the owner, Rimeholm round 2).** No plain circles,
  ovals or constant-width strips: they read as placeholders. Give each green its own shape and size (a
  kidney, a peanut, a crescent, an L, a long thin diagonal, a clover, a T; from about 350 to 900 m² across a nine, the biggest half as big again as the smallest or more: see "Dials"), with an
  uneven edge and the pin well inside a lobe, never in a waist. Let each fairway's two edges vary on their
  own along the hole: swell where drives land, pinch between landing areas, scallop along the edges, and
  let bunkers, crevasses and rocks bite in. Splitting a fairway now and then is good. Keep the 45–65 m
  width where drives land and pins at 3% or less. `tools/lostvalley/shapes.mjs` (from the first Rimeholm's) (`makeGreen`
  from lobes, `makeFairway` from edges along the line) is one way to build them; in the engine a green takes
  `lobes` (the same format) and a painted fairway a half-width per point.
- **Flowing lines, not squiggles.** Vary a fairway's width at the scale of the hole: swell where drives land,
  pinch between landing areas or where a hazard bites in, over stretches of 40–80 m, the edge following the
  ground. Small jags only on natural edges (rock, a crevasse, rubble). Along a par 4 or 5 the width under the
  line should change by at least 30%. The rough line varies too, coming in where the hole wants to be hard and
  backing off where it doesn't; no constant collar of rough round the fairway.

## Fairway structure and big sand

Rhys's note on round 1 of the Lost Valley: the holes were starting to feel rinse and repeat (the same tapered
strip, doglegs one way then the other, a bunker on each side).

- **Vary the fairway's structure, not just its outline.** A split fairway round a tree or a rock (two lanes,
  each 25 m or more where drives land, one shorter or with the better angle, the other wider and safer); a
  fairway broken in two by a cross hazard (a creek, a back channel, a band of sand); stepping stones of fairway
  between pools with a dry way round; an hourglass pinched by hazards from both sides; a fairway climbing a step.
  A nine reads as varied with a couple of plain single fairways and no structure leaned on too often
  (see "Sameness" and "Fairway forms": splitting or breaking every hole is a repeat too). Doglegs alternating
  left and right is not variety on its own. A splitter has to stop a ball: branches low, or solid
  rock.
- **Big sand now and then.** It can be really fun to build a huge bunker: a waste or bunker running the length
  of a fairway (150 m or more down one side), a cross bunker right across the fairway short of a green, or a
  green set inside a ring of sand with one way in. Once or twice a course each, so they stay memorable. Equally,
  a hole with no sand at all is fine where another hazard does the job (the tar pit).
- **Put a cross hazard where it asks a question.** Short of where the safe drive finishes, or across the second
  shot, so long hitters choose between laying back and carrying; never right where every tee set's drive lands.
  A creek coming in on a diagonal is the classic: nearest on the bold side.

## Fairway ground: lean and contour

**What real courses do (measured 21 December 2026 from lidar: 124 par 4s and 5s on nine courses, against our 87).** Not
a target sheet: a picture of what real ground is like, to draw from.

| | Seven rolling courses* | Pinehurst No. 2 | Bethpage Black | Ours |
|---|---|---|---|---|
| Fairway dead level side to side (under 1%) | 8–15% | 31% | 44% | 18–70%, 43% overall |
| Typical (median) side slope | 3.5–5% | 1.8% | 1.2% | 0.3–4.1% |
| 80 m stretches both flat and smooth | 0–10% | 36% | 57% | 0–31% |

*Augusta National, Pebble Beach, Chambers Bay, Pacific Dunes, Sand Hills, Torrey Pines South, Mount Woodson.

- **Our ground tilted where drives land and went level in between.** Away from the landing areas 48% of our fairway was
  dead level, against 17% on real courses. The likely reason is this section's old rule, a 2–5% lean *on landing
  areas*: we did exactly what it said and nothing more. So think about the whole fairway, tee end to green.
- **There is no one right answer.** Pebble Beach and Torrey Pines are smooth and tilted; Sand Hills rolls everywhere;
  Bethpage is nearly level and great. A course can pick its own character, and it helps if our courses don't all
  pick the same one.
- **What the land did decides it.** Ground drains to the river, falls off the ridge, sags where the cave roof sank.
  A tilt with a reason varies by itself; the same 3% painted on every hole would be a new sameness.
- **Which way it leans changes how hard the hole is.** The high side usually gives the better angle in; a lean against
  the bend (a reverse camber) asks for a shaped shot; a lean toward trouble is a real hazard, so it suits a hole
  that is otherwise easy.
- Full results: `claude/real-course-comparison-2026-12-21.md` in the project.

- **Leans that all match read as one hole.** Measured 12 November 2026: 37 of 49 landing areas leaned under 4%,
  and on two courses nearly every one sat between 2.4% and 3.0%. Mix level, gentle and strong. `relief.mjs` points out a course whose leans all sit within three
  points of each other.
- **A hillside bench now and then** (the owner, 12 November 2026: "hitting out to a fairway that is
  significantly sloped sideways and up"): a fairway cut along a slope, leaning **8–12%** across the landing area
  and climbing along the line, the ball above or below your feet for the second. What makes one fair: 55 m or more of fairway, since the ball will finish well below where it
  lands; the low side a wide first cut, a catch bunker or a bank, never a penalty; the high side the better
  angle in; and only 4–6% where the fairway also runs downhill (it adds roll). A plain strong lean of 6–8%
  that isn't a bench still has its place.
- **Lean the ground, not just the line.** A lean runs 60–120 m along the hole and right across the fairway
  into the rough, blending out beyond; it moves the ball, it doesn't bounce it. (Since 11 November 2026 the
  physics bounces the ball off the ground's own slope, so a lean is felt from the first bounce: a tour drive
  finishes about 1.6 yd down a 3% lean and 3.4 yd down a 6% one, a 7 iron 0.8 and 1.7 yd. Steep banks beside a
  green now kick a ball that lands on them, so check an approach that is meant to run on from both sides.) The flatter "landing
  plateau" idea still holds for where most drives stop: a lean of 2–3% there, more just short of or past it.
- **Shape the fairway's ground, not just its outline.** Landing areas a little flatter where drives come to
  rest, rolls between. A contour that matters can make a hole: a spine down the fairway (a hog's back)
  that kicks a missed line away, a cant against the shot you want to play (reverse camber), a speed slot, a
  crest, a swale, or a slope that feeds the brave line toward the green's open side. Keep contours broad
  (15–40 m from crest to crest; their own slopes under about 4% where drives land, on top of the fairway's lean)
  so they move the ball rather than bounce it at random.

## Greens

### Greens and their sand, against real courses (22 December 2026)

Rhys asked whether the greens and the sand round them had "got kind of boring" on the latest courses. Measured: 286
greens on 18 real courses (map outlines; heights from laser scans on seven) against the 99 on our 11 land-first ones.

| | Real | Ours |
|---|---|---|
| No bunker within 12 m of the green | 12% | 34% |
| Three or more within 12 m | 51% | 3% |
| Green to its nearest sand (middle value) | 1.9 m | 4.0 m |
| Length to width | 1.6 | 1.27 |
| Close to round (1.2 or less) | 15% | 43% |
| Overall tilt | 3.1% | 2.4% |
| Shape beyond the tilt | 6 cm | 8 cm |

So ours weren't too flat. They were too round, too square to the shot, too alike and too far from sand. **Design each
green and its sand together in round 1, not as a placeholder oval, and show a close-up of each.** As everywhere here,
these are guidelines: nine greens that all follow them the same way would be the next sameness.

1. **Longer than wide, mostly.** Real ones are commonly about 1.6 to 1, and the middle half run 500-750 m².
2. **Turn it to the shot**, both ways over a nine. The middle half of real greens are turned 8-36° from the approach.
3. **One main idea a green**: a step, a ridge, a bowl, a crown or a dip, different each time.
4. **More tilt, with calm spots.** Real greens tilt about 3% overall. Keep the flag areas at 3% or less.
5. **Flags that ask different shots**, so one green can be two or three holes.
6. **Always a better place to miss**, unless having none is the hole's idea.
7. **Size to the shot**: small for a wedge, bigger for a long iron.
8. **Let the place shape it.** A green on a ship's deck fills the bow to a point; one in a walled harbour is an L.
9. **Once or twice a nine, go further than real golf.**

Ideas worth taking from TGL's holes (never a layout): show the choice from the tee; a trench through the middle of a
green; diagonals; banks that feed the ball.

**Fly misses at any bank meant to help.** On Wrecker's Reach a bowl looked right and did nothing: its banks were rough
and too low, so balls stopped where they landed. Short grass to the top and a taller bank fixed it.

The illustrated version, with the scripts: "Greens and bunkers, a guide" (Rhys's private page),
https://claude.ai/artifact/8s1GL7QzeNQBV69MjnHo3h. The bunker half is in "Greenside sand" below.

### Angle, contour and flags

- **Angle the greens, and balance them across the nine.** Most greens deeper than wide (see above; bogey players
  need about 20% more depth than width at the least). Across nine: two or three
  angled left, two or three right, one or two straight on, one near 45° for a short approach, and one shallow,
  wide green on the longest par 3 or 4. Long approaches stay near the line; short ones can turn more (about
  1–3° per club). An angled green is what makes one side of the fairway better than the other.
- **Greens: moderate, like a modern course.** Overall fall about 2–3.5% (the seven real courses we measured
  average 3.1%; new modern greens about 2%). Most greens (six or seven of nine) also get one internal feature: a tier
  0.3–0.6 m high with a slope of about 1 in 6 to 1 in 7 between, a spine or ridge that splits it, a swale
  across it, a bowl that gathers to one pin, a back shelf, a crown that sheds the edges. A couple can be
  flatter (just the fall), and one bold green a nine is fine (a bigger tier, a Redan's fall, a Biarritz
  swale). Mix the features across the nine; no two neighbouring greens the same.
- **Pin areas stay puttable.** Three or four pin areas a green (two on a narrow one), each a disc about 6 m across, 3 m or more inside
  the edge, at 3% or less (pins tested); steeper ground goes between them and round the edges (ridges up to about 0.6 m at 10–15% where
  pins never go). Pins 1–1.5 m or more off a tier's top or foot. A green needs only 14–21 cup spots, so
  it can afford the contour.
- **The game already reads it.** The slope under the ball changes every shot (ball above the feet pulls
  left, uphill launches higher), and putting odds read break, tiers and downhill speed, so these play.
- **What the engine did before.** Every features.js green got three random humps and hollows (0.2–0.4 m)
  flattened only round its pins, so the playable greens were bumpy rather than designed (typical slopes
  2–6%, little puttable ground beyond the pins) and their real features hardly read. Greens now take a
  designed `shape` and no random rolls. Even so, contour barely shows in a render from short of the green:
  making it readable (shading on the putting surface) is an art job.
- **Measured, not eyeballed.** The book tools (`tools/lostvalley/sample.mjs`) and `tools/review/analyse.mjs`
  report each landing area's cross slope and each green's fall, relief beyond its plane and pin areas.
- **A punchbowl is sunk into level ground, not rimmed.** The ground stays level up to the bowl, then banks
  fall about 1.2–1.5 m to the green and feed a near miss in. Nothing stands above the land round it: the
  engine's punchbowl once built a 1.6 m ring outside the green, which read as a donut (Rhys spotted it on
  Drift). A rim belongs only to a feature that has one (the Geode's cracked shell).
- **Green surrounds decide how hard a hole plays.** A rim or bowl (the geode) keeps near misses at green
  level; a false front sends short shots back; a punchbowl gathers. Pick one per green, matched to how
  hard the shot in already is.

Sources: golfcourseindustry.com "Modern green contours" (pin areas 3% at Stimp 10, greens about 2% now,
perimeter ridges to 2 ft at 10–15%); golfnewsstoriesonline.com "How much cup space does a green have?"
(14–21 cup spots, a 1 ft tier at 5–7 to 1 across 50–70 ft, pins 3–5 ft off a tier) and "Using fairway
slopes for strategy" (cross slopes to about 7% on level zones, 4–5% when also downhill).

## Bunkers

### Bunkers with ideas (new 21 December 2026)

Rhys, on the canyon holes: they need "a lot more interesting use of bunkers". What was here before said how big a bunker
is and where it touches; nothing said it should be interesting. **A hole's sand works best as one idea, chosen from the
question the land already asks, before any bunker is placed.** Ideas to choose from:

| Idea | What it does |
|---|---|
| **The diagonal string** | Three to six bunkers in a slanting line across the drive: each one carried shortens the hole a little more. Every player picks the one they dare. |
| **The centre bunker** | One in the middle of the best landing area. Left and right of it are different holes. |
| **The deceiver** | A bunker 30-50 yd short of the green that looks as if it's at the green's edge. Hides open ground behind it. |
| **The cape of sand** | One big bunker eating into the inside of a bend, with grass fingers, so the short way is over it. |
| **The staircase** | Bunkers stepping up a climb or down a drop, one a level, so the height can be read. |
| **The saver** | A long bunker between the short grass and the drop. It catches the ball that would have been lost: a helper. |
| **The field** | Seven or more small pits scattered over one stretch, with ways through. |
| **The great waste** | Sand as ground: a dry wash or a bar the fairway crosses or runs beside, 100 m or more long. |
| **The mouth** | A bunker eating into the front of a green, which wraps round it. |
| **The step-down** | A bunker cut into the bank below a raised green or a bench's lip, its face the bank itself. |
| **The island in the sand** | A tongue or an island of grass inside one large bunker; a lucky lie and a good look. |
| **The one bunker** | A single deep one that owns the green. Everything is about which side of it you are on. |

- **Sand comes from the land.** Wind lays it in the lee of a rise, a river leaves it on the inside of a bend, a wash
  carries it down a gully. Put bunkers where the place would have sand, and shape them the way it would lie.
- **Draw them as places, not ovals.** A main bunker is three to seven lobes with bays, capes and a finger or two of
  grass; the face toward the player stands up and shows sand; the back runs out low. Two or three to a group, of
  clearly different sizes, never a pair of twins.
- **Each group says who it's for**: the long hitter, the short hitter, the player who bailed out, the player who was
  greedy. Across a nine it's good if all four get asked.
- **Spread the ideas round.** Often one hole is remembered for its sand; one has none, because its land does the
  work.

### Greenside sand (22 December 2026)

From the same measurements, and applied first to Wrecker's Reach:

1. **Put it where you want to hit.** Close to the sand should earn the better next shot (the Principal's Nose).
2. **Tuck it against the green**: a stride or two of grass between, and now and then let it bite the edge.
3. **Give the green a hard side** and leave the other friendly, so the side of the fairway you drive to matters.
4. **Let the ground feed it.** Turf tipping in all round makes a small pot catch like a big one.
5. **Deep enough to matter.** The floor is commonly about 1.4 m below the green; one or two a course can be near
   3 m. Always leave a way out.
6. **Change the number.** Over nine, something like one green with none, two with one, two with two and four with
   three or more, never the same pattern twice in a row.
7. **Mix big and small.** The middle greenside bunker is about 22 m² on a links and 97 m² elsewhere.
8. **Let the place shape it.** Wind tears ragged blowouts, weather wears pots round, people build straight edges.
   Straight-sided sand belongs where somebody built it.
9. **Once or twice a nine, go further than real golf.**

Test it with a spread of ordinary shots, not only a straight one: a pot in the wrong spot can end the shot the hole is
about (it did on Wrecker's Reach's 6th and 7th).

### Size, place and shape

- **Fairway bunkers on the larger side (agreed with the owner, Rimeholm round 3).** Out where drives land,
  a bunker 25–40 m across, or a long one that follows a fairway's edge for 100 m or more, reads as a real
  hazard; a 10 m dot reads as a placeholder. Let them bite into the fairway's edge without taking the landing
  area under 45 m. Greenside bunkers can stay small, and sit close (see "Greenside sand").
- **Not the same bunkering on every hole** (measured 12 November 2026: one or two by nearly every green and about
  one in each fairway; Emberfell had exactly two greenside on eight of nine holes). Across a nine the count runs
  from none to several: a hole with no sand at all, a hole with one bunker that is the whole question, now and
  then a field of six or more or one giant. If most greens have the same number beside them, change some.
- **Bunkers each have a job.** Every fairway bunker is a carry bunker (short of the landing area, on the side
  with the better angle in), a target bunker (beyond it, so long hitters play up to or past it), an approach
  bunker (40–90 m short of the green on par 5s and long par 4s) or a catch bunker (between short grass and real
  trouble). Each one touches or bites into the fairway; a bunker out in the rough does nothing. Repeating a bunker pattern is the
  quickest way to make two holes feel the same. Greenside bunkers are the linchpin: their side decides the rest. Don't
  put a carry bunker close to the tee (it punishes the weakest players twice).
- **Pot bunkers are sunk, not rimmed.** A pot is a small (3–5 m), deep hole cut into the ground: a steep,
  revetted sod face toward the green, a flat sand floor, the back easing in from grade so you can walk in.
  No raised lip round it; only flashed bunkers build a lip up their face.

## Elevation and height forms

The owner, 12 November 2026: "the up/down elevation stuff gets a little repetitive ... slightly up, slightly
down, bigger drop if it's a par 3 and that's it for the most part", and he wants what real courses do: "hitting
up to a table top fairway where you might be able to clear it if you are a big hitter, or hitting out to a
fairway that is significantly sloped sideways and up." Measured across 72 holes on eight courses: 26 of 56 par 4s
and 5s were a plain ramp or level; 12 of 16 par 3s were drops; one table top, two hillside benches, no valley
carry, no hog's back, no half-pipe. The old rule counted only the net height from tee to green, so a steady ramp
passed, and the rules against slab edges and steep climbs quietly ruled out anything with a face.

- **Name a height form on each card, chosen from `docs/height-forms.png` before the ground is
  shaped**, the same way it names a fairway form. The form says where the height changes and what that asks of
  the shot. The net figure (several holes of 8–15 m, two or three of 25–35 m) still holds, but it is no longer
  the rule.

| Form | What it is | What it asks |
|---|---|---|
| **Table top** (bold) | A drive up onto a plateau: a face of 5–8 m inside 25 m, level ground on top. | Short of the face: a blind uphill second from below. On top: a flat lie and the view. A big hitter can carry right over the back, to a lower fairway or the green. |
| **Hillside bench** (bold) | A fairway cut along a slope, 8–12% across and climbing. | Everything feeds low; the high side has the angle; the stance is never level. |
| **Valley carry** (bold) | Tee and landing area both high, a dip of 6 m or more between. | The drive that doesn't carry rolls back to the bottom and plays up. |
| **Stepped** (bold) | Two or three levels with banks of 3 m or more between. | The upper level sees the green; the lower is easier to hit and leaves it blind (a high road and a low road). |
| **Big drop, big climb** (bold) | 25 m or more from tee to green. | Club and distance judgement. Two or three a course. |
| **Crest and run** | A crest on the way to the landing area with a slope beyond. | Carry the crest and gain 30–40 yd; land short and stop on the upslope. |
| **Hog's back** | A fairway crowned across the line. | Only the spine holds; a loose drive sheds to the side it leans to. |
| **Half-pipe** | A valley fairway banked on both sides. | The banks feed a loose drive back. A helper: suits an opener or a breather. |
| **Perched green** | A green 4 m or more up in the last 45 m, a steep front. | The shot must carry all the way; short rolls back 20 yd. |
| **Dip in front** | A swale of 2.5 m or more just short of the green. | Carry it, or run the ball down and up through it. |
| **Fall-away** | The ground runs away from the player into the green. | Land short and let it release. |
| **Saddle, reverse camber, kick plate** | A notch between two knolls; a dogleg leaning out of its bend; a bank that feeds a green. | Not measured by the check; write them on the card. |
| **Par 3s** | Drop, uphill to a shelf, level across a gulf, along a sidehill. | See the mix below. |
| **Ramp, level** (plain) | A steady rise or fall, or neither. | Nothing. Fine when the interest is elsewhere. |

- **A typical mix** (`node tools/review/relief.mjs <course>` names each hole's form and points these out):
  - **Two or three bold holes a nine** (the owner's number), each on purpose, each with a way to play it that a
    short hitter can manage. The other holes stay moderate, but not plain.
  - **A form used twice is plenty, and not on neighbouring holes.**
  - **Up to about three plain holes** among the par 4s and 5s.
  - **Tee shots off a height go stale after about two** (12 m or more down to the landing area). It was the stock opener.
  - **About one drop par 3 a course** (the owner's number; 12 of 16 were drops). The others play uphill to a shelf,
    level across something, or along a slope.
- **A table top needs:** a face steep enough to stop a ball (20% or more: since 11 November 2026 an upslope
  kills the run in the physics), mown or rough, never a wall the ball bounces back off; a landing area short of
  the face for the player who can't reach the top (the forced carry is met by that lower landing area, at
  the cost of a longer, blind second); 60 m or more of level top, 45 m or more wide; a marker on the lip; and,
  where the hole wants a decision, somewhere for the longest drive to go beyond it. A table top is a designed
  plateau: the warning about accidental plateaus doesn't apply, but its edges are banks, not slab sides.
- **The 15% guide on climbs is for the way the hole walks up** (a ramp the ball rolls on). A face, a bank
  between steps, the front of a perched green and the side of a valley are features, and can be 20–40%.
- **Pair the height form with the fairway form**, and don't pair them the same way twice: a fan on a table top,
  a hook round the foot of a bench, a broken fairway across a valley.
- **Mix the kinds of height change across the nine.** Neighbouring holes read better with different kinds.
- **Let the height tell the player where to go.** A green set level with a pool behind it reads as safe
  ground in the right place; a fairway that climbs to it makes the approach a little longer without
  punishing a miss. A tee high over the landing area shows the whole hole; a blind crest hides it, so
  put a marker on the line.
- **Terraces are where the ball stops.** Rimstone banks (`step` landforms of a couple of metres with a
  short `run`) set the next lie: a ball on the upper terrace has a flat stance, one short of it a
  downslope.
- Climbs: keep the average grade under about 15% (a smoothstep ramp peaks at 1.5× its average).

## Tees

- Forward tees go on their own pads beside the fairway, at least 12 m clear of it, never on it.
- A floor-to-roof feature in front of the back tee (a column, a fin) segments the tees and makes the
  back-tee shot think.
- **Check the landing area for every tee set.** For each tee set, the drive (its `minDrive`, or about 150 yd
  for the forward set) lands on fairway at least 40 m wide. On long holes a staggered landing area for the
  forward tees is fine.
- **Leave room for a tips tee (agreed with the owner, 10 November 2026).** Every course will get a fifth set
  of tees behind the back set, at tour length: about 7,200–7,400 yd for 18, so 3,600–3,700 yd a nine (today's
  back tees run about 3,300). Design for it from the plan: ground behind each back tee for a pad 20–50 yd further
  back on the par 4s and 5s (a par 3 can stretch less), not a cliff, a wall or another hole's green; the landing
  areas and their hazards still working for drives that carry 280–300 yd (fairways wide enough there, bunkers and
  carries that matter from the tips without taking the landing area under 45 m); nothing overhead within 45 m of
  that pad either; and the pad off the fairway, like every tee. Sketch the tips spot on the plan even before the
  tee set exists, so adding it later is data, not a redesign.
- **The tips tee: an option in the data, on every hole of every course** (the owner, 11 November 2026: "something I'll likely add in the future as a 'turn on' rather than
  replan"). Don't only leave room: put the tee in the data, switched off.
  - `COURSE.tipsSet = { id, name, color, minDrive }` (a name in the course's theme; `minDrive` about 290). It stays
    **out of `teeSets`**, so the game doesn't offer it and nothing on screen changes.
  - Every hole: `tips: { tee: [x, z], yards }` (optional `pad: { w, l, h, rot }`), in the hole's frame like `tees`.
    It stays **out of `tees` and `yards`**, so no pad is drawn and no test or check counts it as a tee set.
  - Turning it on later is then two moves and no design work: put `tipsSet` first in `teeSets`, and copy each
    hole's `tips.tee` and `tips.yards` into `tees` and `yards` under its id.
  - The spot must be ready now: real ground under a 10 × 12 m pad, level within about a metre, shaped as part of
    the hole (not a cliff, a wall, water or another hole's green), off the fairway, nothing overhead within 45 m,
    20–50 yd behind the back tee on par 4s and 5s (8–30 on a par 3), the tee shot's target in the fixed camera's
    frame, and a 290 yd drive landing on 40 m or more of fairway with the hole's hazards still in play.
  - `node tools/review/tips.mjs <course>` checks all of that on a playable course; the plan books' checks do it
    for planned ones. Generated courses carry `tips` through their emitter into the hole's frame.
  - A hole that can't take one (a tee against a cave wall) says so on its hole card, and Rhys decides.

## Water

- **One continuous pool is a river channel at one level** (`rivers`, wide `w`), not a ring of ponds:
  small ponds are dishes and read as separate puddles.
- Streams run downhill as level pools a few metres apart (`streams` in holes.mjs): a cascade.
- A pool that wraps a green sits on the same flat as the green, level with it.
- Falls need a source that makes sense: off a lip, in through a hole in the roof, down terraces.

# Part 4: the process

1. **Plan first, on paper.** A yardage-book PDF on white pages: the plan of each hole, its side view,
   how it plays and what it's for. Discuss the direction before producing a PDF. Ask design questions as
   multiple choice, with a recommended option.
2. **Then a blockout in the game**, and a review book of it. Each hole page has three views from the game
   (from the back tee, from the landing area or, on a par 3, from the forward tee, and from just short of
   the green), the plan with the elevation profile under it, a short "what you're seeing", and ruled
   lines for notes. A "new this round" page of feature views goes after the cover. Lift the shadows for
   print, and keep the pages white.
   For a first round, projected sketches are quicker than a blockout: simple shapes from the plan data
   through a real camera, inked as SVG (`tools/rimeholm/sketch.mjs` in git at `d999b3b`, seconds a view), with the cameras a
   few metres up so the ground reads. Build the engine blockout once the layout settles.
3. **Iterate in rounds from the owner's markups.** Every markup gets done or answered, and the reply
   lists what changed hole by hole. When the owner asks for suggestions, offer three or four concrete
   options and let them pick. Reference photos are gold: match them closely (the cenote and the geode
   landed because they followed the pictures).
4. **Check from the player's eye.** Renders of the three views catch what the plan can't: floating
   geometry, cliffs beside a green, a view that hides the shot. The plan catches the rest: a dogleg that
   goes the wrong way, water that doesn't join up, a tee on a fairway.
5. **Then the art pass**, once the layout is agreed: references (the owner's photos, or an art brief
   researched and written when there are none), the direction agreed in four picker questions, a build,
   and a check of every hole. The steps, techniques and tools are in `docs/ART-PASS.md`.
6. **Make it playable**: targets on every hole, the gate passed, tests for the course, a tile on the menu,
   and **the intro flyovers checked** (a check, 27 November 2026: the owner found flyovers going through walls,
   trees, cliffs and props on 60 of 117 holes): `node tools/review/flyover.mjs <course> --write` flies every
   hole's flyover from every tee set through everything drawn and plans a clear path where the default
   isn't; look at the planned holes with `flyover-frames.mjs`. Run it again whenever the course changes
   after that (a re-emit, a moved tee or green, new scenery, an art pass): `tests/flyover.test.mjs` fails
   until it has been. A course that rolls what stands each round (the Labyrinth's doors) needs every
   version checked: the tool loads the first option, or the one `ROLLS=` names, and its table isn't yet
   keyed by version, so add that before such a course goes playable.

- When the owner circles a feature as "in the way", move it out of the line enough to leave a real shot
  (the grotto's mushrooms at the bend).
- Test that normal drives clear the roof and walls, and that the bold lines work.
- **Give every hole course-management targets** (`targets`, on fairway, tested), with the green last:
  a safe one and, where there is one, a bold one. Auto-aim plays the pin when it's in reach and the
  line to it is clear of rock and rising ground, otherwise the first target in order that it can reach
  and see, skipping one that would only be a short shot when a further one is in reach. Without targets a
  dogleg aims straight through the rock at the corner (the Rim's 4th hit the nose nine times running).
  Put a target on each leg of a long hole, safe first, and check its surface: a lay-up that lands in a
  bunker isn't a lay-up.
- **Play every hole headless before calling it done**: tee to holed with the simulated tool and auto-aim
  on, logging each lie (`tools/review/quickplay.mjs` in minutes for a whole course, `playthrough.mjs` in the
  game itself for the holes that changed). A hole that never finishes, or a run of the same lie, is a layout bug, not bad
  luck.

# Part 5: building notes

What the engine and the tools taught us. Read the part for the kind of course you are building.

## Building height

- **Build elevation from the floor and wide landforms, not raised slabs.** An island slab stands as a
  cliff wherever its edge isn't buried in a wall: the owner read these as "weird drop-offs and
  plateaus". Use a wide `step` landform (a ramp spanning wall to wall, with `run` to stay up) to climb
  or drop, `mound`s for knolls and blind crests, `tilt` for cants. Keep islands for real ledges (a tee at
  a lip looking down) and for rock.
- **The ground round fairways and greens can move, but no accidental plateaus.** Gentle banks, rolls
  and a slope up to a wall are fine. Avoid sharp rises or plateaus along the edges of lots of fairways
  and greens: a raised shelf beside the short grass, or a green on a table with drops on every side.
  These usually come from a slab or a ramp that ends short of the wall, not from a decision, and the
  owner reads them as weird drop-offs. Fix the shape instead of leaving it. (A table top fairway or a perched green chosen as the hole's height form is not one of these: see "Elevation and height forms".) A plateau is fine as a
  thought-out feature on one hole, chosen for how it plays (a raised green with a false front, the
  5th's blind shot over a mound), with a rim or bowl where a near miss should stay at green level.
  Ask of each one: did we mean this, and does it make the shot better?
- A ramp that spans wall to wall climbs without kicking the ball toward water or a wall.
- Climbs: keep the average grade under about 15% (a smoothstep ramp peaks at 1.5× its average).
- **One hole's landforms never lift another hole's ground.** Islands from other holes in the same
  cavern come along as scenery; the shaped ground (`sceneryAt` in terrain.js) keeps their height. And
  don't let one hole's slab run under another hole's green (the 3rd's tee slab made jagged cliffs beside
  the 2nd green).
- Pins stay at 3% or less (tested). Rolls and tiers can push a spot over; move the pin to a flatter spot
  on the same green, or ease that part, rather than flattening the whole green.
- **Tiers, ledges and walls can stay, but the fairway gets through them on a ramp.** The Climb's tiers were
  slabs whose front edges stood as 14 m walls across the fairway: drives stopped dead at the foot and no
  club could climb out. Now the walls stay and the fairway climbs a gully eroded through each one (a
  sloped island between two wall pieces, with rockfall at the foot of the gully walls).
- **Islands that meet must overlap.** Two superellipses laid edge to edge leave a slot down to the floor between them
  (rounded corners make it worse where three meet): The Climb had them along both gullies and between its tiers, and
  Rimrock's promontory was cut off by one. Tuck a ramp or a lower piece a few metres under its neighbours (the higher
  top wins), add a small filler where three corners meet, and run `tools/review/slots.mjs`.

## Looking natural

- Caves: irregular walls and roofs (vaults, ribs, alcoves), rubble and fallen blocks heaped at the foot
  of every wall (never a clean half dome meeting the floor), flowstone, side caverns and fissures so it
  feels like a network, eyelets for looks and one to play through.
- **Nothing floats.** Anything placed on a displaced visual surface must use the same displacement or
  sit on the ground (rock knobs on the pushed-out wall sheet floated, and were taken out).
- Light the play and let the rest go dark: lanterns, beams through openings, a light on each green.
  For vastness, fade a high vault to black with faint glints, so you can't see its top.
- A smaller, ragged opening in a domed roof, hung with vines, reads better than a wide-open pit.
- Signature features need a real hook: a cracked geode around the green, a cenote, rimstone pools in a
  recess, a crystal cave, a cart on rails that rolls and plays.

## Gotchas in the pipeline (Hollowmere)

From the cave drawn as one solid volume (22 December 2026; `tools/hollowmere/README.md`). The first cave's notes are
in git before that date.

- **A drop hides what is below it.** From the tee camera (3.2 m back, 1.55 m up) nothing steeper than about 11
  degrees below a lip 5 m ahead can be seen. The 7th's green is 27 degrees down: it needed the tee out on the lip and
  `hole.stance`.
- **Two grounds at one spot** (a green under a roof you can land on): `hole.levels`; everything that asks for the
  ground under a ball in flight must pass the ball's height.
- **Things that share a map position but not a height** get mixed up when they are placed by x and z alone: jungle on
  the plateau became trees in the cave until the emitter checked heights. A play-through showed it at once ("In the
  trees" on every stroke).
- **Keep stalactites out of the drive's window:** the height left under them must clear the driver's apex from the
  highest tee, not from the floor.
- **Light a cave ahead of time, expose it like an eye.** One fixed exposure is either black inside or white outside.

## Where the guidelines came from

- The canyon (21 December 2026): Part 0 (the land first, P1-P9), bunkers with ideas, and the look standard in
  `docs/ART-PASS.md`. From the Rimrock look test and nine hole ideas laid into one river canyon.
- The Aerie and Red Mesa (to 9 November 2026): the hole format, elevation on every hole, classics on Red Mesa,
  fairways 45–65 m, the ramp through The Climb's tiers.
- Hollowmere (three review rounds): build height from the floor, no accidental plateaus, a miss should cost,
  water as one channel, targets on every hole, play every hole headless, the pipeline gotchas.
- Rimeholm rounds 2–4 (10 November): varied outlines for greens and fairways, larger fairway bunkers, edges
  that wander, chasms that catch the eye, the true punchbowl.
- The shape review (10 November): angled greens, design from the green back, flowing edges, bunkers with jobs,
  sunk pot bunkers, every tee set's landing, three greens of a style at most.
- Side slope and green contour (10 November): leans, the strong sidehill, designed green features, pin areas.
- The tips tee (10 November). Story, features and fairway structure, big sand (Lost Valley round 2, 10 November).
- The rules review (11 November): this layout, the cards, the Must/Should/Taste tags (dropped 21 December), and:
  skeleton and register, measured decisions (two to four a nine), classic hole types, feature jobs, landmarks
  and sightlines, the fixed-camera view, rhythm of the nine, graded misses, the playability gate; then, the same
  day, the repeat budget and the twelve fairway forms, after Rhys asked whether the rules would really stop every
  fairway coming out the same shape (measured: 17 of 49 were). Contradictions
  settled then: fairways are 45–65 m (the playbook said 50–65); contours are under 4% on top of a lean of 2–5%;
  a cant toward trouble only on an easy hole; a drivable par 4 is 280–320 yd (the old text said metres).
- The land first and bunkers with ideas (21 December), from the Rimrock look test and the canyon holes.
- Greens and greenside sand against real courses (22 December): 18 courses measured, after Rhys asked why the latest
  greens had got boring. It replaced "at least 2.5 m off the green" for sand and the 1.2:1 green. Outlines
  © OpenStreetMap contributors, heights from the US Geological Survey; reading from LINKS Magazine, Golf Digest,
  GolfWRX, Golf Course Industry, the PGA Tour and TGL.
- Guidelines, not rules (21 December): Rhys asked for all of it to be guidance, because hard rules were leading to
  sameness. The same day, the real-course measurements in "Fairway ground".
