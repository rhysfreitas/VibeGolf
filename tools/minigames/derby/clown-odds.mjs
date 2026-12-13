// Carnival Derby, Clown scene ("hold the stream"): mouth odds and race lengths with physics.js and amateurMiss.
//   node clown-odds.mjs [--json]
import { simulate } from '../../../src/physics.js';
import { amateurMiss, solveShot } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const YD = 0.9144, N = 4000, PLANE = 130, LAND = 150;
const sim = b => simulate(b, { groundAt: () => 0, flightOnly: true });
let seed = 99; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function miss(ball, k) { const m = amateurMiss(ball, rnd); const o = { ...ball }; for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ball[f] + (m[f] - ball[f]) * k; return o; }
function cross(pts, zp) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1].p, b = pts[i].p; if (a[2] > zp && b[2] <= zp) { const t = (a[2] - zp) / (a[2] - b[2]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } } return null; }
export const LEVELS = [ // the mouth: an ellipse w x h metres; k = that player's scatter against the game's amateur (assumed)
  { id: 'beginner', label: 'Beginner', w: 28.6, h: 19.5, k: 1.5 }, { id: 'amateur', label: 'Amateur', w: 19.5, h: 13, k: 1 },
  { id: 'pro', label: 'Pro', w: 13, h: 8.6, k: 0.65 }, { id: 'tour', label: 'Tour', w: 8.3, h: 5.6, k: 0.42 }];
const sol = solveShot(sim, CLUBS, { x: 0, z: -LAND * YD }), zp = -PLANE * YD, c0 = cross(sim(sol.ball).pts, zp);
const hitRate = (L, k) => { let h = 0; for (let i = 0; i < N; i++) { const c = cross(sim(miss(sol.ball, k)).pts, zp); if (c && (c[0] / (L.w / 2)) ** 2 + ((c[1] - c0[1]) / (L.h / 2)) ** 2 <= 1) h++; } return h / N; };
function race(p, goal, runs = 20000) { const n = []; for (let r = 0; r < runs; r++) { let s = 0, k = 0, st = 0; while (s < goal) { k++; if (rnd() < p) { st = Math.min(3, st + 1); s += st; } else st = 0; } n.push(k); } n.sort((a, b) => a - b); return { mean: n.reduce((a, b) => a + b) / runs, p10: n[runs * 0.1 | 0], p90: n[runs * 0.9 | 0], n }; }
const win = (a, b) => { let w = 0, t = 0; for (let i = 0; i < 20000; i++) { const x = a.n[rnd() * a.n.length | 0], y = b.n[rnd() * b.n.length | 0]; if (x < y) w++; else if (x === y) t++; } return [w / 20000, t / 20000]; };
const out = { plane: PLANE, land: LAND, club: CLUBS[sol.club].id, height: c0[1], path: sim(sol.ball).pts.filter((q, i) => i % 3 === 0).map(q => [+(-q.p[2]).toFixed(1), +q.p[1].toFixed(1)]), levels: {}, goals: {}, matchups: {} };
console.log(`mouth ${PLANE} yd out, ${c0[1].toFixed(1)} m up (a ${out.club} that would land at ${LAND} yd)`);
const R = {};
for (const L of LEVELS) { const p = hitRate(L, L.k), r = race(p, 12); R[L.id] = r; out.levels[L.id] = { ...L, p, swings: r.mean, p10: r.p10, p90: r.p90 };
  console.log(`${L.label}: mouth ${L.w} x ${L.h} m, in the mouth ${(p * 100).toFixed(0)}%, 12 puffs in ${r.mean.toFixed(1)} swings (${r.p10}-${r.p90})`); }
const pa = out.levels.amateur.p; for (const g of [10, 12, 16]) { const r = race(pa, g); out.goals[g] = { swings: r.mean, p10: r.p10, p90: r.p90 }; console.log(`amateur, balloon of ${g}: ${r.mean.toFixed(1)} swings (${r.p10}-${r.p90})`); }
{ const flat = (() => { const n = []; for (let r = 0; r < 20000; r++) { let s = 0, k = 0; while (s < 12) { k++; if (rnd() < pa) s += 2; } n.push(k); } return n.reduce((a, b) => a + b) / 20000; })(); out.flat = flat; console.log(`amateur, no streak (+2 a hit): ${flat.toFixed(1)} swings`); }
for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro'], ['amateur', 'amateur']]) { out.matchups[a + ' v ' + b] = win(R[a], R[b]); console.log(a, 'v', b, out.matchups[a + ' v ' + b].map(v => (v * 100).toFixed(0) + '%').join(' / ')); }
{ const A = race(hitRate(LEVELS[1], 1.5), 12), B = race(hitRate(LEVELS[1], 0.42), 12); out.matchups.same = win(A, B); out.sameSw = [A.mean, B.mean]; console.log('same amateur mouth, beginner v tour:', (out.matchups.same[0] * 100).toFixed(0) + '%', A.mean.toFixed(1), B.mean.toFixed(1)); }
if (process.argv.includes('--json')) console.log('JSON' + JSON.stringify(out));
