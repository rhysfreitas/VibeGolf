// Knock-down game concept, the Cliffside mine: the odds, with the game's flight (physics.js, amateurMiss) and the tumble (sim.mjs).
//   ONLY=amateur,tour node odds.mjs [episodes] & ONLY=beginner,pro node odds.mjs [episodes]   → out/odds-<level>.json
//   node odds.mjs merge   → odds.json, with the ball bank and the race worked out from every level's episodes
//   BUILDS=pair2,store1 limits it to some builds; TUNE='{"beginner":{"r":1.4}}' tries other level numbers; TAG=x writes out/odds-x-<level>.json
// An episode is one build played to the end. A tier-1 build stands on the nearest pad, a big one on any. Each ball is aimed
// at the build's best way in while that is still there, then at the way in with the most goblins near it, then at a goblin; the flight is the game's,
// scattered for the level; where it reaches the pad the tumble takes over.
import fs from 'fs';
import './mine.js';
const TH_ = process.env.THEME && process.env.THEME !== 'mine' ? process.env.THEME : '';
await import(TH_ ? './builds-' + TH_ + '.js' : './builds.js'); if (TH_) globalThis.BUILDS = globalThis['BUILDS_' + TH_];
import { createSim } from './sim.mjs';
import { simulate } from '../../../src/physics.js';
import { amateurMiss, toolBall } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const MERGE = process.argv[2] === 'merge';
const M = globalThis.MINE, N = +(process.argv[2] || 40) || 40, HERE = new URL('.', import.meta.url).pathname, CAP = 10, TAG = (process.env.TAG || process.env.THEME || '') && (process.env.TAG || process.env.THEME) !== 'mine' ? (process.env.TAG || process.env.THEME) + '-' : '';
const TUNE = JSON.parse(process.env.TUNE || '{}'), LEVELS = M.LEVELS.map(l => ({ ...l, ...(TUNE[l.id] || {}), ...(TUNE.all || {}) }));
const PADOF = S => M.PADS[S.tier === 1 ? 0 : S.tier === 2 ? S.seed % 3 : S.tier === 3 ? 1 + S.seed % 3 : (S.seed + (S.set ? 1 : 0)) % 4];      // small builds on the near pads (as meta.mjs)
const LIST = globalThis.BUILDS.map((b, j) => { const S = M.build(b.tpl, b.seed); return { ...b, id: S.id, tier: S.tier, set: S.set, pad: PADOF(S) }; }).filter(b => !process.env.BUILDS || process.env.BUILDS.split(',').includes(b.id));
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
// what to aim at next: the way in (the build's best one first, then a keg, a rope, a bottom leg, a corbel, a boulder's
// block) with the most goblins still standing within reach of it; with none, a goblin itself (the one with most others near)
function target(sim, S, weak) {
  const I = sim.items, gob = sim.left(), kb = M.BASE * S.k, pos = it => it.p.arm ? M.aimAt(S, it.p.i) : it.hung ? [it.b.position.x, it.b.position.y + it.p.size[1] / 2 + it.p.rope / 2, 0] : it.b.position.toArray();
  const live = it => it.alive && (it.p.hang !== undefined || it.p.arm ? it.hung : !sim.isDown(it)), near = (it, r) => gob.filter(g => Math.abs(g.b.position.x - it.b.position.x) < r).length;
  const st = sim.standing(); if (live(I[weak]) && st.length >= 0.5 * S.count) return pos(I[weak]);
  const cand = I.filter(it => live(it) && (it.p.m === 'keg' || it.p.hang !== undefined || it.p.way || it.p.arm)).map(it => ({ it, n: near(it, (it.p.m === 'keg' || it.p.tag === 'chock' ? 12 : 7) * kb) + (it.p.m === 'keg' ? 0.5 : 0) - (it.p.storey ? 0.2 : 0) })).sort((a, b) => b.n - a.n);
  if (cand.length && cand[0].n >= 2) return pos(cand[0].it);
  const legs = st.filter(it => it.p.side && it.p.m === 'timber'); if (legs.length && st.length >= 0.35 * S.count) { const count = {}; for (const it of st) if (it.p.tower !== undefined) count[it.p.tower] = (count[it.p.tower] || 0) + 1;
    const tw = +Object.keys(count).filter(t => legs.some(l => l.p.tower === +t)).sort((a, b) => count[b] - count[a])[0], mine = legs.filter(l => l.p.tower === tw), low = Math.min(...mine.map(l => l.p.storey)); return pos(mine.filter(l => l.p.storey === low)[0]); }
  const g = gob.slice().sort((a, b) => near(b, 5 * kb) - near(a, 5 * kb))[0]; if (cand.length && cand[0].n >= 1 && Math.abs(cand[0].it.b.position.x - g.b.position.x) < 5 * kb && cand[0].it.p.m !== 'timber') return pos(cand[0].it);
  return pos(g);
}
const out = { N, cap: CAP, rules: { snap: M.SNAP, keep: M.KEEP, crush: M.CRUSH, grav: M.GRAV, mass: M.BALL.mass, keg: M.KEG, flat: M.FLAT }, builds: LIST.map(b => ({ id: b.id, pad: b.pad.id, tier: b.tier, set: b.set })), levels: {} };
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
// A run grows: builds 1 to 3 are tier 1, 4 to 6 tier 2, 7 to 9 tier 3, then tier 4, with a hand-made set piece as every
// fifth build from the 10th. A rule: start with `start`; a clear returns `clear` (`one` more for a one-ball clear); never
// more than `max` in the bank; ramp: after every `ramp` builds cleared a clear returns one ball fewer, down to 1.
const pick = a => a[rnd() * a.length | 0], byTier = t => LIST.filter(b => !b.set && b.tier === t).map(b => b.id), SETS = LIST.filter(b => b.set).map(b => b.id), TIERS = [0, 1, 2, 3, 4].map(byTier);
const poolAt = n => n >= 9 && (n + 1) % 5 === 0 && SETS.length ? SETS : TIERS[Math.min(4, 1 + Math.floor(n / 3))].length ? TIERS[Math.min(4, 1 + Math.floor(n / 3))] : LIST.map(b => b.id);      // n counts from 0
function runBank(lv, { start, clear = 0, one = 0, max = 99, ramp = 0 }, R = 20000) { const got = [], sw = []; let zero = 0;
  for (let r = 0; r < R; r++) { let bank = start, n = 0, last = null, swings = 0;
    run: for (;;) { const pool = poolAt(n); let id; do id = pick(pool); while (id === last && pool.length > 1); last = id; const [done, ...per] = pick(dist[lv][id]);
      for (let i = 0; i < per.length; i++) { if (bank < 1) break run; bank -= 1; swings++; }
      if (!done) break; bank = Math.min(max, bank + Math.max(1, clear - (ramp ? Math.floor(n / ramp) : 0)) + (per.length === 1 ? one : 0)); n++; if (n > 200) break; }
    got.push(n); sw.push(swings); if (!n) zero++; }
  got.sort((a, b) => a - b); sw.sort((a, b) => a - b); const at = k => got.filter(g => g >= k).length / R;
  return { mean: +(got.reduce((a, b) => a + b, 0) / R).toFixed(1), p10: got[R * 0.1 | 0], p50: got[R * 0.5 | 0], p90: got[R * 0.9 | 0], zero: +(zero / R).toFixed(3), swings: sw[R * 0.5 | 0], reach4: +at(3).toFixed(3), reach7: +at(6).toFixed(3), reach10: +at(9).toFixed(3), endless: +(got.filter(g => g > 200).length / R).toFixed(3) }; }
