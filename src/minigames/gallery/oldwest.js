// The Old West town: the Shooting Gallery's second scene, as data (pure: no DOM, no Three.js), shaped like
// gallery/backwoods.js. First laid out from the grey-box Rhys
// approved (round 2, 12 December 2026: a mining town under a cliff, high and close on the left, open desert on the
// right, a trestle from the mine tunnel away to the bank's mesa). 
// Trimmed to 36 targets on 22 December and edited by hand since; a moved target needs the scene rendered again
// (tools/minigames/shooting-gallery/bake/).
//
// Frame: tee-relative metres, the ball at the origin on the booth's deck, x right, y up, d downrange (z = -d).

export const ID = 'oldwest';
export const NAME = 'Old West town';
export const GY = -6;
// every x and width in the town is the grey-box's times this (the projector's view, 18 December 2026); the plates keep
// their size. The scene draws its own scenery squeezed the same way.
export const SQUEEZE = 0.84;
export const BLURB = 'A mining town under a cliff, full of targets. Hit anything in the air to set off its gag; hit the glowing dot for the big points.';
export const STOPS = 'Rock, the buildings and the trestle stop the ball. The ore carts keep rolling, slowly, and pay extra: aim a little ahead.';

export const SETS = {
  mine: 'The mine', train: 'The ore train', front: 'The corral', street: 'The street',
  saloon: 'The saloon', mesa: 'The jail and bank', range: 'The open range',
};

