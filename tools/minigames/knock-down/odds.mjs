// Knock-down game concept, the Cliffside mine: the odds, with the game's flight (physics.js, amateurMiss) and the tumble (sim.mjs).
//   ONLY=beginner,amateur node odds.mjs [episodes] & ONLY=pro,tour node odds.mjs [episodes]   → out/odds-<level>.json (two at once: about 25 minutes at 300)
//   node odds.mjs merge   → odds.json, with the ball bank and the race worked out from every level's episodes
// An episode is one structure played to the end: each ball is aimed at the weak point while it stands, then at a knocker
// that is left; the flight is the game's, scattered for the level; where it reaches the pad the tumble takes over.
import fs from 'fs';
import './mine.js';
import { createSim } from './sim.mjs';
import { simulate } from '../../../src/physics.js';
import { amateurMiss, toolBall } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const MERGE = process.argv[2] === 'merge';
const M = globalThis.MINE, N = +(process.argv[2] || 300) || 300, HERE = new URL('.', import.meta.url).pathname, CAP = 8;
const fly = b => simulate(b, { groundAt: () => -90, flightOnly: true }).pts;
let seed = 4711; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function miss(ball, k) { const m = amateurMiss(ball, rnd), o = { ...ball }; for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ball[f] + (m[f] - ball[f]) * k; return o; }
const hAt = (P, D) => { for (let j = 1; j < P.length; j++) { const a = Math.hypot(P[j - 1].p[0], P[j - 1].p[2]), b = Math.hypot(P[j].p[0], P[j].p[2]); if (b >= D) { const f = (D - a) / ((b - a) || 1); return P[j - 1].p[1] + (P[j].p[1] - P[j - 1].p[1]) * f; } } return -1e9; };
// the shot that flies through a point: the shortest club that gets there, trimmed (as Cannon Duel's)
const memo = new Map();
function solve([x, y, z]) {
  const key = [x, y, z].map(v => Math.round(v)).join(); if (memo.has(key)) return memo.get(key);
  const D = Math.hypot(x, z), hla = Math.atan2(x, -z) * 180 / Math.PI; let ci = -1, best = 1e9;
  for (let i = 0; i < CLUBS.length; i++) { const h = hAt(fly(toolBall(CLUBS[i], 1, hla)), D); if (h >= y - 0.3 && h - y < best) { best = h - y; ci = i; } }
  let r = null; if (ci >= 0) { let lo = 0.3, hi = 1, k = 1; if (best > 0.3) for (let it = 0; it < 18; it++) { k = (lo + hi) / 2; if (hAt(fly(toolBall(CLUBS[ci], k, hla)), D) > y) hi = k; else lo = k; } r = { club: ci, k, ball: toolBall(CLUBS[ci], k, hla) }; }
  memo.set(key, r); return r;
}
// a flight against a pad: where and how fast the ball comes into the pad's box, or null (short into the hill, or wide)
function arrive(P, pad, s) {
  const R = { u: M.HW + 3, w: M.HD + 3, h: 30 * s + 4 };
  for (let j = 1; j < P.length; j++) { const a = P[j - 1], b = P[j], q = M.toPad(pad, b.p);
    if (Math.abs(q[0]) <= R.u && Math.abs(q[2]) <= R.w && q[1] <= R.h && q[1] > -10) { const dt = (b.t - a.t) || 1e-3, p0 = M.toPad(pad, a.p); return { pos: p0, vel: [(q[0] - p0[0]) / dt, (q[1] - p0[1]) / dt, (q[2] - p0[2]) / dt] }; }
    if (-b.p[2] > 60 && b.p[1] < M.ground(b.p[0], b.p[2]) - 0.3) return null; if (-b.p[2] > pad.d + 40) return null; }
  return null;
}
const out = { N, pads: M.PADS.map(p => ({ id: p.id, name: p.name, n: p.n, x: p.x, yd: p.yd, d: p.d, y: p.y, on: M.ON[p.id] })), levels: {}, profile: [] };
for (let d = -8; d <= 215; d += 1) out.profile.push([d, +M.ground(-5, -d).toFixed(1)]);
const dist = {};
if (process.env.MASS) M.BALL.mass = +process.env.MASS;
const LV = M.LEVELS.filter(l => !process.env.ONLY || process.env.ONLY.split(',').includes(l.id));
if (MERGE) for (const L of M.LEVELS) { const j = JSON.parse(fs.readFileSync(HERE + 'out/odds-' + L.id + '.json')); out.levels[L.id] = j.lv; dist[L.id] = j.dist; out.mass = j.mass; }
else for (const L of LV) {
  const lv = out.levels[L.id] = { ...L, pads: {} }; dist[L.id] = {};
  for (const pad of M.PADS) {
    const S = M.sized(M.STRUCTS[M.ON[pad.id]], L.s), balls = [], first = { touch: 0, any: 0, outs: 0 }, n = L.id === 'amateur' ? N : Math.round(N * 0.6);
    const w0 = solve(M.toWorld(pad, S.weak.at)), near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); let keyI = S.pieces.findIndex(p => p.key), arr = null;
    if (keyI < 0) keyI = S.pieces.reduce((bi, p, i) => near(p.pos, S.weak.at) < near(S.pieces[bi].pos, S.weak.at) ? i : bi, 0);
    { const A = arrive(fly(w0.ball), pad, L.s); if (A) { const sp = Math.hypot(...A.vel); arr = { speed: +sp.toFixed(1), down: +(Math.asin(-A.vel[1] / sp) * 180 / Math.PI).toFixed(0) }; } }
    for (let e = 0; e < n; e++) {
      const sim = createSim(S); let k = 0;
      while (sim.left().length && k < CAP) {
        const key = sim.items[keyI], kp = key.alive ? key.b.position : null, standing = kp && Math.hypot(kp.x - key.start[0], kp.y - key.start[1], kp.z - key.start[2]) < 1.2 * L.s;
        const up = sim.standing().sort((a, b) => b.b.position.y - a.b.position.y)[0];
        const tgt = standing ? S.weak.at : up ? up.b.position.toArray() : sim.left()[0].b.position.toArray(), sol = solve(M.toWorld(pad, tgt)) || w0, before = sim.left().length;
        const A = arrive(fly(miss(sol.ball, L.k)), pad, L.s); k++;
        if (A) { sim.fire(A.pos, A.vel); sim.run(8); if (k === 1) { if (sim.ball.touched) first.touch++; if (sim.left().length < before) first.any++; first.outs += before - sim.left().length; } sim.clearOut(); }
      }
      balls.push(sim.left().length ? CAP + 1 : k);
    }
    const cleared = balls.filter(b => b <= CAP), hist = Array.from({ length: CAP + 2 }, (_, i) => balls.filter(b => b === i).length / n);
    lv.pads[pad.id] = { club: CLUBS[w0.club].id, k: +w0.k.toFixed(2), arr, n, touch: first.touch / n, any: first.any / n, outs: first.outs / n, one: hist[1], two: hist[1] + hist[2], three: hist[1] + hist[2] + hist[3],
      mean: cleared.reduce((a, b) => a + b, 0) / (cleared.length || 1), fail: 1 - cleared.length / n, hist };
    dist[L.id][pad.id] = balls; const o = lv.pads[pad.id];
    console.error(`${L.label.padEnd(8)} ${pad.id.padEnd(8)} ${S.id.padEnd(8)} ${o.club}@${o.k} arrives ${arr ? arr.speed + ' m/s ' + arr.down + ' deg' : '?'} | first ball: touches ${(o.touch * 100).toFixed(0)}%, gets one ${(o.any * 100).toFixed(0)}%, ${o.outs.toFixed(2)} out | clear in 1 ${(o.one * 100).toFixed(0)}% 2 ${(o.two * 100).toFixed(0)}% 3 ${(o.three * 100).toFixed(0)}% | mean ${o.mean.toFixed(1)} | not in ${CAP}: ${(o.fail * 100).toFixed(0)}%`);
  }
  fs.writeFileSync(HERE + 'out/odds-' + L.id + '.json', JSON.stringify({ lv, dist: dist[L.id], mass: M.BALL.mass }));
}
if (!MERGE) process.exit(0);
// ---------- the endless run's ball bank, and the race ----------
const ids = M.PADS.map(p => p.id), pick = a => a[rnd() * a.length | 0];
function runBank(lv, start, back, back1, R = 20000) { const got = []; for (let r = 0; r < R; r++) { let bank = start, n = 0, last = null; for (;;) { let pid; do pid = pick(ids); while (pid === last); last = pid; const need = pick(dist[lv][pid]); if (need > bank) break; bank -= need; bank += need === 1 ? back1 : back; n++; if (n > 500) break; } got.push(n); } got.sort((a, b) => a - b); return { mean: +(got.reduce((a, b) => a + b, 0) / R).toFixed(1), p10: got[R * 0.1 | 0], p50: got[R * 0.5 | 0], p90: got[R * 0.9 | 0] }; }
out.bank = {}; for (const L of M.LEVELS) { out.bank[L.id] = {}; for (const [nm, s, b, b1] of [['6 / +2 / +3', 6, 2, 3], ['6 / +1 / +2', 6, 1, 2], ['5 / +2 / +3', 5, 2, 3], ['8 / +2 / +3', 8, 2, 3], ['6 / +3 / +4', 6, 3, 4]]) out.bank[L.id][nm] = runBank(L.id, s, b, b1); console.error(L.label, 'bank', JSON.stringify(out.bank[L.id])); }
const race = lv => { const a = []; for (let r = 0; r < 20000; r++) { let n = 0, last = null; for (let i = 0; i < 3; i++) { let pid; do pid = pick(ids); while (pid === last); last = pid; let need = pick(dist[lv][pid]); if (need > CAP) need = CAP + 4; n += need; } a.push(n); } a.sort((x, y) => x - y); return a; };
const RC = {}; out.race = {}; for (const L of M.LEVELS) { const a = RC[L.id] = race(L.id); out.race[L.id] = { mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), p10: a[a.length * 0.1 | 0], p50: a[a.length * 0.5 | 0], p90: a[a.length * 0.9 | 0] }; }
const win = (A, B) => { let w = 0, t = 0; const R = 40000; for (let i = 0; i < R; i++) { const x = pick(A), y = pick(B); if (x < y) w++; else if (x === y) t++; } return [+(w / R).toFixed(3), +(t / R).toFixed(3)]; };
out.matchups = {}; for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro'], ['beginner', 'amateur'], ['amateur', 'amateur']]) if (RC[a] && RC[b]) out.matchups[a + ' v ' + b] = win(RC[a], RC[b]);
console.error('race', JSON.stringify(out.race), JSON.stringify(out.matchups));
fs.writeFileSync(HERE + 'odds.json', JSON.stringify(out));
