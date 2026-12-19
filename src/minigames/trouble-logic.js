// Trouble Shooters: the rules (pure; tests/trouble-shooters.test.mjs). One game, several scenes
// (src/minigames/trouble/<scene>.js): trouble breaks out on a scene's spots (gophers on greens, fire in sectors),
// grows through three stages and then spreads on to a neighbour, a trail creeping there first. You land a ball on a
// spot to knock its trouble down a stage, or on its heart to clear it, or on the spot a trail is heading for to cut it
// off. The run is over when trouble reaches what the scene protects (the championship green, the town): Rhys,
// 12 December 2026, "a length of time thing just seems anti-climactic". It is one shared field for every player
// (co-op), endless, in waves with a calm between them.
//
// The numbers here (stage length, waves, points) are Claude's proposals from the grey-box books, not yet tuned
// from play: claude/trouble-shooters-picks-2026-12-12.md.

import { local, worldOf, YD } from './trouble/ground.js';

export const TUNE_V = 2;   // 2: the outer spots and the barge moved within 30 degrees, for a projector (18 December 2026)
export { YD };
export const STAGE_S = 25;        // a stage, and the time a trail takes to arrive
export const STAGE_MIN = 15;      // from wave 6 the stages shorten by 2 s a wave, down to this
export const CALM_S = 20;         // the calm once every spot is clear
export const WAVE_MAX_S = 150;    // the next wave comes anyway after this long
export const FIRST_S = 4;         // the first wave, after the start
export const HEART_R = 0.45;      // the heart: within this of the trouble's middle, in the spot's own units
export const GOAL = -2, NONE = -1;

export const DIFFICULTIES = [
  { id: 'beginner', label: 'Beginner', s: 1.3, note: 'Big landing areas.' },
  { id: 'amateur', label: 'Amateur', s: 1.0, note: 'Standard landing areas.' },
  { id: 'pro', label: 'Pro', s: 0.78, note: 'Smaller landing areas.' },
  { id: 'tour', label: 'Tour', s: 0.6, note: 'Small landing areas.' },
];
export const CHALLENGES = [
  { id: 'wave4', text: 'Reach wave 4', key: 'wave', goal: 4 },
  { id: 'clear8', text: 'Clear 8 in a run', key: 'cleared', goal: 8 },
  { id: 'heart3', text: 'Land 3 right on the heart', key: 'hearts', goal: 3 },
  { id: 'cut2', text: 'Cut off 2 trails', key: 'cuts', goal: 2 },
  { id: 'far', text: 'Clear one past 200 yd', key: 'far', goal: 1 },
];

const stageLen = wave => Math.max(STAGE_MIN, STAGE_S - 2 * Math.max(0, wave - 5));
export const waveSize = (wave, players = 1) => Math.ceil(Math.min(7, wave + 1) * (players > 1 ? 1.5 : 1));

// how many links from each spot to the goal (the gophers' way in)
export function hopsTo(scene) {
  const n = scene.SPOTS.length, hops = Array(n).fill(99), start = scene.GOAL.spot >= 0 ? [scene.GOAL.spot] : scene.GOAL.from;
  let edge = start.slice(); start.forEach(i => { hops[i] = scene.GOAL.spot >= 0 ? 0 : 1; });
  while (edge.length) {
    const next = [];
    for (const i of edge) for (const j of neighbours(scene, i)) if (hops[j] > hops[i] + 1) { hops[j] = hops[i] + 1; next.push(j); }
    edge = next;
  }
  return hops;
}
export const neighbours = (scene, i) => scene.LINKS.filter(l => l[0] === i || l[1] === i).map(l => (l[0] === i ? l[1] : l[0]));

export function createGame(scene, { players = 1, rnd = Math.random } = {}) {
  const a = rnd() * Math.PI * 2;
  return {
    t: 0, wave: 0, calm: FIRST_S, waveT: 0, players, over: false, overFrom: NONE, cleared: 0,
    spots: scene.SPOTS.map(() => ({ stage: 0, t: 0, hu: 0, hv: 0, to: NONE, tt: 0 })),
    beacon: scene.BEACON ? { ready: true, t: 0 } : null,
    wind: { x: Math.sin(a), d: Math.cos(a) },
    hops: hopsTo(scene),
  };
}
const active = st => st.spots.filter(s => s.stage > 0).length;
const isGoalSpot = (scene, i) => scene.GOAL.spot === i;

