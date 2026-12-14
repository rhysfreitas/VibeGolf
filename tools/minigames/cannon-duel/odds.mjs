// Cannon Duel concept (Classic, the hill forts): hit odds and duel lengths with the game's physics and amateurMiss.
//   node tools/minigames/cannon-duel/odds.mjs [N] > /dev/null   (writes odds.json)
// A piece is a box on their hill; the ball knocks down the first standing piece it flies into (no landing needed).
// The cannon only counts once the other six are down. Each level flies its own scatter at its own piece sizes.
import fs from 'fs';
import './fort.js';
import { simulate } from '../../../src/physics.js';
import { amateurMiss, toolBall } from '../../../src/minigames/aim.js';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const F = globalThis.FORT, N = +(process.argv[2] || 4000), HERE = new URL('.', import.meta.url).pathname;
const sim = b => simulate(b, { groundAt: () => -30, flightOnly: true });
let seed = 90210; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function miss(ball, k) { const m = amateurMiss(ball, rnd); const o = { ...ball }; for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ball[f] + (m[f] - ball[f]) * k; return o; }
const hAt = (P, D) => { for (let j = 1; j < P.length; j++) { const a = Math.hypot(P[j - 1].p[0], P[j - 1].p[2]), b = Math.hypot(P[j].p[0], P[j].p[2]); if (b >= D) { const f = (D - a) / ((b - a) || 1); return P[j - 1].p[1] + (P[j].p[1] - P[j - 1].p[1]) * f; } } return -1e9; };
// the shot that flies through the middle of a piece's front face: the shortest club that gets there, trimmed
function solve(t) {
  const D = Math.hypot(t.x, t.d - t.dp / 2), hla = Math.atan2(t.x, t.d) * 180 / Math.PI; let ci = -1, best = 1e9;
  for (let i = 0; i < CLUBS.length; i++) { const h = hAt(sim(toolBall(CLUBS[i], 1, hla)).pts, D); if (h >= t.y - 0.3 && h - t.y < best) { best = h - t.y; ci = i; } }
  if (ci < 0) return null; let lo = 0.3, hi = 1, k = 1;
  if (best > 0.3) for (let it = 0; it < 18; it++) { k = (lo + hi) / 2; if (hAt(sim(toolBall(CLUBS[ci], k, hla)).pts, D) > t.y) hi = k; else lo = k; }
  return { club: ci, k, ball: toolBall(CLUBS[ci], k, hla) };
}
// which pieces a flight enters, in order (a bit per piece, as a list); it ends at the ground
function entered(P, pieces) {
  const out = [], seen = new Set();
  for (let j = 1; j < P.length; j++) {
    const a = P[j - 1].p, b = P[j].p; if (b[2] > -85) continue; if (b[2] < -190) return out;
    for (let s = 0; s < 2; s++) { const f = (s + 1) / 2, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, z = a[2] + (b[2] - a[2]) * f;
      if (z < -60 && y < F.ground(x, z) - 0.2) return out;
      for (let i = 0; i < pieces.length; i++) { const q = pieces[i]; if (seen.has(i)) continue;
        if (Math.abs(x - q.x) <= q.w / 2 && y >= q.gy - 0.5 && y <= q.gy + q.h && -z >= q.d - q.dp / 2 && -z <= q.d + q.dp / 2) { seen.add(i); out.push(i); } } }
  }
  return out;
}
const out = { N, levels: {}, pieces: F.PIECES.map(p => ({ id: p.id, name: p.name, x: p.x, yd: p.yd, d: p.d, w: p.w, h: p.h, dp: p.dp, gy: p.gy, y: p.y })), paths: {} };
const games = {};
for (const L of F.LEVELS) {
  const pieces = F.PIECES.map(p => F.sized(p, L.s)), n = pieces.length, CAN = n - 1;
  const sols = pieces.map(solve), samples = sols.map((sol, a) => { const S = []; for (let i = 0; i < N; i++) S.push(entered(sim(miss(sol.ball, L.k)).pts, pieces)); return S; });
  if (L.id === 'amateur') pieces.forEach((p, a) => { const P = sim(sols[a].ball).pts, pts = []; for (let j = 0; j < P.length; j += 6) { pts.push([+(-P[j].p[2]).toFixed(1), +P[j].p[1].toFixed(1)]); if (-P[j].p[2] > p.d) break; } out.paths[p.id] = pts; });
  // for a standing set (bits over the six) and an aim: who falls
  const fall = (mask, a) => { const c = new Array(n + 1).fill(0); for (const S of samples[a]) { let got = n; for (const i of S) { if (i === CAN ? mask === 0 : (mask >> i & 1)) { got = i; break; } } c[got]++; } return c.map(v => v / N); };
  const FULL = (1 << CAN) - 1, table = new Map();
  const best = mask => { if (table.has(mask)) return table.get(mask); let b = null; for (let a = 0; a < n; a++) { if (a === CAN ? mask !== 0 : !(mask >> a & 1)) continue; const c = fall(mask, a), hit = 1 - c[n]; if (!b || hit > b.hit) b = { a, c, hit }; } table.set(mask, b); return b; };
  // duels
  const runs = 20000, len = [], hitAt = [];
  for (let r = 0; r < runs; r++) { let mask = FULL, k = 0, done = false, hits = 0; while (!done) { const b = best(mask); k++; const u = rnd(); let acc = 0, got = n; for (let i = 0; i < n; i++) { acc += b.c[i]; if (u < acc) { got = i; break; } } if (got === CAN) done = true; else if (got < n) { mask &= ~(1 << got); hits++; } if (k > 400) done = true; } len.push(k); }
  len.sort((a, b) => a - b); games[L.id] = len;
  const own = pieces.map((p, a) => samples[a].filter(S => S[0] === a).length / N), anyWhole = pieces.map((p, a) => samples[a].filter(S => S.some(i => i !== CAN)).length / N);
  const lastOne = pieces.slice(0, CAN).map((p, a) => best(1 << a).hit);
  out.levels[L.id] = { ...L, clubs: sols.map(s => CLUBS[s.club].id), ks: sols.map(s => +s.k.toFixed(2)), own, anyWhole, first: best(FULL).hit, firstAim: best(FULL).a, lastOne, lastMean: lastOne.reduce((a, b) => a + b) / CAN, cannon: best(0).hit,
    swings: len.reduce((a, b) => a + b) / runs, p10: len[runs * 0.1 | 0], p50: len[runs * 0.5 | 0], p90: len[runs * 0.9 | 0] };
  const o = out.levels[L.id];
  console.error(`${L.label} (x${L.s}, scatter x${L.k}): first swing ${(o.first * 100).toFixed(0)}% (aim ${pieces[o.firstAim].id}), last standing piece ${(o.lastMean * 100).toFixed(0)}%, cannon ${(o.cannon * 100).toFixed(0)}%, duel ${o.swings.toFixed(1)} swings (${o.p10}-${o.p90})`);
  console.error('   own:', own.map((v, i) => pieces[i].id + ' ' + (v * 100).toFixed(0) + '% ' + o.clubs[i] + '@' + o.ks[i]).join(', '));
}
const win = (A, B) => { let w = 0, t = 0; const R = 40000; for (let i = 0; i < R; i++) { const x = A[rnd() * A.length | 0], y = B[rnd() * B.length | 0]; if (x < y) w++; else if (x === y) t++; } return [w / R, t / R]; };
out.matchups = {}; for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro'], ['amateur', 'amateur'], ['beginner', 'amateur']]) { out.matchups[a + ' v ' + b] = win(games[a], games[b]); console.error(a, 'v', b, out.matchups[a + ' v ' + b].map(v => (v * 100).toFixed(0) + '%').join(' / ')); }
// the computer on a steady clock: a flat chance a swing of knocking the next thing down (7 things)
out.computer = {}; for (const [id, p] of [['rookie', 0.5], ['regular', 0.62], ['sharp', 0.74]]) { const len = []; for (let r = 0; r < 20000; r++) { let h = 0, k = 0; while (h < 7) { k++; if (rnd() < p) h++; } len.push(k); } out.computer[id] = { p, swings: len.reduce((a, b) => a + b) / len.length, vAmateur: win(games.amateur, len) }; console.error('computer', id, out.computer[id].swings.toFixed(1), out.computer[id].vAmateur.map(v => (v * 100).toFixed(0) + '%').join(' / ')); }
fs.writeFileSync(HERE + 'odds.json', JSON.stringify(out));
