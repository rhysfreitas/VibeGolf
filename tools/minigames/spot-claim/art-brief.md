# Spot Claim: art brief (art pass 1, 17 December 2026)

Rhys: "We can do an art pass on these three scenes. Adding detail to stuff. Let's make sure to consider the whole
scene and not leave stuff out." The rules, the board, the tees and every spot are unchanged: this is look and sound only.

## The Game Table: a rainy day indoors
- **Feel**: a wet grey afternoon outside, lamps on and a fire going inside. Cosy, a little dim at the edges, warm on the table.
- **Palette**: wallpaper sage `#c3cbb6` with a cream leaf, wainscot `#e4dccb`, oak `#8b5a36`, beams `#5a3d27`, curtain `#8f4136`,
  rain sky `#8d97a1` to `#aab2b6`, lamp light `#ffdcaa`, fire `#ff9040`.
- **Materials**: floor boards with grain and knots; panelled wainscot under a rail; a patterned paper; ceiling beams, a cornice
  and a ceiling rose; brass on the lamp.
- **Light**: a warm key straight down from the hanging lamp, a cool grey fill from the windows, a flickering point light at the hearth,
  soft glows on every lamp, a pool of light on the table top.
- **Life**: rain running down the panes in two layers; the fire licking; the long-case clock's pendulum; two goldfish in a bowl on
  the shelf; the cat asleep on the armchair (it breathes, its tail twitches); steam off the tea; the hanging lamp sways after a claim.
- **Added things**: a coat stand with wet coats, an umbrella stand and its puddle by the door, a log basket, a hearth stone and fender,
  a second rug, a globe and more books, a window in the door wall so two tees look at the rain.
- **Sounds**: rain on glass, the fire's low roar and spits, tick-tock, far thunder, a gust, the cat's purr; a peg knocked home on a claim;
  a music box on a win.
- **Avoid**: real brands on the other games; a dark room (the board must read as well as before).

## The Tournament Grounds: Cannon Duel's hill forts
- **Feel**: the same storybook country as the hill forts, on a fine afternoon: warm limestone, madder roofs, tended fields.
- **Shared kit**: `duel-forts-art.js` (ashlar laid 3.6 m a repeat, scaled roofs with a flared skirt and finial, arrow loops, sheep, flocks,
  chimney smoke, cloth that stirs) and `duel-forts-land.js` (three mountain ranges, cumulus, lumpy trees, buildings from the facade atlas),
  both now taking options so they go all the way round a scene (`full`, `cz`, `y0`, `scale`, `near`).
- **Palette**: limestone `#d8ccb0` / `#c9bea3`, madder roof `#a8392e`, slate `#5f6670`, grass under a fine detail texture.
- **Landmarks, one behind each side**: the castle (curtain wall with merlons and loops, six round towers with corbels and conical roofs,
  a gatehouse with a portcullis and banners, the keep and four turrets, halls, moat, bridge, the rock it stands on); the village
  (real houses, the church, a windmill with lattice sails, farms out in the fields); the abbey (buttresses, lancets, a tower and spire);
  the watchtower on a crag of real rocks over the lake.
- **Life**: the stands sway, and everyone jumps when a spot changes hands; sheep, two flocks, a falcon turning over the field;
  smoke from the chimneys; banners, flags and bunting stir; the windmill turns; boats on the lake.
- **Sounds**: the crowd's murmur, wind, a herald, hooves down the tilt, the church bell, a hawk; a cheer and a short call on a claim
  (louder for a steal); a fanfare on a win.
- **Avoid**: anything standing in a lane or within 560 m of the board's centre that isn't the tournament itself.

## The Lost Chessboard: a misty morning, sun shafts
- **Feel**: early, still, gold light coming in low through the canopy; the cliffs stepping back into warm haze.
- **Palette**: haze `#eae4c8`, sun `#ffdca0`, shafts `#ffe2a0`, leaf greens `#39683a` to `#7a9c3e`, fern `#5f9a4a`.
- **Vegetation**: jungle trees with buttressed trunks and round lumpy crowns shaded darker underneath; tree ferns with real fronds;
  ferns and broad leaves over the court and under the trees; palms leaning out of the canopy.
- **Sky and light**: a low gold sun, thicker fog (180 to 2,700 m), thirteen crossed sun shafts down onto the court, drifts of mist
  in the basin and low round the court's edge.
- **Life**: five macaws wheeling over the basin; butterflies over the board; a monkey on the fallen rook, looking about; the falls;
  and on a claim a flock bursts up out of the trees on that side.
- **Tees**: the rook tops are worn stone in the player's colour with an inlaid ring and moss.
- **Sounds**: the falls, insects, macaws, a whistling bird, a tree frog, a howler far off, stone rattling down; a slab turning over and
  wings on a claim; a gong on a win.
- **Avoid**: haze so thick the far spots lose contrast.

## Rhys's picks (17 December 2026)
- Game Table: **Rainy day indoors**.
- Tournament Grounds: **Match Cannon Duel's hill forts**.
- Lost Chessboard: **Misty morning, sun shafts**.
- Life: **things that move, animals, a reaction when a spot is claimed, sounds for each scene** (all four).

## Cost (software frames at 844 x 390, before and after on the same machine)
Game Table 166 to about 237 ms (133 draws, 36k triangles); Tournament Grounds 229 to about 331 ms (268 draws, 467k);
Lost Chessboard 337 to about 482 ms (269 draws, 519k). Not measured on a phone. Cloud shadows on the Tournament Grounds' land
were tried and left off (they cost another 90 ms).

## Not done in this pass
The tee towers on the Tournament Grounds (deck planks only), the pavilions on the spots, the tents and stalls; the Game Table's
other games and its tee boxes; the Lost Chessboard's pieces, wall and cliffs (lit and hazed differently, not rebuilt).
