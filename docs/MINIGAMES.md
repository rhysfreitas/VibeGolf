# VibeGolf mini games: design spec

Eight mini games, all gamified at the **same level**. That level is a fun sweet spot without slot machines, card reveals, unlock shops or announcers. Every game is built from the shared kit below, so they feel like one family.

**Launch monitor reality.** A real swing comes every 15–30 s and the ball flies for about 5 s. Nothing moves fast: moving targets glide at a steady, readable speed so you can aim ahead of them. Don't make punch, flop or stinger shots a scoring condition, because the R10 doesn't read them reliably. Scoring comes from carry, start direction, curve and landing spot, which the R10 reads well. Its spin is sometimes estimated, so anything that depends on roll is tuned forgivingly.

---

**On the menu (18 December 2026): thirteen games.** Golf Zombies, Shape It, Island Hopper, Golf HORSE, Shooting Gallery, Trouble Shooters, Cannon Duel, Photo Finish, Spot Claim, On a Roll, Tumble Tower, Wedge Ladder and Golf Bowling. Rhys retired Zombie Siege (Golf Zombies replaced it) and Carnival Booth (the Shooting Gallery replaced it) and took the Glass Tower tile off (Tumble Tower took its slot); their pages and code are still in the repo until he says to delete them, and their sections below are kept as the record. Each tile is a toy-3D drawing of the game's essence with its name as a logo and only the best score under it (`tools/minigames/thumbs/`).

## Scenes: every game has its own world

The scoring, feedback, players and end screen are shared, but each game has its **own scene** that fits it. All scenes keep the same camera ("standing over the ball", bottom centre) and HUD layout, and each scene sits on the shared base stage (`src/world/stage.js`: renderer, sky, sun, fog). Each scene has an art brief in `tools/minigames/` (palette, materials, light, references); the first art pass (November 2026) followed them.

