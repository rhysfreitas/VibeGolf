// Cannon Duel concept, the pirate bay and the space battleships: hit odds and duel lengths, as odds.mjs does for the hill forts,
// plus each scene's twist: the swell (their ship rides up and down; you aim at where it sits level) and the drifting asteroids.
//   node odds2.mjs pirate|space [N]   → odds-<scene>.json
import fs from 'fs';
import './ships.js';
import { simulate } from '../../../src/physics.js';
import { amateurMiss, toolBall } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const F = globalThis.SCENES[process.argv[2]], N = +(process.argv[3] || 2000), HERE = new URL('.', import.meta.url).pathname;
const sim = b => simulate(b, { groundAt: () => -30, flightOnly: true });
let seed = 90210; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function miss(ball, k) { const m = amateurMiss(ball, rnd); const o = { ...ball }; for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ball[f] + (m[f] - ball[f]) * k; return o; }
const hAt = (P, D) => { for (let j = 1; j < P.length; j++) { const a = Math.hypot(P[j - 1].p[0], P[j - 1].p[2]), b = Math.hypot(P[j].p[0], P[j].p[2]); if (b >= D) { const f = (D - a) / ((b - a) || 1); return P[j - 1].p[1] + (P[j].p[1] - P[j - 1].p[1]) * f; } } return -1e9; };
function solve(t) {
  const D = Math.hypot(t.x, t.d - t.dp / 2), hla = Math.atan2(t.x, t.d) * 180 / Math.PI; let ci = -1, best = 1e9;
  for (let i = 0; i < CLUBS.length; i++) { const h = hAt(sim(toolBall(CLUBS[i], 1, hla)).pts, D); if (h >= t.y - 0.3 && h - t.y < best) { best = h - t.y; ci = i; } }
  if (ci < 0) return null; let lo = 0.3, hi = 1, k = 1;
  if (best > 0.3) for (let it = 0; it < 18; it++) { k = (lo + hi) / 2; if (hAt(sim(toolBall(CLUBS[ci], k, hla)).pts, D) > t.y) hi = k; else lo = k; }
  return { club: ci, k, ball: toolBall(CLUBS[ci], k, hla) };
}
// which pieces a flight enters, in order, with the whole ship lifted by dy
function entered(P, pieces, dy, dx = 0) {
  const out = [], seen = new Set(), gnd = F.ground(0, 0);
  for (let j = 1; j < P.length; j++) {
    const a = P[j - 1].p, b = P[j].p; if (b[2] > -85) continue; if (b[2] < -190) return out;
    for (let s = 0; s < 2; s++) { const f = (s + 1) / 2, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f - dy, z = a[2] + (b[2] - a[2]) * f;
      if (y + dy < gnd) return out;
      for (let i = 0; i < pieces.length; i++) { const q = pieces[i]; if (seen.has(i)) continue;
        if (Math.abs(x - q.x - (q.sway ? dx : 0)) <= q.w / 2 && y >= q.gy - 0.5 && y <= q.gy + q.h && -z >= q.d - q.dp / 2 && -z <= q.d + q.dp / 2) { seen.add(i); out.push(i); } } }
  }
  return out;
}
// for each asteroid: the stretch of its lane (the x of its centre) in which this flight would meet it; [1, -1] = never
const ROCKS = F.rocks || [];
function rockSpans(P) {
  const o = new Float32Array(ROCKS.length * 2); for (let i = 0; i < ROCKS.length; i++) { o[i * 2] = 1; o[i * 2 + 1] = -1; }
  for (let j = 0; j < P.length; j++) { const p = P[j].p; if (p[2] > -40) continue; if (p[2] < -110) break;
    for (let i = 0; i < ROCKS.length; i++) { const [rz, ry, r] = ROCKS[i], c2 = r * r - (p[1] - ry) ** 2 - (-p[2] - rz) ** 2; if (c2 <= 0) continue; const c = Math.sqrt(c2);
      if (o[i * 2] > o[i * 2 + 1]) { o[i * 2] = p[0] - c; o[i * 2 + 1] = p[0] + c; } else { o[i * 2] = Math.min(o[i * 2], p[0] - c); o[i * 2 + 1] = Math.max(o[i * 2 + 1], p[0] + c); } } }
  return o;
}
const meets = (span, xs, pad = 0) => { for (let i = 0; i < ROCKS.length; i++) if (xs[i] >= span[i * 2] - pad && xs[i] <= span[i * 2 + 1] + pad) return true; return false; };
const out = { scene: F.id, N, levels: {}, pieces: F.PIECES.map(p => ({ ...p })), paths: {}, swell: F.swell || null, rocks: ROCKS, lane: F.lane || 0 };
const games = {};
for (const L of F.LEVELS) {
  const pieces = F.PIECES.map(p => ({ ...F.sized(p, L.s), sway: !!(F.swell && F.swell.masts.includes(p.id)) })), n = pieces.length, CAN = n - 1, sols = pieces.map(solve);
  const still = [], moved = [], spans = [];
  sols.forEach((sol, a) => { const S0 = [], S1 = [], R = []; for (let i = 0; i < N; i++) { const P = sim(miss(sol.ball, L.k)).pts; S0.push(entered(P, pieces, 0)); if (F.swell) { const ph = rnd() * 6.2832; S1.push(entered(P, pieces, F.swell.A * Math.sin(ph), F.swell.roll * Math.cos(ph))); } if (ROCKS.length) R.push(rockSpans(P)); } still.push(S0); moved.push(S1); spans.push(R); });
  const ideal = sols.map(sol => rockSpans(sim(sol.ball).pts));
  if (L.id === 'amateur') pieces.forEach((p, a) => { const P = sim(sols[a].ball).pts, pts = []; for (let j = 0; j < P.length; j += 6) { pts.push([+(-P[j].p[2]).toFixed(1), +P[j].p[1].toFixed(1), +P[j].p[0].toFixed(1)]); if (-P[j].p[2] > p.d) break; } out.paths[p.id] = pts; });
  const tables = samples => { const fall = (mask, a) => { const c = new Array(n + 1).fill(0); for (const S of samples[a]) { let got = n; for (const i of S) { if (i === CAN ? mask === 0 : (mask >> i & 1)) { got = i; break; } } c[got]++; } return c.map(v => v / N); };
    const table = new Map(); const all = mask => { if (table.has(mask)) return table.get(mask); const r = []; for (let a = 0; a < n; a++) { if (a === CAN ? mask !== 0 : !(mask >> a & 1)) continue; const c = fall(mask, a); r.push({ a, c, hit: 1 - c[n] }); } r.sort((x, y) => y.hit - x.hit); table.set(mask, r); return r; }; return all; };
  const FULL = (1 << CAN) - 1, runs = 20000;
  const summary = (all, play) => { const len = [], waits = []; for (let r = 0; r < runs; r++) { const g = play(all); len.push(g.k); waits.push(g.w || 0); } len.sort((a, b) => a - b);
    const lastOne = pieces.slice(0, CAN).map((p, a) => all(1 << a)[0].hit);
    return { len, first: all(FULL)[0].hit, firstAim: all(FULL)[0].a, lastOne, lastMean: lastOne.reduce((a, b) => a + b) / CAN, cannon: all(0)[0].hit, swings: len.reduce((a, b) => a + b) / runs, p10: len[runs * 0.1 | 0], p90: len[runs * 0.9 | 0], waits: waits.reduce((a, b) => a + b) / runs }; };
  const plain = all => { let mask = FULL, k = 0; for (;;) { const b = all(mask)[0]; k++; const u = rnd(); let acc = 0, got = n; for (let i = 0; i < n; i++) { acc += b.c[i]; if (u < acc) { got = i; break; } } if (got === CAN || k > 400) return { k }; if (got < n) mask &= ~(1 << got); } };
  // with asteroids: 'naive' swings at the best target whatever is in the way; 'smart' takes the best target whose line is clear, or waits
  const withRocks = smart => all => { let mask = FULL, k = 0, w = 0, t = rnd() * 1000; for (;;) { const xs = ROCKS.map((_, i) => F.rockX(i, t + 2)); const opts = all(mask); let b = opts[0];
      if (smart) { b = opts.find(o => !meets(ideal[o.a], xs, 3)); if (!b) { w++; t += 4; if (w > 2000) return { k, w }; continue; } }
      k++; t += 20; const si = rnd() * N | 0, S = still[b.a][si]; let got = n; if (!meets(spans[b.a][si], xs)) for (const i of S) { if (i === CAN ? mask === 0 : (mask >> i & 1)) { got = i; break; } }
      if (got === CAN || k > 400) return { k, w }; if (got < n) mask &= ~(1 << got); } };
  const A0 = tables(still), base = summary(A0, plain); games[L.id] = base.len;
  const o = out.levels[L.id] = { ...L, clubs: sols.map(s => CLUBS[s.club].id), ks: sols.map(s => +s.k.toFixed(2)), ...base, len: undefined };
  let line = `${L.label}: first ${(o.first * 100).toFixed(0)}%, last piece ${(o.lastMean * 100).toFixed(0)}%, gun ${(o.cannon * 100).toFixed(0)}%, duel ${o.swings.toFixed(1)} (${o.p10}-${o.p90})`;
  if (F.swell) { const s = summary(tables(moved), plain); o.swell = { ...s, len: undefined }; games[L.id] = s.len; line += ` | swell: last ${(s.lastMean * 100).toFixed(0)}%, gun ${(s.cannon * 100).toFixed(0)}%, duel ${s.swings.toFixed(1)} (${s.p10}-${s.p90})`; }
  if (ROCKS.length) { const nv = summary(A0, withRocks(false)), sm = summary(A0, withRocks(true)); let blocked = 0, tot = 0; for (let a = 0; a < n; a++) for (let i = 0; i < N; i += 4) { const xs = ROCKS.map((_, r) => F.rockX(r, rnd() * 1000)); tot++; if (meets(spans[a][i], xs)) blocked++; }
    const lineBlocked = sols.map((_, a) => { let b = 0; for (let q = 0; q < 4000; q++) if (meets(ideal[a], ROCKS.map((_, r) => F.rockX(r, q * 0.37)), 3)) b++; return b / 4000; });
    o.rocks = { blocked: blocked / tot, lineBlocked, naive: { ...nv, len: undefined }, smart: { ...sm, len: undefined } }; games[L.id] = sm.len;
    line += ` | rocks: in the way ${(blocked / tot * 100).toFixed(0)}%, duel naive ${nv.swings.toFixed(1)}, smart ${sm.swings.toFixed(1)} with ${sm.waits.toFixed(1)} waits; lines ${lineBlocked.map(v => (v * 100).toFixed(0)).join(' ')}`; }
  console.error(line); console.error('   ', pieces.map((p, i) => p.id + ' ' + o.clubs[i] + '@' + o.ks[i] + ' ' + (i < CAN ? (o.lastOne[i] * 100).toFixed(0) : (o.cannon * 100).toFixed(0)) + '%').join(', '));
}
const win = (A, B) => { let w = 0, t = 0; const R = 40000; for (let i = 0; i < R; i++) { const x = A[rnd() * A.length | 0], y = B[rnd() * B.length | 0]; if (x < y) w++; else if (x === y) t++; } return [w / R, t / R]; };
out.matchups = {}; for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro'], ['beginner', 'amateur']]) { out.matchups[a + ' v ' + b] = win(games[a], games[b]); console.error(a, 'v', b, out.matchups[a + ' v ' + b].map(v => (v * 100).toFixed(0) + '%').join(' / ')); }
out.computer = {}; for (const [id, p] of [['rookie', 0.5], ['regular', 0.62], ['sharp', 0.74]]) { const len = []; for (let r = 0; r < 20000; r++) { let h = 0, k = 0; while (h < 7) { k++; if (rnd() < p) h++; } len.push(k); } out.computer[id] = { p, swings: len.reduce((a, b) => a + b) / len.length, vAmateur: win(games.amateur, len) }; }
fs.writeFileSync(HERE + 'odds-' + F.id + '.json', JSON.stringify(out));
