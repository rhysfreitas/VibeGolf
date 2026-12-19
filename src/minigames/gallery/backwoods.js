// The Backwoods camp: the Shooting Gallery's first scene, as data (pure: no DOM, no Three.js). The rules
// (gallery-logic.js) and the drawing (scenes/backwoods-camp.js) both read only this, so the Old West town and the
// Mechanical carnival are new modules shaped the same way (claude/brief-shooting-gallery.md, "Scenes are data").
//
// Frame: tee-relative metres. The ball is at the origin on the booth's deck, x right, y up, d downrange (z = -d).
// The ground near the tee is at GY (-6): the deck stands 6 m above the creek. Every target is an upright plate facing
// the tee: centre (x, y, d), width w and height h at Amateur, points, a gag (stubbed in the blockout), and an optional
// surprise. Book 2's 48 targets (12 December 2026), placed by where they sit in the view from the tee camera
// (u, v = tan of the angle from the camera, 4.5 m back and 1.6 m up), so none hides another. Blockout fixes (12
// December): six plates moved a little so none sits inside rock at any size or loses its dot behind the bluff (the
// chopping block, woodpile, screen door, tent, long johns, beehive and the shy one).

export const ID = 'backwoods';
export const NAME = 'Backwoods camp';
export const GY = -6;

// 18 December 2026: the windmill tower 6 m nearer the middle and the lantern and the tackle box a little along their ledges, so every target
// is inside 30 degrees of straight ahead and fits a projector's view (Rhys's screen shows 33.7 either side)
// the seven set pieces (the "hit one on every set piece" challenge reads these)
export const SETS = {
  bluff: 'The bluff', windmill: 'The windmill tower', front: 'The foreground', creek: 'The creek and camp',
  cabin: 'The cabin', mesa: 'The mesa', far: 'The far pond and ridge',
};

