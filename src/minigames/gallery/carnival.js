// The Mechanical carnival: the Shooting Gallery's third scene, as data (pure: no DOM, no Three.js), shaped like
// gallery/backwoods.js and gallery/oldwest.js. Rhys's picks (12 December 2026): one giant clockwork machine wall
// stepping up and back across the whole view, at night and all lit up; the targets are the tin gallery's classics
// (cans, ducks, bullseye boards, bells, spinners) and rides (carousel horses, swing chairs, coaster cars, the big
// wheel's gondolas, the high striker); a duck row that keeps gliding, slowly, even while a ball flies, and pays more.
//
// Frame: tee-relative metres, the ball at the origin on the booth's deck, x right, y up, d downrange (z = -d).
// The targets are laid out by where they are seen from the tee camera (back 4.5 m, up 1.6 m): u across and v up are
// the tangents of the angle from the camera, d the distance downrange, so x = u (d + 4.5) and y = 1.6 + v (d + 4.5).
// The wall is six shelves, each a step up and back, so every row shows over the one in front and a ball to any row
// clears the rows before it.

export const ID = 'carnival';
export const NAME = 'Mechanical carnival';
export const GY = -6;
export const LIVE = true;       // the duck row keeps moving
export const BLURB = 'One giant clockwork shooting gallery, all lit up. Hit anything in the air to set off its gag; hit the glowing dot for the big points.';
export const STOPS = 'The machine’s shelves and towers stop the ball. The ducks and the coaster’s cars never stop, and pay double: aim a little ahead.';

export const SETS = {
  cans: 'The can shelf', spin: 'The spinners', ducks: 'The duck row', boards: 'The bullseyes',
  carousel: 'The carousel and swings', coaster: 'The coaster and the top shelf', wheel: 'The big wheel',
};

// the rows: [d, v (the plates' middle), the shelf's name]
export const ROWS = [
  { d: 46, v: -0.085, name: 'The can shelf' }, { d: 56, v: -0.02, name: 'The spinner shelf' }, { d: 66, v: 0.045, name: 'The duck row' },
  { d: 80, v: 0.105, name: 'The third shelf' }, { d: 94, v: 0.158, name: 'The fourth shelf' }, { d: 108, v: 0.205, name: 'The top shelf' },
];
const CAMB = 4.5, CAMU = 1.6;
// Squeezed sideways (Rhys, 18 December 2026: on a projector the view shows only about 34 degrees either side of the
// ball): every place across the wall (u, the shelves, the wall, the towers, the ducks' belt, the coaster, the wheel's
// hub) times SQUEEZE, so every target sits inside 30 degrees. The plates keep their size.
export const SQUEEZE = 0.8;
const SIZE = { S: 1.5, M: 1, L: 0.75 };
// points: farther and higher pays more, a small target more than a big one (the other scenes' scale), to the nearest 25
const pay = (d, y, size) => Math.max(75, Math.round((40 + d * 1.5 + Math.max(0, y) * 5) * SIZE[size] / 25) * 25);

// the big wheel: its hub as seen from the tee, its radius, and the gondolas a full swing can reach (the upper half)
export const WHEEL = { u: 0.4 * SQUEEZE, v: 0.13, d: 101, r: 10, at: [20, 55, 90, 125, 160] };
const wheelXY = a => { const Z = WHEEL.d + CAMB, r = a * Math.PI / 180; return [WHEEL.u * Z + WHEEL.r * Math.cos(r), CAMU + WHEEL.v * Z + WHEEL.r * Math.sin(r)]; };

