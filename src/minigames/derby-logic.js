// Carnival Derby: a race to fill something, against the computer now and friends online later (pure: no DOM, no
// Three.js). Three scenes with one twist each (Rhys's picks, 12-13 December 2026; claude/status-carnival-derby.md):
//   derby   land on your ring: gold dot +3, inner ring +2, outer ring +1; your horse runs that many spaces
//   clown   fly the ball into your clown's mouth; hits in a row pay +1, +2, +3 ("hold the stream"), a miss resets
//   rocket  land on three fuel pads in order (near, middle, far); on the pad one pump, its centre two; four a stage
// Everyone races to GOAL (12). Each racer has a lane; you are in the lane at x = 0. Target sizes are per player.
// Metres, x right, -z downrange, the ball at the origin. Tested in tests/carnival-derby.test.mjs.

export const YD = 0.9144;
export const TUNE_V = 1;          // bump whenever a tuning number below changes (play data)
export const GOAL = 12;
export const LANE = 44;           // metres between lanes
export const LANE_X = [-LANE, 0, LANE, 2 * LANE];
export const SEATS = [1, 0, 2, 3]; // racer i stands in lane SEATS[i]: you in lane 2 (x = 0), rivals in 1, 3, 4
export const COLORS = ['#d23a2e', '#2f78c8', '#f0b429', '#3fa35c'];   // by lane

// s: target size against the Amateur's
export const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', s: 22 / 16, note: 'Big targets.' },
  { id: 'amateur', label: 'Amateur', s: 1, note: 'Standard targets.' },
  { id: 'pro', label: 'Pro', s: 11 / 16, note: 'Smaller targets.' },
  { id: 'tour', label: 'Tour', s: 7.5 / 16, note: 'Small targets.' },
];
// the computer racers: how scattered their swings are against the game's amateur (aim.js amateurMiss), on Amateur
// targets, and how often they swing
export const RIVALS = [
  { id: 'rookie', label: 'Rookie', k: 1.45 },
  { id: 'regular', label: 'Regular', k: 1.05 },
  { id: 'sharp', label: 'Sharp', k: 0.8 },
];
export const CPU_FIRST = [9, 15];   // seconds to a rival's first swing
export const CPU_GAP = [17, 23];    // seconds between its swings after that
export const RIVAL_NAMES = ['Dusty', 'Maple', 'Buck'];

export const CHALLENGES = [
  { id: 'win', text: 'Win the race', key: 'win', goal: 1 },
  { id: 'best2', text: 'Two top scores in a race', key: 'best', goal: 2 },
  { id: 'run4', text: 'Score on 4 swings in a row', key: 'run', goal: 4 },
  { id: 'quick', text: 'Finish in 10 swings or fewer', key: 'quick', goal: 1 },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (z, a, b, y0, y1) => y0 + (y1 - y0) * clamp((a - z) / (a - b), 0, 1);
// where a flight crosses the plane z = Z going downrange while still in the air
export function crossAt(pts, Z) {
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    if (a.phase !== 'flight') break;
    if (a.p[2] > Z && b.p[2] <= Z) { const f = (a.p[2] - Z) / (a.p[2] - b.p[2]); return { x: a.p[0] + (b.p[0] - a.p[0]) * f, y: a.p[1] + (b.p[1] - a.p[1]) * f, t: a.t + (b.t - a.t) * f, p: [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f, Z] }; }
  }
  return null;
}
export const landOf = pts => (pts.find(q => q.phase !== 'flight') || pts[pts.length - 1]);
// the flight up to where it was stopped (a mouth, a face), then at rest
export function cutAt(pts, hit) {
  const out = pts.filter(q => q.t < hit.t); if (!out.length) out.push(pts[0]);
  out.push({ ...out[out.length - 1], t: hit.t, p: hit.p }); out.push({ ...out[out.length - 1], t: hit.t + 0.5, phase: 'rest' }); return out;
}
// the flight up to its landing, then at rest (a derby ball stops where it lands; nothing rolls)
export function cutLanding(pts) {
  const k = pts.findIndex(q => q.phase !== 'flight'); if (k < 0) return pts;
  const out = pts.slice(0, k + 1); out.push({ ...pts[k], t: pts[k].t + 0.5, phase: 'rest' }); return out;
}

/* ---------------------------------------- the three scenes ---------------------------------------- */

