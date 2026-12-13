// Carnival Derby, Rocket scene (three stages, land on the pad): pad odds and race lengths with physics.js and amateurMiss.
//   node rocket-odds.mjs [--scan] [--json]
import { simulate } from '../../../src/physics.js';
import { amateurMiss, solveShot, landOf } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const YD = 0.9144, N = 4000, DIST = [100, 140, 180], PUMPS = 4, CORE = 0.4;
const sim = b => simulate(b, { groundAt: () => 0, flightOnly: true });
let seed = 777; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function miss(ball, k) { const m = amateurMiss(ball, rnd); const o = { ...ball }; for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ball[f] + (m[f] - ball[f]) * k; return o; }
const cache = {};
function misses(yd, k) { const key = yd + '|' + k; if (cache[key]) return cache[key]; const T = { x: 0, z: -yd * YD }, sol = solveShot(sim, CLUBS, T), d = [];
  for (let i = 0; i < N; i++) { const p = landOf(sim(miss(sol.ball, k))); d.push(Math.hypot(p[0], p[2] - T.z) / YD); } return cache[key] = { club: CLUBS[sol.club].id, d }; }
const probs = (d, R) => { let a = 0, b = 0; for (const x of d) { if (x <= R * CORE) b++; else if (x <= R) a++; } return [1 - (a + b) / d.length, a / d.length, b / d.length]; };
// pad radius (yd) for the Amateur at each stage; other levels scale it as the Derby's rings do
export const PAD = [11, 14, 17], SIZE = { beginner: 22 / 16, amateur: 1, pro: 11 / 16, tour: 7.5 / 16 }, KS = { beginner: 1.5, amateur: 1, pro: 0.65, tour: 0.42 };
function race(ps, runs = 20000) { const n = [], per = [0, 0, 0]; for (let r = 0; r < runs; r++) { let k = 0; for (let s = 0; s < 3; s++) { let f = 0; while (f < PUMPS) { k++; per[s]++; const u = rnd(); f += u < ps[s][2] ? 2 : u < ps[s][2] + ps[s][1] ? 1 : 0; } } n.push(k); }
  n.sort((a, b) => a - b); return { mean: n.reduce((a, b) => a + b) / runs, p10: n[runs * 0.1 | 0], p90: n[runs * 0.9 | 0], per: per.map(v => v / runs), n }; }
const win = (a, b) => { let w = 0, t = 0; for (let i = 0; i < 20000; i++) { const x = a.n[rnd() * a.n.length | 0], y = b.n[rnd() * b.n.length | 0]; if (x < y) w++; else if (x === y) t++; } return [w / 20000, t / 20000]; };
if (process.argv.includes('--scan')) for (const yd of DIST) console.log(yd, misses(yd, 1).club, [8, 10, 12, 14, 16, 18, 20].map(R => `${R}: ${(100 - probs(misses(yd, 1).d, R)[0] * 100).toFixed(0)}%`).join('  '));
const out = { dist: DIST, pumps: PUMPS, core: CORE, pad: PAD, levels: {}, matchups: {} }, RC = {};
for (const id of Object.keys(KS)) { const ps = DIST.map((yd, s) => probs(misses(yd, KS[id]).d, PAD[s] * SIZE[id])), r = race(ps); RC[id] = r;
  out.levels[id] = { id, R: PAD.map(p => +(p * SIZE[id]).toFixed(1)), clubs: DIST.map(yd => misses(yd, 1).club), ps, swings: r.mean, p10: r.p10, p90: r.p90, per: r.per };
  console.log(`${id}: pads ${out.levels[id].R.map(v => v * 2).join(' / ')} yd across; on the pad ${ps.map(p => ((1 - p[0]) * 100).toFixed(0) + '%').join(' / ')} (centre ${ps.map(p => (p[2] * 100).toFixed(0) + '%').join(' / ')}); swings a stage ${r.per.map(v => v.toFixed(1)).join(' / ')}; lift-off in ${r.mean.toFixed(1)} (${r.p10}-${r.p90})`); }
for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro']]) { out.matchups[a + ' v ' + b] = win(RC[a], RC[b]); console.log(a, 'v', b, out.matchups[a + ' v ' + b].map(v => (v * 100).toFixed(0) + '%').join(' / ')); }
{ const A = race(DIST.map((yd, s) => probs(misses(yd, 1.5).d, PAD[s]))), B = race(DIST.map((yd, s) => probs(misses(yd, 0.42).d, PAD[s]))); out.matchups.same = win(A, B); out.sameSw = [A.mean, B.mean]; console.log('same pads, beginner v tour', (out.matchups.same[0] * 100).toFixed(0) + '%', A.mean.toFixed(1), B.mean.toFixed(1)); }
if (process.argv.includes('--json')) { console.log('JSON' + JSON.stringify(out)); }
