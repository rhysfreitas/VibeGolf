// Cannon Duel: the three scenes as data (pure). Metres; the ball at the origin on your gun deck, x right, y up,
// -z downrange. Sizes are the Amateur's. The same numbers the grey-box books were drawn and flown from
// (tools/minigames/cannon-duel/fort.js and ships.js; tests/cannon-duel.test.mjs keeps the two in step).
//
// A piece: { id, name, x, yd (yards out), d (metres out), w, h, dp (width, height, depth), gy (its foot), y (its middle) }.
// The seventh piece is the gun: it only counts once the other six are down.

export const YD = 0.9144;
const make = RAW => RAW.map(([id, name, x, yd, w, h, dp, gy]) => ({ id, name, x, yd, d: yd * YD, w, h, dp, gy, y: gy + h / 2 }));
const STANCE = { back: 5.2, up: 1.6, ballAt: 0.955, fov: 46 };

/* ---- the hill forts: two stone forts across a valley ---- */
const VALLEY = -24;
const prof = (P, r) => { if (r <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (r <= P[i][0]) { const t = (r - P[i - 1][0]) / (P[i][0] - P[i - 1][0]), s = t * t * (3 - 2 * t); return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * s; } return P[P.length - 1][1]; };
const THEIRS = [[0, 12], [9, 11.5], [17, 6], [26, 4.5], [36, -2.5], [50, -4], [62, -13], [92, VALLEY]];   // their hill: terraces for the keep, the towers, the outworks
const OURS = [[0, 0], [22, 0], [30, -2], [45, -9], [85, VALLEY]];
const HC = { x: 0, z: -151, sx: 1.3 };
const n2 = (x, z) => Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.4) + 0.5 * Math.sin(x * 0.047 - z * 0.039 + 2.1);
const riverZ = x => -68 + 9 * Math.sin(x / 85) - 0.00035 * x * x;
function fortGround(x, z) {
  const a = prof(THEIRS, Math.hypot((x - HC.x) / HC.sx, z - HC.z)), b = prof(OURS, Math.hypot(x / 2.2, z - 6));
  const far = Math.max(0, -250 - z), back = far * 0.15 / (1 + far / 900) + Math.min(1, far / 300) * (n2(x * 0.6, z * 0.6) * 16 + n2(x * 0.23 + 40, z * 0.23) * 30 * Math.min(1, far / 500));
  const behind = z > 60 ? Math.min(40, (z - 60) * 0.2) : 0;
  let y = Math.max(a, b, VALLEY + back + behind + n2(x, z) * 1.2);
  const dz = Math.abs(z - riverZ(x)); if (dz < 16) { const t = dz / 16, s = t * t * (3 - 2 * t); y = (VALLEY - 1.4) + (y - (VALLEY - 1.4)) * s; }
  return y;
}
const FORT_RAW = [['wb', 'West bastion', -30, 118, 20, 12, 12], ['gate', 'Gatehouse', 0, 125, 16, 15, 10], ['eb', 'East bastion', 30, 132, 20, 12, 12],
  ['wt', 'West tower', -21, 145, 12, 24, 12], ['et', 'East tower', 22, 155, 12, 24, 12], ['keep', 'Keep', 0, 165, 22, 20, 14], ['cannon', 'The cannon', 0, 166, 16, 11, 10]];
export const FORTS = {
  id: 'forts', label: 'Hill forts', them: 'their fort', gun: 'the cannon', stance: STANCE, VALLEY, HC, riverZ,
  ground: fortGround, solid: true,                                    // a ball that meets their hill stops there
  PIECES: make(FORT_RAW.map(([id, name, x, yd, w, h, dp]) => [id, name, x, yd, w, h, dp, fortGround(x, -yd * YD) + (id === 'cannon' ? 3 : 0)])),
  ease: [0, 5, 1, 2, 3, 4],                                           // which standing piece to offer first: the likeliest hit
  mine: ['West tower', 'Bunting', 'East tower', 'West wall', 'East wall', 'Keep'],   // your own six, in the order they fall
  wide: { pos: [-58, 44, 74], look: [14, -2, -118] },
};

/* ---- the pirate bay: their galleon at an angle, bow nearer on the left; it rides the swell ---- */
const SEA = -9;
export const PIRATE = {
  id: 'pirate', label: 'Pirate bay', them: 'her ship', gun: 'the great gun', stance: STANCE, SEA,
  ground: () => SEA, solid: false, water: true,
  ship: { bow: [-31, 106], stern: [31, 154], beam: 17, deck: -1.5 },
  PIECES: make([['bow', 'Bow', -23, 122, 17, 12, 12, -7], ['fore', 'Foremast', -13, 131, 13, 24, 8, 3], ['waist', 'Gun deck', -2, 139, 19, 10, 12, -8],
    ['main', 'Mainmast', 1, 143, 14, 28, 8, 3], ['mizzen', 'Mizzenmast', 13, 154, 12, 22, 8, 6], ['stern', 'Stern castle', 24, 163, 18, 17, 13, -7], ['cannon', 'The great gun', 1, 144, 16, 11, 10, -1]]),
  ease: [0, 1, 2, 3, 5, 4],
  swell: { A: 4, T: 14, roll: 2.5, masts: ['fore', 'main', 'mizzen'] },   // metres either way, seconds a cycle; the sails sway `roll` m
  mine: ['Port rail', 'Port shrouds', 'Starboard rail', 'Starboard shrouds', 'Foremast', 'Mainmast'],
  wide: { pos: [62, 40, 82], look: [-12, -4, -118] },
};

/* ---- space battleships: their ship at an angle the other way; two asteroids drift across between you ---- */
export const SPACE = {
  id: 'space', label: 'Space battleships', them: 'their ship', gun: 'the main gun', stance: STANCE,
  ground: () => -60, solid: false, space: true,
  ship: { bow: [33, 104], stern: [-33, 156], beam: 18, deck: 6 },
  PIECES: make([['prow', 'Prow', 24, 121, 17, 12, 12, -4], ['turret', 'Forward turret', 13, 131, 14, 13, 10, 8], ['hangar', 'Hangar bay', 2, 139, 20, 10, 12, -7],
    ['bridge', 'Bridge tower', -2, 144, 12, 27, 9, 5], ['mast', 'Sensor mast', -14, 155, 13, 21, 8, 7], ['engines', 'Engines', -24, 163, 18, 16, 13, -6], ['cannon', 'The main gun', 0, 144, 16, 11, 10, -4]]),
  ease: [0, 2, 1, 5, 3, 4],
  rocks: [[60, 21, 6, 1.2, -50], [84, 23, 7, -1.0, 30]],              // [metres out, height, radius, speed m/s (+ = to the right), where it starts]
  lane: 90,                                                           // each drifts from -lane to +lane and comes round again
  mine: ['Port pillar', 'Port beam', 'Starboard pillar', 'Starboard beam', 'Port gun', 'Starboard gun'],
  wide: { pos: [-66, 44, 86], look: [14, 2, -116] },
};
export const SCENES = [FORTS, PIRATE, SPACE];
