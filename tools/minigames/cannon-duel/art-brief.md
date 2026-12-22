# Cannon Duel, the hill forts: art brief (pass 1)

> 22 December 2026: all three scenes were redrawn place first as pictures with depth; `bake/README.md` is the brief for
> what the game draws now. This one stays for its palette and its picks (Spot Claim still uses the forts' kit).

16 December 2026. No reference photos from Rhys, so this is researched. He approved the grey-box's
look ("good as drawn": the clear afternoon, storybook stone, their fort's distance and size), so the pass
keeps the composition and every piece's box and makes what is there read as built, lived in and lit.

## The feel
A storybook siege on a fine afternoon: two proud little forts, bright banners, a peaceful valley between
them that has no idea. Chunky and friendly, not grim. Readable first: each of their seven pieces must
still stand out as its own shape at 120 to 165 yd on a phone.

## Palette (a little desaturated; tones multiply the textures)
- Warm limestone, sunlit `#cdbf9f`; in shade `#8f8a7c`; weathered foot and streaks `#6f6a5c`
- Their colour, madder red `#a8392e` (roofs, banners, shutters); yours, woad blue `#2f5f9e`
- Roof slate `#55606e` under the colour on the lower courses; timber `#6b4a2e`, dark timber `#3f2b1c`
- Meadow `#7fa35a`, field gold `#c9b45f`, hedge and wood `#4f7a45`, far hills `#9fb6c4`
- Sky zenith `#5f97d6`, horizon `#cfe2ee`, cloud shade `#b9c4d2`; river `#5f8fb0`

## Materials, with their real size
- **Walls:** coursed limestone ashlar, courses about 0.45 m, blocks 0.6 to 1.1 m long, a few darker and
  a few paler blocks, lime mortar a shade lighter. Bigger quoins at corners and round openings. A darker
  damp band over the bottom 1.5 m, rain streaks under every merlon and sill, pale lichen blotches high up.
  Real castles pair dressed ashlar faces with a rubble core, which is what shows where a piece has fallen.
- **Tops:** merlons 1.1 m wide with a sloped cap; a corbel table or timber hoardings under the towers'
  parapets (the wooden galleries Carcassonne's towers carry); arrow loops as dark slits with a cross arm.
- **Roofs:** conical "witch's hat" caps in overlapping scales, the fort's colour fading to slate at the
  eaves, a finial and pennant.
- **Timber:** the gate's portcullis and plank doors with iron straps, hoardings, a drawbridge, your gun
  deck's carriages and tools.
- **Your deck:** worn flagstones about 0.9 m, moss in the joints, scorch by the guns.
- **Ground:** meadow with mown strips and flowers close by, field strips in three crops, hedgerows, a
  chalky track, the hill under their fort terraced with a rock outcrop showing through.

## Vegetation
Ivy up the shaded side of two or three pieces of their fort (never over an arrow loop or a banner), grass
tufts along wall feet, round oaks and a few poplars in the valley, orchards in rows by the village,
reeds on the river. Nothing taller than a hedge within the ball's lane.

## Sky, light, weather
About four in the afternoon, the sun high left and a little behind you, so their fort is lit on its face
with soft shadow on its right flanks. Fair-weather cumulus with flat grey bases, their shadows drifting
slowly over the valley. A pale blue haze from 250 m so the far hills step back in layers.

## Life and details (a few, none in the lane)
Chimney smoke in the village, the windmill turning, a flock over the valley, sheep in one meadow, a cart
on the road, a boat on the river; banners and pennants that stir; a wisp of smoke from each gun that has
just fired; lookouts as tiny figures on their towers that duck when a piece is hit (maybe).

## Landmarks
Their keep's tall banner; the village church spire and the windmill, both already there.

## Avoid
Grim grey or ruined stone before anything has been hit; mud, gore, night. Texture at the wrong scale
(blocks metres wide, or a fine grid). Anything that hides a piece's outline or a yardage tag.

## References
- Cité de Carcassonne (en.wikipedia.org/wiki/Cité_de_Carcassonne; worldhistory.org/image/8860):
  conical slate tower roofs added in the 19th-century restoration, timber hoardings along the tops.
- worldhistory.org/Medieval_Castle and its illustrated glossary: ashlar in even courses, arrow loops with
  a cross slit, curtain walls and towers, the keep.
- Herefordshire "Building a castle": dressed ashlar outside, rubble and mortar core.
- 80.lv "Dead End" stylized environment notes: chunky geometry, bigger shapes with less surface noise,
  a hand-painted look.

## Rhys's picks (picker, 16 December 2026)
1. Stone and build: **warm storybook limestone** (coursed pale blocks, coloured witch's-hat roofs in scales, timber galleries under the tower tops, rain streaks and a damp foot).
2. Greenery: **tended countryside** (ivy on a few shaded walls, hedgerows, crop strips, orchards, round oaks, flowers close by).
3. Light and sky: **a fine afternoon with cumulus** (flat-based clouds, their shadows drifting over the valley, blue haze).
4. Details: **all four**: valley life, cloth that moves, gun smoke and better rubble, tiny lookouts.

## What pass 1 built
In `src/minigames/scenes/duel-forts-art.js` (drawn with by `duel-forts.js`): one ashlar material laid in metres with weathering in vertex colours; scaled roofs fading to slate with a flared skirt and gold finial; timber hoardings on the two tall towers, corbels under the bastions' parapets, arrow loops in dressed surrounds, a drawbridge with chains; ivy on the east bastion, the west tower and the keep; cumulus with flat grey bases and cloud shadows drifting over land and stone; a grass texture with flowers, hedges on about half the field edges, an orchard, poplars (none within 85 m of the lane) and reeds; chimney smoke, sheep, a boat on the river, a hay cart crossing the bridge, a flock, the windmill turning; banners, flags and bunting that stir; a puff from your gun and theirs; fallen pieces as jagged stubs round a core heap with the roof and timbers lying by; lookouts on the bastions, gatehouse and keep who duck when a piece falls and jump when it is theirs.
Cost at the tee in software: 121 to about 145 draws, 442k to 496k triangles, 268 to about 297 ms a frame (+11%). Not measured on a phone.

## Candidates for pass 2
The village houses and church (still plain boxes), the far mountains (flat cones), the river (a flat sheet), the terraced hill under their fort (no outcrop yet), mountains' haze layers, your own deck's props, sounds of the scene.

## Pass 1, second round: the country round the forts (16 December 2026)

Rhys on the first round: the surrounding buildings, the trees, the clouds in the distance and the mountains in the
distance could have had a lot of detail and weren't touched. He was right: the first round went into the forts and the
valley floor. This round is `src/minigames/scenes/duel-forts-land.js`:

- **Mountains:** three ranges one behind another in place of the seventeen cones: wooded foothills, a rocky range with
  snow on its tops, far pale snow peaks. Height fields from ridged noise; forest, meadow, rock, snow, the sun's side and
  the haze are baked into vertex colours.
- **Sky:** each cumulus is a row of base puffs with turrets stacked on it and one flat grey base; flatter banks and
  three tall towers stand out by the horizon, hazed toward the sky's colour; thin cirrus high up. The sky straight
  behind their fort is kept clear so the fort reads against blue.
- **Trees:** broadleaves as three or four lumpy shaded masses on a trunk (three shapes), spruce in five ragged tiers,
  pines with a bare trunk, columnar poplars by the river, the orchard as small round trees. Simple shapes beyond 320 m.
- **Buildings:** houses with bays of shuttered windows, doors, flower boxes, half-timbered or stone storeys, tiled gable
  roofs, chimneys and some wings; the church with a nave, chancel, buttresses, lancets, a clock tower with pinnacles and
  a slate spire, a churchyard wall and a well; the windmill with a gallery, a boat cap and lattice sails; an inn by
  the bridge; eleven farms with stone barns; hay ricks; lanes from the bridge to the church, to the hamlet and up the
  far slope.

Cost at the tee in software: 145 to 153 draws, 496k to 553k triangles, about +7 to +17% frame time.

Still plain: the river (a flat sheet), the bridge, the sheep, the far-off trees (one blob each).

## The pirate bay: pass 1 (16 December 2026)

**Feel:** the last quarter hour of a Caribbean day. Two old galleons that have seen many seasons, a bay ringed by
jungle islands, a small Spanish port under its fort, the sky on fire.

**Rhys's picks (picker):** weathered oak and gilt; lush Caribbean with a port; a fiery sunset with tall clouds; details:
crew on both ships, moving cloth and rigging, gun smoke, splashes and wreckage. (He did not pick sea and sky life, so
the gulls and the two far ships stay as they were.)

**Built** (`src/minigames/scenes/duel-pirate-art.js`), the whole frame:
- **Sky:** nine towers of cumulus round the bay, violet bodies lit orange and gold from below and from the sun's side,
  sixteen long banks low on the horizon, pink streaks high up.
- **Shore:** thirteen islands as real landforms (white beach, jungle, rock on the big ones, a surf line), palms on the
  two near cays and the two big islands, a stone fort with a keep, round tower and flag over a port town of about
  thirty plaster houses with tiled roofs and a light each, a jetty with two boats, a lighthouse with a turning beam.
- **Ships:** planked hulls, dark wales, port lids hauled open, a gilt figurehead and gilt at the stern windows, ratlines
  up the near shrouds, patched and stained canvas under the red stripes.
- **Details:** sails that fill and ease, flags, banners and your pennants stirring, your lanterns swinging; nine hands
  on her deck and one in each top, two at your guns (they duck when a piece falls, and jump for it when it is
  theirs); a spar, a sail and planks afloat beside her for each fallen piece; smoke at each gun; a splash for a miss.

Cost at the tee in software: 144 to about 137 draws, 99k to 166k triangles, about +10% frame time.

Still plain: the sea (one sheet with a moving ripple, no wake or foam at the hulls), the two far ships and gulls, your
own hull and masts.

## The space battleships: pass 1 (16 December 2026)

Rhys's picks (picker): gunmetal with fleet colours; a real-looking cloudy planet; dark cratered rock; details: fleet traffic, lights and moving parts, crew in your gallery, hit effects.

Built (`src/minigames/scenes/duel-space-art.js`, `duel-crew.js`, wired into `duel-space.js`; every piece's box and both asteroids' boxes unchanged):
- The planet: oceans, coasts, land and ice under a cloud layer with storm spirals; a milky way band; a cratered moon.
- Asteroids dark and cratered, a few very large ones far off.
- Hulls in darker gunmetal with a broad fleet band, a pale pinstripe and the fleet's mark on each flank.
- Far ships of both fleets as real hulls trading fire; shuttles and fighters crossing.
- Her turret and dish sweep, your guns track, running lights blink, engines pulse.
- Crew at your consoles and guns; they duck when a piece of yours falls.
- A fallen piece throws tumbling wreckage and vents gas; a flash at each gun when it fires.

Cost at the tee in software: 182 to 171-189 draws, 187k to 291k triangles, 223 to about 263 ms a frame (+18%). Not measured on a phone.

Not seen in a still render: the moving parts, the battle's fire and the traffic in motion. Candidates for pass 2: engine trails, a nebula, her crew on deck, sounds.
