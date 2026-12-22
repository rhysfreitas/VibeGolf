// Trouble Shooters, scene 3: The Dam (pure data). Approved as a grey-box on 13 December 2026, book 3
// (claude/status-trouble-shooters-dam.md; the scripts are in tools/trouble/dam/).
// A curved dam across a canyon, seen at an angle from a survey ledge beyond its near end. Its face slopes at about
// 53 degrees, so a ball lands on it: twelve bays in two tiers, six each side of the keystone block. Leaks start at
// the two ends and crack inward; a crack that reaches the keystone ends the run. Land in the cement barge's hopper,
// mid-stream on the pool, and it pumps grout into the wall.
//
// The canyon is a mirror image about its centre line, with a second ledge on the far side for online co-op
// (LEDGE2, and each bay's `twin`: the bay that ledge sees where ledge 1 sees this one). Playing locally you are on
// ledge 1, whose frame this is: x right, y up, d downrange.

import { sm, gauss, landOf } from './ground.js';

export const ID = 'dam';
export const NAME = 'The Dam';
export const BLURB = 'The old dam is springing leaks. Your ball is the plug: land it in a leaking bay before a crack reaches the keystone.';
export const WORDS = {
  thing: 'leak', things: 'leaks', spot: 'bay', goal: 'the keystone', goalLong: 'the keystone',
  spawn: 'A leak at', clear: 'SEALED!', heart: 'PLUGGED!', direct: 'PLUGGED!', knock: 'Slowed', cutoff: 'BRACED!',
  heading: 'cracking toward', over: 'THE DAM HAS GONE', overSub: 'A crack reached the keystone',
  alarm: 'THE KEYSTONE!', alarmSub: 'A crack is running to the keystone',
  beacon: { button: 'Barge', ready: 'Ready: land in the hopper to pump grout', called: 'Grout pumped', splash: 'GROUT GOING IN!', reloading: 'The barge is still mixing', back: 'The barge has a fresh batch' },
  rules: [
    'Leaks spring in the bays at the two ends of the dam and <b>crack inward</b>, bay to bay. If a crack reaches <b>the keystone</b>, the red block in the middle, the run is over.',
    'Land a ball <b>in a leaking bay</b> to slow the leak a stage. Land it <b>on the leak itself</b>, the middle of the bay, and it is sealed.',
    'A black crack shows where a leak is heading. Land in <b>that bay</b> first to brace it.',
    'The <b>cement barge</b> is moored on the pool, low to your right. Land in its hopper and it pumps grout into the wall: weeps and jets are sealed, gushers drop to a weep. It mixes for three minutes.',
  ],
};
export const HEART = 'centre';
export const DIRECT = false;
export const WATER = -16.2;        // the pool below the dam
export const PITCH = -0.03;

/* ---- the canyon: p along the dam's chord from its near end, q downstream of it ---- */
// A ledge stands TP along the chord from its end of the dam (negative: beyond it) and TQ downstream, and faces FACE
// in from straight up the canyon, so the whole dam is in view.
export const CH = 158.2, TP = -16, TQ = 90, FACE = 36 * Math.PI / 180;
export const U = [Math.cos(FACE), Math.sin(FACE)], N = [Math.sin(FACE), -Math.cos(FACE)];     // U along the chord, N downstream
const A = [-TP * U[0] - TQ * N[0], -TP * U[1] - TQ * N[1]];
export const at = (p, q) => [A[0] + p * U[0] + q * N[0], A[1] + p * U[1] + q * N[1]];
export const pq = (x, d) => ({ p: (x - A[0]) * U[0] + (d - A[1]) * U[1], q: (x - A[0]) * N[0] + (d - A[1]) * N[1] });
export const mirror = (x, d) => { const { p, q } = pq(x, d); return at(CH - p, q); };
// the dam: an arc bulging upstream. CREST its top, RES the lake behind it, THICK the crest's width, TAN the face's slope
export const SAG = 16, RAD = ((CH / 2) ** 2 + SAG * SAG) / (2 * SAG), TH0 = Math.asin(CH / 2 / RAD), LEN = 2 * TH0 * RAD;
export const CREST = 16, RES = 13, THICK = 7, TAN = 1.346, TOE = -19, RMAX = (CREST - TOE) / TAN;
const M = at(CH / 2, 0), C = [M[0] + N[0] * (RAD - SAG), M[1] + N[1] * (RAD - SAG)];
// a point on the arc: s along it (0 near end, 1 far end), off metres outside it (negative = downstream of the crest's edge)
export const arc = (s, off = 0) => { const th = (2 * s - 1) * TH0, r = RAD + off; return { x: C[0] + r * (-N[0] * Math.cos(th) + U[0] * Math.sin(th)), d: C[1] + r * (-N[1] * Math.cos(th) + U[1] * Math.sin(th)), th }; };
// where (x, d) is against the dam: s along it, r = metres downstream of the crest's edge (< 0 is behind it)
export const onDam = (x, d) => { const vx = x - C[0], vd = d - C[1], th = Math.atan2(vx * U[0] + vd * U[1], -(vx * N[0] + vd * N[1])); return { s: (th / TH0 + 1) / 2, r: RAD - Math.hypot(vx, vd), th }; };
const shelfDist = (x, d) => Math.hypot(Math.max(0, Math.abs(x) - 9), Math.max(0, d - 1.2));
// how far (x, d) is from the nearer ledge's shelf (0 on it)
export const ledgeDist = (x, d) => { if (pq(x, d).p > CH / 2) [x, d] = mirror(x, d); return shelfDist(x, d); };

