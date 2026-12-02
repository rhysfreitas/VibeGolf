// node tools/putting-course/routes.mjs quick|long : proposes start markers for the quick nine and the long-putt 18.
// For each cup in the routing's order it looks at spots a set distance away (quick 7-15 m, long 20-31 m) on ground a
// ball rests on (4.5% or less within 0.5 m, 2 m or more inside the edge), coming from a different side than the full
// 18's start (60° or more apart) and with no other cup within 2.5 m of the line; it rolls each through the physics
// (solvePutt at stimp 9, twenty amateur putts) and keeps the most interesting one that holes at 8, 9 and 10 with a fair
// second putt: score = fall, climb over and dip under the line, and break, less the median leave. Prints the routing
// to paste into holes.mjs.
import { field } from './field.mjs';
import { CUPS, ROUTINGS, VMAX, LAYOUT } from './holes.mjs';
import { rollPutt, solvePutt, puttMiss } from '../../src/putting/putt.js';

const FT = 0.3048, F = field(LAYOUT), { groundAt, surfaceAt, slopeAt } = F;
const which = process.argv[2] || 'long';
const ONLY = process.argv.slice(3).map(Number);
const ORDER = { quick: [2, 3, 15, 14, 13, 17, 16, 18, 1], long: Object.keys(CUPS).map(Number) }[which].filter(n => !ONLY.length || ONLY.includes(n));
const [R0, R1] = which === 'quick' ? [7, 15] : [20, 31];
const worst = (x, z, r = 0.5) => { let m = slopeAt(x, z); for (let a = 0; a < 16; a++) for (const k of [0.5, 1]) m = Math.max(m, slopeAt(x + Math.cos(a * Math.PI / 8) * r * k, z + Math.sin(a * Math.PI / 8) * r * k)); return m; };
const segDist = (p, a, b) => { const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / (vx * vx + vz * vz))); return Math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vz * t); };
let seed = 5; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const used = [], chosen = [];
const SAMPLES = 40;
for (const n of ORDER) {
  const cup = CUPS[n].at, full = ROUTINGS.full.find(h => h.cup === n).start, fullAng = Math.atan2(full[1] - cup[1], full[0] - cup[0]);
  let best = null;
  for (let a = 0; a < 36; a++) {
    const ang = a * Math.PI / 18; let dA = Math.abs(((ang - fullAng + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); if (dA < Math.PI / 3) continue;
    for (const r of which === 'quick' ? [8, 11, 14] : [21, 25, 29]) {
      const s = [Math.round((cup[0] + Math.cos(ang) * r) * 2) / 2, Math.round((cup[1] + Math.sin(ang) * r) * 2) / 2];
      if (F.edgeAt(...s) < 2 || worst(...s) > 0.045) continue;
      if (Object.entries(CUPS).some(([m, c]) => +m !== n && segDist(c.at, s, cup) < 2.5)) continue;
      if (used.some(u => Math.hypot(u[0] - s[0], u[1] - s[1]) < 4)) continue;
      if (Math.hypot(s[0] - CUPS[13].at[0], s[1] - CUPS[13].at[1]) < 13) continue;   // no start in the punchbowl itself
      const y0 = groundAt(...s), y1 = groundAt(...cup); let over = 0, under = 0;
      for (let i = 1; i < 40; i++) { const t = i / 40, g = groundAt(s[0] + (cup[0] - s[0]) * t, s[1] + (cup[1] - s[1]) * t) - (y0 + (y1 - y0) * t); over = Math.max(over, g); under = Math.min(under, g); }
      const pre = Math.abs(y1 - y0) + over - under;
      if (best && pre + 1.2 < best.pre) continue;                     // cheap cut before the physics
      let ok = true, sol;
      for (const st of [8, 9, 10]) { const q = solvePutt({ from: s, cup, groundAt, surfaceAt, stimp: st }); const rr = rollPutt({ from: s, heading: q.heading, speed: q.speed, groundAt, surfaceAt, cup, stimp: st }); if (rr.outcome !== 'holed' || q.speed > VMAX) ok = false; if (st === 9) sol = q; }
      if (!ok) continue;
      const D0 = Math.hypot(cup[0] - s[0], cup[1] - s[1]); seed = 1 + Math.abs(Math.round(s[0] * 37 + s[1] * 101 + n * 7919)) % 2147483000;
      const leaves = []; let off = 0;
      for (let k = 0; k < SAMPLES; k++) { const m = puttMiss(rand), rr = rollPutt({ from: s, heading: sol.heading + m.turn, speed: Math.min(sol.speed * m.pace, VMAX), groundAt, surfaceAt, cup, stimp: 9 }); const lv = rr.outcome === 'holed' ? 0 : Math.hypot(rr.end[0] - cup[0], rr.end[2] - cup[1]) / FT; leaves.push(lv); if (rr.outcome !== 'holed' && surfaceAt(rr.end[0], rr.end[2]) !== 'green') off++; }
      leaves.sort((x, y) => x - y);
      const med = leaves[SAMPLES / 2];
      if (med > 3 + 0.12 * D0 / FT || off > SAMPLES / 10) continue;
      // its break (the holing path's furthest stray from the line) and no near-copy of a hole already chosen
      const hr = rollPutt({ from: s, heading: sol.heading, speed: sol.speed, groundAt, surfaceAt, cup, stimp: 9 }), D = Math.hypot(cup[0] - s[0], cup[1] - s[1]), ux = (cup[0] - s[0]) / D, uz = (cup[1] - s[1]) / D;
      let br = 0; for (const q of hr.pts) { const sd = (q.p[0] - s[0]) * -uz + (q.p[2] - s[1]) * ux; if (Math.abs(sd) > Math.abs(br)) br = sd; }
      const me = { len: D / FT, fall: y1 - y0, br: br / FT, over, under };
      if (chosen.some(c => Math.abs(c.len - me.len) / Math.max(c.len, me.len) < 0.15 && Math.abs(c.fall - me.fall) < 0.3 && Math.abs(c.br - me.br) < 2 && Math.abs(c.over - me.over) < 0.3 && Math.abs(c.under - me.under) < 0.3)) continue;
      const aim = Math.abs(sol.heading - Math.atan2(cup[0] - s[0], -(cup[1] - s[1])));
      const score = pre + Math.min(aim, 0.4) * 3 - med * 0.05;
      if (process.env.ALL) console.log('   cand', s.join(', '), (D / FT).toFixed(0), 'ft fall', (y1 - y0).toFixed(2), 'br', me.br.toFixed(1), 'leave', med.toFixed(1), 'score', score.toFixed(2));
      if (!best || score > best.score) best = { s, score, pre, len: D / FT, fall: y1 - y0, leave: med, me };
    }
  }
  if (best) { used.push(best.s); chosen.push(best.me); }
  console.log(`    { cup: ${n}, start: [${best ? best.s.join(', ') : '?'}], story: '' },   // ${CUPS[n].name}: ${best ? `${best.len.toFixed(0)} ft, fall ${best.fall.toFixed(2)}, leave ${best.leave.toFixed(1)} ft` : 'none found'}`);
}