out.bankRules = [['6; a clear +2, a one-ball clear +3 (your first pick)', { start: 6, clear: 2, one: 1 }], ['6; a clear +2', { start: 6, clear: 2 }], ['5; a clear +2, a one-ball clear +3', { start: 5, clear: 2, one: 1 }], ['5; a clear +2', { start: 5, clear: 2 }], ['4; a clear +2, a one-ball clear +3', { start: 4, clear: 2, one: 1 }],
  ['6; a clear +2, a one-ball clear +3; never more than 8 in hand', { start: 6, clear: 2, one: 1, max: 8 }], ['8; a clear +2, a one-ball clear +3; one fewer for a clear from the 6th build (book 3)', { start: 8, clear: 2, one: 1, ramp: 5 }]];
out.bank = {}; for (const L of LEVELS) { out.bank[L.id] = out.bankRules.map(([nm, r]) => runBank(L.id, r)); console.error(L.label.padEnd(8), 'bank', out.bank[L.id].map(b => `${b.p50}(${b.p10}-${b.p90}; none ${(b.zero * 100).toFixed(0)}%; to7 ${(b.reach7 * 100).toFixed(0)}% to10 ${(b.reach10 * 100).toFixed(0)}%; ${b.swings} sw${b.endless ? '; 200+ ' + (b.endless * 100).toFixed(0) + '%' : ''})`).join('  ')); }
out.tiers = {}; for (const L of LEVELS) out.tiers[L.id] = [1, 2, 3, 4, 5].map(t => { const ids = t === 5 ? SETS : TIERS[t], v = ids.map(id => out.levels[L.id].builds[id]); return v.length ? { n: v.length, mean: v.reduce((a, b) => a + b.mean, 0) / v.length, one: v.reduce((a, b) => a + b.one, 0) / v.length } : null; });
// the race: both players get the same builds; first to K. The race takes its builds from tiers 2 and 3 (medium).
const RPOOL = TIERS[2].concat(TIERS[3]), race = (lv, K) => { const a = []; for (let r = 0; r < 20000; r++) { let n = 0, last = null; for (let i = 0; i < K; i++) { let id; do id = pick(RPOOL); while (id === last); last = id; const [done, ...per] = pick(dist[lv][id]); n += done ? per.length : CAP + 4; } a.push(n); } a.sort((x, y) => x - y); return a; };
const win = (A, B) => { let w = 0, t = 0; const R = 40000; for (let i = 0; i < R; i++) { const x = pick(A), y = pick(B); if (x < y) w++; else if (x === y) t++; } return [+(w / R).toFixed(3), +(t / R).toFixed(3)]; };
out.race = {}; out.matchups = {};
for (const K of [3, 5]) { const RC = {}; out.race[K] = {}; for (const L of LEVELS) { const a = RC[L.id] = race(L.id, K); out.race[K][L.id] = { mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), p10: a[a.length * 0.1 | 0], p50: a[a.length * 0.5 | 0], p90: a[a.length * 0.9 | 0] }; }
  out.matchups[K] = {}; for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro'], ['beginner', 'amateur'], ['amateur', 'amateur']]) out.matchups[K][a + ' v ' + b] = win(RC[a], RC[b]); }
console.error('race', JSON.stringify(out.race), JSON.stringify(out.matchups));
fs.writeFileSync(HERE + (TAG ? 'odds-' + TAG.slice(0, -1) + '.json' : 'odds.json'), JSON.stringify(out));
