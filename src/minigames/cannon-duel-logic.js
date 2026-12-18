// Cannon Duel: two forts (or ships) shoot it out in real time; knock down their six pieces, then their gun (pure: no
// DOM, no Three.js). Rhys's picks, 13-14 December 2026 (claude/status-cannon-duel.md): real time against the computer
// (friends online later), pure offence, any order, the gun last, each player's target fort at their own size, a
// computer that swings at your pace. Three scenes with one twist each: the hill forts (none), the pirate bay (her ship
// rides the swell) and space battleships (two asteroids drift across and stop a shot that meets one).
// Metres, x right, -z downrange, the ball at the origin. Tested in tests/cannon-duel.test.mjs.

import { SCENES, FORTS, YD } from './duel/scenes.js';
export { SCENES, YD };
export const TUNE_V = 1;          // bump whenever a tuning number below, or in duel/scenes.js, changes (play data)
export const N = 6, GUN = 6;      // six pieces, then the gun
export const sceneById = id => SCENES.find(s => s.id === id) || FORTS;

// s: the size of the fort you shoot at, against the Amateur's
export const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', s: 1.5, note: 'A big fort to hit.' },
  { id: 'amateur', label: 'Amateur', s: 1, note: 'Standard.' },
  { id: 'pro', label: 'Pro', s: 0.72, note: 'A smaller fort.' },
  { id: 'tour', label: 'Tour', s: 0.52, note: 'A small fort.' },
];
// the computer: how scattered its swings are against the game's amateur (aim.js amateurMiss), at your fort drawn at
// the Amateur's size (Proposed; the book's flat hit chances were Rookie 50%, Regular 62%, Sharp 74% a swing)
export const OPPONENTS = [
  { id: 'rookie', label: 'Rookie', k: 1.5 },
  { id: 'regular', label: 'Regular', k: 1.0 },
  { id: 'sharp', label: 'Sharp', k: 0.7 },
];
export const CHALLENGES = [
  { id: 'win', text: 'Win the duel', key: 'win', goal: 1 },
  { id: 'run3', text: 'Knock down 3 in a row', key: 'run', goal: 3 },
  { id: 'guard', text: 'Win with 3 of your own still standing', key: 'guard', goal: 1 },
  { id: 'quick', text: 'Win in 10 swings or fewer', key: 'quick', goal: 1 },
];
// points for the kit's score: a piece, the gun, the win, and up to 300 for pace
export const POINTS = { piece: 100, gun: 250, win: 500 };
export const paceBonus = swings => Math.max(0, 300 - 25 * Math.max(0, swings - 8));

/* ---------------------------------------- the layout ---------------------------------------- */

// a piece at a level's size: it grows from its foot, on the same spot
export const sized = (p, s) => ({ ...p, w: p.w * s, h: p.h * s, dp: p.dp * (0.6 + 0.4 * s), y: p.gy + p.h * s / 2 });
// A setup is the fort a shooter aims at: the scene and the pieces at that shooter's size.
export function createSetup(sceneId, { size = 1 } = {}) {
  const sc = sceneById(sceneId), sw = sc.swell;
  return { scene: sc, id: sc.id, size, pieces: sc.PIECES.map(p => ({ ...sized(p, size), sway: !!(sw && sw.masts.includes(p.id)) })), groundAt: (x, z) => sc.ground(x, z) };
}
// the pirate's swell at time t: how far her ship is lifted, and how far her sails have swayed
export const heave = (sc, t) => (sc.swell ? sc.swell.A * Math.sin(2 * Math.PI * t / sc.swell.T) : 0);
export const sway = (sc, t) => (sc.swell ? sc.swell.roll * Math.cos(2 * Math.PI * t / sc.swell.T) : 0);
// where asteroid i is at time t (its x; its height and distance never change)
export function rockX(sc, i, t) { const [, , , v, x0] = sc.rocks[i], L = sc.lane * 2; return ((((x0 + v * t) + sc.lane) % L) + L) % L - sc.lane; }
export const rocksAt = (sc, t) => (sc.rocks || []).map(([d, y, r], i) => ({ x: rockX(sc, i, t), y, z: -d, r }));
// where a piece is at time t (the swell moves it)
export function pieceAt(S, i, t = 0) { const p = S.pieces[i], sc = S.scene; return sc.swell ? { ...p, x: p.x + (p.sway ? sway(sc, t) : 0), gy: p.gy + heave(sc, t), y: p.y + heave(sc, t) } : p; }

/* ---------------------------------------- what a flight meets ---------------------------------------- */