| Game | Scene |
|---|---|
| Shape It | (All three redrawn place first on 22 December 2026: each place has one cause, is modelled and rendered once, and stands behind the live game as a picture with depth.) **The Launch Bay**: you tee off in a hangar cut into the side of an asteroid. An impact split the rock, the yard was built in the crack, and the door is open on it, with a faint force field across it (it keeps the air in) that ripples as the ball goes through: blue ice veins the walls, the yard's sheds and floodlights sit on the ledges, two bridges cross high over the lane, and a ringed planet stands over the right wall. A lit flight deck runs out from the door like a carrier's, with yardage painted on it (a ball that misses the deck drops away into space). Small ships wait in their launch slots either side with their engines idling, and a few rocks drift past. The hidden joke: you're reading a *launch* monitor. The rings are flight gates with nav lights, and the map is the bay's **flight-plan screen**, a monitor hanging into the top right of the view (it rides with the camera so it stays readable; tap it to aim at a spot). Its status line reads Cleared for launch, In flight, each gate, then On plan or Off plan. A perfect flight plan sends one of the ships out of the door; it rises back up its slot's lift next turn. **Cloud Fiesta** (15 December 2026, Rhys's picks): a balloon fiesta held above the weather, its own cloudscape (not the Aerie's islands). You hit from a wooden deck slung under one giant balloon, nothing but sky below; two rows of storm towers stand along a front with a clear lane between, the right row lit and its left in shade, over a sea of cloud to one huge tower at the far end, balloons at every depth (about 80, four drifting close by, a golf ball, a teapot and a fish further off), gliders riding the cloud edges and a blimp or a plane crossing now and then. A gate is a rope of pennants between two balloons with a weighted streamer hanging at each side (fly between the streamers; the gold pennants are the perfect band); a ring is a striped hoop hanging under one balloon with a gold inner hoop. The map is the **blimp's side screen**, holding station off the top right (Ready to fly, Airborne, On course or Off course). A full shape: a biplane flies your line trailing smoke and the gate balloons fire their burners and climb away. **The Fountains** (15 December 2026, Rhys's picks): a lake at blue hour from a terrace cut into the rock 4 m over the water, a fire bowl either side of the gap you hit through. A spring river cut this gorge and pooled at its head, falls come off the rim, a grand hotel stands across the far end on the old river terrace (our own building; no real name or sign), villas and a bell tower sit on the ledges, all uplit, and the dancing fountains (an arc of 57 jets, two rings of 22 and a ring of 26) idling in show colours, violet, magenta and teal. A gate is two vertical streams of water and nothing else, with a low row of small jets between them, the middle fifth gold; a hoop is all water, a jet streaming up that fans out into a hoop, a small gold hoop of water at its centre; each gate and hoop keeps one colour. As the ball passes a gate its jets fire; a full shape sets off the whole lake; a ball into the lake splashes. The lake mirrors the scene. The map is a **lit show board** (Show ready, In the air, Full show or Missed cue). **The scenes are look only**: the same shapes, gates, rings, scoring and round everywhere, so bests are shared across scenes; the start screen's Scene choice reloads the page (`?scene=bay|fiesta|fountains`, remembered), and each shot's play data says which scene (`ask.scene`). |
| Zombie Siege | **Dead farm at night**: a huge low moon, stars and drifting clouds, distant lightning. Floodlights cut beams through rolling ground fog. Your fence has sandbags, barbed wire and burning barrels, and the field has an overturned pickup with its headlights on, a burning tractor, a graveyard some zombies climb out of, a barn, an abandoned farmhouse, a windmill, jack-o'-lanterns and a far church steeple. Candle-lit headstones carved with the yardage mark every 50 yd down both sides. Synthesised night sounds (wind, crickets, groans that grow as they near, crows, thunder, a bell each wave). Spooky, not gory. |
| Shooting Gallery | **The Backwoods camp** (the first of three scenes; the Old West town and the Mechanical carnival to come): you hit from a timber-and-tin booth with four bays, 6 m above a creek, into a camp layered at many heights and depths: a stacked-stone bluff near left, a windmill tower near right, the creek stepping down its terraces past a camp and a yard, a cabin on a rock shelf, a mesa, a far pond, a ridge with a lookout tower, canyon walls either side. 48 targets, each with a gag and a glowing dot. *(Blockout, 12 December 2026.)* |
| Trouble Shooters | **Three scenes.** *Greenkeeper's Nightmare*: you hit from the greenkeeper's barn (its doorway frames the view: timber posts, tools hung from the header, the flag rack, the mower) into a bowl a glacier left; twelve greens sit on its steps, each on its own mown shoulder with white sand, a beck falls from the lip past the clubhouse and its clock tower to the tarn round the Island, which is dressed for tomorrow's final; grey crags with pines either side, one side in shade. A bright morning. *Wildfire*: you hit from a helipad on a ridge (the helicopter on your left with a rotor blade across the top of the view, the windsock on your right) into a sandstone canyon cut in flat beds; the sectors are its grassy benches, the town with its church and water tower is on the river flat, the tanker is parked by its bullseye high on the right. Low sun through smoke; the fires, their smoke and the burnt grass are live. *The Dam*: you hit from a survey ledge just beyond the near end of a curved dam that runs away from you (92 to 198 yd) across a granite canyon; its face slopes back at about 53 degrees and carries twelve bays, each a yellow ring painted on weathered concrete, in two tiers, six each side of the red keystone block between hazard stripes; a powerhouse at its foot, a spillway at each end, the cement barge on turquoise water low to your right, a cableway overhead, snow peaks behind. Leaks break the concrete, throw water and wet the face. A clear mountain morning. The canyon is a mirror image with a second ledge across the pool, for online co-op. All three were redrawn place first on 22 December 2026 (pictures with depth, `tools/trouble/bake/`). |
| Cannon Duel | **Three scenes, one duel.** *Hill forts*: two stone forts across a valley on a clear afternoon, a village and a river between them, you on your own gun deck between two towers. *Pirate bay*: ship against ship at sunset, her galleon broadside on with striped sails, riding the swell. *Space battleships*: two long, dark, heavily detailed capital ships low over a planet, seen from your gun gallery, asteroids drifting across between them. Redrawn place first on 22 December 2026: each place is modelled from one cause (a river's bend that left the spur their fort is quarried from; a drowned crater with the sun setting in its breach; a moon that broke up into the ring the fleets fight along) and shown as pictures with depth, every piece that can fall a picture of its own, standing and fallen (`tools/minigames/cannon-duel/bake/README.md`). |
| Spot Claim | **Three scenes, one board (look only).** A level 3x3 board with a raised tee in the middle of each of its four sides, so every player sees the same thing. *Game Table*: a games night left half finished at about x250; the board lies on a dining table, each tee a stack of game boxes with the lid in its player's colour; a four-in-a-row rack, a block tower, a house of cards, a mug of tea, a property-trading board, dominoes mid-topple, a jigsaw, a chess board and a snack bowl lie round it; chairs stand behind the table's edge and the room (windows, bookshelves, a fireplace, a door) behind them. *Tournament Grounds*: nine sawdust forecourts with a pavilion in the middle of each inside a white rail; timber towers as tees; a stand of crowd in each corner; and a landmark behind every side: the castle with its moat (north), the village with its church and windmill (east), the royal camp below the abbey (south), the lake under the watchtower (west). *Lost Chessboard* (Rhys's own idea): one slab of nine plain worn tiles in a ruined court of colossal chess pieces (a leaning king, a queen, a headless knight with its head beside it, a rook in drums, pawns half buried), each tee a ruined rook in its player's stone (white faces black, red faces green); a ruined wall with arches and a great gate on each side runs all the way round, and the cliffs of a table mountain close the view, in beds with dark streaks, green ledges and waterfalls. |
| On a Roll | **Three scenes, look only.** The snowfield: a dusk snowfield on Rimeholm's glacier under the aurora, sunk in a pit with an ice wall along its rim, two ledges with braziers facing each other across it, rings of standing stones with fires, the giant snowball and the groove it leaves. The pinball table: a giant table at night in an arcade, the pit a sunken bowl in the playfield. The hamster's tank: a hollow in the bedding of a giant hamster tank on a sunny day, the big ball a hamster in a clear ball. Pictures with depth since 22 December 2026, each place modelled from one cause (`tools/minigames/on-a-roll/bake/`). |
| Photo Finish | **Three scenes, one race.** *The Derby*: a printed tin racing toy left out on a pub's back table on a late, wet night (ale, a pint, chips, a house of cards), four ringed targets on its playfield and tin horses galloping along a racecourse printed on its board. *Clown Splash*: a travelling showman's hand-carved booth at dusk, lit by its own bulbs, four painted clown heads with woollen curls and open mouths, bears on the shelves, a balloon over each head. *Lift-off*: a launch complex along a barrier island at sunrise, four rockets with their red service towers, three concrete pads stepping up each lane with fuel spheres beside them. | `scenes/derby-toy.js`, `derby-clown.js`, `derby-rocket.js` on `scenes/derby-plates.js`; pictures from `tools/derby/bake/` | *Playable; redrawn as pictures with depth (22 December 2026).* |
| Carnival Booth | **The Tin Gallery** (to be replaced by the Shooting Gallery's Mechanical carnival scene): a life-size antique tin shooting gallery on a sunny late afternoon. A bulb-lit arch over the counter, a plank stage floor, painted plywood waves rocking side to side, gears turning on striped walls, and a painted sky backdrop with a cut-out sun on a stick. The rows are tiered (cans low, boards on posts, ducks on a raised rail along a painted sea wall, the bell up top) and the walls are solid. The real fairground shows beyond: Ferris wheel, big top, carousel, coaster, stalls, bunting and balloons. A synthesised calliope waltz plays. |
| Island Hopper | **Three scenes, look only** (bests shared). *Sky Islands*: a tableland that tore loose, rose and broke up; you hop the pieces, banded stone with torn roots and creeper under turf, long grass and leaning trees, each rising out of a sea of cloud and sinking back, with the tableland and its river behind. *The Lotus Pond*: a stone tank a temple forgot, at an inch high in the morning mist; you hop leaf to leaf over black water, past flowers, beads of water and great carp, and each leaf comes up out of the pond and goes back under. *The Glowwood*: the middle of the night under trees like towers, where a ring of mushrooms is the only light, green for short, blue for mid, gold for long, with fireflies and spores. |
| Golf HORSE | **The Cul-de-sac**: a road up an old stream hollow at dusk, a block party under strings of bulbs. You hit from a deck over a garage; a court is painted at the head of the street under a giant hoop. **The Horse farm**: a creek's flat valley floor at golden hour. You hit out of a hay barn's loft; the hoop hangs on the far red barn, show-jump poles lie round the rings, horses run in the paddock. In both, seven LED rings and a board that shows the call. Look only: the same rings, rules and bests (22 December 2026). |
| Golf Bowling | Two places, chosen on the start screen, look only (bests shared), each modelled from one cause and shown as a picture with depth since 22 December 2026. **The Toy Room**: you've been shrunk (everything is ×30) and it is Saturday morning: a kid has turned the bedroom into a bowling alley with everything in reach. The lane is a flatwoven runner with felt arrows and dots, the 9 m pins stand on a sheet of plywood between building planks, pillows off the bed are the backstop under a painted cardboard BOWLING sign with fairy lights, and soft toys, peg people and a robot watch from stacks of picture books while the train brings the balls back. Sun comes in through two windows with dust in it. A wooden yardstick is the sweep; Beginner gets foam-noodle bumpers. **Starlite Lanes**: the interstate passed a desert town by, so it laid old alley boards down its dead main street and lit the biggest lane in the desert to make cars stop. Dusk after rain, neon in the wet boards: a diner, a motel, a filling station, the Roxy, pickups parked with their lamps on, mesas behind. The pins are fibreglass giants with neon collars and stand on their own reflections; a striped road barrier is the sweep; Beginner gets oil-drum bumpers. The camera glides down the lane to watch the pins, then back. |
| Tumble Tower | **Three scenes, each with its own builds.** *The Cliffside mine*: a vein of ore up a river gorge, followed bench by bench; log pads, lamplit adits, a water wheel and a headframe; you hit from inside a timbered adit. *The Ice citadel*: a glacier in steps with a citadel cut from its head; you hit from under an ice arch between two fires. *The Demolition yard*: a block of flats coming down floor by floor, a crane with its wrecking ball, a hazy city; you hit from a scaffold deck. Each is a picture with depth and the builds are live (`tools/minigames/knock-down/bake/`). |
| Wedge Ladder | Two scenes, look only, chosen on the start screen (22 December 2026; both pictures with depth, `tools/minigames/wedge-ladder/bake/`). **The Airfield** at sunrise: a wartime runway laid on a bench a river left, mist in its old channel, a watch office, hangars, old aeroplanes, balloons. **The Temple Court** in autumn: gravel raked by monks between two spurs, a stone sill and lanterns at each rung, red maples, a lit hall. Each rung's landing zone is live: the lit one is amber between two rows of lights, its boards lit and its number floating over it; reached ones are edged in green. The ladder HUD is a departures-style flight board whose rows double as a top-down strip with your landings. |

---

## Shared kit (every game)

| Piece | What it does |
|---|---|
| **Living targets** | A slow idle animation: rings spin and pulse, ducks bob, zombies shamble, windows flicker. |
| **Hit** | The target flashes bright and gives a short sparkle burst. Several hits in one shot chime at a rising pitch. |
| **Perfect zone** | Every target has a tighter center. A hit there gives a gold burst and **PERFECT**, worth double. |
| **So close** | A near miss shows **So close · 2 yd**, with a quick flash where it missed. |
| **Streak multiplier** | ×2 → ×3 → ×4 (max) on consecutive scoring shots. The badge glows hotter as it climbs, and a miss resets it. |
| **Score count-up** | Points roll up after each shot. |
| **Splash words** | One short word per big moment (PERFECT, SHAPE!, TRIPLE, STRIKE…). One at a time and brief. |
| **Run challenges** | Three optional goals shown at the start of each run. Each completed one is worth a star (max 3). |
| **End screen** | Score, stars, personal best, a **NEW BEST!** banner, and Play again. Bests are saved per game and difficulty. |
| **Players** | 1–4 players with names, **each with their own difficulty**, a turn banner and a live scoreboard (hot-seat). Bests are kept per difficulty. Shot games take turns. Survival games (`mode: 'run'`) give each player a full run in turn. |
| **Help** | A suggested club for each target, the corner map (top view, plus a side view where height matters), and live R10 or simulated swings. |
| **Feel rating** | The end screen asks "How did that feel?" with three buttons, **Too easy**, **About right**, **Too hard**: one tap, skippable, the same on every game. It rides on the round's play-data record. |
| **Play data** | Every shot's ask and outcome and each round's record go in the session record for tuning reviews (`kit.record(ask, outcome)`, `src/minigames/play-data.js`; the project's `claude/brief-play-data.md`). Each game's logic file has its tuning version `TUNE_V`: bump it whenever a tuning number changes. |
| **Test swings** | One small button opens the shared simulated-shot tool (`src/sim-tool.js`): club (Auto follows the game's suggestion), Normal / Punch / Stinger, a shape line to drag left or right, a swing-length bar (% of full, Full by default), **Ideal** (the exact shot) and **Hit** (a decent amateur *attempting* it). A dashed phantom line shows where it will fly; drag it left or right in the view to aim. Tapping a game's map (or picking a target) points the line there and sets the club and swing length that reach it. The crosshair beside the pill is **Auto-aim** (off by default): on, the game picks the swing length and direction to its target for you. R10 shots never use these settings. |

**Design targets.** What a decent amateur should manage on each level, from the simulations the games were tuned with. The tuning reviews (`tools/tuning/report.mjs`) measure real play on fair swings against them; the numbers live in `src/minigames/targets.js` (change them there and run `node tools/tuning/targets-doc.mjs --write`).

<!-- targets:start (generated by tools/tuning/targets-doc.mjs from src/minigames/targets.js) -->
| Game | Target | Beginner | Amateur | Pro | Tour | From |
|---|---|---|---|---|---|---|
| Shape It | Full shape threaded | 70% | 45% | 30% | 15% | A decent amateur's simulated swing (start σ 3°, axis σ 6.5°) at the suggested club |
| Golf Bowling | Average game | 136 | 120 | 89 | 72 | The simulated amateur at the suggested club, hitting a draw |
| Wedge Ladder | Reaches the top rung | – | 33% | – | – | Tuned so Amateur reaches the top about a third of the time; Beginner generous |
| Golf HORSE | none yet | – | – | – | – | results only |
| Carnival Booth | none yet | – | – | – | – | results only |
| Shooting Gallery | none yet | – | – | – | – | results only |
| Trouble Shooters | none yet | – | – | – | – | results only |
| Cannon Duel | none yet | – | – | – | – | results only |
| Photo Finish | none yet | – | – | – | – | results only |
| Spot Claim | none yet | – | – | – | – | results only |
| On a Roll | none yet | – | – | – | – | results only |
| Tumble Tower | none yet | – | – | – | – | results only |
| Island Hopper | none yet | – | – | – | – | results only |
| Zombie Siege | none yet | – | – | – | – | results only |
| Golf Zombies | none yet | – | – | – | – | results only |
<!-- targets:end -->

**Difficulty** changes one obvious thing per game, usually target size or tolerance, never the speed of moving things. Beginner should feel generous.

**Out of scope for every game:** card or slot reveals, unlockable cosmetics, boss stages, upgrade shops, crowd roars, announcer lines, fast-moving targets.

---

## 1. Shape It
Fly the ball through a set of rings tracing a shot shape.

- **Shapes**, chosen at random each turn from the level's list: Beginner straight, draw and fade; Amateur adds hook and slice; Pro and Tour add high and low. Each comes with a suggested club.
- **Gates and rings:** three per shape (rising, apex, descending), sized as a share of their distance. Beginner and Amateur fly through tall **gates** (two light posts and a crossbar standing well above the flight, with a line across the deck): only left and right count, so it's all start line and curve. Beginner gates are ~22 yd wide at 150 yd, Amateur ~13. Pro and Tour fly through **rings**, where height counts too: Pro ~14 yd across, Tour ~10. Each has a perfect centre (a gold band on a gate). A decent amateur's simulated swing threads a full shape about 70% / 45% / 30% / 15% of the time.
- **Scoring:** points per ring, perfect doubles it, and threading all three gives a **SHAPE!** bonus. Streak applies across shots.
- **Round:** 10 shots each.
- **Map:** the flight-plan screen: top and side views showing the rings and your tracer.
- **Scenes (look only):** the Launch Bay, Cloud Fiesta and The Fountains (the scenes table above). The game is identical in each, so a best counts whichever scene it was set in.
- **Challenges, e.g.:** thread a full shape · 2 perfects · reach ×4.

## 2. Zombie Siege (retired from the menu, 15 December 2026)
Zombies walk toward your fence. Your ball explodes where it lands. The field funnels in toward the fence (full width out deep, narrowing to stay within 32° of straight ahead), and each zombie keeps its lane, so none ends up at an angle you can't hit.

- **Difficulty = blast radius only:** Easy 20 yd · Normal 12 · Hard 7 · Nightmare 4. All zombies walk at a steady pace.
- **Field:** yard lines and flags every 25 yd plus a centerline. Zombies come in across the width, so aiming off-line spreads your shots.
- **Zombie types:**
  - Walkers.
  - Packs of 5–6 clumped together, the big-score targets.
  - Tanks: two blasts, and they glow red after the first.
  - Bloaters: when one dies it bursts and chain-kills anything nearby.
- **Scoring:**
  - Landing within ~2 yd of a zombie is a **DIRECT HIT** (the perfect zone), worth double.
  - Multi-kills: **DOUBLE**, **TRIPLE**, and **MASSACRE** for 5 or more.
  - Kills on consecutive shots build the streak. A blast that just misses shows "So close".
- **Waves:** a short summary between waves, and every third wave is a bigger horde.
- **Fence:** has hit points and shows damage. The run ends when it breaks. Score is time survived plus kills.
- **Power-ups:** supply crates only (repair, freeze for one shot, airstrike on one lane), grabbed by landing near one.
- **Challenges, e.g.:** a MASSACRE · reach wave 5 · pop a bloater chain.

## 3. Carnival Booth (retired from the menu, 15 December 2026)
An old-time shooting gallery downrange. *(Built: 4 cans, 2 boards in the gaps, 5 ducks gliding on a loop, the bell. Tickets are the score: small plush at 300, medium at 800, giant at 1,600. Knocking down every can scores a +200 row bonus.)*

- **Rows:** tin cans at ~75 yd, bullseye boards at ~120, a row of ducks on a rail at ~150, and the prize bell at ~210.
- **Ducks** glide slowly and steadily, so you aim ahead of them. Beginner shows a faint lead marker.
- **Scoring:**
  - Each row is worth more than the one before.
  - Board bullseyes and duck centers are the perfect zone.
  - Hitting the bell rings it with a big splash.
  - The streak builds on consecutive hits.
- **Round:** 12 shots each.
- **Prizes:** a ticket tally turns into a prize-shelf tier on the end screen (small, medium, giant plush). That's the star display.
- **Difficulty:** target size.
- **Challenges, e.g.:** ring the bell · 3 ducks · clear the can row.

## 3b. Shooting Gallery
Rhys on Carnival Booth: not enough targets for a pace-based online head-to-head; he pictured something much more like the Bass Pro Shops shooting gallery. The full design is the project's `claude/brief-shooting-gallery.md`. *(Blockouts of the Backwoods camp and the Old West town built 12 December 2026, chosen on the start screen; Carnival Booth stays until the Mechanical carnival scene replaces it.)*

- **One game, three scenes**: the Backwoods camp, the Old West town and the Mechanical carnival, 36 targets each (from about 50; Rhys, 22 December 2026). A scene is data (`src/minigames/gallery/<scene>.js`: its targets, the land the ball hits, built solids, booth) and the rules read only that (`src/minigames/gallery-logic.js`). Since 22 December each place is a picture with depth and each target a cut-out in front of it, both rendered from modelled scenes (`tools/minigames/shooting-gallery/bake/`), drawn by `scenes/gallery-scene.js`.
- **Targets** are upright plates facing the tee, hit by the ball in flight (no landing needed). The first plate crossed wins; rock, the cabin and the ground stop the ball and score nothing. The glowing dot is the middle 35% (Proposed). Every target has a gag on the spot (pop, spin, flip, swing, rock, shake), then falls. Three to five surprises a scene and one hidden target with no dot (the shy one, two eyes in a cave).
- **Solo:** six minutes on the clock; a target you hit is spent, so they thin out as you go. Every target pays once, a hit on its dot doubles it (a later dot tops a plain hit up). Challenges: set off 3 surprises, hit a target on every set piece, hit 12 targets.
- **Same room:** 2-4 players in turns from the one mat, three minutes each on a chess clock. A hit claims a target, a rival's hit steals it, a hit on the dot takes it and locks it for good. You score the targets you hold at the end; it ends early if every target is locked. Claims read without colour (the player's number, a padlock when locked).
- **The race online** (Decided in outline): all players at once on their own devices, 6 minutes (Proposed), in the rooms Online part B builds. Not built yet.
- **Difficulty:** target size (1.3, 1.0, 0.78, 0.6), grown from each plate's foot. Nothing moves fast.
- **Hit odds** with the real solids (`node tools/gallery/odds.mjs`, the decent amateur at each target): about 30% of swings hit something at Amateur (21% the target aimed at) in every scene, 41 to 46% at Beginner sizes (26 to 33%). Today's Tin Gallery: about 15%.

## 3c. Trouble Shooters
A co-op triage game: trouble breaks out, grows and spreads, and you land a ball on it. *(Built 12 December 2026; The Dam added and local play made one player on 13 December; all three scenes redrawn on 22 December. Rhys's picks are in the project's `claude/trouble-shooters-picks-2026-12-12.md` and `claude/status-trouble-shooters-dam.md`; the timings and points below are proposals to tune from play.)*

- **Scenes** on the start screen: **Greenkeeper's Nightmare** (gophers on twelve greens), **Wildfire** (fire in twelve sectors round a town) and **The Dam** (leaks in twelve bays of a dam's face). More may follow, each with one small mechanic of its own.
- **Trouble** starts small and grows through three stages, 25 s each. At the third it sends a trail to a neighbouring spot, and 25 s later it is there too.
- **Your ball:** land on a spot to knock its trouble down a stage; land on its heart (close to the gopher; the middle of a fire) to clear it; land on the quiet spot a trail is heading for to cut the trail off. It counts where the ball lands.
- **The end:** when trouble reaches what you are protecting. Gophers tunnel inward from the outer greens to **the Island**, the championship green. Fire reaches **the town** from the three sectors on its edge. Leaks start in the dam's outer bays and crack inward to **the keystone**, reached from the four bays beside it; the keystone is not a target, and a ball on it does nothing (Rhys's pick).
- **The fix:** a ball that is going to land on trouble turns into the scene's fix as it comes in, and bursts where it lands: a water balloon (Wildfire), a glob of cement that patches the bay (The Dam), a mallet (Greenkeeper's Nightmare, *Proposed*). A miss stays a golf ball.
- **Losing:** the view turns to what you were protecting for about five seconds before the end screen: the town catches fire house by house; the keystone blows out and the lake pours through the dam; gophers pop up all over the Island (*Proposed*).
- **Scene mechanics:** a gopher can be hit on the full, which also rattles the gophers next door. Fire spreads uphill first, then downwind (the windsock shows the wave's wind), and a 16 m bullseye pad 234 yd out calls in the tanker: small and medium fires go out, the biggest drop to small, and it reloads for three minutes. The dam's face slopes so the ball lands on it (a sheer wall was hit by 18% of simulated Amateur swings, the sloped face by 63%); its special target is the cement barge's hopper, 9 m across and about 119 yd out on the pool, which pumps grout into the wall with the tanker's effect and takes three minutes to mix the next batch.
- **Waves:** two troubles, one more each wave (half as many again with two or more players, once there is co-op), a 20 s calm once everything is clear. Endless.
- **Players:** one at this device (Rhys, 13 December 2026: the clock runs in real time, so taking turns in the same room makes no sense); the clock runs while you are over the ball or it is in the air. Co-op with other people is online only, on one shared field; computer partners can be added when playing locally. Both are still to build. In The Dam, online partners split across the two ledges (players 1 and 3 on one, 2 and 4 on the other).
- **Difficulty:** the size of the landing areas.
- **Scoring:** clearing pays 100 plus the spot's yards, double on the heart; a knock-down 50; a cut-off 100; the tanker 200 plus 100 a fire.
- **Challenges, e.g.:** reach wave 4 · clear 8 · land 3 on the heart · cut off 2 trails · clear one past 200 yd (not offered in The Dam, whose farthest bay is 198 yd).

## 3d. Photo Finish (was Carnival Derby)
A race, not a turn game: you against one to three computer racers, first to 12. *(Built 13 December 2026 from the three mock-up books in `tools/minigames/derby/out/`; rules in `src/minigames/derby-logic.js`. The numbers are the books' proposals, not yet tuned from play.)* Scenes are picked on the start screen, each with its own twist:
- **The Derby:** land on your ring, 140 yd out (16 yd across at Amateur). Gold dot +3, inner ring +2, outer ring +1; your horse runs that many spaces.
- **Clown Splash:** fly a 150 yd shot into your clown's mouth (the mouth is 130 yd out and 14 m up; only the mouth counts, the face stops the ball). Hits in a row pay +1, +2, +3 and swell your balloon; a miss breaks the stream back to +1. The balloon pops at 12.
- **Lift-off:** three fuel pads in order (130, 155 and 190 yd at stock distances, scaled to the player's own distances), four pumps a stage: on the pad one pump, its centre two. Further pads are bigger and tipped more toward you. Fill all three and the rocket goes.
- **Rivals:** Rookie, Regular or Sharp (their scatter is 1.45, 1.05 or 0.8 of the simulated amateur's), swinging real simulated balls down their own lanes about every 20 s. Their clock runs only while you are over the ball or it is in the air.
- **Players:** one at this device (a real-time race makes no sense in turns); racing friends is to be online, not built.
- **Difficulty:** the size of your own target (Beginner 1.4x across, Pro 0.7x, Tour 0.47x); the rivals' targets stay at Amateur.
- **Scoring:** 50 a space, 25 more for a swing's top score, 500 for the win plus up to 300 for pace; 200 or 100 for second or third.
- **Challenges:** win the race · two top scores in a race · score on 4 swings in a row · finish in 10 swings or fewer.

## 3e. Cannon Duel
A duel in real time: you against the computer, each knocking down the other's fort. *(Built 14 December 2026 from the three grey-box books in `tools/minigames/cannon-duel/out/`; rules in `src/minigames/cannon-duel-logic.js`. This is the Classic game; Custom loadouts (fort, armament, perk) come later. The numbers are the books' proposals, not yet tuned from play.)* Scenes are picked on the start screen, each with one twist:
- **The rule:** their fort is six pieces and a gun. Fly your ball into a piece and it comes down (hit in the air, like a Shooting Gallery plate; where the ball would have landed doesn't matter). Any order. When the six are down the gun is in the open; hit it to win. A fallen piece lets the ball through, and a ball that meets another standing piece first takes that one.
- **Hill forts:** two bastions and a gatehouse in front (118 to 132 yd), two towers behind (145, 155), the keep (165), then the cannon on the keep's rubble. Wedge to 5 iron. No twist.
- **Pirate bay:** her bow, gun deck and stern castle along the hull (122 to 163 yd), three masts over them. The ship rides a 4 m swell on a 14 s beat and her sails sway 2.5 m; a piece's yardage is where she sits level. Wedge to 7 iron.
- **Space battleships:** prow, hangar bay and engines along the hull, the forward turret, bridge tower and sensor mast above. Two asteroids drift across between you and come round again; a shot that meets one is stopped. A target's yardage tag turns amber while one is on its line.
- **The yardage on each piece** is what it plays in flat yards (height counted), to the nearest 5; the lit tag is your target. A tap on a piece, or on the corner map, changes it; with no pick the game offers the likeliest piece standing.
- **The computer** (Rookie, Regular or Sharp: 1.5, 1.0 or 0.7 of the simulated amateur's scatter) swings real simulated balls at an Amateur-size copy of your own fort and knocks your six pieces down in a fixed order, then your gun. It swings at your pace: the middle of your last five gaps between swings (12 to 45 s, 20 s before you have swung twice), give or take 15%. Its clock runs only while you are over the ball or it is in the air.
- **Your own fort** shows its damage round your view (a tower, the bunting, a rail, a pillar) and on the corner map: them above, you below, a block a piece.
- **Players:** one at this device; duelling friends is to be online, not built.
- **Difficulty:** the size of their pieces (Beginner 1.5x, Pro 0.72x, Tour 0.52x; a piece grows up from its foot, and the aim stays at the plain piece's middle, so an easier level never asks for a longer club).
- **Scoring:** 100 a piece, 250 for the gun, 500 for the win plus up to 300 for pace.
- **Challenges:** win the duel · knock down 3 in a row · win with 3 of your own still standing · win in 10 swings or fewer.

## 3f. Spot Claim
Claim the board. Rhys's picks, 15-16 December 2026 (the project's `claude/status-spot-claim.md`; the two grey-box books in `tools/minigames/spot-claim/out/`).

- **The board:** nine spots, 3x3, 30 yd apart, level. A raised tee in the middle of each side, 145 yd from the board's centre and 25 m above it, so every tee sees rows at 115, 145 and 175 yd and columns 30 yd left, centre and right. Your far row is the near row of the player facing you.
- **Claiming:** land in a spot and it is yours. Land in a rival's spot and you steal it. **Nothing ever locks.**
- **Winning:** three in a row wins at once. The backup is most spots held: after six minutes in real time, or after twelve swings each in turns. Level on spots is a draw.
- **Spot size is the hitter's own:** Beginner 20 yd across, Amateur 14, Pro 10, Tour 7, on the same centres (the spots are redrawn for whoever is up). A hit on a spot's centre (the middle 40% of its side) is PERFECT and worth double points, and does nothing else.
- **One player:** real time against one, two or three computer rivals (Rookie, Regular, Sharp), who hit real simulated balls from the other tees about every 20 seconds; their clock runs only while you are over the ball or it is in the air. Player 1 faces player 2, player 3 faces player 4.
- **Two to four players at one device:** turns from the one tee.
- **Aiming:** the game rings the spot it suggests (finish your line, else take the open third of a rival's, else build); tap the board in the corner to pick another.
- **Points:** 100 a claim, 150 a steal, double on a centre, 500 for the win plus up to 300 for pace; the usual streak.
- **Challenges:** win the board · steal 2 spots · hit 2 spot centres · claim the middle spot · hold 4 spots at once · win in 6 swings or fewer.
- **The book's numbers** (the game's physics and its amateur miss, a 25 m drop): an Amateur lands in the spot aimed at 57% of the time on the near row, 39% on the middle, 29% on the far; two Amateurs make a line in about 5 swings each. Not yet tuned from play.
- **Look (all three redrawn place first, 22 December 2026):** each place has one cause, is modelled and rendered once, and stands behind the live game as a picture with depth; so is the board in every state it can be in. **The Game Table:** a wet afternoon, a games night left half finished, and the cat has walked across the lot of it (half the dominoes down, a king over); lacquered pegs spring up out of their spots; rain runs down the panes and the cat flicks its tail. **The Tournament Grounds:** the king's road comes to a river, the castle holds the crossing from the scarp the river cut, the town grew on the road and the tournament is on the meadow; a pavilion turns your colour and its pennant runs up; the crowd is on its feet at a claim. **The Lost Chessboard:** the ground under a giants' court was hollow and fell in, and rivers have been falling in after it since; a tile turns your colour from where the ball lands, and the birds go up. Each scene keeps its own quiet sounds (art pass 1, 17 December).
- **Not built:** friends online in real time (the rooms take turns only).

## 3g. On a Roll
Co-op: roll a giant snowball through rings of fire on a snowfield. The first of the co-op concepts Rhys picked (18 December 2026; the project's `claude/status-big-push.md`, grey-box book 1 in `tools/minigames/on-a-roll/`).

- **The field:** a snowfield on Rimeholm's glacier at dusk, about 156 x 124 m, its corners rounded, sunk in a pit with an ice wall along the top of its banks (a low kerb in front of each ledge). The floor is flat (Rhys, 18 December 2026: "no undulation on the bottom. Its already a hard enough game"; book 1 had bumps up to 3 m and a low crown). Two ledges 14 m up face each other across it, 140 yd from the middle; you play from one, your partner from the other.
- **No hazards** (Rhys, 18 December 2026, after the first build: the challenge is only moving it). The long banks rise 14 m, the ends 7 m (so the tee still sees the floor), and every bank is steep enough at its foot that the snowball rolls back down. A ball landed up the bank, or over the top, behind the snowball pushes it back off the wall.
- **In front of each ledge** the ground stays down at the pit's rim (Rhys, 22 December 2026), so the whole floor shows from the tee, on a phone and on a projector.
- **The snowball:** 28 m across (R 14 m) and it never grows. It rolls on the snow with a little friction and comes to rest in a few seconds.
- **The shove (Rhys's rule):** land within 38 m of the snowball's middle and it rolls away from where your ball landed; full strength inside 26 m, fading to nothing at 38. Hit it in flight and it rolls further, along your shot. The reach is small and the ball big so that one player alone can only push it away from themselves: getting it round a corner takes the other ledge. Difficulty scales the reach (Beginner 1.25x, Amateur 1, Pro 0.88, Tour 0.76).
- **The shield:** a shot aimed past the snowball hits it on the way down, up to about 32 m past its middle, so the game won't suggest a spot behind it.
- **Rings:** seven rings of standing stones; one is lit (fires and a warm glow), the next shows blue. Rolling it through the lit ring scores and lights the next.
- **The clock:** 3:00 to start, and every ring adds 2:00 (shared between two people at one device in real time; a full 2:00 in turns). It runs only while someone is over the ball or it is in the air. Endless: the run ends when the clock does.
- **One player:** real time with a computer partner on the far ledge (Dusty: Rookie, Regular or Sharp), who swings every 17-23 seconds while the clock runs; or Solo, with no partner, using the walls to bring it back (Rhys, 18 December 2026).
- **Two players at one device:** turns, one on each ledge (the view changes ledge with the turn).
- **Aiming:** the game rings where it suggests landing (a gold ring, with the reach drawn round the snowball); tap the map in the corner to pick another spot. The map shows your yards to the near edge of the reach, the snowball's middle and the far edge.
- **Points:** 100 to everyone for each ring, 50 more to whoever sent it through, 20 for a hit in flight; the usual streak.
- **Challenges:** roll it through 3 rings · roll it through 6 rings · send it through a ring yourself, twice · hit the snowball in flight · hit it in flight 3 times · push it off the wall twice.
- **The numbers** (`tools/minigames/on-a-roll/odds.mjs`: whole runs with the game's flights and the amateur miss, 30 runs, Amateur, with the pit and the flat floor): two facing ledges make about 12 rings a run (2 to 27) in 15 minutes, 7.3 swings a ring; two on one ledge 1.6; one alone 1.0. With the old bumps it was 3.5, 1.3 and 1.0. Not yet tuned from play.
- **Scenes, look only** (Rhys, 18 December 2026, grey-box book 2; the same rules everywhere, so bests are shared; the start screen's Scene choice): **The Snowfield**; **The Pinball Table** (a table the size of a town at night in an arcade: the pit a sunken bowl in the playfield, the big ball a satin chrome pinball, the banks steel aprons, the wall a rubber rail, the rings big round lamps in the floor (Rhys, 22 December 2026: no posts); bumpers, top lanes, a ramp, ROLL targets and the backbox round it); **The Hamster's Tank** (a hollow in the bedding of a giant tank on a sunny day: a hamster running in a clear ball that tumbles him once when it's hit in flight, wood shavings, a palisade of sticks, sunflower seeds round the rings with carrots on the lit one; the wheel, the bottle, the bowl and tubes round it, the bedroom through the glass).
- **Not built:** friends online, sounds of its own.

## 3h. Tumble Tower
Knock down the goblins' timber builds. Rhys's idea (16-18 December 2026; the project's `claude/status-knock-down.md`; grey-box books 1-6 in `tools/minigames/knock-down/`).

- **A build** stands on one of the scene's pads: towers of timber legs and decks, crates, kegs, loads hung on ropes, carts, stone blocks and counterweighted arms (a catapult, a see-saw, a swinging log), with goblins on it. Your ball comes in where its flight reaches the pad and the build falls in real rigid-body physics (cannon-es, vendored), at twice real gravity.
- **A goblin is out** when your ball passes close to it, something heavy hits it, it falls 1.5 m or is shoved 4 m, or it leaves the pad; when most of the build is down the rest run, and the last one runs once half of it is; you see them jump down and sprint off the front of the pad, with a word saying why. Every goblin out clears the build.
- **Ways in:** knock out a bottom leg and what it carries comes down; a powder keg blows up and sets off kegs near it; a ball through a rope drops what it holds; an arm fires when its rope is cut, its prop knocked out or its basket hit. The prompt names the best way in and the yards it plays; tap a piece to aim at it instead.
- **Endless run** (Rhys's pick): builds start small and grow (three of each size, then the biggest, with a set piece every fifth from the 10th); the bank starts at 8 balls, a clear gives 2 back (3 for a one-ball clear) and from the 6th build one fewer. The run ends when the balls run out.
- **Race to 3:** you and Grub, the computer (Rookie, Regular, Sharp), clear the same three builds, each on your own copy, both hitting when ready (his clock runs only while you aim or your ball flies). First to clear all three wins.
- **The camera** glides in close for the fall and back for the next ball (Rhys's pick).
- **Difficulty** scales the build and the ball: Beginner builds are bigger and the ball breaks through more timber; Tour builds are small.
- **Points:** 100 a goblin, 250 a clear, 250 more for a one-ball clear, 1,000 for winning a race.
- **Challenges:** clear a build with one ball · set off 3 powder kegs · cut a rope · set off an arm or a boulder · clear 5 builds · knock out 25 goblins.
- **Scenes** (Rhys's picks, 18 December 2026; grey-box book 7): each has its own materials, builds, creature and bests, chosen on the start screen. **Cliffside mine**: timber, rock, crates, powder kegs; goblins; Grub in the race. **Ice citadel**: ice shatters at a touch and the ball carries on through it, packed snow swallows the ball, everything is slippery, frost bombs; little yetis; Frost in the race. The gentle scene (Rhys's pick: keep it easy). **Demolition yard**: concrete takes two hits unless it's marked cracked (a red X), steel never breaks, the ball goes through glass, gas bottles; gremlins in hard hats; Grit in the race.
- **Not built:** the other scenes on the shortlist (Ancient ruins, Container port; the Haunted manor later), Online boards per scene, friends online, several players at one device, sounds of its own, tuning from play.

## 4. Island Hopper
Hop across floating islands without falling into the clouds (or leaf to leaf over a pond, or cap to cap through a wood at night: the Scene choice, look only).

- Each hop offers 2–3 next islands at different distances. Farther islands are worth more, which adds risk and reward.
- **Landing:** land and stay on the island to continue. A glowing pad at each island's center is the perfect zone. A miss off the edge shows "So close · 3 yd".
- **Lives and streak:** 3 lives. The streak builds on consecutive landings, and islands get smaller the further you go.
- **Difficulty:** island size.
- **Challenges, e.g.:** reach island 10 · 3 perfect pads · take a long hop.

## 5. Golf HORSE
Call a shot and make the others copy it. 2–4 players.

- **Targets:** seven Topgolf-style LED rings at 60, 90, 120, 150, 180, 210 and 240 yd, each with its own color, flag and bullseye. The 240 is the **Hoop**, under the giant driveway hoop. Any ring a ball lands in lights up (flash, fast LED chase, sparkles, chime), called or not.
- **The call**, made on the basketball scoreboard: a target ring, a shape (Any, Straight, Draw or Fade) and a height (Any, High or Low). Shape is read from the spin axis. High and Low compare the apex with a normal shot to that target, and the board shows the line (e.g. APEX ≥ 96 FT).
- **The setter** must make their own call. Make it and everyone else has to match it, and the setter calls again. Miss it and the call passes to the next player, with no letters.
- **Matching:**
  - Land in the ring with the right shape and height: **MATCHED** (or **PERFECT MATCH** in the bullseye, 40% of the ring).
  - A miss earns a letter, which stamps onto the scoreboard, plus "So close · 3 yd long" style feedback.
- **Difficulty:** each player's ring size (about 20 / 15 / 11 / 8 yd across at 150 yd) and how clearly a shape or height has to show.
- **Word length:** HORSE, or PIG for a quick game. The last player standing wins (after 24 made calls, fewest letters wins).
- **Scoring (bragging rights):** a made call or match is worth 100, +50 for a shape, +50 for a height, double in the bullseye. The setter gets 150 for each player they stump. The usual streak applies. A ball that drops through the giant hoop's rim is a **SWISH!** (+300).
- **Solo:** Dusty, the kid from down the street (from the next farm over, on the farm), joins as a computer player (with his own difficulty) and swings like a decent amateur.
- **Challenges** (per player)**:** stump everyone on one call · 2 bullseyes · win without a letter · match 3 calls · make 3 of your own calls · make or match 2 draws or fades · a High or Low call · land in the Hoop.

## 6. Golf Bowling
Giant pins down the fairway. Ten frames, real bowling scoring.

- **Pins:** about two-metre pins at the end of a fairway "lane". The ball lands, rolls into the pin deck and knocks pins, which topple into their neighbors.
- **Scoring:** a strike is the perfect zone. Splash words: **STRIKE**, **SPARE**, **TURKEY**, plus split names. "So close" on 9-pin frames.
- **Streak:** bowling scoring is its own multiplier, so the streak badge here tracks strikes in a row.
- **Difficulty:** lane length (85 / 110 / 130 / 150 yd). The first build used 100 / 140 / 180, but flying the ball into the pins (instead of rolling it in) exposes an amateur's spread: at 180 yd about a third of first balls missed the rack.
- **Tuning:** forgiving roll, because the R10's spin reading drives the bounce.
- **Challenges, e.g.:** a strike · pick up a split · score 120+.
- **Built:** fly it into the pins. The flight is the physics, so the ball's real speed and entry angle reach the pins: pins fly as hard as they're hit (a low, hot punch explodes them, a soft wedge tips them over), and a draw curving into the 1-3 pocket (or a fade into the 1-2) carries better than a straight ball, which the head pin knocks off line, like a hook in bowling. A ball that lands short rolls in on the rug, which soaks up most of its speed (ignoring spin), so it's a weak bowl. A small top-down rigid-body sim (`bowling-logic.js`) does the pin action: the ball shoves the pins it meets, a falling pin sweeps whatever it tips into, and pins bounce off the side rails. Simulated and ideal shots use the club and shape chips (a longer club is hit as a knockdown punch), so the mechanic can be tried without an R10. Beginner 85 yd with bumpers and a guide line, Amateur 110, Pro 130, Tour 150 with heavier pins. Splits are named (the bedposts, the big four, Greek church…). Converting a split is very rare with a golf ball, so it's a celebrated splash rather than a challenge. The simulated amateur (suggested club, draw) averages about 136 / 120 / 89 / 72; going two clubs longer for a low punch averages 137 / 114 / 106 / 84.

## 7. Wedge Ladder
Climb a ladder of carry distances with your wedges.

- **Rungs:** 40, 50 … 120 yd (difficulty sets the range). Each rung is a glowing landing band on the ground with its number.
- **Bands:** Beginner ±5 yd (40–100), Amateur ±4, Pro ±3, Tour ±2 (40–120). Within about 1 yd is **PERFECT**. Distance is carry measured straight down the runway. (Tuned so Beginner is generous and Amateur reaches the top about a third of the time.)
- **Moving:** a hit climbs a rung and a miss drops one, with "So close · 1.5 yd long" feedback. A ladder HUD on the side shows where you are.
- **Round:** 15 shots each. The score is your highest rung plus perfects, and the streak builds on consecutive climbs.
- **Challenges, e.g.:** reach the top · 3 perfects · no drops.

## 8. Glass Tower (never built; Tumble Tower took its slot, §3h)
Smash the windows of a glass skyscraper.

- **The tower** stands about 160 yd out. Windows are lit, and higher floors are worth more. The ball has to still be in the air at the tower to hit a window, so club choice and height matter.
- **Hits:** a window shatters with falling glass and flashing alarm lights. Clearing a whole floor is a bonus.
- **Gold windows:** one or two rotate around the tower as the perfect zone.
- **So close** shows when you miss a lit window by a little.
- **Round:** 10 shots each, and the streak builds on consecutive breaks.
- **Map:** a side view shows your flight against the tower face.
- **Difficulty:** window size.
- **Challenges, e.g.:** break a gold window · hit the top floor · clear a floor.

---

## 9. The zombies game (working name "The Long Night"; being built)
In the spirit of Call of Duty Zombies, separate from Zombie Siege (which stays as it is). The full design is the project's `claude/brief-zombies-game.md`. You hold an old arcade in an abandoned amusement park at night, hitting from range mats at its windows as zombies come in rounds; your ball explodes where it lands, blasting bigger the faster it leaves (about 4 yd at 60 mph to 14 at 150). No win: the score is the round reached. Long kills pay more (60 inside 75 yd, 90 to 150, 130 beyond; +40 landing within 2 yd), points buy balls, perks and doors. Zombies that reach a window are cleared by one accurate pitch onto that window's contraption target out in its field (a breaker switch, gas jets, a dropped gondola, a runaway coaster car), re-armed at the window for points.

**The agreed exception (Rhys, December 2026):** this game has an upgrade shop, random reveals (the mystery box) and a tone between light gore and full CoD, against the rules above. Everything else holds: nothing fast-moving, nothing that depends on punch or flop shots, minimal UI, landscape-first, simulated shots only through the shared tool. It uses the kit in `'run'` mode with `multiplier: false`, `clubLabel: false` and `recordClub: false` (you switch clubs constantly, so no club label or picker, and its shots go in the session record with no club; mode 'game' keeps them out of My game). Stages 1 and 2, the core and the economy (ball machines and twelve special balls, two slots, perks, doors to the wing and the loft, the claw machine, the High striker), are on its own page (`zombies.html`), not on the menu yet.

---

## Build order
1. **Shape It plus the shared kit:** the mini games menu, players and turns, difficulty, run challenges, splash words, the end screen and bests.
2. **Zombie Siege.**
3. **Island Hopper** (reuses The Aerie's islands), then **Golf HORSE**. *(Done.)*
4. **Carnival Booth**, **Wedge Ladder**, **Golf Bowling** *(done)*; Glass Tower dropped for **Tumble Tower** *(a blockout, 18 December 2026)*.
6. **The Shooting Gallery**: the Backwoods camp blockout *(12 December 2026)*, Rhys's play notes, its art pass, then the online race, then the Mechanical carnival (replacing Carnival Booth) and the Old West town.
5. **The zombies game**, in four stages: the core and the economy *(stages 1 and 2 built, 10 December 2026)*, the threats, the menu and its art pass.