// gag kinds the blockout plays on the spot (the art pass makes each target's own gag): pop up, spin, flip back,
// swing, rock, shake
// [name, size, set, where, x, y, d, w, h, points, gag kind, when hit, surprise]
const T = [
  ['Bullfrog', 'M', 'bluff', 'The pool', -20.7, -2.4, 53.0, 4.1, 3.2, 175, 'pop', 'Croaks and leaps into the pool'],
  ['Tackle box', 'M', 'bluff', 'First ledge', -30.4, 2.5, 57.0, 4.7, 3.6, 200, 'flip', 'Lid flips; lures spring up on wires'],
  ['Turtle on a log', 'M', 'bluff', 'First ledge', -26.1, 2.6, 60.0, 4.7, 3.7, 200, 'rock', 'Ducks into its shell; the log rolls'],
  ['Lantern', 'S', 'bluff', 'Second ledge', -33.7, 7.9, 62.0, 3.7, 2.9, 325, 'shake', 'Lights up; moths circle it'],
  ['Hound dog', 'M', 'bluff', 'Second ledge', -30.3, 8.3, 66.0, 5.3, 4.1, 225, 'pop', 'Lifts its head, howls, flops back asleep'],
  ['Barn owl', 'S', 'bluff', 'Third ledge', -35.8, 14.1, 67.0, 4.0, 3.1, 325, 'spin', 'Head turns all the way round; hoots'],
  ['Woodpecker', 'S', 'bluff', 'Third ledge', -29.8, 14.6, 70.0, 4.0, 3.1, 325, 'shake', 'Drums; pinecones rain down'],
  ['Raccoon', 'M', 'bluff', 'Fourth ledge', -37.6, 20.5, 75.5, 6.2, 4.9, 250, 'pop', 'Pops out of a hollow log with a fish'],
  ['Eagle’s nest', 'S', 'bluff', 'The top', -36.3, 25.4, 79.5, 4.7, 3.7, 375, 'pop', 'The eagle spreads its wings and screeches'],
  ['Mailbox', 'S', 'front', 'Foreground left', -7.5, -3.3, 33.0, 3.4, 2.7, 200, 'flip', 'Flag flips up; letters fly out'],
  ['Chopping block', 'S', 'cabin', 'Below the cabin', -22.6, -2.3, 92.0, 4.9, 3.8, 400, 'shake', 'The axe drops and splits the log'],
  ['Woodpile', 'L', 'cabin', 'Below the cabin', -13.3, -1.8, 94.0, 9.1, 7.1, 200, 'rock', 'A log rolls off; a chipmunk races along the top'],
  ['Rocking chair', 'M', 'cabin', 'The porch', -31.2, 6.3, 112.0, 8.4, 6.5, 300, 'rock', 'Rocks wildly on its own'],
  ['Screen door', 'L', 'cabin', 'The porch', -21.5, 7.22, 115.0, 11.0, 8.6, 250, 'swing', 'Swings open and slaps shut'],
  ['Cider jug', 'S', 'cabin', 'The porch', -12.3, 6.0, 118.0, 6.2, 4.8, 475, 'pop', 'The cork pops'],
  ['Left window', 'M', 'cabin', 'The wall', -30.8, 14.2, 113.0, 8.5, 6.6, 300, 'swing', 'Shutters fly open; a cat leaps out'],
  ['Dinner triangle', 'S', 'cabin', 'The wall', -22.3, 15.6, 116.0, 6.2, 4.8, 475, 'shake', 'Rings', 'Every critter in camp pops up at once'],
  ['Right window', 'M', 'cabin', 'The wall', -13.6, 14.8, 119.0, 8.7, 6.8, 325, 'swing', 'Curtains part; a bear looks out'],
  ['Chimney', 'S', 'cabin', 'The roof', -29.5, 22.5, 120.0, 6.5, 5.1, 475, 'shake', 'Puffs smoke rings; a sooty raccoon pops up'],
  ['Weathervane', 'S', 'cabin', 'The roof', -16.6, 23.0, 123.0, 6.5, 5.1, 500, 'spin', 'Spins; the rooster crows'],
  ['Fishing bobber', 'S', 'creek', 'The creek', -1.5, -3.5, 46.0, 3.4, 2.7, 225, 'pop', 'Dips under; a trout jumps'],
  ['Canoe', 'L', 'creek', 'The creek', 4.1, -3.9, 50.0, 4.7, 3.7, 125, 'rock', 'Rocks; the paddle slaps the water'],
  ['Tent', 'L', 'creek', 'The camp', -1.7, -0.88, 82.0, 7.7, 6.0, 175, 'shake', 'A torch flicks on inside; shadow puppets'],
  ['Campfire', 'L', 'creek', 'The camp', 6.1, -1.1, 72.0, 6.8, 5.3, 175, 'pop', 'Flares up in a shower of sparks'],
  ['Coffee pot', 'S', 'creek', 'The camp', 12.6, -1.6, 76.0, 4.0, 3.1, 325, 'shake', 'Whistles; the lid rattles in a jet of steam'],
  ['Washtub', 'M', 'creek', 'The yard', -2.3, 4.7, 100.0, 7.2, 5.6, 275, 'pop', 'Overflows with suds; bubbles drift up'],
  ['Long johns', 'L', 'creek', 'The clothesline', 7.3, 5.62, 106.0, 10.0, 7.8, 225, 'spin', 'Spin right round the line'],
  ['Scarecrow', 'M', 'creek', 'The yard', 15.6, 4.7, 98.0, 7.2, 5.6, 275, 'spin', 'Hat pops off; arms windmill'],
  ['Beaver dam', 'M', 'far', 'The far pond', -4.3, 15.8, 150.0, 10.9, 8.5, 375, 'shake', 'Cracks', 'Bursts: a wave runs down every step of the creek'],
  ['Moose', 'L', 'far', 'The far pond', 10.6, 18.1, 166.0, 13.5, 10.5, 325, 'pop', 'Lifts its head from the water and shakes its antlers'],
  ['Lookout bell', 'S', 'far', 'The lookout tower', 29.2, 21.1, 190.0, 10.0, 7.8, 700, 'swing', 'Rings out', 'Jackpot: every lamp and window lights up and a fiddle tune plays'],
  ['Old pickup', 'L', 'front', 'Foreground right', 12.8, -3.7, 38.0, 3.8, 2.9, 125, 'rock', 'Backfires; the hood pops', 'Crows burst out of every tree'],
  ['Smokehouse', 'L', 'mesa', 'The foot', 26.8, -1.1, 104.0, 10.1, 7.8, 225, 'swing', 'Door opens; the hams swing'],
  ['Beehive', 'S', 'mesa', 'The foot', 36.8, -1.7, 105.5, 5.8, 4.5, 450, 'shake', 'Buzzes', 'A swarm pours out and chases the bear round the mesa'],
  ['The shy one', 'S', 'mesa', 'A cave at the foot', 44.8, -1.7, 107.5, 6.2, 4.8, 475, 'pop', 'Steps out, waves, walks off', 'hidden'],
  ['Outhouse', 'M', 'mesa', 'First ledge', 28.9, 6.9, 110.0, 8.2, 6.4, 300, 'swing', 'Door swings open; a skunk ambles out'],
  ['Mountain goat', 'M', 'mesa', 'First ledge', 40.9, 7.0, 113.0, 8.7, 6.8, 325, 'pop', 'Leaps to the next ledge and back'],
  ['Black bear', 'L', 'mesa', 'Second ledge', 31.7, 15.9, 116.5, 11.4, 8.9, 250, 'pop', 'Stands up, roars, scratches its back'],
  ['Treehouse', 'M', 'mesa', 'Second ledge', 45.6, 15.6, 118.0, 9.2, 7.2, 325, 'flip', 'Trapdoor drops; an avalanche of acorns'],
  ['Bighorn ram', 'S', 'mesa', 'The top', 37.8, 24.0, 121.5, 6.7, 5.2, 500, 'rock', 'Rears and butts the air'],
  ['Buck', 'S', 'mesa', 'The top', 49.1, 24.3, 123.0, 7.0, 5.4, 525, 'pop', 'Rears and bugles'],
  ['Rain barrel', 'M', 'windmill', 'The foot', 22.7, -2.5, 54.0, 4.4, 3.4, 200, 'shake', 'Springs three leaks'],
  ['Well bucket', 'M', 'windmill', 'The foot', 31.7, -2.7, 61.0, 5.2, 4.0, 200, 'pop', 'Drops, splashes, winds back up full'],
  ['Cooler', 'M', 'windmill', 'Lower deck', 25.3, 3.8, 58.0, 4.8, 3.7, 200, 'flip', 'Lid pops; a raccoon peeks out with a sandwich'],
  ['Tire swing', 'M', 'windmill', 'The boom', 31.9, 4.5, 61.0, 5.2, 4.0, 200, 'swing', 'Swings a full loop'],
  ['Frying pan', 'M', 'windmill', 'Upper deck', 26.8, 9.5, 58.0, 4.8, 3.8, 200, 'flip', 'Flips a flapjack that lands back in the pan'],
  ['Crow', 'S', 'windmill', 'The crossbar', 28.1, 14.8, 58.0, 3.6, 2.8, 300, 'shake', 'Caws and flaps to the next post'],
  ['Windmill wheel', 'L', 'windmill', 'The top', 26.5, 23.2, 58.0, 6.6, 5.1, 175, 'spin', 'Spins up; water gushes from the pump'],
];

