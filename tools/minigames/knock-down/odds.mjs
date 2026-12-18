// Knock-down game concept, the Cliffside mine: the odds, with the game's flight (physics.js, amateurMiss) and the tumble (sim.mjs).
//   ONLY=amateur,tour node odds.mjs [episodes] & ONLY=beginner,pro node odds.mjs [episodes]   → out/odds-<level>.json
//   node odds.mjs merge   → odds.json, with the ball bank and the race worked out from every level's episodes
//   BUILDS=pair2,store1 limits it to some builds; TUNE='{"beginner":{"r":1.4}}' tries other level numbers; TAG=x writes out/odds-x-<level>.json
// An episode is one build played to the end. Build j stands on pad j mod 4. Each ball is aimed at the build's best way in
// while that is still there, then at a keg with something standing round it, then at a ground-floor leg of the tower with
// the most still standing, then at whatever stands highest, then at a goblin that is left; the flight is the game's,
// scattered for the level; where it reaches the pad the tumble takes over.
import fs from 'fs';
import './mine.js';
import './builds.js';
import { createSim } from './sim.mjs';
import { simulate } from '../../../src/physics.js';
import { amateurMiss, toolBall } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const MERGE = process.argv[2] === 'merge';
const M = globalThis.MINE, N = +(process.argv[2] || 40) || 40, HERE = new URL('.', import.meta.url).pathname, CAP = 10, TAG = process.env.TAG ? process.env.TAG + '-' : '';
const TUNE = JSON.parse(process.env.TUNE || '{}'), LEVELS = M.LEVELS.map(l => ({ ...l, ...(TUNE[l.id] || {}), ...(TUNE.all || {}) }));
const LIST = globalThis.BUILDS.map((b, j) => ({ ...b, id: b.tpl + b.seed, pad: M.PADS[j % 4] })).filter(b => !process.env.BUILDS || process.env.BUILDS.split(',').includes(b.id));
const fly = b => simulate(b, { groundAt: () => -90, flightOnly: true }).pts;
let seed = 4711; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function miss(ball, k) { const m = amateurMiss(ball, rnd), o = { ...ball }; for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ball[f] + (m[f] - ball[f]) * k; return o; }
const hAt = (P, D) => { for (let j = 1; j < P.length; j++) { const a = Math.hypot(P[j - 1].p[0], P[j - 1].p[2]), b = Math.hypot(P[j].p[0], P[j].p[2]); if (b >= D) { const f = (D - a) / ((b - a) || 1); return P[j - 1].p[1] + (P[j].p[1] - P[j - 1].p[1]) * f; } } return -1e9; };
const memo = new Map();
function solve([x, y, z]) {      // the shot that flies through a point: the shortest club that gets there, trimmed (as Cannon Duel's)
  const key = [x, y, z].map(v => Math.round(v)).join(); if (memo.has(key)) return memo.get(key);
  const D = Math.hypot(x, z), hla = Math.atan2(x, -z) * 180 / Math.PI; let ci = -1, best = 1e9;
  for (let i = 0; i < CLUBS.length; i++) { const h = hAt(fly(toolBall(CLUBS[i], 1, hla)), D); if (h >= y - 0.3 && h - y < best) { best = h - y; ci = i; } }
  let r = null; if (ci >= 0) { let lo = 0.3, hi = 1, k = 1; if (best > 0.3) for (let it = 0; it < 18; it++) { k = (lo + hi) / 2; if (hAt(fly(toolBall(CLUBS[ci], k, hla)), D) > y) hi = k; else lo = k; } r = { club: ci, k, ball: toolBall(CLUBS[ci], k, hla) }; }
  memo.set(key, r); return r;
}
function arrive(P, pad, S) {     // where and how fast a flight comes into the pad's box, or null (short into the hill, or wide)
  const R = { u: M.HW + 3, w: M.HD + 3, h: S.tall * S.k + 6 };
  for (let j = 1; j < P.length; j++) { const a = P[j - 1], b = P[j], q = M.toPad(pad, b.p);
    if (Math.abs(q[0]) <= R.u && Math.abs(q[2]) <= R.w && q[1] <= R.h && q[1] > -10) { const dt = (b.t - a.t) || 1e-3, p0 = M.toPad(pad, a.p); return { pos: p0, vel: [(q[0] - p0[0]) / dt, (q[1] - p0[1]) / dt, (q[2] - p0[2]) / dt] }; }
    if (-b.p[2] > 60 && b.p[1] < M.ground(b.p[0], b.p[2]) - 0.3) return null; if (-b.p[2] > pad.d + 40) return null; }
  return null;
}
// what to aim at next
function target(sim, S, weak) {
  const st = sim.standing(), I = sim.items, pos = it => it.hung ? [it.b.position.x, it.b.position.y + it.p.size[1] / 2 + it.p.rope / 2, 0] : it.b.position.toArray();
  const live = it => it.alive && (it.p.m === 'load' ? it.hung : !sim.isDown(it)), near = (it, r) => st.filter(o => Math.hypot(o.b.position.x - it.b.position.x, o.b.position.y - it.b.position.y) < r).length;
  if (live(I[weak]) && st.length >= 0.5 * S.count) return pos(I[weak]);
  const kegs = I.filter(it => it.p.m === 'keg' && live(it) && near(it, M.KEG.rb * M.BASE * S.k) >= 4).sort((a, b) => near(b, 12 * S.k) - near(a, 12 * S.k)); if (kegs.length) return pos(kegs[0]);
  const legs = st.filter(it => it.p.side && it.p.m === 'timber');
  if (legs.length) { const count = {}; for (const it of st) if (it.p.tower !== undefined) count[it.p.tower] = (count[it.p.tower] || 0) + 1;
    const tw = +Object.keys(count).filter(t => legs.some(l => l.p.tower === +t)).sort((a, b) => count[b] - count[a])[0], mine = legs.filter(l => l.p.tower === tw), low = Math.min(...mine.map(l => l.p.storey));
    return pos(mine.filter(l => l.p.storey === low).sort((a, b) => Math.abs(b.b.position.x) - Math.abs(a.b.position.x))[0]); }
  if (st.length) return pos(st.sort((a, b) => b.b.position.y - a.b.position.y)[0]);
  return pos(sim.left()[0]);
}
const out = { N, cap: CAP, rules: { snap: M.SNAP, keep: M.KEEP, crush: M.CRUSH, grav: M.GRAV, mass: M.BALL.mass, keg: M.KEG, flat: M.FLAT }, builds: LIST.map(b => ({ id: b.id, pad: b.pad.id })), levels: {} };
const dist = {};
if (MERGE) for (const L of LEVELS) { const j = JSON.parse(fs.readFileSync(HERE + 'out/odds-' + TAG + L.id + '.json')); out.levels[L.id] = j.lv; dist[L.id] = j.dist; }
else for (const L of LEVELS.filter(l => !process.env.ONLY || process.env.ONLY.split(',').includes(l.id))) {
  const lv = { ...L, builds: {} }; dist[L.id] = {}; const t0 = Date.now();
  for (const B of LIST) { const pad = B.pad, S = M.sized(M.build(B.tpl, B.seed), L), eps = [], first = { touch: 0, any: 0, outs: 0, flat: 0, n: 0 }, n = N;
    const w0 = solve(M.toWorld(pad, M.aimAt(S, B.weak)));
    for (let e = 0; e < n; e++) {
      const sim = createSim(S), per = []; let k = 0;
      while (sim.left().length && k < CAP) {
        const sol = solve(M.toWorld(pad, target(sim, S, B.weak))) || w0, before = sim.left().length, A = arrive(fly(miss(sol.ball, L.k)), pad, S); k++;
        if (A) { sim.fire(A.pos, A.vel); sim.run(9); sim.clearOut(); }
        if (k === 1) { first.n++; if (A && sim.ball.touched) first.touch++; if (sim.left().length < before) first.any++; first.outs += before - sim.left().length; first.flat += A ? sim.flat() : 0; }
        per.push(before - sim.left().length);
      }
      eps.push({ per, done: !sim.left().length });
    }
    const balls = eps.map(e => e.done ? e.per.length : CAP + 1), cleared = balls.filter(b => b <= CAP), share = k => balls.filter(b => b <= k).length / n;
    const o = lv.builds[B.id] = { pad: pad.id, club: CLUBS[w0.club].id, k: +w0.k.toFixed(2), scale: +S.k.toFixed(2), n, goblins: S.goblins, touch: first.touch / n, any: first.any / n, outs: first.outs / n, flat: first.flat / n, one: share(1), two: share(2), three: share(3),
      mean: balls.reduce((a, b) => a + Math.min(b, CAP), 0) / n, fail: 1 - cleared.length / n };
    dist[L.id][B.id] = eps.map(e => [e.done ? 1 : 0, ...e.per]);
    console.error(`${L.label.padEnd(8)} ${B.id.padEnd(9)} ${pad.id.padEnd(8)} x${o.scale} ${o.club}@${o.k} | first ball: touches ${(o.touch * 100).toFixed(0)}%, ${o.outs.toFixed(1)} of ${S.goblins} out, ${(o.flat * 100).toFixed(0)}% down | clear in 1 ${(o.one * 100).toFixed(0)}% 2 ${(o.two * 100).toFixed(0)}% 3 ${(o.three * 100).toFixed(0)}% | mean ${o.mean.toFixed(1)} | not in ${CAP}: ${(o.fail * 100).toFixed(0)}%`);
  }
  const ms = Object.values(lv.builds).map(b => b.mean); lv.mean = ms.reduce((a, b) => a + b, 0) / ms.length; lv.one = Object.values(lv.builds).reduce((a, b) => a + b.one, 0) / ms.length; lv.touch = Object.values(lv.builds).reduce((a, b) => a + b.touch, 0) / ms.length;
  console.error(`== ${L.label}: ${lv.mean.toFixed(2)} balls a build (${Math.min(...ms).toFixed(1)} to ${Math.max(...ms).toFixed(1)}), one-ball clears ${(lv.one * 100).toFixed(0)}%, first ball touches ${(lv.touch * 100).toFixed(0)}%   [${JSON.stringify({ s: L.s, k: L.k, r: L.r, keep: L.keep })}] ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  fs.writeFileSync(HERE + 'out/odds-' + TAG + L.id + '.json', JSON.stringify({ lv, dist: dist[L.id] }));
}
if (!MERGE) process.exit(0);
// ---------- the endless run's ball bank, and the race ----------
// a rule: start with `start`; a clear returns `clear` (`one` more for a one-ball clear); each goblin out returns `each`; never more than `max` in the bank;
// ramp: after every `ramp` builds cleared a clear returns one ball fewer, down to 1
const ids = LIST.map(b => b.id), pick = a => a[rnd() * a.length | 0];
function runBank(lv, { start, clear = 0, one = 0, each = 0, max = 99, ramp = 0 }, R = 20000) { const got = [], sw = []; let zero = 0;
  for (let r = 0; r < R; r++) { let bank = start, n = 0, last = null, swings = 0;
    run: for (;;) { let id; do id = pick(ids); while (id === last); last = id; const [done, ...per] = pick(dist[lv][id]);
      for (let i = 0; i < per.length; i++) { if (bank < 1) break run; bank -= 1; swings++; bank = Math.min(max, bank + per[i] * each); }
      if (!done) break; bank = Math.min(max, bank + Math.max(1, clear - (ramp ? Math.floor(n / ramp) : 0)) + (per.length === 1 ? one : 0)); n++; if (n > 200) break; }
    got.push(n); sw.push(swings); if (!n) zero++; }
  got.sort((a, b) => a - b); sw.sort((a, b) => a - b); return { mean: +(got.reduce((a, b) => a + b, 0) / R).toFixed(1), p10: got[R * 0.1 | 0], p50: got[R * 0.5 | 0], p90: got[R * 0.9 | 0], zero: +(zero / R).toFixed(3), swings: sw[R * 0.5 | 0], swings90: sw[R * 0.9 | 0], endless: +(got.filter(g => g > 200).length / R).toFixed(3) }; }
out.bankRules = [['6 balls; a clear +2, a one-ball clear +3 (your pick)', { start: 6, clear: 2, one: 1 }], ['6; a clear +2', { start: 6, clear: 2 }], ['5; a clear +2', { start: 5, clear: 2 }],
  ['6; a clear +2, one-ball +3; never more than 8 in hand', { start: 6, clear: 2, one: 1, max: 8 }], ['6; a clear +2; never more than 6 in hand', { start: 6, clear: 2, max: 6 }],
  ['6; a clear +2, one-ball +3; from the 6th build a clear +1, one-ball +2', { start: 6, clear: 2, one: 1, ramp: 5 }], ['6; a clear +2; from the 6th build a clear +1', { start: 6, clear: 2, ramp: 5 }], ['8; a clear +2; from the 6th build a clear +1', { start: 8, clear: 2, ramp: 5 }], ['8; a clear +2, one-ball +3; from the 6th build a clear +1, one-ball +2', { start: 8, clear: 2, one: 1, ramp: 5 }]];
out.rec = 8;
out.bank = {}; for (const L of LEVELS) { out.bank[L.id] = out.bankRules.map(([nm, r]) => runBank(L.id, r)); console.error(L.label.padEnd(8), 'bank', out.bank[L.id].map(b => `${b.p50}(${b.p10}-${b.p90}; none ${(b.zero * 100).toFixed(0)}%; ${b.swings} sw${b.endless ? '; 200+ ' + (b.endless * 100).toFixed(0) + '%' : ''})`).join('  ')); }
const race = (lv, K) => { const a = []; for (let r = 0; r < 20000; r++) { let n = 0, last = null; for (let i = 0; i < K; i++) { let id; do id = pick(ids); while (id === last); last = id; const [done, ...per] = pick(dist[lv][id]); n += done ? per.length : CAP + 4; } a.push(n); } a.sort((x, y) => x - y); return a; };
const win = (A, B) => { let w = 0, t = 0; const R = 40000; for (let i = 0; i < R; i++) { const x = pick(A), y = pick(B); if (x < y) w++; else if (x === y) t++; } return [+(w / R).toFixed(3), +(t / R).toFixed(3)]; };
out.race = {}; out.matchups = {};
for (const K of [3, 5]) { const RC = {}; out.race[K] = {}; for (const L of LEVELS) { const a = RC[L.id] = race(L.id, K); out.race[K][L.id] = { mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), p10: a[a.length * 0.1 | 0], p50: a[a.length * 0.5 | 0], p90: a[a.length * 0.9 | 0] }; }
  out.matchups[K] = {}; for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro'], ['beginner', 'amateur'], ['amateur', 'amateur']]) out.matchups[K][a + ' v ' + b] = win(RC[a], RC[b]); }
console.error('race', JSON.stringify(out.race), JSON.stringify(out.matchups));
fs.writeFileSync(HERE + 'odds.json', JSON.stringify(out));