// [name, size, set, where, x, y, d, w, h, points, gag kind, when hit, surprise, moving]
const T = [
  ["Ore bin", "L", "mine", "Cliff: the foot", -23.8, -1.6, 50, 5.4, 4.2, 150,"swing", "The chute door drops; ore pours out"],
  ["Pack mule", "M", "mine", "Cliff: the foot", -12.6, -1.8, 50, 4.4, 3.1, 175,"rock", "Kicks, brays, settles"],
  ["Dynamite crate", "S", "mine", "Cliff: first ledge", -23.9, 2.8, 56, 3.4, 2.7, 300,"flip", "The lid lifts; a fuse fizzes and goes out"],
  ["Lower adit", "M", "mine", "Cliff: first ledge", -14, 2.8, 56, 4.2, 3.3, 175,"swing", "A lamp swings in the dark; bats pour out"],
  ["Assay shack door", "M", "mine", "Cliff: second ledge", -31.8, 9.2, 62, 5.3, 4.1, 225,"pop", "Bangs open; a prospector’s hat sails out"],
  ["Ore chute", "L", "mine", "Cliff: second ledge", -19, 9.5, 62, 6.2, 4.9, 150,"shake", "Rattles; nuggets tumble down to the bin"],
  ["Hoist bucket", "M", "mine", "Cliff: third ledge", -34.7, 16.1, 68, 5.8, 4.6, 225,"pop", "Runs up the cable and down again"],
  ["Tunnel lantern", "S", "mine", "Cliff: the tunnel mouth", -18.3, 16.1, 68, 3.8, 3, 325,"pop", "Flares; the next cart rolls out"],
  ["Town flag", "S", "mine", "Cliff: the top", -39.9, 24.4, 74, 4.7, 3.7, 375,"pop", "Runs up the pole and snaps in the wind"],
  ["Headframe wheel", "L", "mine", "Cliff: the top", -33, 24.9, 74, 8.2, 6.4, 200,"spin", "Spins up; the cable runs"],
  ["Vulture", "S", "mine", "Cliff: the top", -25.7, 23.4, 74, 4.3, 3.4, 350,"swing", "Flaps up, circles once, lands again"],
  ["Ore cart 1", "M", "train", "The trestle", -6.7, 22.1, 76.7, 5.8, 4.5, 450,"flip", "Tips its load; nuggets rain down", "", 1],
  ["Ore cart 2", "M", "train", "The trestle", 4.5, 21.6, 87.3, 6.5, 5.1, 500,"flip", "Tips its load; nuggets rain down", "", 1],
  ["Ore cart 3", "M", "train", "The trestle", 15.2, 21.2, 97.4, 7.3, 5.7, 550,"flip", "Tips its load; nuggets rain down", "", 1],
  ["Ore cart 4", "M", "train", "The trestle", 25.4, 20.8, 107, 8.1, 6.4, 600,"flip", "Tips its load; nuggets rain down", "", 1],
  ["Cactus", "S", "front", "Foreground", -5.8, -3.3, 33, 3.4, 2.7, 200,"pop", "Sprouts a flower; a wren pops out"],
  ["Stagecoach", "L", "front", "The corral", 1.4, -3.9, 50, 4.7, 3.7, 125,"rock", "Rocks on its springs", "The team bolts: the coach rattles up the street"],
  ["Dynamite plunger", "L", "front", "Foreground", 7.1, -3.7, 38, 3.7, 2.9, 125,"shake", "Clicks down", "Blows the mine: three gold targets show in the cliff for 30 seconds"],
  ["Tumbleweed", "S", "front", "The open range", 14, -3.5, 46, 3.4, 2.7, 250,"rock", "Bounces away and back"],
  ["Longhorn steer", "M", "front", "The open range", 23, -4.2, 55, 4.6, 3.5, 200,"rock", "Tosses its horns and bellows"],
  ["Town well", "L", "street", "The street", -4.4, -0.8, 82, 7.7, 6, 175,"spin", "The windlass spins; a frog rides up in the bucket"],
  ["Hay wagon", "L", "street", "The street", 1.9, -1.1, 72, 6.7, 5.3, 175,"flip", "Tips; a rooster bursts out of the hay"],
  ["Piano", "M", "saloon", "Saloon: the porch", -10.3, 6.3, 112, 8.1, 6.3, 300,"shake", "Plays a rag by itself"],
  ["Swinging doors", "L", "saloon", "Saloon: the porch", -2, 7.4, 115, 10.8, 8.4, 250,"swing", "Flap open and shut; a hat sails out"],
  ["Saloon sign", "S", "saloon", "Saloon: the balcony", -2, 15.6, 116, 6.1, 4.7, 450,"swing", "Swings on one chain and lights up"],
  ["Right balcony window", "M", "saloon", "Saloon: the balcony", 6.9, 15.1, 116, 8.7, 6.8, 300,"swing", "Curtains part; a coyote looks out"],
  ["Rooster", "S", "saloon", "Saloon: the roof", 2.4, 23.4, 123, 6.5, 5.1, 475,"shake", "Crows"],
  ["Bank safe", "L", "mesa", "Mesa: the foot", 23.2, -1.1, 104, 10.1, 7.9, 225,"swing", "The door swings; coins pour out"],
  ["The shy one", "S", "mesa", "Mesa: a cave at the foot", 38.4, -1.4, 107, 6.2, 4.8, 475,"flip", "No dot: two eyes in the dark. Steps out, tips a hat, walks off", "hidden"],
  ["Jail door", "M", "mesa", "Mesa: the ledge", 24.2, 6.9, 110, 8.2, 6.4, 300,"shake", "Clangs open; a raccoon in stripes scampers out"],
  ["Sheriff’s star", "M", "mesa", "Mesa: the ledge", 34.3, 7, 113, 8.7, 6.8, 325,"spin", "Spins and flashes"],
  ["Ranch gate", "M", "range", "Far right: the bench", 59.7, 2.9, 140, 11.3, 8.8, 400,"swing", "The gate swings; a longhorn ambles through"],
  ["Covered wagon", "L", "range", "Far right: the bench", 77.9, 3.8, 150, 13.5, 10.5, 350,"swing", "The canvas flaps up; pots and pans clatter"],
  ["Perched hawk", "S", "range", "Far right: a rock spire", 61.5, 15.6, 160, 9.2, 7.1, 650,"pop", "Lifts off, circles, lands again"],
  ["Water tank", "L", "range", "Far right: the water tower", 76.4, 17.3, 167, 13.5, 10.5, 375,"shake", "Groans", "Bursts: a flood runs in from the right and sets off every street target"],
  ["Church bell", "S", "range", "Far right: the church", 89.5, 18.7, 166, 12.1, 9.4, 825,"shake", "Rings out", "Jackpot: every lamp in town lights and the piano, the bell and the band all play"],
];