export const TARGETS = T.map(([name, size, set, where, x, y, d, w, h, points, gag, says, surprise], i) => ({
  i, no: i + 1, name, size, set, where, x, y, d, w, h, points, gag, says,
  surprise: surprise && surprise !== 'hidden' ? surprise : null,
  hidden: surprise === 'hidden',      // the shy one: no dot, two eyes in the dark, never on the map
}));

// what a surprise sets off (the blockout stubs the show: these targets wobble and the splash names it)
export const SURPRISES = {
  'Dinner triangle': { word: 'COME AND GET IT!', wakes: 'all' },
  'Beaver dam': { word: 'THE DAM BURSTS!', wakes: ['Fishing bobber', 'Canoe', 'Bullfrog', 'Campfire', 'Coffee pot', 'Tent'] },
  'Beehive': { word: 'BEES!', wakes: ['Black bear', 'Bighorn ram', 'Buck', 'Mountain goat'] },
  'Old pickup': { word: 'BACKFIRE!', wakes: ['Crow', 'Barn owl', 'Woodpecker', 'Eagle’s nest'] },
  'Lookout bell': { word: 'JACKPOT!', wakes: 'all' },
};

// Rock, as irregular drums: [x, d, radiusX, radiusZ, bottomY, topY, tone]. The grey-box's slabs (book 2), with the
// canyon walls either side and the ridge behind. A slab's outline wobbles (gallery-logic.js slabR), the same for the
// ball and the mesh.
const B = GY;
export const SLABS = [
  [5, 220, 95, 26, B, 16.5, 1], [0, 160, 36, 21, B, 11.2, 2], [6, 101, 15, 12.5, B, 1.7, 0], [3, 77, 19, 13.5, B, -3.9, 3],
  // the bluff: five stacked ledges, near left
  [-33, 64, 15, 13, B, 0.6, 0], [-36, 75, 10.5, 9, 0.6, 6.2, 1], [-33, 79, 9.5, 7, 6.2, 12.9, 2], [-35.5, 81, 7, 5.5, 12.9, 17.8, 3], [-35.5, 83.5, 4.6, 4, 17.8, 23.4, 1],
  // the cabin's rock shelf
  [-22, 124, 19, 12, B, 2.9, 1],
  // the mesa: three ledges, mid right, and an outlier
  [37, 119, 15.5, 11, B, 3.5, 2], [38, 126, 12.5, 8.5, 3.5, 11, 0], [41, 129, 9, 6.5, 11, 20.6, 3], [60, 96, 9, 9, B, 5, 1],
  // canyon walls stacked up either side
  [-78, 105, 20, 34, B, 14, 1], [-84, 112, 15, 26, 14, 27, 2], [-88, 116, 10, 17, 27, 38, 0],
  [-74, 178, 26, 30, B, 12, 3], [-78, 184, 18, 20, 12, 26, 1], [-80, 188, 10, 11, 26, 37, 2],
  [84, 95, 18, 30, B, 12, 0], [90, 100, 13, 21, 12, 24, 3], [94, 103, 8, 12, 24, 33, 1],
  [82, 170, 26, 32, B, 13, 2], [88, 176, 17, 20, 13, 29, 0], [-70, 40, 12, 16, B, 6, 3], [72, 42, 11, 15, B, 5, 2],
  // the grey-box's outliers by the bluff and its low foreground rocks (added 12 December: drawn, so solid)
  [-52, 48, 9, 8, B, 2.5, 2], [-56, 60, 9, 9, B, 9, 3], [-17, 25, 5, 4, B, -3.6, 1], [-26, 33, 6, 5, B, -2.2, 2], [20, 24, 4.5, 3.5, B, -4, 0], [24, 30, 3, 3, B, -2.6, 3],
].map(([x, d, rx, rz, y0, y1, tone], i) => ({ i, x, d, rx, rz, y0, y1, tone }));

