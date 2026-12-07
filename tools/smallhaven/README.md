# Smallhaven: plan tools

The house course (`claude/brief-smallhaven.md`, `claude/smallhaven-layout.md` and `claude/house-course-house-plan.md`
in the project). You are about an inch tall in a courtyard house at about ×60: 1 m of the house is 60 m of course.
Par 35, 4 3 4 3 4 4 4 5 4; tees Marble, Jack, Button, Bead, Thimble tips (switched off). No course module yet.

## Round 0: scale, surfaces and falls (6 December 2026)

Before any hole is shaped, what the house's sizes do to the ball, measured in `src/physics.js`:

- `flight.mjs`: carry to a floor 0, 150, 180 and 280 ft below the tee for the game's clubs and an amateur (85% ball
  speed, +2° launch, 90% spin); the stairs (hole 2) along its line (`STAIR`, `stairGround`), which club each tee needs;
  short shots landing on the steps; run-out by surface, with a candidate hard-floor surface (`CANDIDATES.floor`, not in
  the engine). `node tools/smallhaven/flight.mjs` prints the tables.
- `proposal-data.mjs` writes the numbers and flight paths for the proposal; `proposal.py` draws it
  (`out/smallhaven-round0-scale-surfaces.pdf`, eight white landscape pages):

      node tools/smallhaven/proposal-data.mjs > tools/smallhaven/out/proposal-data.json
      python3 tools/smallhaven/proposal.py

Findings: down the stairs' 280 ft every club carries 60–75 yd further (a tour 7 iron 238 yd, 6 iron 253), so the
approved Marble tee (245 yd) is a tour 6 iron; level stair treads hold most short balls (13% go on down), treads of
links turf canted 10% toward the landing send every one on; Wrecker's Reach's links turf runs a drive 33 yd (today's
fairway 17); a short ball across a gulf falls 150–180 ft and lands 35–45 yd past where it would have stopped; the
4th's gap (153 yd) is too long a forced carry for the Bead tee (90 yd at most), so it needs a spot nearer the table.

Rhys's picks (6 December 2026): hard floors (boards, stone, decking) play as today's fairway (a drive runs 17 yd, no
new surface); the stair treads are flat fairway too, so a short ball stops on its step ("A short ball should stop
short"); a fall is painted penalty ground with the water rule's drop (a stroke, a drop on top 3 m in from where it went
over, no nearer the hole; a drop zone where that spot is the tee, the 4th's on the near apron); every green putts at
one speed, today's. Walls and furniture soak 45%, the cushions and the sandbox timbers 0% (stated, not asked).

## The world and the tee views (6 December 2026)

- `house.mjs`: the house and grounds in real metres (x east, y north, the street at y = 0; ×60 to the course): slabs,
  walls with door and window openings (`wall(x0, y0, x1, y1, h0, h1, t, kind, openings)`), the stairs and landing,
  every piece of furniture the holes use (bed, toy chest, counter, island, pool table, bookcases, the atlas), the
  courtyard and pool, the garden (sandbox, pergola, shed, the big tree, pond), the front lawn and the mower, roofs and
  the tower. `BOXES` (each with a `kind`), `RAILS`, `ROOFS`, `TOWER`, `LINES` (the nine approved lines), `SURF`, `SOAK`.
- `world.mjs`: the same at ×60 (`toCourse`, `fromCourse`), the lawns' roll (`lawnAt`: the back lawn's swells, the
  side yard falling about 9% across, the front lawn easing to the street), `groundAt(x, y)` → `{ h, k }`.
- `views.mjs` + `views-page.html`: the world through the game's fixed camera (`src/stance.js`: 3.2 m back, 1.55 up,
  fov 50) in headless Chrome with real sun shadows and canvas textures sized in real metres (boards, herringbone,
  granite, felt, books, the picture on the landing). `node tools/smallhaven/views.mjs [names]` writes
  `out/views/<name>.png` (about a second a view); `python3 tools/smallhaven/sheet.py [--out=name.jpg] [names]` lays
  them out two across.