// [name, size, set, row (0-5) or [x, y, d], u, w, h, gag kind, when hit, extra]
const T = [
  // the can shelf, 46 yd-ish: the near, easy row
  ['Tin can 1', 'M', 'cans', 0, -0.4, 3.2, 2.8, 'flip', 'Flies off the shelf and clatters back'],
  ['Tin can 2', 'M', 'cans', 0, -0.2, 3.2, 2.8, 'flip', 'Flies off the shelf and clatters back'],
  ['Tin can 3', 'M', 'cans', 0, 0.0, 3.2, 2.8, 'flip', 'Flies off the shelf and clatters back'],
  ['Tin can 4', 'M', 'cans', 0, 0.2, 3.2, 2.8, 'flip', 'Flies off the shelf and clatters back'],
  ['Tin can 5', 'M', 'cans', 0, 0.4, 3.2, 2.8, 'flip', 'Flies off the shelf and clatters back'],
  ['Milk bottles 1', 'L', 'cans', 0, -0.56, 4.2, 3.0, 'shake', 'The pyramid wobbles and topples'],
  ['Milk bottles 2', 'L', 'cans', 0, 0.56, 4.2, 3.0, 'shake', 'The pyramid wobbles and topples'],
  // the spinner shelf
  ['Star spinner 1', 'M', 'spin', 1, -0.3, 3.6, 3.2, 'spin', 'Whirls and throws sparks'],
  ['Star spinner 2', 'M', 'spin', 1, 0.0, 3.6, 3.2, 'spin', 'Whirls and throws sparks'],
  ['Star spinner 3', 'M', 'spin', 1, 0.3, 3.6, 3.2, 'spin', 'Whirls and throws sparks'],
  ['Pinwheel 1', 'S', 'spin', 1, -0.15, 2.8, 2.8, 'spin', 'Spins up to a blur of colour'],
  ['Pinwheel 2', 'S', 'spin', 1, 0.15, 2.8, 2.8, 'spin', 'Spins up to a blur of colour'],
  ['Tin cat', 'S', 'spin', 1, -0.45, 2.8, 3.0, 'pop', 'Arches, yowls and drops behind the shelf'],
  ['Lever', 'L', 'spin', 1, 0.46, 3.4, 3.6, 'swing', 'Clunks over', { surprise: 'All aboard: the rides start up' }],
  ['The shy one', 'S', 'spin', 1, -0.6, 2.6, 2.6, 'pop', 'A tin duck with no dot peeks out of the end cabinet', { hidden: true }],
  // the duck row: six ducks that never stop
  ...[0, 1, 2, 3, 4, 5].map(k => [`Duck ${k + 1}`, 'M', 'ducks', 2, 0, 4.0, 3.4, 'flip', 'Flips flat with a quack and pops up again', { moving: true, ride: 'ducks' }]),
  // the third shelf: the carousel on the left, the bullseyes in the middle, the high striker at the right
  ['Carousel horse 1', 'M', 'carousel', 3, -0.55, 4.4, 4.2, 'pop', 'Leaps on its pole'],
  ['Carousel horse 2', 'M', 'carousel', 3, -0.44, 4.4, 4.2, 'pop', 'Leaps on its pole'],
  ['Carousel horse 3', 'M', 'carousel', 3, -0.33, 4.4, 4.2, 'pop', 'Leaps on its pole'],
  ['Bullseye board 1', 'L', 'boards', 3, -0.17, 5.2, 4.2, 'flip', 'Drops back and springs up'],
  ['Bullseye board 2', 'L', 'boards', 3, -0.02, 5.2, 4.2, 'flip', 'Drops back and springs up'],
  ['Bullseye board 3', 'L', 'boards', 3, 0.13, 5.2, 4.2, 'flip', 'Drops back and springs up'],
  ['Bullseye board 4', 'L', 'boards', 3, 0.27, 5.2, 4.2, 'flip', 'Drops back and springs up'],
  ['High striker', 'L', 'boards', 3, 0.6, 4.6, 4.2, 'pop', 'The puck shoots up the tower', { surprise: 'Ring the bell: the lights race up the tower' }],
  // the fourth shelf: the big bell, the jackpot star, the pennant (the carousel's canopy fills its left)
  ['Swing chair 1', 'S', 'carousel', 5, -0.52, 3.8, 4.2, 'swing', 'Swings out wide on its chains'],
  ['Swing chair 2', 'S', 'carousel', 5, -0.42, 3.8, 4.2, 'swing', 'Swings out wide on its chains'],
  ['Swing chair 3', 'S', 'carousel', 5, -0.32, 3.8, 4.2, 'swing', 'Swings out wide on its chains'],
  ['Swing chair 4', 'S', 'carousel', 5, -0.22, 3.8, 4.2, 'swing', 'Swings out wide on its chains'],
  ['Big bell', 'M', 'boards', 4, -0.07, 5.0, 4.2, 'shake', 'Clangs; every bulb on the wall flashes'],
  ['Jackpot star', 'M', 'coaster', 4, 0.08, 5.0, 4.2, 'spin', 'Spins and showers sparks', { surprise: 'Jackpot: the whole machine goes off' }],
  ['Striker bell', 'S', 'boards', [0.6 * SQUEEZE * (96 + CAMB), CAMU + 0.2 * (96 + CAMB), 96], 0, 4.0, 3.6, 'shake', 'Dings; the tower lights top to bottom'],
  // the top shelf: the swing ride on the left, the coaster cars, the calliope
  ['Calliope', 'L', 'coaster', 5, 0.0, 6.2, 4.4, 'shake', 'Wheezes into a waltz', { surprise: 'The calliope plays: the carousel and the swings go round' }],
  ['Pennant', 'S', 'coaster', 4, 0.2, 4.0, 4.2, 'swing', 'Runs up its pole and snaps'],
  // the coaster's train: four cars that never stop, on a track that swoops across the whole wall (COASTER, below)
  ...[0, 1, 2, 3].map(k => [`Coaster car ${k + 1}`, 'M', 'coaster', [0, 0, 80], 0, 5.4, 4.4, 'rock', 'Rattles and throws sparks off its wheels', { moving: true, ride: 'coaster' }]),
  // the big wheel, off centre to the right, standing on the fourth shelf
  ['Wheel hub', 'L', 'wheel', [WHEEL.u * (WHEEL.d + CAMB), CAMU + WHEEL.v * (WHEEL.d + CAMB), WHEEL.d], 0, 5.6, 4.8, 'spin', 'The spokes light up one after another'],
  ...WHEEL.at.map((a, k) => { const [x, y] = wheelXY(a); return [`Gondola ${k + 1}`, 'S', 'wheel', [x, y, WHEEL.d], 0, 4.4, 3.6, 'swing', 'Rocks on its hanger; its lamp comes on']; }),
];

