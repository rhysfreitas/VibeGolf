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

Next: `holes.mjs` (fairways, greens, four tee sets and the tips, targets) and plan book round 1.