export const standing = mask => { const a = []; for (let i = 0; i < N; i++) if (mask >> i & 1) a.push(i); return a; };
export const FULL = (1 << N) - 1;
// Which piece a flight knocks down. pts: physics flight points ({ t, p, phase }); mask: which of the six stand (a bit
// each); t0: the game clock at launch (the swell and the asteroids are where they are at t0 + the ball's own time).
// Returns { kind: 'piece', i, t, p } (i === GUN for the gun), { kind: 'rock', i, t, p }, { kind: 'ground', t, p }
// (their hill, the sea) or { kind: 'gone', t, p } (it flew on), and `near`: how it passed the piece aimed at (below).
export function findHit(S, pts, mask, { t0 = 0 } = {}) {
  const sc = S.scene, P = S.pieces, live = mask ? standing(mask) : [GUN], rocks = sc.rocks || [];
  for (let j = 1; j < pts.length; j++) {
    const a = pts[j - 1], b = pts[j]; if (a.phase && a.phase !== 'flight') return { kind: 'ground', t: a.t, p: a.p };
    if (b.p[2] > -40) continue; if (b.p[2] < -200) break;
    const steps = Math.max(1, Math.ceil(Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]) / 0.5));
    for (let s = 1; s <= steps; s++) {
      const f = s / steps, x = a.p[0] + (b.p[0] - a.p[0]) * f, y = a.p[1] + (b.p[1] - a.p[1]) * f, z = a.p[2] + (b.p[2] - a.p[2]) * f, t = a.t + (b.t - a.t) * f;
      for (let k = 0; k < rocks.length; k++) { const [d, ry, r] = rocks[k]; if (Math.abs(-z - d) > r) continue; const rx = rockX(sc, k, t0 + t); if ((x - rx) ** 2 + (y - ry) ** 2 + (-z - d) ** 2 <= r * r) return { kind: 'rock', i: k, t, p: [x, y, z] }; }
      const hv = heave(sc, t0 + t), sw = sc.swell ? sway(sc, t0 + t) : 0;
      for (const i of live) { const q = P[i]; if (Math.abs(x - q.x - (q.sway ? sw : 0)) <= q.w / 2 && y - hv >= q.gy - 0.5 && y - hv <= q.gy + q.h && -z >= q.d - q.dp / 2 && -z <= q.d + q.dp / 2) return { kind: 'piece', i, t, p: [x, y, z] }; }
      if (sc.solid && z < -60 && y < sc.ground(x, z) - 0.2) return { kind: 'ground', t, p: [x, y, z] };
      if (!sc.solid && y < sc.ground(x, z)) return { kind: 'ground', t, p: [x, sc.ground(x, z), z] };
    }
  }
  const q = pts[pts.length - 1]; return { kind: 'gone', t: q.t, p: q.p };
}
// How a flight passed the piece it was aimed at: metres right and high of its front face's middle as it crossed that
// plane, and the word for the miss ('short' when it never got there).
export function nearOf(S, pts, i, { t0 = 0 } = {}) {
  const q = S.pieces[i], Z = -(q.d - q.dp / 2);
  for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j]; if (a.phase && a.phase !== 'flight') break;
    if (a.p[2] > Z && b.p[2] <= Z) { const f = (a.p[2] - Z) / (a.p[2] - b.p[2]), t = a.t + (b.t - a.t) * f, c = pieceAt(S, i, t0 + t), right = a.p[0] + (b.p[0] - a.p[0]) * f - c.x, high = a.p[1] + (b.p[1] - a.p[1]) * f - c.y;
      const ex = Math.max(0, Math.abs(right) - q.w / 2), ey = Math.max(0, Math.abs(high) - q.h / 2);
      return { right, high, by: Math.hypot(ex, ey), why: ex === 0 && ey === 0 ? null : ey / q.h >= ex / q.w ? (high > 0 ? 'high' : 'low') : right > 0 ? 'right' : 'left' }; } }
  return { right: 0, high: 0, by: Infinity, why: 'short' };
}
// the flight up to where it was stopped, then at rest (for the picture)
export function cutAt(pts, hit) {
  const out = pts.filter(q => q.t < hit.t); if (!out.length) out.push(pts[0]);
  out.push({ ...out[out.length - 1], t: hit.t, p: hit.p }); out.push({ ...out[out.length - 1], t: hit.t + 0.5, phase: 'rest' }); return out;
}

// the flight up to its landing, then at rest (nothing rolls here)
export function cutLanding(pts) {
  const k = pts.findIndex(q => q.phase && q.phase !== 'flight'); if (k < 0) return pts;
  const out = pts.slice(0, k + 1); out.push({ ...pts[k], t: pts[k].t + 0.5, phase: 'rest' }); return out;
}

/* ---------------------------------------- the duel ---------------------------------------- */

