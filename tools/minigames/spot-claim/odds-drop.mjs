// Spot Claim concept: tile odds and game lengths with the game's physics and amateurMiss.
import { simulate } from '../../../src/physics.js';
import { amateurMiss, solveShot, landOf } from '../../../src/minigames/aim.js';
import fs from 'fs';
import { CLUBS } from '../../../src/minigames/shape-it-logic.js';
const YD = 0.9144, N = 1500, DROP = +(process.env.DROP || 0);
const sim = b => simulate(b, { groundAt: (x, z) => (z > -15 ? 0 : -DROP), flightOnly: true });
let seed = 777; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function miss(ball, k) { const m = amateurMiss(ball, rnd); const o = { ...ball }; for (const f of ['HLA', 'SpinAxis', 'Speed', 'VLA', 'TotalSpin']) o[f] = ball[f] + (m[f] - ball[f]) * k; return o; }
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
// board: pitch P yd between tile centres, tile side S yd, middle row at MID yd. tile i = row*3+col, row 0 nearest
const DS = [115, 145, 175], KS = [1.5, 1, 0.65, 0.42]; let CLOUD = {}, CLUB = {};
if (fs.existsSync('clouds-' + DROP + '.json')) ({ CLOUD, CLUB } = JSON.parse(fs.readFileSync('clouds-' + DROP + '.json'))); else { for (const d of DS) { const sol = solveShot(sim, CLUBS, { x: 0, z: -d * YD }); CLUB[d] = CLUBS[sol.club].id;
  for (const k of KS) { const c = []; for (let i = 0; i < N; i++) { const p = landOf(sim(miss(sol.ball, k))); c.push([p[0] / YD, -p[2] / YD - d]); } CLOUD[d + '|' + k] = c; } }
  fs.writeFileSync('clouds-' + DROP + '.json', JSON.stringify({ CLOUD, CLUB })); }
// board: pitch P yd between spot centres, middle row at MID yd. spot i = row*3+col, row 0 nearest
function board(P, MID) { const t = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) t.push({ x: (c - 1) * P, d: MID + (r - 1) * P }); return { P, MID, t }; }
function table(B, k, S) { // T[aim][result 0..8 | 9 = miss]; S = the side of a spot in yd for this player
  const T = [], clubs = [];
  for (const a of B.t) { clubs.push(CLUB[a.d]); const row = new Array(10).fill(0), cl = CLOUD[a.d + '|' + k];
    for (const [ox, od] of cl) { const x = a.x + ox, d = a.d + od; let hit = 9;
      B.t.forEach((t, j) => { if (Math.abs(x - t.x) <= S / 2 && Math.abs(d - t.d) <= S / 2) hit = j; }); row[hit]++; }
    T.push(row.map(v => v / cl.length)); }
  return { T, clubs };
}
// a simple player: finish my line, else break theirs, else the tile on most of my open lines
function pick(own, me, n) {
  const mine = i => own[i] === me, other = i => own[i] >= 0 && own[i] !== me;
  for (const L of LINES) { const m = L.filter(mine); if (m.length === 2) return L.find(i => !mine(i)); }
  for (let p = 0; p < n; p++) if (p !== me) for (const L of LINES) { const m = L.filter(i => own[i] === p); if (m.length === 2) { const e = L.find(i => own[i] !== p); if (own[e] !== me) return e; return m[0]; } }
  let best = 4, bs = -1; for (let i = 0; i < 9; i++) { if (mine(i)) continue; let s = 0; for (const L of LINES) if (L.includes(i) && !L.some(other)) s += 1 + L.filter(mine).length; if (i === 4) s += 0.5; s += rnd() * 0.3; if (s > bs) { bs = s; best = i; } }
  return best;
}
function game(Ts, cap) { // players swing in turn (equal pace); cap = swings each
  const n = Ts.length, own = new Array(9).fill(-1); let steals = 0;
  for (let s = 0; s < cap; s++) for (let p = 0; p < n; p++) {
    const a = pick(own, p, n), row = Ts[p][a]; let u = rnd(), r = 0; while (r < 9 && (u -= row[r]) > 0) r++;
    if (r < 9 && own[r] !== p) { if (own[r] >= 0) steals++; own[r] = p; }
    for (const L of LINES) if (L.every(i => own[i] === p)) return { win: p, swings: s + 1, line: true, steals };
  }
  const c = Array.from({ length: n }, (_, p) => own.filter(o => o === p).length), mx = Math.max(...c), w = c.filter(v => v === mx).length > 1 ? -1 : c.indexOf(mx);
  return { win: w, swings: cap, line: false, steals };
}
function run(Ts, cap, G = 20000) { let line = 0, sw = 0, st = 0; const w = new Array(Ts.length + 1).fill(0), all = [];
  for (let i = 0; i < G; i++) { const g = game(Ts, cap); if (g.line) { line++; all.push(g.swings); } sw += g.swings; st += g.steals; w[g.win + 1]++; }
  all.sort((a, b) => a - b); return { line: line / G, swings: sw / G, steals: st / G, wins: w.map(v => v / G), med: all[all.length >> 1], p10: all[all.length * 0.1 | 0], p90: all[all.length * 0.9 | 0] }; }
const out = { boards: [], levels: {}, games: {}, clubs: CLUB };
const avg = a => a.reduce((x, y) => x + y) / 9;
const B = board(30, 145); out.board = { P: 30, MID: 145 };
for (const S of [12, 14, 16]) { const { T } = table(B, 1, S); const g = run([T, T], 18); out.boards.push({ S, aimed: T.map((r, i) => r[i]), any: T.map(r => 1 - r[9]), g }); }
const LV = [['beginner', 'Beginner', 20, 1.5], ['amateur', 'Amateur', 14, 1], ['pro', 'Pro', 10, 0.65], ['tour', 'Tour', 7, 0.42]]; const TT = {};
for (const [id, label, S, k] of LV) { const { T } = table(B, k, S); TT[id] = T; const own = table(B, 1, S).T;
  out.levels[id] = { label, S, k, rows: [0, 3, 6].map(i => (T[i][i] + T[i + 1][i + 1] + T[i + 2][i + 2]) / 3), aimed: avg(T.map((r, i) => r[i])), any: avg(T.map(r => 1 - r[9])), amAimed: avg(own.map((r, i) => r[i])) };
  console.log(label, S, 'yd', JSON.stringify(out.levels[id])); }
for (const cap of [12, 18]) { const g = run([TT.amateur, TT.amateur], cap); out.games['2x' + cap] = g; console.log(cap, JSON.stringify(g)); }
for (const [a, b] of [['beginner', 'tour'], ['amateur', 'pro']]) { const g = run([TT[a], TT[b]], 18), h = run([TT[b], TT[a]], 18); out.games[a + ' v ' + b] = { a: (g.wins[1] + h.wins[2]) / 2, b: (g.wins[2] + h.wins[1]) / 2 }; console.log(a, 'v', b, JSON.stringify(out.games[a + ' v ' + b])); }
{ const s14 = table(B, 1.5, 14).T, t14 = table(B, 0.42, 14).T, g = run([s14, t14], 18), h = run([t14, s14], 18); out.games.same = { a: (g.wins[1] + h.wins[2]) / 2, b: (g.wins[2] + h.wins[1]) / 2 }; console.log('same 14 yd spot, beginner v tour', JSON.stringify(out.games.same)); }
for (const n of [3, 4]) { const g = run(Array(n).fill(TT.amateur), 18); out.games[n + 'p'] = g; console.log(n, 'players', JSON.stringify(g)); }
console.log('JSON' + JSON.stringify(out));