// The plates are wide: the rows fix how tall a plate can be, so the width carries the odds (at the table's widths
// 18% of a decent amateur's swings hit something; half as wide again brings it level with the other two scenes). The
// wheel's gondolas stay narrower so neighbours on the rim don't overlap.
const WIDE = name => (name.startsWith('Gondola') ? 1.22 : 1.5);
export const TARGETS = T.map(([name, size, set, row, u, w0, h, gag, says, extra = {}], i) => {
  const w = +(w0 * WIDE(name)).toFixed(1);
  const R = Array.isArray(row) ? null : ROWS[row], d = R ? R.d : row[2], Z = d + CAMB;
  const x = R ? +(u * SQUEEZE * Z).toFixed(1) : +row[0].toFixed(1), y = R ? +(CAMU + R.v * Z).toFixed(1) : +row[1].toFixed(1);
  const points = extra.ride === 'coaster' ? 500 : pay(d, y, size) * (extra.moving ? 2 : 1);
  return { i, no: i + 1, name, size, set, where: R ? R.name : set === 'wheel' ? 'The big wheel' : extra.ride === 'coaster' ? 'The coaster' : 'The striker tower', x, y, d, w, h, points, gag, says,
    surprise: extra.surprise || '', hidden: !!extra.hidden, moving: !!extra.moving, ride: extra.ride || null };
});

export const SURPRISES = {
  'Lever': { word: 'ALL ABOARD!', wakes: ['Coaster car 1', 'Coaster car 2', 'Coaster car 3', 'Gondola 1', 'Gondola 2', 'Gondola 3', 'Gondola 4', 'Gondola 5', 'Wheel hub'] },
  'High striker': { word: 'RING THE BELL!', wakes: ['Striker bell', 'Big bell'] },
  'Calliope': { word: 'THE CALLIOPE PLAYS!', wakes: ['Carousel horse 1', 'Carousel horse 2', 'Carousel horse 3', 'Swing chair 1', 'Swing chair 2', 'Swing chair 3', 'Swing chair 4'] },
  'Jackpot star': { word: 'JACKPOT!', wakes: 'all' },
};