export const TARGETS = T.map(([name, size, set, where, x, y, d, w, h, points, gag, says, surprise, moving], i) => ({
  i, no: i + 1, name, size, set, where, x, y, d, w, h, points, gag, says,
  surprise: surprise && surprise !== 'hidden' ? surprise : null,
  hidden: surprise === 'hidden', moving: !!moving,
}));

export const SURPRISES = {
  'Stagecoach': { word: 'THE TEAM BOLTS!', wakes: ['Town well', 'Hay wagon', 'Tumbleweed'] },
  'Dynamite plunger': { word: 'FIRE IN THE HOLE!', wakes: ['Ore bin', 'Dynamite crate', 'Lower adit', 'Ore chute', 'Hoist bucket', 'Tunnel lantern', 'Headframe wheel'] },
  'Water tank': { word: 'THE TANK BURSTS!', wakes: ['Town well', 'Hay wagon', 'Ranch gate', 'Covered wagon', 'Longhorn steer'] },
  'Church bell': { word: 'JACKPOT!', wakes: 'all' },
};

// The trestle: its deck [x, y, d] from a (over the mine) to b (the bank's mesa), carried on past a (from: -0.5 of
// its length), climbing rise m over the cliff's ledges and out of the top left of the view, so the track leaves the scene
// (Rhys, 12 December 2026: it ended at nowhere). The four ore carts glide down it all the time, slowly, even while a
// ball flies: out of the near cliff, across the view, into the ore shed on the mesa, and round again.
// place(t, seconds) is where cart t's plate stands, its foot on the deck; away while it is in the cliff or the shed.
export const LIVE = true;
export const TRESTLE = { a: [-13.78,19.3,70], b: [37.04,17.2,118], from: -0.5, rise: 13, shed: 0.86 };
// a point on the deck line at f (0 = a, 1 = b; under 0 is the climb out of the scene)
export const deckAt = f => { const A = TRESTLE.a, B = TRESTLE.b; return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f + (f < 0 ? TRESTLE.rise * f / TRESTLE.from : 0), A[2] + (B[2] - A[2]) * f]; };
const CARTS = [0.14, 0.5075, 0.875, -0.2275], RUN = [-0.5, 0.97], SPEED = 1.0 / 77.2;   // evenly round the loop, so two or three are always in play; the loop; 1 m/s
export function cartT(k, sec) { const L = RUN[1] - RUN[0]; return RUN[0] + (((CARTS[k] - RUN[0] + SPEED * sec) % L) + L) % L; }
export function place(t, sec) {
  const k = TARGETS.filter(q => q.moving).findIndex(q => q.i === t.i), f = cartT(k, sec), p = deckAt(f);
  return { x: p[0], y: p[1] + 0.35, d: p[2], f, away: f < -0.08 || f > TRESTLE.shed };
}
export const BEAMS = [{ id: 'trestle', a: TRESTLE.a, b: TRESTLE.b, hw: 1.7, th: 0.9 }, { id: 'trestle', a: deckAt(TRESTLE.from), b: TRESTLE.a, hw: 1.7, th: 0.9 }];

