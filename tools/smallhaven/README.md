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

Next: Rhys's picks on the four questions, then the house and grounds as one world (`house.mjs`, `world.mjs`) and the
plan book.
