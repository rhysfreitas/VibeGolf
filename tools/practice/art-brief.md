# The Practice Ground: art brief (pass 1)

Written 14 November 2026 from research (no reference photos from Rhys). The Practice Ground has been the blockout
since 7 November (`f3a5624`, `0c76d79`): a floodlit tour campus at blue hour with a city skyline, the main tee line,
the Swing Lab and the short-game area behind a lit hedge. Renders of today's look: `tools/review/range.mjs`
(`range_before_sheet.jpg`). It is the place you see most: every range and coaching session looks down it.

## What the renders show (before)

- **It reads as daytime.** The turf from the tee is a flat, bright lime green all the way to the 200 yd board: the
  tee's own light pool and the cool "sun" key (1.1) light everything evenly, so there is no night in the ground.
  Under real LED floods the lit turf is a rich green and everything outside the light falls off fast to near black.
- The turf has no texture close to: broad pale bands, no blades, no divots, no balls. The mats are dark green slabs.
- The target greens are flat discs inside a glowing ring; from the tee they read as rings on a lawn, not greens.
- The skyline is a row of flat tan boxes, too small and too pale to read as a lit city; the city glow is faint.
- The tree lines are dark balls; the tower glows are big soft circles; the tower heads are plain boxes.
- The Academy behind the tee is a dark box with one lit strip (seen only from the overview).
- The Swing Lab reads well (grid floor, monitors, truss, the pressure mat) and needs least.

## The feel

Quiet focus after hours. The campus is yours: one lit tee line, the field glowing in pools under tall masts, the
city humming on the horizon, the big screen answering every shot. Warm floodlit green against a deep cool sky:
the blue-hour contrast photographers wait for, when the sky still has colour and the lights are already on.

## Palette (big surfaces first)

| Colour | Hex | What |
|---|---|---|
| Lit fairway | `#3d7a2c` / `#478a33` | turf under the floods, mowing stripes about 9 m (three mower passes) |
| Unlit turf | `#121f12` | between and beyond the pools: the light falls off to this, not to grey |
| Rough / berms | `#22361c` | beyond the mown range, darker and coarser |
| Target greens | `#5aa53e` | brighter and finer than the fairway, a fringe ring `#4a9236` |
| Bunker sand (lit) | `#d2c49a` | pale, warm under the floods |
| Floodlight | `#fff2dc` | 4000 K: a warm-neutral white (5000 K reads too blue against the sky) |
| Sky zenith / mid / horizon | `#08122c` / `#1b3262` / `#4d6590` | deep blue, a pale band low down |
| City glow | `#c98a55` | sodium and LED glow above the skyline, strongest behind the tallest towers |
| Lit windows | `#ffd08a` warm, `#d6e6ff` cool office | three in five lit, in floors, not a checkerboard |
| Structures | `#1d242b` dark steel, `#6b7682` mast grey, `#9a7350` timber | |
| Fog / haze | `#16243f` | cool, thin; a faint warm lift under each mast |