// ---- the toy Derby: one ring target a lane, on a playfield that tips up at the back ----
export const DERBY = {
  id: 'derby', label: 'The Derby', unit: 'space', units: 'spaces', yd: 140, ringYd: 16, inner: 0.6, dot: 0.25,
  playY: -8, rampZ: -95, slope: 0.14, backZ: -176, tableY: -9, halfW: 2 * LANE + 5,
  stance: { back: 5.2, up: 1.6, ballAt: 0.975, fov: 46 },
};
// ---- the Clown: an upright mouth a lane, hit in flight ----
export const CLOWN = {
  id: 'clown', label: 'Clown Splash', unit: 'puff', units: 'puffs', planeYd: 130, shotYd: 150, mouthY: 14.0, mouthW: 19.5, mouthH: 13,
  K: 1.3, headW: 44.2, headH: 49.4, headY: 19.46, floorY: -15.64, lane: LANE * 1.3,
  stance: { back: 5.2, up: 1.6, ballAt: 0.953, fov: 56 },
};
// ---- the Rocket: three pads a lane, filled in order ----
export const ROCKET = {
  id: 'rocket', label: 'Lift-off', unit: 'pump', units: 'pumps', ladder: [130, 155, 190], per: 4, core: 0.4, tilt: [0.12, 0.17, 0.22],
  groundY: -14, ridgeY: 2, rocketZ: -262 * YD,
  stance: { back: 5.2, up: 1.6, ballAt: 0.93, fov: 52 },
};
const KERB = 0.205;   // how far down you can see over Lift-off's kerb, a metre out (the bake's kerb: 10 cm, 1.9 m ahead)
export const SCENES = [DERBY, CLOWN, ROCKET];
export const sceneById = id => SCENES.find(s => s.id === id) || DERBY;

// the Rocket's ladder for a player: the stock ladder times their distance factor (distances.js scaleFor; 1 for the
// simulated tool, which flies the tour table), to the nearest 5 yd, at least 20 yd apart
export function ladderFor(factor = 1) {
  const f = clamp(factor || 1, 0.4, 1.1), L = ROCKET.ladder.map(v => Math.round(v * f / 5) * 5);
  L[0] = Math.max(50, L[0]); L[1] = Math.max(L[0] + 20, L[1]); L[2] = Math.max(L[1] + 20, L[2]); return L;
}
// a pad's radius (yd) for the Amateur: bigger further out, so the hit rate holds (11 at 100 yd, 14 at 140, 17 at 180)
export const padYd = yd => 11 * Math.pow(yd / 100, 0.74);