// The duck row: six ducks on a belt that never stops, 1.2 m/s left to right across the third row, out of one end
// cabinet and into the other and round again behind the shelf. place(t, seconds) is where duck t's plate stands, its
// foot on the belt; away while it is inside a cabinet.
export const DUCKS = { d: ROWS[2].d, u0: -0.72 * SQUEEZE, u1: 0.72 * SQUEEZE, show: 0.62 * SQUEEZE, speed: 1.2 };
const duckFoot = CAMU + ROWS[2].v * (ROWS[2].d + CAMB) - 3.4 / 2;
export function duckU(k, sec) { const L = DUCKS.u1 - DUCKS.u0, Z = DUCKS.d + CAMB; return DUCKS.u0 + (((k / 6) * L + (DUCKS.speed / Z) * sec) % L + L) % L; }

// The coaster (Rhys, 12 December 2026: "it would be cool to have a roller coaster incorporated somehow"): one track
// that swoops across the whole wall, in front of the shelves, from the left tower down a big drop, round a loop, over
// a hill, down low in front of the near rows and away into the right tower. It is drawn only (thin rails: a ball goes
// through them); its four cars are the targets. Where the track is low it is also nearer, so it swings out toward you.
// COASTER.pts is the track as points about a metre apart, [x, y, d]; cars run it at `speed` and come round again
// after `gap` metres out of sight.
const lerp = (a, b, f) => a + (b - a) * f;
const rowY = k => CAMU + ROWS[k].v * (ROWS[k].d + CAMB);
// how far out the track runs at a height: 7 m in front of the row whose plates stand at that height
const dAt = y => { let k = 0; while (k < 4 && y > rowY(k + 1)) k++; const f = Math.max(-0.4, Math.min(1.25, (y - rowY(k)) / (rowY(k + 1) - rowY(k)))); return lerp(ROWS[k].d, ROWS[k + 1].d, f) - 7; };
const P3 = (u, y) => { const d = dAt(y); return [u * SQUEEZE * (d + CAMB), y, d]; };
const crom = (p0, p1, p2, p3, t) => p1.map((_, j) => 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t * t + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t * t * t));
const spline = (K) => { const out = []; for (let i = 0; i < K.length - 1; i++) { const p0 = K[Math.max(0, i - 1)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(K.length - 1, i + 2)]; for (let t = 0; t < 1; t += 1 / 24) out.push(crom(p0, p1, p2, p3, t)); } out.push(K[K.length - 1]); return out; };
export const COASTER = (() => {
  const LOOP = { u: -0.15, y: 9, r: 5.5 };                                  // the loop's foot, and its radius
  const foot = P3(LOOP.u, LOOP.y);
  const lead = spline([P3(-0.66, 25.5), P3(-0.56, 25), P3(-0.46, 21), P3(-0.34, 11.5), P3(-0.24, 9), foot]);
  const loop = []; for (let a = 0; a <= 360; a += 6) { const r = (a - 90) * Math.PI / 180; loop.push([foot[0] + Math.cos(r) * LOOP.r, LOOP.y + LOOP.r + Math.sin(r) * LOOP.r, foot[2] - 2.6 * a / 360]); }
  const out = loop[loop.length - 1];
  const tail = spline([out, [out[0] + 7, 9.6, out[2] - 0.6], P3(0.06, 17.5), P3(0.17, 18.5), P3(0.3, 8), P3(0.42, 3.2), P3(0.54, 5.5), P3(0.66, 9.5)]);
  const raw = [...lead, ...loop.slice(1), ...tail.slice(1)];
  // even steps of about a metre along it
  const pts = [raw[0]], S = [0]; let acc = 0;
  for (let i = 1; i < raw.length; i++) { const a = pts[pts.length - 1], b = raw[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (L >= 1 || i === raw.length - 1) { acc += L; pts.push(b); S.push(acc); } }
  return { pts, S, len: acc, speed: 1.5, gap: 46, space: 9.6, LOOP };
})();
// where the track is s metres along: [x, y, d] and its tilt (radians, the way a car leans: + nose up to the right)
export function trackAt(s) {
  const C = COASTER; let lo = 0, hi = C.S.length - 1;
  s = Math.max(0, Math.min(C.len, s));
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (C.S[m] <= s) lo = m; else hi = m; }
  const a = C.pts[lo], b = C.pts[hi], f = (s - C.S[lo]) / ((C.S[hi] - C.S[lo]) || 1);
  return { x: lerp(a[0], b[0], f), y: lerp(a[1], b[1], f), d: lerp(a[2], b[2], f), tilt: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}
export function place(t, sec) {
  const k = TARGETS.filter(q => q.ride === t.ride).findIndex(q => q.i === t.i);
  if (t.ride === 'coaster') {
    const C = COASTER, L = C.len + C.gap, s = (((C.speed * sec - k * C.space + 40) % L) + L) % L, p = trackAt(s);
    // out of play in the towers at either end; the plate's foot rides 0.4 m over the rail
    return { x: p.x, y: p.y + 0.4, d: p.d, tilt: p.tilt, s, away: s < 9 || s > C.len - 9 };
  }
  const u = duckU(k, sec);
  return { x: u * (DUCKS.d + CAMB), y: duckFoot, d: DUCKS.d, u, away: Math.abs(u) > DUCKS.show };
}

// No rock in this scene: the machine is all built.
export const SLABS = [];

// Built solids: oriented boxes { id, x, d, hw, hd, y0, y1, rot }. The six shelves (each runs from 2.5 m in front of
// its row to 4.5 m behind it, its top just under the plates' feet), the back wall with the marquee, a tower at each
// end, and the two cabinets the ducks run between.
const shelf = (k, hw, x = 0) => {
  const R = ROWS[k], Z = R.d + CAMB, hh = [2.8, 3.2, 3.4, 4.2, 4.2, 4.4][k], foot = CAMU + R.v * Z - hh / 2;
  return { id: 'shelf', x: x * SQUEEZE, d: R.d + 1, hw: hw * SQUEEZE, hd: 3.5, y0: GY, y1: +(foot - 0.25).toFixed(2), rot: 0, row: k };
};
// (the towers stand a little wider than the squeeze would put them, so the right one clears the striker's bell)
export const BOXES = [
  shelf(0, 36), shelf(1, 42), shelf(2, 52), shelf(3, 60), shelf(4, 46, -18), shelf(5, 68),   // the fourth stops short of the big wheel, which stands on the third
  { id: 'back wall', x: 0, d: 119, hw: 72 * SQUEEZE, hd: 2, y0: GY, y1: 36, rot: 0 },
  { id: 'tower', x: -58, d: 86, hw: 5, hd: 5, y0: GY, y1: 34, rot: 0 }, { id: 'tower', x: 62, d: 92, hw: 5, hd: 5, y0: GY, y1: 30, rot: 0 },
  { id: 'cabinet', x: -(DUCKS.show + 0.075) * (DUCKS.d + CAMB), d: DUCKS.d + 0.5, hw: 3.6, hd: 2.6, y0: duckFoot - 0.6, y1: duckFoot + 5.4, rot: 0 },
  { id: 'cabinet', x: (DUCKS.show + 0.075) * (DUCKS.d + CAMB), d: DUCKS.d + 0.5, hw: 3.6, hd: 2.6, y0: duckFoot - 0.6, y1: duckFoot + 5.4, rot: 0 },
];

// The booth: four bays 3.5 m apart, you in the second (as in the Old West)
export const BOOTH = {
  bays: [-3.5, 0, 3.5, 7], you: 1,
  x0: -7.35, x1: 10.85,
  front: 1.6, back: 5.4,
  beam: { y0: 4.1, y1: 4.6 },
  roof: { front: 4.65, back: 5.4 },
  counter: 1.05,
};