// Built solids: oriented boxes { x, d, hw (half length along its axis), hd (half depth), y0, y1, rot (radians the
// long axis turns from +x toward +d) }. The cabin on its shelf, turned so its near end is to the left; its roof is a
// low shed so the chimney and the weathervane stand clear on top.
export const BOXES = [
  { id: 'cabin', x: -21.5, d: 122.5, hw: 13, hd: 4.6, y0: 2.9, y1: 19.6, rot: Math.atan2(6, 19) },
];

// The booth round the tee: a plank deck at the ball's level, four bays 3 m apart (you hit from the second from the
// left), timber posts at the corners, a front beam and a tin roof, low side counters, rails. The front is open: nothing
// under 1.5 m high within 3 m in front of a ball. bays are x positions on the deck; the ball is at bay `you`.
export const BOOTH = {
  bays: [-3, 0, 3, 6], you: 1,
  x0: -5.5, x1: 8.5,             // the deck's ends (14 m: four 3 m bays and a counter at each end)
  front: 1.6, back: 5.4,         // the front lip, 1.6 m downrange of the ball, and the back wall 5.4 m behind it
  // the front beam, the whole width at the front lip: high enough that nothing in the camp hides behind it from the
  // tee camera (the windmill wheel at Beginner size reaches 22 degrees up), low enough to frame the top of the view
  beam: { y0: 4.1, y1: 4.6 },
  roof: { front: 4.65, back: 5.4 },
  counter: 1.05,                 // the side counters' height (x beyond the outer bays)
};