// A setup is what a race is laid out as: the scene, each lane's target size, and (Rocket) the ladder.
//   lanes: [{ s }] by lane 0-3 (s: size against the Amateur's; a lane nobody races in keeps 1)
export function createSetup(sceneId, { sizes = [1, 1, 1, 1], ladder = null } = {}) {
  const sc = sceneById(sceneId), S = { scene: sc, id: sc.id, sizes: sizes.slice(0, 4) };
  if (sc === DERBY) {
    const z = -sc.yd * YD;
    S.targets = LANE_X.map((x, l) => ({ x, z, y: derbyY(z), r: sc.ringYd * YD * S.sizes[l] }));
    S.groundAt = (x, z2) => (z2 < sc.backZ - 14 || z2 > 10 || x < LANE_X[0] - LANE / 2 - 5 || x > LANE_X[3] + LANE / 2 + 5 ? sc.tableY : derbyY(z2));
  } else if (sc === CLOWN) {
    const z = -sc.planeYd * YD;
    S.targets = LANE_X.map((x, l) => ({ x: x * sc.K, z, y: sc.mouthY, w: sc.mouthW * S.sizes[l], h: sc.mouthH * S.sizes[l] }));
    S.groundAt = (x, z2) => (z2 > -2 && z2 < 11 ? 0 : sc.floorY);
  } else {
    S.ladder = (ladder || sc.ladder).slice();
    const zs = S.ladder.map(v => -v * YD);
    // the ground is one place, whoever plays: it steps up between where the stock pads stand and again to the launch
    // ridge. The pads step up the same way between a player's own distances, on drums as tall as that needs.
    const stair = (z0, z1, z2) => { const a = (z0 + z1) / 2, b = (z1 + z2) / 2; return z => (z > a + 3 ? 0 : z > a - 3 ? ramp(z, a + 3, a - 3, 0, 3) : z > b + 3 ? 3 : z > b - 3 ? ramp(z, b + 3, b - 3, 3, 9) : 9); };
    const G = sc.groundY, st = sc.ladder.map(v => -v * YD), c = Math.max(sc.rocketZ + 26, st[2] - padYd(sc.ladder[2]) * YD * 1.4 - 8), low = stair(...st), own = stair(...zs);
    S.hAt = z2 => G + (z2 > c ? low(z2) : z2 > c - 14 ? ramp(z2, c, c - 14, 9, 16) : z2 > sc.rocketZ - 30 ? 16 : z2 > sc.rocketZ - 68 ? ramp(z2, sc.rocketZ - 30, sc.rocketZ - 68, 16, 0) : 0);
    S.pads = LANE_X.map((x, l) => zs.map((z, s) => { const r = padYd(S.ladder[s]) * YD * S.sizes[l], sl = sc.tilt[s]; let y = G + own(z) + 1.4 + sl * r;
      for (let k = -1; k <= 1; k += 0.25) y = Math.max(y, S.hAt(z - k * r) + 0.8 - k * r * sl);   // clear of the ground all the way across
      return { x, z, r, sl, y, stage: s }; }));
    // a very short hitter's first pad would lie behind the kerb at your feet: lift that lane's three together until its front shows
    for (const lane of S.pads) { const p = lane[0], up = 1.9 - KERB * (sc.stance.back - p.z - p.r) - (p.y - p.r * p.sl); if (up > 0) for (const q of lane) q.y += up; }
    S.padAt = (x, z2) => { for (const lane of S.pads) for (const p of lane) if (Math.hypot(x - p.x, z2 - p.z) <= p.r) return p; return null; };
    S.groundAt = (x, z2) => { if (z2 > -2 && z2 < 22) return 0; const p = S.padAt(x, z2); return p ? p.y - (z2 - p.z) * p.sl : S.hAt(z2); };
    S.targets = S.pads.map(l => l[0]);
  }
  return S;
}
export const derbyY = z => (z > DERBY.rampZ ? DERBY.playY : DERBY.playY + DERBY.slope * (DERBY.rampZ - z));

// What a swing did, for the racer in lane `lane` (stage: the Rocket stage they are filling). Returns
//   { hit, gain (before the Clown's streak), best, why, long, right, high (m, against the target), stop }
// stop: where the flight ends for the picture ({ t, p }), or null to fly to its landing.
export function judge(S, lane, pts, { stage = 0 } = {}) {
  const sc = S.scene;
  if (sc === DERBY) {
    const T = S.targets[lane], q = landOf(pts), dx = q.p[0] - T.x, dz = q.p[2] - T.z, d = Math.hypot(dx, dz);
    const gain = d <= T.r * sc.dot ? 3 : d <= T.r * sc.inner ? 2 : d <= T.r ? 1 : 0;
    return { hit: gain > 0, gain, best: gain === 3, d, long: -dz, right: dx, high: 0, why: gain ? null : dirWhy(-dz, dx), stop: null, land: q.p };
  }
  if (sc === CLOWN) {
    const T = S.targets[lane], c = crossAt(pts, T.z);
    if (!c) { const q = landOf(pts); return { hit: false, gain: 0, best: false, long: -(q.p[2] - T.z), right: q.p[0] - T.x, high: 0, why: 'short', stop: null, land: q.p }; }
    const dx = c.x - T.x, dy = c.y - T.y, e = (dx / (T.w / 2)) ** 2 + (dy / (T.h / 2)) ** 2, hit = e <= 1;
    // a ball that misses the mouth but meets a face stops there; one that misses every head flies on to the wall
    let face = false; for (const H of S.targets) if (((c.x - H.x) / (sc.headW / 2)) ** 2 + ((c.y - sc.headY) / (sc.headH / 2)) ** 2 <= 1) face = true;
    const why = hit ? null : Math.abs(dy) / T.h >= Math.abs(dx) / T.w ? (dy > 0 ? 'high' : 'low') : dx > 0 ? 'right' : 'left';
    return { hit, gain: hit ? 1 : 0, best: false, e, long: 0, right: dx, high: dy, why, face: face && !hit, stop: hit || face ? { t: c.t, p: c.p } : null, land: c.p };
  }
  const P = S.pads[lane][stage], q = landOf(pts), dx = q.p[0] - P.x, dz = q.p[2] - P.z, d = Math.hypot(dx, dz);
  const gain = d <= P.r * sc.core ? 2 : d <= P.r ? 1 : 0, other = gain ? null : S.padAt(q.p[0], q.p[2]);
  return { hit: gain > 0, gain, best: gain === 2, d, long: -dz, right: dx, high: 0, why: gain ? null : other ? 'other-pad' : dirWhy(-dz, dx), stop: null, land: q.p };
}
const dirWhy = (long, right) => (Math.abs(long) >= Math.abs(right) ? (long > 0 ? 'long' : 'short') : right > 0 ? 'right' : 'left');