function light(scene, st, i, rnd) {
  const s = st.spots[i];
  s.stage = 1; s.t = 0; s.to = NONE; s.tt = 0;
  if (scene.HEART === 'random') { const r = Math.sqrt(rnd()) * 0.55, a = rnd() * Math.PI * 2; s.hu = Math.cos(a) * r; s.hv = Math.sin(a) * r; } else { s.hu = 0; s.hv = 0; }
}
function quiet(s) { s.stage = 0; s.t = 0; s.to = NONE; s.tt = 0; }

// where the trouble on spot i goes next: the best quiet neighbour by the scene's rank, or the goal, or nowhere
export function nextFor(scene, st, i, rnd = Math.random) {
  const C = neighbours(scene, i).filter(j => st.spots[j].stage === 0).map(j => (isGoalSpot(scene, j) ? GOAL : j));
  if (scene.GOAL.spot < 0 && scene.GOAL.from.includes(i)) C.push(GOAL);
  if (!C.length) return NONE;
  let best = NONE, bv = -Infinity;
  for (const j of C) { const v = (j === GOAL && scene.GOAL.spot >= 0 ? 0 : scene.rank(i, j === GOAL ? -1 : j, st)) + rnd() * 0.2; if (v > bv) { bv = v; best = j; } }
  return best;
}

function startWave(scene, st, rnd, ev) {
  st.wave++; st.calm = null; st.waveT = 0;
  if (st.wave > 1) { const a = rnd() * Math.PI * 2; st.wind = { x: Math.sin(a), d: Math.cos(a) }; }
  const free = i => st.spots[i].stage === 0 && !isGoalSpot(scene, i);
  const pool = (scene.ENTRY || scene.SPOTS.map(s => s.i)).filter(free), rest = scene.SPOTS.map(s => s.i).filter(i => free(i) && !pool.includes(i));
  const pickFrom = L => L.splice(Math.floor(rnd() * L.length), 1)[0];
  ev.push({ type: 'wave', n: st.wave });
  for (let k = waveSize(st.wave, st.players); k > 0; k--) {
    const i = pool.length ? pickFrom(pool) : rest.length ? pickFrom(rest) : null; if (i == null) break;
    light(scene, st, i, rnd); ev.push({ type: 'spawn', i });
  }
}

// one step of the clock; returns what happened
export function step(scene, st, dt, rnd = Math.random) {
  const ev = []; if (st.over) return ev;
  st.t += dt;
  if (st.beacon && !st.beacon.ready) { st.beacon.t -= dt; if (st.beacon.t <= 0) { st.beacon.ready = true; st.beacon.t = 0; ev.push({ type: 'beacon' }); } }
  const L = stageLen(st.wave);
  if (!active(st)) {
    if (st.calm == null) { st.calm = CALM_S; ev.push({ type: 'calm' }); }
    st.calm -= dt; if (st.calm <= 0) startWave(scene, st, rnd, ev);
    return ev;
  }
  st.waveT += dt; if (st.waveT >= WAVE_MAX_S) startWave(scene, st, rnd, ev);
  for (let i = 0; i < st.spots.length; i++) {
    const s = st.spots[i]; if (!s.stage) continue;
    if (s.stage < 3) {
      s.t += dt; if (s.t < L) continue;
      s.stage++; s.t = 0; ev.push({ type: 'grow', i, stage: s.stage });
      continue;
    }
    // stage 3: a trail creeps to the next spot, then the trouble is there too
    if (s.to !== NONE && s.to !== GOAL && st.spots[s.to].stage > 0) { s.to = NONE; s.tt = 0; }   // someone else got there first
    if (s.to === NONE) { s.to = nextFor(scene, st, i, rnd); s.tt = 0; if (s.to !== NONE) ev.push({ type: 'trail', from: i, to: s.to }); continue; }
    s.tt += dt; if (s.tt < L) continue;
    if (s.to === GOAL) { st.over = true; st.overFrom = i; ev.push({ type: 'over', from: i }); return ev; }
    light(scene, st, s.to, rnd); ev.push({ type: 'spread', from: i, to: s.to });
    s.to = NONE; s.tt = 0;
  }
  return ev;
}
export const trailFrac = (st, i) => (st.spots[i].to === NONE ? 0 : Math.min(1, st.spots[i].tt / stageLen(st.wave)));