// the land as modelled for the picture, over the shapes below (ledge 1's half; the far half is its mirror image)
export const land = await landOf(ID);
function half(x, d, bare, shapes) {                                       // ledge 1's half of the canyon
  const dd = shelfDist(x, d); if (dd <= 0) return 0;
  const { p, q } = pq(x, d), k = onDam(x, d);
  const rough = 0.9 * Math.sin(x * 0.071 + d * 0.031) + 0.7 * Math.sin(x * 0.043 - d * 0.057 + 1.3) + 0.3 * Math.sin(x * 0.13 + d * 0.11);
  let y = Math.max(-27, -27 * (Math.max(p, TP) - TP) / 50) + rough * sm(0, 25, dd);
  const by = -1.0 - 0.26 * dd, w = sm(125, 62, dd); y = by * w + y * (1 - w);       // the ledge, then one slope down to the pool
  y = Math.min(y, -21 + 0.9 * Math.max(0, CH / 2 - p - 11) + 0.5 * Math.max(0, 60 - q));   // the river's channel down the middle
  y = Math.max(y, Math.min(46, 0.42 * (TP - 36 - p)) + rough - 4);                  // the canyon wall climbing behind the ledge
  y += (CREST + 4 - y) * sm(3, -7, p) * sm(k.r < 0 ? 90 : 34, k.r < 0 ? 50 : 12, Math.abs(k.r)) * 0.96;   // a rock shoulder where the dam meets the wall
  if (k.r < -THICK) y += Math.min(70, 0.25 * (-k.r - THICK)) * sm(-10, 60, -p);     // the shores climb behind the lake
  y += gauss(p, q, TP - 175, 60, 70, 110, 42);                                      // the canyon's rim
  if (!shapes) y += land(x, d);
  if (!bare && k.s > -0.02 && k.s < 1.02 && k.r > -THICK - 0.01) y = Math.max(y, k.r < 0 ? CREST : CREST - k.r * TAN);   // the dam: a flat crest, then the sloping face
  return y;
}
// the ground as drawn (no dam, no water): the scene draws the dam, the pool and the lake itself
export function bare(x, d) { if (pq(x, d).p > CH / 2) [x, d] = mirror(x, d); return half(x, d, true); }
export function shapesAt(x, d) { if (pq(x, d).p > CH / 2) [x, d] = mirror(x, d); return half(x, d, true, true); }   // before the land: what the bake starts from
function solid(x, d) { if (pq(x, d).p > CH / 2) [x, d] = mirror(x, d); return half(x, d, false); }