Findings: floorboards read at ×60 (a plank is 7 m wide) and the rooms read vast; from Marble the 2nd is blind as
carded (the picture on the landing is the aim); from the Bead tee at the stair head the nosing hides everything below
(the green is 85 m down at 222 m, 21° below level; with the camera 1.55 m up and 3.2 m back, a ball must sit within
about 0.9 m of the lip to see over it: a tee 5 m back needs a pad about 1.6 m high, 3 cm real, or all four are blind); no upper cabinets can hang over the counter's tee stretch (nothing
overhead under 45 m); the 4th tee looks through the glass doors to the courtyard; the 5th sees through the arches to
the hall and the stairs; from the 6th tee the pool is edge-on and right of frame; the tower is not in sight from the
6th to 9th tees (seen from the 6th and 7th greens), so the card's landmark claims need a rethink.

Rhys's picks on the tee views (6 December 2026): the 2nd stays blind from all four tees (aim at the picture on the
landing, no raised Bead tee); the tower is not the course's landmark from the garden: the big tree and the pergola are
the outside landmarks, the tower kept for the greens; the 6th tee stands on a sun lounger on the west deck (0.40 m
real, 24 m on the course), the ball at its foot end within 0.02 m real (1.2 m) of the edge, since from a raised pad
the camera can't see the ground just below its lip: there the pool's corner and the doormat green are in frame
(`h6_tee`, `h6_corner`).

## Round 1: the plan book (7 December 2026)

The approved routing and hole cards drawn on the house: `node sample.mjs` (seconds), `python3 plans.py`,
`node views.mjs b` (the book's 27 views, about 30 s), the shared review tools into `out/review.txt`
(`cd ../review && { node relief.mjs smallhaven; node alike.mjs smallhaven; node spread.mjs smallhaven; } > ../smallhaven/out/review.txt`),
JPEG copies (the snippet at the top of `book.mjs`), then `node book.mjs` → `out/smallhaven-plan-book-r1.pdf`
(14 white landscape pages; `ROUND`, `DATE` in the environment).

- `holes.mjs`: the course card, the tee sets (Marble, Jack, Button, Bead; the Thimble tips switched off), and each
  hole in the house's real metres: `P(s, off)` along its line, tees (a number is s along the line, else a spot), the
  tips, the green (`obj`: the kind in house.mjs that is the green, with an `oval` for the felt; `lawn`: lobes in course
  metres with a fall and a bowl), pins, mown `fairway` ribbons and a first-cut `walk` from the tees outside, `cut` (the
  8th's first cut up to the wall), `mownBox`, clippings `bunkers`, `falls` (the floor level that is penalty ground),
  the 4th's drop zone, `teeH` (the lounger), targets (`bold`, `layup`, `from` for a second shot's decision), words
  and card.
- `scene.mjs`: each hole's ground as a height field (the highest top under the hole's `cap`, anything rising through
  it a wall 2 m over the cap, the roofs outdoors), surfaces (`SURFS`; `ENGINE` maps them to physics.js: uncut is the
  tussock lie, a fall plays as water), `solidAt` (ceilings, the chandeliers, the arcade's roof; the cushions and the
  timbers with no soak), `overhead`. Course metres in `ground`/`surfC`, real in `stand`/`surface`.
- `sample.mjs`: the grids (`out/grid/h<n>.bin`), the furniture's outlines, profiles, drives and approaches flown
  with `src/physics.js` (wallSoak 0.45), the club each tee needs on the par 3s, the bold lines, the course map, and
  the checks (`out/grid/checks.txt`: pins, tees (overhead, in sight, in frame), tips, landing widths, penalty sides,
  forced carries).
- `plans.py`: plans coloured by what the floor is, falls hatched red, profiles, greens, the map. `review.mjs` hands
  the holes to the shared review tools in course metres (they now read a course's `review.mjs` when it has one).
- `round1-notes.json`: what moved from the layout doc and the house plan, and the six open questions (page 3).

What moved (to fit the cards and pass the Musts): the counter 0.7 m deep (42 m: the landing width), the island 0.25 m
north with a placemat green, the pool table 150 ft from the shelf (the house plan had 153 yd of air) so the pin is
the foot spot, bar stools as the 4th's forward tees, a corner cabinet for the 5th's tips, the stacks on alternate
sides, the greens onto the approved pins, a 1.9 m sandbox, the 8th's hose and puddle where a good second finishes,
first-cut tee boxes outside, the front lawn falling 2.2%.

Next: Rhys's notes on round 1.