// which spot a landing at (x, d) is on, at a player's size (the nearest by its own measure), or -1
export function spotAt(scene, x, d, scale = 1) {
  let best = -1, be = Infinity;
  for (const g of scene.SPOTS) { const e = local(g, x, d).e / scale; if (e <= 1 && e < be) { be = e; best = g.i; } }
  return best;
}
export const onBeacon = (scene, x, d, scale = 1) => !!scene.BEACON && local(scene.BEACON, x, d).e <= scale;
const ydOf = g => Math.hypot(g.x, g.d) / YD;
const clearPts = g => 100 + Math.round(ydOf(g) / 5) * 5;

// knock the troubles on the spots round i back a stage (a gopher hit on the full scares its neighbours)
function scare(scene, st, i) { let n = 0; for (const j of neighbours(scene, i)) { const s = st.spots[j]; if (s.stage > 1) { s.stage--; s.t = 0; s.to = NONE; s.tt = 0; n++; } } return n; }
// spots whose trail is heading for j
const headingFor = (st, j) => st.spots.map((s, i) => (s.stage === 3 && s.to === j ? i : -1)).filter(i => i >= 0);

// A ball lands at (x, d) (or hits the trouble on spot `direct` on the full). Returns what it did:
//   { kind: 'clear' | 'knock' | 'cutoff' | 'beacon' | 'reload' | 'quiet' | 'miss', i, heart, direct, points, n }
export function land(scene, st, x, d, { scale = 1, direct = -1 } = {}) {
  if (st.over) return { kind: 'miss', i: -1, points: 0 };
  if (direct >= 0 && st.spots[direct].stage > 0) {
    quiet(st.spots[direct]); st.cleared++;
    return { kind: 'clear', i: direct, heart: true, direct: true, points: clearPts(scene.SPOTS[direct]) * 2, n: scare(scene, st, direct) };
  }
  const i = spotAt(scene, x, d, scale);
  if (i < 0) {
    if (onBeacon(scene, x, d, scale)) {
      if (!st.beacon.ready) return { kind: 'reload', i: -1, points: 0, left: st.beacon.t };
      let n = 0;
      for (const s of st.spots) { if (!s.stage) continue; if (s.stage < 3) { quiet(s); st.cleared++; n++; } else { s.stage = 1; s.t = 0; s.to = NONE; s.tt = 0; } }
      st.beacon.ready = false; st.beacon.t = scene.BEACON.reload;
      return { kind: 'beacon', i: -1, points: 200 + 100 * n, n };
    }
    return { kind: 'miss', i: -1, points: 0 };
  }
  const s = st.spots[i], g = scene.SPOTS[i];
  if (s.stage > 0) {
    const L = local(g, x, d), heart = Math.hypot(L.u - s.hu, L.v - s.hv) <= HEART_R * Math.max(1, scale);
    if (heart || s.stage === 1) { quiet(s); st.cleared++; return { kind: 'clear', i, heart, direct: false, points: clearPts(g) * (heart ? 2 : 1) }; }
    s.stage--; s.t = 0; s.to = NONE; s.tt = 0;
    return { kind: 'knock', i, heart: false, direct: false, points: 50 };
  }
  // a quiet spot that a trail is heading for: cut it off (the trouble that sent it drops a stage and starts over)
  const from = headingFor(st, isGoalSpot(scene, i) ? GOAL : i);
  if (from.length) { for (const k of from) { const q = st.spots[k]; q.stage = 2; q.t = 0; q.to = NONE; q.tt = 0; } return { kind: 'cutoff', i, points: 100 * from.length, n: from.length }; }
  return { kind: 'quiet', i, points: 0 };
}