/* ---- the twelve bays: three columns each side of the keystone block, an upper and a lower tier ---- */
// A bay is a landing area like any other scene's spot: x, d its middle, rx along the dam, rd up the slope (in plan).
export const KS = [0.46, 0.54];
const E0 = 0.025, CW = (KS[0] - E0) / 3;
export const COLS = [0, 1, 2].map(i => [E0 + i * CW, E0 + (i + 1) * CW]).concat([0, 1, 2].map(i => [KS[1] + i * CW, KS[1] + (i + 1) * CW]));
export const TIER_Y = [8, -8];     // a tier's middle against the ledge
const NAMES = [['North Abutment', 'North Drain'], ['Gauge Stair', 'Old Outlet'], ['Block Nine', 'The Sluice'], ['Block Twelve', 'Low Gallery'], ['Crane Bay', 'Turbine Bay'], ['South Abutment', 'South Drain']];
const raw = [];
COLS.forEach(([s0, s1], col) => [0, 1].forEach(tier => {
  const s = (s0 + s1) / 2, r = (CREST - TIER_Y[tier]) / TAN, a = arc(s, -r), th = a.th;
  raw.push({ name: NAMES[col][tier], col, tier, s, r, x: a.x, d: a.d, rx: (s1 - s0) * LEN / 2 * (RAD - r) / RAD, rd: 8 / TAN, rot: Math.atan2(N[1] * Math.sin(th) + U[1] * Math.cos(th), N[0] * Math.sin(th) + U[0] * Math.cos(th)), tilt: 0, bench: null, y: TIER_Y[tier] });
}));
raw.sort((a, b) => Math.hypot(a.x, a.d) - Math.hypot(b.x, b.d));       // numbered by distance from ledge 1
export const SPOTS = raw.map((z, i) => ({ i, n: i + 1, ...z }));
export const bay = (col, tier) => SPOTS.find(z => z.col === col && z.tier === tier).i;
for (const z of SPOTS) z.twin = bay(5 - z.col, z.tier);

/* ---- the cement barge: mid-stream on the centre line, its hopper 9 m across (Rhys, 13 December 2026: "fine for now") ---- */
const BQ = 42, bp = at(CH / 2, BQ);   // 12 m nearer the dam than first built, so the hopper is 27 deg right, inside a projector's view (18 December 2026)
export const BARGE = { x: bp[0], d: bp[1], rot: Math.atan2(N[1], N[0]), deck: 1.4, half: [16, 6.1], hopper: [-4.35, 0] };   // hull half-size along and across; the hopper's place on it
const hop = [bp[0] + BARGE.hopper[0] * N[0], bp[1] + BARGE.hopper[0] * N[1]];
export const BEACON = { name: 'Cement barge', x: hop[0], d: hop[1], rx: 4.5, rd: 4.5, rot: 0, bench: 0, tilt: 0, y: WATER + BARGE.deck, reload: 180 };
const onBarge = (x, d) => { const dx = x - BARGE.x, dd = d - BARGE.d; return Math.abs(dx * N[0] + dd * N[1]) <= BARGE.half[0] && Math.abs(dx * U[0] + dd * U[1]) <= BARGE.half[1]; };

// the ground a ball meets: the canyon and the dam, the pool's surface below it, the lake's behind it, the barge's deck
export function heightAt(x, d) {
  const y = solid(x, d), k = onDam(x, d);
  if (k.r < -THICK) return Math.max(y, RES);
  if (onBarge(x, d)) return WATER + BARGE.deck;
  return Math.max(y, WATER);
}
export const groundAt = (x, z) => heightAt(x, -z);

/* ---- the cracks ---- */
export const LINKS = [];
for (const w of [[0, 1, 2], [5, 4, 3]]) { for (const c of w) LINKS.push([bay(c, 0), bay(c, 1)]); for (let i = 0; i < 2; i++) for (const t of [0, 1]) LINKS.push([bay(w[i], t), bay(w[i + 1], t)]); }
// what you are protecting: the keystone block, reached from the four bays beside it. Not a target: a ball on it does
// nothing (Rhys, 13 December 2026).
const k0 = arc(0.5, -12 / TAN);
export const GOAL = { spot: -1, x: k0.x, d: k0.d, y: CREST - 12, name: 'The keystone', from: [bay(2, 0), bay(2, 1), bay(3, 0), bay(3, 1)] };
export const ENTRY = [bay(0, 0), bay(0, 1), bay(5, 0), bay(5, 1)];     // leaks start in the outer columns
// which way a crack runs next: toward the keystone, and along the lower tier first (more water behind it)
export function rank(from, to, ctx) { return to < 0 ? 10 : -ctx.hops[to] + (SPOTS[to].tier ? 0.1 : 0); }

// ledge 2 (online co-op): where it stands and the way it faces, in this frame
const t2 = at(CH - TP, TQ);
export const LEDGE2 = { x: t2[0], d: t2[1], fx: -Math.sin(FACE) * U[0] - Math.cos(FACE) * N[0], fd: -Math.sin(FACE) * U[1] - Math.cos(FACE) * N[1] };
