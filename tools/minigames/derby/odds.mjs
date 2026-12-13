// Carnival Derby concept: closeness-ring odds and race lengths with the game's physics and amateurMiss.
//   node tools/minigames/derby/odds.mjs [--json]
import { simulate } from '../../../src/physics.js';
import { amateurMiss, solveShot, landOf } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const YD = 0.9144, N = 4000;
const sim = b => simulate(b, { groundAt: () => 0, flightOnly: true });
let seed = 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
// a swing `k` times as scattered as the game's amateur
function miss(ball, k) { const m = amateurMiss(ball, rnd); const o = { ...ball }; for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ball[f] + (m[f] - ball[f]) * k; return o; }
export const LEVELS = [ // outer ring radius in yd at any distance; who it's for; how scattered that player is against the game's amateur
  { id: 'beginner', label: 'Beginner', R: 22, k: 1.5 }, { id: 'amateur', label: 'Amateur', R: 16, k: 1.0 },
  { id: 'pro', label: 'Pro', R: 11, k: 0.65 }, { id: 'tour', label: 'Tour', R: 7.5, k: 0.42 }];
export const RINGS = [[0.25, 3], [0.6, 2], [1, 1]];   // share of the outer radius, spaces
const score = (d, R) => { for (const [f, s] of RINGS) if (d <= f * R) return s; return 0; };
function misses(yd, k) {
  const T = { x: 0, z: -yd * YD }, sol = solveShot(sim, CLUBS, T), out = [];
  for (let i = 0; i < N; i++) { const p = landOf(sim(miss(sol.ball, k))); out.push(Math.hypot(p[0] - T.x, p[2] - T.z) / YD); }
  return { club: CLUBS[sol.club].id, d: out };
}
const dist = (d, R) => { const c = [0, 0, 0, 0]; for (const x of d) c[score(x, R)]++; return c.map(v => v / d.length); };
function race(p, goal, runs = 20000) { // swings to reach `goal`
  const n = []; for (let r = 0; r < runs; r++) { let s = 0, k = 0; while (s < goal) { const u = rnd(); s += u < p[3] ? 3 : u < p[3] + p[2] ? 2 : u < p[3] + p[2] + p[1] ? 1 : 0; k++; } n.push(k); }
  n.sort((a, b) => a - b); return { mean: n.reduce((a, b) => a + b) / runs, p10: n[runs * 0.1 | 0], p90: n[runs * 0.9 | 0], n };
}
const out = { dists: {}, levels: {}, matchups: {} };
for (const yd of [100, 120, 140, 160, 180]) { const m = misses(yd, 1); const p = dist(m.d, 16); out.dists[yd] = { club: m.club, p, ev: p[1] + 2 * p[2] + 3 * p[3] };
  console.log(`${yd} yd (${m.club}) amateur, 16 yd ring: miss ${(p[0]*100).toFixed(0)}% +1 ${(p[1]*100).toFixed(0)}% +2 ${(p[2]*100).toFixed(0)}% +3 ${(p[3]*100).toFixed(0)}%  ${out.dists[yd].ev.toFixed(2)} spaces/swing`); }
const races = {};
for (const L of LEVELS) { const m = misses(140, L.k), p = dist(m.d, L.R), r = race(p, 12); races[L.id] = r;
  out.levels[L.id] = { ...L, p, ev: p[1] + 2 * p[2] + 3 * p[3], swings: r.mean, p10: r.p10, p90: r.p90, own: dist(misses(140, 1).d, L.R) };
  console.log(`${L.label}: ring ${L.R * 2} yd across, own scatter x${L.k}: miss ${(p[0]*100).toFixed(0)}% +1 ${(p[1]*100).toFixed(0)}% +2 ${(p[2]*100).toFixed(0)}% +3 ${(p[3]*100).toFixed(0)}%, ${out.levels[L.id].ev.toFixed(2)}/swing, race to 12 in ${r.mean.toFixed(1)} swings (${r.p10}-${r.p90})`); }
const win = (a, b) => { let w = 0, t = 0; for (let i = 0; i < 20000; i++) { const x = a.n[rnd() * a.n.length | 0], y = b.n[rnd() * b.n.length | 0]; if (x < y) w++; else if (x === y) t++; } return [w / 20000, t / 20000]; };
for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro'], ['amateur', 'amateur']]) { out.matchups[a + ' v ' + b] = win(races[a], races[b]); console.log(a, 'v', b, 'first wins', (out.matchups[a + ' v ' + b][0] * 100).toFixed(0) + '%, same swing count', (out.matchups[a + ' v ' + b][1] * 100).toFixed(0) + '%'); }
// same ring for everyone (16 yd): beginner scatter against tour scatter
{ const A = race(dist(misses(140, 1.5).d, 16), 12), B = race(dist(misses(140, 0.42).d, 16), 12); out.matchups.same = win(A, B); console.log('same 32 yd ring, beginner v tour: beginner wins', (out.matchups.same[0] * 100).toFixed(0) + '%', A.mean.toFixed(1), B.mean.toFixed(1)); }
if (process.argv.includes('--json')) { for (const k in out.levels) delete out.levels[k].n; console.log('JSON' + JSON.stringify(out)); }