// the trouble standing on spot i, as something a ball can hit on the full (the gopher): its foot and size
export function figure(scene, st, i) {
  const s = st.spots[i], g = scene.SPOTS[i], p = worldOf(g, s.hu, s.hv), k = Math.max(2.4, Math.hypot(g.x, g.d) * 0.024) * [0, 0.7, 0.85, 1][s.stage];
  return { x: p.x, d: p.d, y: scene.heightAt(p.x, p.d), k, r: k * 0.48, h: k * 1.7 };
}
// the first figure a flight meets before it lands: { i, t, p } or null (pts from physics.js)
export function findDirect(scene, st, pts) {
  if (!scene.DIRECT) return null;
  const F = st.spots.map((s, i) => (s.stage > 0 ? { i, ...figure(scene, st, i) } : null)).filter(Boolean); if (!F.length) return null;
  for (let k = 1; k < pts.length; k++) {
    const a = pts[k - 1], b = pts[k]; if (a.phase !== 'flight') break;
    const len = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]), n = Math.max(1, Math.ceil(len / 0.4));
    for (let j = 1; j <= n; j++) {
      const f = j / n, x = a.p[0] + (b.p[0] - a.p[0]) * f, y = a.p[1] + (b.p[1] - a.p[1]) * f, z = a.p[2] + (b.p[2] - a.p[2]) * f;
      for (const q of F) if (y >= q.y && y <= q.y + q.h && Math.hypot(x - q.x, -z - q.d) <= q.r) return { i: q.i, t: a.t + (b.t - a.t) * f, p: [x, y, z] };
    }
  }
  return null;
}
// a flight cut where the ball first lands (or where it met a figure): it counts where it lands and stops there
export function cutAt(pts, direct = null) {
  if (direct) { const out = pts.filter(q => q.t < direct.t); out.push({ ...out[out.length - 1], t: direct.t, p: direct.p }); out.push({ ...out[out.length - 1], t: direct.t + 0.5, phase: 'rest' }); return out; }
  const k = pts.findIndex(q => q.phase !== 'flight'); if (k < 0) return pts;
  const out = pts.slice(0, k + 1); out.push({ ...pts[k], t: pts[k].t + 0.6, phase: 'rest' }); return out;
}

// how much a spot matters right now (the default aim and the map's order): a trail to the goal first, then big
// troubles near the goal
export function urgency(scene, st, i) {
  const s = st.spots[i]; if (!s.stage) return headingFor(st, isGoalSpot(scene, i) ? GOAL : i).length ? 5 : 0;
  return s.stage * 10 + (s.to === GOAL ? 100 + 50 * trailFrac(st, i) : 0) + 12 / Math.max(1, st.hops[i]);
}
export function mostUrgent(scene, st) {
  let best = -1, bv = 0;
  for (const g of scene.SPOTS) { const v = urgency(scene, st, g.i); if (v > bv) { bv = v; best = g.i; } }
  return best;
}

// the club and swing length that land a ball on (x, d): sim(ball) → a flight that ends where it lands
// (physics.js with the scene's ground, flightOnly); toolBall from aim.js. { club, k, ball, reach }
export function solveLanding(sim, clubs, at, { club = null, traj = 'normal', axis = 0, toolBall } = {}) {
  const D = Math.hypot(at.x, at.d), hla = Math.atan2(at.x, at.d) * 180 / Math.PI;
  const dist = (c, k) => { const p = sim(toolBall(clubs[c], k, hla, { traj, axis })).pts; const q = p[p.length - 1].p; return Math.hypot(q[0], q[2]); };
  let ci = club;
  if (ci == null) { ci = 0; for (let c = clubs.length - 1; c >= 0; c--) if (dist(c, 1) >= D) { ci = c; break; } }
  let lo = 0.25, hi = 1, k = 1;
  if (dist(ci, 1) > D) for (let it = 0; it < 14; it++) { k = (lo + hi) / 2; if (dist(ci, k) > D) hi = k; else lo = k; }
  return { club: ci, k, ball: toolBall(clubs[ci], k, hla, { traj, axis }) };
}