// sides: [{ name }, { name, cpu }]; side 0 is the player at this device. Each side's `mask` is its own six pieces
// still standing; a swing by side i knocks pieces off side 1 - i.
// turns (two people at one device, a swing each, side 0 first; Rhys, 17 December 2026): the side that swung second
// always gets as many swings as the first, so when side 0 takes the gun while its own is in the open, side 1 has one
// swing to answer (`pending`); taking the gun with it makes the duel a `draw`, anything else and side 0 has won.
export function createDuel(sides, { turns = false } = {}) {
  return { t: 0, winner: -1, turns, draw: false, pending: -1, sides: sides.map((s, i) => ({ ...s, i, mask: FULL, gun: true, swings: 0, hits: 0, run: 0, bestRun: 0, order: [] })) };
}
export const gunOpen = side => side.mask === 0;
export const left = side => standing(side.mask).length;
// Put a swing by side i on the board. hit: findHit's answer against the other side's fort. Returns
//   { piece (0-5, GUN, or -1), opened (their gun is now in the open), win }
export const over = duel => duel.winner >= 0 || duel.draw;
export function apply(duel, i, hit) {
  const me = duel.sides[i], them = duel.sides[1 - i]; if (over(duel)) return { piece: -1, opened: false, win: false };
  me.swings++;
  if (duel.pending >= 0) { // the answering swing: only the gun will do
    const got = !!hit && hit.kind === 'piece' && hit.i === GUN, first = duel.pending; duel.pending = -1;
    if (got) { me.hits++; me.run++; me.bestRun = Math.max(me.bestRun, me.run); them.gun = false; duel.draw = true; return { piece: GUN, opened: false, win: false, draw: true }; }
    me.run = 0; duel.winner = first; return { piece: -1, opened: false, win: false, lost: true };
  }
  if (!hit || hit.kind !== 'piece') { me.run = 0; return { piece: -1, opened: false, win: false }; }
  me.hits++; me.run++; me.bestRun = Math.max(me.bestRun, me.run);
  if (hit.i === GUN) {
    them.gun = false;
    if (duel.turns && me.swings > them.swings && gunOpen(me)) { duel.pending = i; return { piece: GUN, opened: false, win: false, reply: true }; }
    duel.winner = i; return { piece: GUN, opened: false, win: true };
  }
  them.mask &= ~(1 << hit.i); them.order.push(hit.i);
  return { piece: hit.i, opened: them.mask === 0, win: false };
}
// what to aim at when the player hasn't picked: the likeliest standing piece, or the gun
export function suggest(sc, mask) { if (!mask) return GUN; for (const i of sc.ease) if (mask >> i & 1) return i; return GUN; }
export const canAim = (mask, i) => (i === GUN ? mask === 0 : !!(mask >> i & 1));
// the point a swing at piece i should fly through: the middle of its front face (where it sits level)
// a bigger piece (an easier level) grows up from its foot: aim no higher than the middle of the piece at its plain size,
// so an easier level never asks for a longer club
export const aimPoint = (S, i) => { const p = S.pieces[i]; return { x: p.x, y: p.gy + Math.min(p.h, p.h / (S.size || 1)) / 2, z: -(p.d - p.dp / 2) }; };
// does a flight (the Ideal one for a target) meet an asteroid as things stand at time t? (the warning on a target)
export function rockOnLine(sc, pts, t, pad = 2) {
  const rocks = rocksAt(sc, t); if (!rocks.length) return false;
  for (const q of pts) { if (q.p[2] > -40) continue; if (q.p[2] < -110) break; for (const r of rocks) if ((q.p[0] - r.x) ** 2 + (q.p[1] - r.y) ** 2 + (q.p[2] - r.z) ** 2 <= (r.r + pad) ** 2) return true; }
  return false;
}

/* ---------------------------------------- the computer ---------------------------------------- */

// The computer swings at your pace (Rhys's pick): the middle of your last five gaps between swings, held between
// 12 and 45 s, starting from 20 s until it has seen two; each of its gaps wobbles 15% either way.
export const PACE = { seed: 20, min: 12, max: 45, keep: 5, wobble: 0.15, first: [9, 14] };
export function createPace() {
  const gaps = [];
  return { gaps,
    note(sec) { if (sec > 3 && sec < 120) { gaps.push(sec); if (gaps.length > PACE.keep) gaps.shift(); } },
    get mid() { if (gaps.length < 2) return PACE.seed; const s = gaps.slice().sort((a, b) => a - b), m = s.length >> 1; return Math.max(PACE.min, Math.min(PACE.max, s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2)); },
    next(rnd = Math.random) { return this.mid * (1 - PACE.wobble + 2 * PACE.wobble * rnd()); },
    first(rnd = Math.random) { return PACE.first[0] + (PACE.first[1] - PACE.first[0]) * rnd(); } };
}
// The computer's swing at your fort: it plays the same shot you would at the Amateur's size, with the amateur's miss
// scaled by its scatter k, and your fort falls by the same rule. Its fort has no swell and no asteroids to worry it
// (your ship does not ride, and the rocks only cross your line: Proposed).
//   S0: createSetup(scene, { size: 1 }); mask: your pieces still standing; solve(aim) → { ball }; fly(ball) → pts; miss(ball, rnd) → ball
// Returns { aim (the piece it went for), hit (findHit's answer) }.
export function cpuSwing(S0, mask, k, { solve, fly, miss, rnd = Math.random }) {
  const aim = suggest(S0.scene, mask), ideal = solve(aimPoint(S0, aim)).ball, m = miss(ideal, rnd), ball = { ...ideal };
  for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) ball[f] = ideal[f] + (m[f] - ideal[f]) * k;
  const still = { ...S0, scene: { ...S0.scene, swell: null, rocks: null } };
  return { aim, hit: findHit(still, fly(ball), mask) };
}