Keep the greens a little desaturated: the shader multiplies by the pool light, and saturated green under a bright
pool goes lime (today's problem).

## Materials

- **Range turf**: mowing stripes across the line (9 m) in the landing areas, a finer cross-cut near the targets;
  close to the camera, blades and clumps; scattered divots and pale scars; worn tracks where the picker drives.
- **The tee**: a grass tee in front of the mats with lines of divots (each about 10 × 5 cm, in strips where players
  hit), and quality hitting mats (two-tone, a rubber tee) with a slim divider and a ball tray at each bay.
- **Target greens**: real greens with a fringe ring, a collar and one or two bunkers each, lit by their own small
  floods so they glow brighter than the fairway; flags on 2.3 m poles. Practice-facility designers ask for targets
  that look like approach shots to real greens, at a spread of distances (here 50–250 yd).
- **Masts**: slim galvanised poles 26 m, LED heads (a dark frame with a grid of bright cells), aimed down the range;
  in the light haze a faint cone under each head.
- **The skyline**: towers in two or three depths, lit floors and a few dark ones, a couple of crowns lit at the top,
  red aircraft beacons blinking on the tallest; the glow over the city strongest behind it.
- **The big screen**: as now (it reads), with a little bezel light spill on the ground below.

## Vegetation

Tree belts down both sides, outside the lights: dark, layered crowns (pine and oak), the nearest catching the edge
of a pool so their fronts show green; a clipped hedge with uplights round the short-game area (as now). Nothing on
the range itself.

## Sky, light and weather

- **The signature: late blue hour, still air.** The sun about 6° down behind the tee: a pale warm band low in the
  sky behind you, the sky ahead deep blue going navy at the top, the first stars, the city's glow on the horizon.
- **Light is the floods.** Every lit surface sits in a pool; between pools the ground falls nearly to black; the
  key light is the masts behind the tee (shadows fall downrange), not a sun overhead. The tee line is brightest.
- A thin haze so the masts throw faint beams and the far end softens into the city glow.

## Life and details

A few, never busy, scenery only: range balls dotted over the landing areas (white, catching the light: the most
"range" thing there is), ball pyramids, a bag stand and alignment sticks by your bay, the ball picker cart crawling
across the far range with its cage and lamps, moths in the lights, an aircraft crossing the sky. No other players
by default (it's after hours; you have the place to yourself).

## Landmarks

- **The big screen** at the end of the range (seen from every station).
- **The skyline** with one tall tower whose crown is lit, on the line from the tee.

## Avoid

- Daylight in the ground: a uniformly lit field, a green that reads lime, grey shadows.
- Neon-arcade glow everywhere (no glowing rings on every target, no coloured turf zones) unless chosen.
- Busy props on the lines of play; anything that hides the ball's landing from the tee.
- Real lights beyond two: pools stay painted in the shader, glows stay sprites.

## References

- Floodlit driving ranges at night (image search: Silverstream Golf Park, Burgess Hill Golf Centre, Portsmouth Golf
  Centre): lit tee lines under a canopy, the field in pools of white light, dark beyond.
- LED range lighting guides (ledlightingsupply.com, logoslighting.com): ranges need concentrated beams to light
  distant targets, masts 30–50 ft and more; outdoor floods are mostly 4000 K or 5000 K; greens are lit brighter than
  fairways.
- Broadlands Driving Range (Ansell Lighting): 5000 K floods on a Toptracer range.
- Practice facility design (Golf Range Magazine, Golf Course Industry, sportscotland's development centre spec):
  target greens at a spread of distances, shaped and bunkered like real approach shots, pale sand to define targets
  at 225 yd and more.
- Tokyo's multi-deck net ranges (Shiba Park's three decks, 1963; Meiji Jingu Gaien's 123 bays): ranges in the city,
  tall steel net towers down both sides, open late.
- Blue-hour photography (glass.photo, goldenhourcalculator, dailyphototips): the window when sky and city lights
  balance; cool sky against warm lights; the sky ahead deep blue, the warm band where the sun went down.
- Swing studios (MIA Sports, The Belfry, Haggin Oaks' indoor/outdoor studio): banks of synchronised high-speed
  cameras, force plates, big displays, bright even light; studios that open onto the range through tall doors.

## Rhys's picks (14 November 2026)

Asked in the picker, with `practice-ground-light-options.jpg` (three quick re-lights of today's tee view):

- **Structures: tour campus.** Layered tree belts down both sides, slim 26 m LED masts with gridded heads and faint
  beams, a grass tee with divot strips in front of proper mats.
- **Ground and targets: real tour greens.** Shaped greens with a fringe and bunkers, lit brighter than the fairway;
  textured turf, divots, range balls in the landing areas; the glow rings only flash when a ball lands on a green.
- **Light and sky: C, the dusk afterglow** (not the recommended blue hour). A pink-orange band on the horizon
  ahead where the sun went down, the lights just coming on, softer contrast than full night.
- **Details: all four.** Range balls and bay props (a ball pyramid, a bag stand, alignment sticks); the ball picker
  cart crawling across the far range with its lamps on; a richer skyline in layers with one tall tower whose crown
  is lit, blinking beacons and a plane crossing now and then; faint beams under the masts and moths at the heads.

What that changes in the brief: the sky is the afterglow (sun about 2–4° down, ahead and a little left, behind the
city), so the skyline stands dark against a warm band with its windows lit; pools stay, but the turf between them
is dusk-dim (about a fifth of a pool), not black; the floods are warmer than the sky and only just winning.

## The grander range (1 December 2026, blockout)

New props from `claude/brief-range-grander.md` (Rhys approved the concept book): the tilting tee at your bay (artificial-turf
deck with a white border over a concrete pit, steel coping, four rams), the turf carousel's pans seen through the window
(fairway stripes, rough, raked sand, native dirt with pebbles and scrub), a low dark housing ahead-right with a green
and gold lit strip, eight pale fan towers (lattice masts, white nacelles, three-blade 10 m rotors, red beacons), one
orange streamer on a white pole at the left edge of the tee view. Not yet art-passed: the towers' finish and lighting
at dusk, the deck's materials, the housing.

## Art pass 2: the grander range's props (1 December 2026)

Rhys: "It looks great, I think we could do the art pass." No reference photos, so researched.

**The feel.** Tour-venue engineering at dusk: kit you'd find at a top academy (TGL's arena, The Belfry's Zen
Swing Stage), clean and purposeful, lit just enough to read against the afterglow. The props belong to the
campus (same steel, same lamps), not a theme park.

**Palette** (sRGB, a little desaturated):
- galvanized steel `#9aa3a8`, darkened at dusk to read mid-grey, a cool sheen toward the glow
- fan blades `#e6e8e6`, satin; nacelle `#cfd4d6`; tips banded `#d8452f` (aviation style)
- deck frame brushed aluminium `#8d969c`, deck turf `#2f5d2b` as the mats, border line `#ebe8dc`
- pit concrete `#3a3e42`, rams black `#1a1f24` with chrome rods `#c9d1d8`
- housing charcoal `#22292f`, its strip text green `#6ee38a` and gold `#f6c25b` (the campus's sign colours)
- streamer safety orange `#ff5a1f`; beacons `#ff3030`

**Materials and scale.**
- Towers: real frost fans (Orchard-Rite and others) stand a hot-dipped galvanized tapered tube 10–11 m to the fan
  shaft, the fan tilted 6° down, two or three slow blades about 6 m across. Ours are twice the height (20 m, 7 m
  rotor), so a tapered tube about 0.9 m at the foot, 0.45 m at the head, on a concrete plinth, reads right; the
  blockout's lattice reads as a wind turbine. Galvanizing: a soft mottled grey, darker drips near the welds.
- Deck: the Zen Swing Stage is a 6 × 8 ft hydraulic stage, flush in the floor at The Belfry, its turf to the
  frame. Ours: deck turf to a slim brushed frame, flush with a 5 cm shadow gap; the window's lip polished.
- Carousel pans: TGL plays off real turf pallets (fairway 0.5 in cut, rough 3 in, sand), replaced weekly; our
  pans should read as real turf, not mat: fairway with a check, rough clumpy and darker, sand raked, native dry.
- Housing: a low charcoal console, rounded top edge, the strip as a small LED panel.

**Light.** The masts behind are still the key. The props add little light of their own: red beacons on the
towers, the strip's glow, the window lip catching the floods. Nothing that competes with the target greens.

**Avoid.** Turbine look (lattice, long thin blades, high-speed spin); cartoon saturation; bright emissive props;
props crowding the tee view.

**References.**
- Orchard-Rite / frost fan pages (pggwrightson.co.nz, ncsu.edu): 10–11 m galvanized towers, 6° down-tilted
  fan shaft, two- or three-blade slow fans about 19 ft across.
- Golf Monthly, Zen Swing Stage review; shopindoorgolf.com: a 6 × 8 ft stage, up to 12% up/downhill and 10%
  sidehill, on or in the floor, a touch-panel controller; installed at The Belfry and Grove XXIII.
- TGL SoFi Center (golf.com, Golf Digest): hitting boxes of real fairway, rough and sand on turf pallets.

**Rhys's picks (picker, 1 December):**
- **Towers: a sleek white pylon, modern**, with a minimal shroud round the fan "to make it not crazy
  overpowering", **no lit ring** (not the recommended galvanized frost-fan tube). So: a smooth tapered pylon in a
  soft satin white-grey (not bright white at dusk) on a concrete plinth, a smooth nacelle, three tapered blades
  inside a thin, unlit duct ring, the red beacon kept.
- **Deck: flush, slim brushed frame** (recommended): turf to a thin brushed aluminium frame, the dark gap round
  it, concrete pit and black rams with chrome rods.
- **Pans: real turf, close up** (recommended): fairway in a checked cut, rough clumpy and darker with blades
  standing up round the ball, raked sand the ball sits down in, dry native with pebbles and scrub.
- **Details: none picked** (skipped): no wind gauge on the housing, no lit lip, no tower floodlights, no dust.

## Art pass 3: the drills green and the campus paths (2 December 2026)

**The feel.** A tour practice green under the floods at dusk, set in a campus you could walk round: paved paths
from the tee line to the Academy, the Swing Lab, the short game and the drills green, soft warm lamps along them.

**References.** TGL's GreenZone (SoFi Center: a 3,800 then 5,270 sq ft SYNLawn surface over Full Swing's
actuator grids, lit by arena spotlights; golf.com, Golf Digest, tglgolf.com); tour practice greens double-cut on the
diagonals with a 22 in walk-behind mower.

**Rhys's picks (picker, 2 December):**
- **Turf: tour bentgrass** (recommended): fine grain, a soft two-way diagonal mowing pattern, a darker longer collar,
  faint wear rings round the cups. Built: 0.56 m passes on both diagonals (a soft diamond check, fading to an even
  sheen past about 25 m), grain close to, a paler scuffed ring 0.45 to 1.5 m round each cup, the collar coarser.
- **Deck: match the range** (recommended): the edge is the tilting tee's slim brushed-aluminium frame, a dark
  shadow gap where the turf meets it, a softer LED line under the lip, and a paved walkway round it (2.4 m).
- **Light: the range floodlight, plus campus paths and street lamps** (his own answer: "I like the range flood light,
  but it would be good if surrounding areas around the campus had paths that make sense and some of the soft glow
  street lamp style lamps to light the campus area around"). Built: two masts for the green (SE at (151, 12) and
  NW at (96, -44), 26 m, LED heads aimed at it, their pools in the campus light map), whose heads are the green's two
  real lights (the low lamp posts are gone); paths painted by the ground shader from a distance field in the light
  map's B channel (concrete pavers 0.6 m, staggered, a pale kerb, worn grass at the edge): the promenade between the
  tee line and the Academy, spurs to the Academy's door and the Swing Lab, east to the drills green's terrace, west
  along the hedge to the short game; bronze post-top lanterns about every 20 m (3.8 m, a warm glow), their warm pools
  in the light map's G channel.
- **Details: practice gear, bench and terrace.** A paved terrace on the Swing Lab side of the green with two slatted
  benches facing it, a putter rack with four putters, alignment sticks (leaning and lying crossed), a bucket of balls.
- Not picked: TGL synthetic turf, straight stripes, an arena plinth with a cyan band, a grassy bank, warm lamp
  pools round the green, an arena truss, the drill scoreboard, dew trails.
