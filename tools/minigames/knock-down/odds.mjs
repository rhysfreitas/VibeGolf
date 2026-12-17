// Knock-down game concept, the Cliffside mine: the odds (book 2), with the game's flight (physics.js, amateurMiss) and the tumble (sim.mjs).
//   ONLY=amateur,tour node odds.mjs [episodes] & ONLY=beginner,pro node odds.mjs [episodes]   → out/odds-<level>.json (two at once: about 25 minutes at 100)
//   node odds.mjs merge   → odds.json, with the ball bank and the race worked out from every level's episodes
// An episode is one structure played to the end. Each ball is aimed at a ground-floor leg of the tower with the most
// still standing (the marked leg first), then at whatever stands highest, then at a knocker that is left; the flight is
// the game's, scattered for the level; where it reaches the pad the tumble takes over.
import fs from 'fs';
import './mine.js';
import { createSim } from './sim.mjs';
import { simulate } from '../../../src/physics.js';
import { amateurMiss, toolBall } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const MERGE = process.argv[2] === 'merge';
const M = globalThis.MINE, N = +(process.argv[2] || 100) || 100, HERE = new URL('.', import.meta.url).pathname, CAP = 10;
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
function arrive(P, pad, s) {     // where and how fast a flight comes into the pad's box, or null (short into the hill, or wide)
  const R = { u: M.HW + 3, w: M.HD + 3, h: 46 * s + 4 };
  for (let j = 1; j < P.length; j++) { const a = P[j - 1], b = P[j], q = M.toPad(pad, b.p);
    if (Math.abs(q[0]) <= R.u && Math.abs(q[2]) <= R.w && q[1] <= R.h && q[1] > -10) { const dt = (b.t - a.t) || 1e-3, p0 = M.toPad(pad, a.p); return { pos: p0, vel: [(q[0] - p0[0]) / dt, (q[1] - p0[1]) / dt, (q[2] - p0[2]) / dt] }; }
    if (-b.p[2] > 60 && b.p[1] < M.ground(b.p[0], b.p[2]) - 0.3) return null; if (-b.p[2] > pad.d + 40) return null; }
  return null;
}
// what to aim at next
function target(sim, S) {
  const st = sim.standing(), legs = st.filter(it => it.p.side && it.p.m === 'timber');
  if (legs.length) { const count = {}; for (const it of st) if (it.p.tower !== undefined) count[it.p.tower] = (count[it.p.tower] || 0) + 1;
    const key = legs.find(it => it.p.key); if (key && count[key.p.tower] >= Math.max(...Object.values(count)) - 2) return key.b.position.toArray();
    const tw = +Object.keys(count).filter(t => legs.some(l => l.p.tower === +t)).sort((a, b) => count[b] - count[a])[0], mine = legs.filter(l => l.p.tower === tw), low = Math.min(...mine.map(l => l.p.storey));
    const pick = mine.filter(l => l.p.storey === low).sort((a, b) => Math.abs(b.b.position.x) - Math.abs(a.b.position.x))[0]; return pick.b.position.toArray(); }
  if (st.length) return st.sort((a, b) => b.b.position.y - a.b.position.y)[0].b.position.toArray();
  return sim.left()[0].b.position.toArray();
}
const out = { N, cap: CAP, rules: { snap: M.SNAP, keep: M.KEEP, crush: M.CRUSH, grav: M.GRAV, mass: M.BALL.mass }, pads: M.PADS.map(p => ({ id: p.id, name: p.name, n: p.n, x: p.x, yd: p.yd, d: p.d, y: p.y, on: M.ON[p.id] })), levels: {} };
const dist = {};
const LV = M.LEVELS.filter(l => !process.env.ONLY || process.env.ONLY.split(',').includes(l.id));
if (MERGE) for (const L of M.LEVELS) { const j = JSON.parse(fs.readFileSync(HERE + 'out/odds-' + L.id + '.json')); out.levels[L.id] = j.lv; dist[L.id] = j.dist; }
else for (const L of LV) {
  const lv = { ...L, pads: {} }; dist[L.id] = {};
  for (const pad of M.PADS) {
    const S = M.sized(M.STRUCTS[M.ON[pad.id]], L.s), eps = [], first = { touch: 0, any: 0, outs: 0, flat: 0 }, n = L.id === 'amateur' ? N : Math.round(N * 0.5);
    const w0 = solve(M.toWorld(pad, S.weak.at)); let arr = null;
    { const A = arrive(fly(w0.ball), pad, L.s); if (A) { const sp = Math.hypot(...A.vel); arr = { speed: +sp.toFixed(1), down: +(Math.asin(-A.vel[1] / sp) * 180 / Math.PI).toFixed(0) }; } }
    for (let e = 0; e < n; e++) {
      const sim = createSim(S), per = []; let k = 0;
      while (sim.left().length && k < CAP) {
        const sol = solve(M.toWorld(pad, target(sim, S))) || w0, before = sim.left().length, A = arrive(fly(miss(sol.ball, L.k)), pad, L.s); k++;
        if (A) { sim.fire(A.pos, A.vel); sim.run(9); if (k === 1) { if (sim.ball.touched) first.touch++; if (sim.left().length < before) first.any++; first.outs += before - sim.left().length; first.flat += sim.flat(); } sim.clearOut(); }
        per.push(before - sim.left().length);
      }
      eps.push({ per, done: !sim.left().length });
    }
    const balls = eps.map(e => e.done ? e.per.length : CAP + 1), cleared = balls.filter(b => b <= CAP), share = k => balls.filter(b => b <= k).length / n;
    const o = lv.pads[pad.id] = { club: CLUBS[w0.club].id, k: +w0.k.toFixed(2), arr, n, knockers: S.knockers, touch: first.touch / n, any: first.any / n, outs: first.outs / n, flat: first.flat / n, one: share(1), two: share(2), three: share(3), four: share(4),
      mean: cleared.reduce((a, b) => a + b, 0) / (cleared.length || 1), fail: 1 - cleared.length / n };
    dist[L.id][pad.id] = eps.map(e => [e.done ? 1 : 0, ...e.per]);
    console.error(`${L.label.padEnd(8)} ${pad.id.padEnd(8)} ${S.id.padEnd(8)} ${o.club}@${o.k} arrives ${arr ? arr.speed + ' m/s ' + arr.down + ' deg' : '?'} | first ball: touches ${(o.touch * 100).toFixed(0)}%, gets one ${(o.any * 100).toFixed(0)}%, ${o.outs.toFixed(1)} of ${S.knockers} out, ${(o.flat * 100).toFixed(0)}% down | clear in 1 ${(o.one * 100).toFixed(0)}% 2 ${(o.two * 100).toFixed(0)}% 3 ${(o.three * 100).toFixed(0)}% | mean ${o.mean.toFixed(1)} | not in ${CAP}: ${(o.fail * 100).toFixed(0)}%`);
  }
  fs.writeFileSync(HERE + 'out/odds-' + L.id + '.json', JSON.stringify({ lv, dist: dist[L.id] }));
}
if (!MERGE) process.exit(0);
// ---------- the endless run's ball bank, and the race ----------
// a rule: start with `start`; a clear returns `clear` (`one` more for a one-ball clear); each knocker out returns `each`
const ids = M.PADS.map(p => p.id), pick = a => a[rnd() * a.length | 0];
function runBank(lv, { start, clear = 0, one = 0, each = 0 }, R = 20000) { const got = []; let zero = 0;
  for (let r = 0; r < R; r++) { let bank = start, n = 0, last = null;
    run: for (;;) { let pid; do pid = pick(ids); while (pid === last); last = pid; const [done, ...per] = pick(dist[lv][pid]);
      for (let i = 0; i < per.length; i++) { if (bank < 1) break run; bank -= 1; bank += per[i] * each; }
      if (!done) break; bank += clear + (per.length === 1 ? one : 0); n++; if (n > 300) break; }
    got.push(n); if (!n) zero++; }
  got.sort((a, b) => a - b); return { mean: +(got.reduce((a, b) => a + b, 0) / R).toFixed(1), p10: got[R * 0.1 | 0], p50: got[R * 0.5 | 0], p90: got[R * 0.9 | 0], zero: +(zero / R).toFixed(3) }; }