// Rock, as irregular drums: [x, d, radiusX, radiusZ, bottomY, topY, tone, p]. p > 2 squares a slab off (the cliff's
// blocky ledges). The grey-box's slabs, in its order.
const B = GY;
// what the land was first cut from (tools/minigames/shooting-gallery/bake/land.py); the ball meets LAND
const DRUMS = [
  // the street's terrace, the saloon's bench, the far-right bench, the church's hill, the far rim
  [2, 78, 16, 12, B, -3.9, 3], [-2, 123, 21, 12, B, 2.9, 1, 3], [78, 152, 46, 30, B, -1.7, 2], [110, 178, 11, 12, B, 10.5, 0], [10, 236, 95, 24, B, 8, 1],
  // the cliff along the left, high and close: six ledges with the mine built up them
  [-36, 64, 26, 16, B, -3.9, 0, 4], [-37, 70, 24.5, 15, -3.9, 1.0, 1, 4], [-39, 77, 24, 16, 1.0, 6.9, 2, 4], [-43, 84, 22, 17, 6.9, 13.6, 3, 4], [-46, 91, 22, 18, 13.6, 21.5, 1, 4], [-52, 100, 22, 20, 21.5, 31, 2, 4],
  // the cliff carried on, nearer and farther
  [-52, 28, 22, 22, B, 9, 3, 4], [-58, 30, 16, 18, 9, 21, 0, 4], [-64, 138, 28, 36, B, 26, 0, 4], [-68, 142, 22, 30, 26, 38, 3, 4], [-72, 208, 30, 40, B, 22, 1, 4], [-76, 212, 22, 30, 22, 34, 2, 4],
  // the bank's mesa, where the trestle lands
  [38, 119, 15.5, 11, B, 3.5, 2, 3], [47, 125, 9.5, 8, 3.5, 17.0, 3, 3],
  // low foreground rocks, and the hawk's spire on the far bench
  [26, 25, 3.5, 3, B, -4.4, 0], [40, 36, 3, 2.6, B, -4.6, 3], [77, 163, 4.6, 4.4, -1.7, 12, 1],
].map(([x, d, rx, rz, y0, y1, tone, p], i) => ({ i, x: x * SQUEEZE, d, rx: rx * SQUEEZE, rz, y0, y1, tone, p: p || 2 }));
export { DRUMS };
export const SLABS = [];
export { LAND } from './land-oldwest.js';

// Built solids: oriented boxes { id, x, d, hw, hd, y0, y1, rot } (rot: radians the long axis turns from +x toward +d)
export const BOXES = [
  { id: 'saloon', x: -2, d: 123, hw: 14, hd: 4.5, y0: 2.9, y1: 16.4, rot: -0.12 },
  { id: 'saloon', x: -2.56, d: 118.33, hw: 14.7, hd: 0.35, y0: 2.9, y1: 21.3, rot: -0.12 },   // its false front
  { id: 'assay shack', x: -36.5, d: 68, hw: 7.5, hd: 2.5, y0: 6.9, y1: 12.75, rot: 0 },
  { id: 'jail', x: 33, d: 117.5, hw: 6.5, hd: 2.5, y0: 3.5, y1: 10.35, rot: 0.1 },
  { id: 'water tower', x: 92.5, d: 173, hw: 5.4, hd: 5.4, y0: 11, y1: 21.2, rot: 0 },
  // the church and its hill stand 15% nearer than the grey-box drew them, on the same line of sight: out there the
  // bell was 256 yd away on the diagonal, past what a full driver reaches at that height
  { id: 'church', x: 110, d: 178.5, hw: 6, hd: 7.7, y0: 10.5, y1: 18.2, rot: 0 },
  { id: 'church', x: 107.2, d: 170.3, hw: 2.4, hd: 2.4, y0: 10.5, y1: 23.3, rot: 0 },            // its steeple
].map(b => ({ ...b, x: b.x * SQUEEZE, hw: b.hw * SQUEEZE }));

// The booth: four bays 3.5 m apart (at 3 m a neighbour stood in front of the near-right targets), you in the second.
export const BOOTH = {
  bays: [-3.5, 0, 3.5, 7], you: 1,
  x0: -7.35, x1: 10.85,
  front: 1.6, back: 5.4,
  beam: { y0: 4.1, y1: 4.6 },
  roof: { front: 4.65, back: 5.4 },
  counter: 1.05,
};
