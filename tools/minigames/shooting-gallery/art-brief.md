# Shooting Gallery: art pass 1 (12 December 2026)

Both scenes, the Backwoods camp and the Old West town. Rhys's picks from the four picker questions:

1. **Targets**: chunky 3D objects, with the target made clear on each and big enough to hit ("I like the chunky 3d
   object method but we should make it clear that there is a target associated with it"). Built as: a prop behind each
   plate (`scenes/gallery-props.js`, one small merged mesh a prop from a parts list), and in front of it the hit area
   as a white outline with red dashes and a red and white ring round the glowing green dot (the middle 35%).
2. **Materials**: a Bass Pro diorama: stacked ledge stone (each stone darker at its foot, moss on the camp's tops, dust
   on the West's), rough timber, a log cabin, rusty tin, warm colours.
3. **Light**: the camp at dusk (a low warm sun from behind, a dusk sky dome, first stars, lanterns, lit windows and a
   campfire that glow, fireflies); the Old West at high noon, hot and bright.
4. **Details**: moving water and smoke (the creek, pools and falls slide; chimney, campfire, smokehouse, stovepipe and
   saloon smoke; dust on the range), wildlife and birds (geese, a deer and a goat in the camp; vultures, a mule and a
   steer, tumbleweeds in the West; none of them targets), real gags on a hit (each prop's moving part plays its gag:
   pop, spin, flip, swing, rock, shake, with a burst in the gag's colour), scene sounds (`gallery-audio.js`,
   synthesised: creek, crickets, an owl, a fiddle; wind, a saloon piano, a train bell, a hawk; a sound per gag kind).

Not done in this pass: a bespoke animation for each of the 98 gags (they share six kinds of movement), textures on the
props (flat colours), the plunger's timed gold targets.

Renders: `node tools/gallery/check.mjs [--scene=oldwest]`.