out.bankRules = [['6, a clear +2, a one-ball clear +3 (book 1)', { start: 6, clear: 2, one: 1 }], ['6, a clear +3', { start: 6, clear: 3 }], ['6, a clear +4', { start: 6, clear: 4 }], ['8, a clear +3', { start: 8, clear: 3 }],
  ['6, a ball back for every 2 creatures', { start: 6, each: 0.5 }], ['6, a ball back for every 2 creatures, a clear +1', { start: 6, each: 0.5, clear: 1 }], ['8, a ball back for every 2 creatures', { start: 8, each: 0.5 }]];
out.bank = {}; for (const L of M.LEVELS) { out.bank[L.id] = out.bankRules.map(([nm, r]) => runBank(L.id, r)); console.error(L.label, 'bank', out.bank[L.id].map(b => `${b.p50}(${b.p10}-${b.p90}, none ${(b.zero * 100).toFixed(0)}%)`).join('  ')); }
const race = lv => { const a = []; for (let r = 0; r < 20000; r++) { let n = 0, last = null; for (let i = 0; i < 3; i++) { let pid; do pid = pick(ids); while (pid === last); last = pid; const [done, ...per] = pick(dist[lv][pid]); n += done ? per.length : CAP + 4; } a.push(n); } a.sort((x, y) => x - y); return a; };
const RC = {}; out.race = {}; for (const L of M.LEVELS) { const a = RC[L.id] = race(L.id); out.race[L.id] = { mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), p10: a[a.length * 0.1 | 0], p50: a[a.length * 0.5 | 0], p90: a[a.length * 0.9 | 0] }; }
const win = (A, B) => { let w = 0, t = 0; const R = 40000; for (let i = 0; i < R; i++) { const x = pick(A), y = pick(B); if (x < y) w++; else if (x === y) t++; } return [+(w / R).toFixed(3), +(t / R).toFixed(3)]; };
out.matchups = {}; for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro'], ['beginner', 'amateur'], ['amateur', 'amateur']]) out.matchups[a + ' v ' + b] = win(RC[a], RC[b]);
console.error('race', JSON.stringify(out.race), JSON.stringify(out.matchups));
fs.writeFileSync(HERE + 'odds.json', JSON.stringify(out));