/* ---------------------------------------- the race ---------------------------------------- */

// racers: [{ name, cpu?: rival id }]; racer 0 is the player at this device
export function createRace(S, racers) {
  return { S, t: 0, over: false, winner: -1, order: [],
    racers: racers.map((r, i) => ({ ...r, i, lane: SEATS[i], prog: 0, streak: 0, stage: 0, pumps: 0, swings: 0, hits: 0, run: 0, bestRun: 0, bests: 0, done: false, at: null })) };
}
// Put a judged swing on the board. Returns { gain (what was added), word, stageDone, done }.
export function apply(race, i, res) {
  const R = race.racers[i], sc = race.S.scene; if (R.done) return { gain: 0, word: '', done: true };
  R.swings++;
  let gain = 0, stageDone = false, best = !!res.best;
  if (res.hit) {
    R.hits++; R.run++; R.bestRun = Math.max(R.bestRun, R.run);
    if (sc === CLOWN) { R.streak = Math.min(3, R.streak + 1); gain = R.streak; best = R.streak === 3; }
    else if (sc === ROCKET) { gain = Math.min(res.gain, sc.per - R.pumps); R.pumps += gain; if (R.pumps >= sc.per && R.stage < 2) { R.stage++; R.pumps = 0; stageDone = true; } else if (R.pumps >= sc.per) stageDone = true; }
    else gain = res.gain;
    if (best) R.bests++;
  } else { R.run = 0; if (sc === CLOWN) R.streak = 0; }
  gain = Math.min(gain, GOAL - R.prog); R.prog += gain;
  if (R.prog >= GOAL) { R.done = true; R.at = race.t; race.order.push(i); if (race.winner < 0) race.winner = i; }
  return { gain, best, stageDone, done: R.done, streak: R.streak, stage: R.stage };
}
// the standings: finished racers in the order they finished, then the rest by progress
export function standings(race) {
  const rest = race.racers.filter(r => !r.done).sort((a, b) => b.prog - a.prog || a.i - b.i).map(r => r.i);
  return [...race.order, ...rest];
}
export const stageOf = (race, i) => race.racers[i].stage;

/* ---------------------------------------- swings the game makes ---------------------------------------- */

// Where a racer aims: a landing spot { x, d } and the ground the solver should fly over.
export function aimOf(S, lane, stage = 0) {
  const sc = S.scene;
  if (sc === CLOWN) return { x: S.targets[lane].x, d: sc.shotYd * YD, flat: true, name: 'The mouth', yd: sc.shotYd };
  if (sc === ROCKET) { const p = S.pads[lane][stage]; return { x: p.x, d: -p.z, flat: false, name: `Stage ${stage + 1} pad`, yd: S.ladder[stage] }; }
  const T = S.targets[lane]; return { x: T.x, d: -T.z, flat: false, name: 'Your ring', yd: sc.yd };
}
// A rival's swing: the ideal ball for its lane with the amateur's miss scaled by its scatter k.
//   sims: { flat, ground } flight-only simulators; solve(sim, at) → { ball }; miss(ball, rnd) → ball
// from: the x of the bay the rival hits from (its own lane), so the ball is solved straight down that lane
export function rivalBall(S, lane, stage, k, { sims, solve, miss, rnd = Math.random, from = 0 }) {
  const a0 = aimOf(S, lane, stage), at = { ...a0, x: a0.x - from }, ideal = solve(at.flat ? sims.flat : sims.ground, at).ball, m = miss(ideal, rnd), o = { ...ideal };
  for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ideal[f] + (m[f] - ideal[f]) * k;
  return o;
}
export const between = ([a, b], rnd = Math.random) => a + (b - a) * rnd();

// points for the kit's score: 50 a step, the top score of a swing 25 more, 500 for the win, and up to 300 for pace
export const POINTS = { step: 50, best: 25, win: 500, place: [0, 200, 100, 0] };
export const paceBonus = swings => Math.max(0, 300 - 20 * Math.max(0, swings - 7));
