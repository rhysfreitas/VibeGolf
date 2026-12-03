// node tools/putting-course/check.mjs [routing...] [--snap] : every hole of every routing through the physics.
// For each hole: its length (ft), fall (cup minus start, m), the slope round the cup (worst within 1 m, must be 3% or
// less) and at the start (a ball must rest there; under 5% wanted), the putt that holes it (rollPutt through
// solvePutt at the design stimp and at 8 and 10: speed under VMAX), its break (the furthest the holing path strays
// from the straight line, ft), the most it climbs over and the lowest it dips below the line between start and
// cup, and forty amateur putts (puttMiss): how many hole, the typical leave, the worst, three-putt odds. Then every
// pair of holes in a routing is compared (length, fall, break, side) and near-copies flagged.
// --snap prints, for each cup, the flattest spot within 3 m. Writes out/check.json for the plan book.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { field, game } from './field.mjs';
import { CUPS, ROUTINGS, VMAX, STIMP, LAYOUT } from './holes.mjs';
import { rollPutt, solvePutt, puttMiss, gimme } from '../../src/putting/putt.js';
import { restSlope } from '../../src/putting/green-speed.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FT = 0.3048;
const F = process.env.FIELD === 'design' ? field(LAYOUT) : game();   // the game's baked ground; FIELD=design reads landforms.mjs directly
const { groundAt, surfaceAt, slopeAt } = F;
const args = process.argv.slice(2), snap = args.includes('--snap'), want = args.filter(a => !a.startsWith('--'));
const worstNear = (x, z, r = 1) => { let m = 0; for (let a = 0; a < 16; a++) for (const k of [0.35, 0.7, 1]) m = Math.max(m, slopeAt(x + Math.cos(a * Math.PI / 8) * r * k, z + Math.sin(a * Math.PI / 8) * r * k)); return Math.max(m, slopeAt(x, z)); };

if (snap) {
  for (const [n, c] of Object.entries(CUPS)) {
    let best = [worstNear(...c.at), ...c.at];
    for (let dx = -3; dx <= 3; dx += 0.5) for (let dz = -3; dz <= 3; dz += 0.5) { if (Math.hypot(dx, dz) > 3) continue; const x = c.at[0] + dx, z = c.at[1] + dz; if (F.edgeAt(x, z) < 3) continue; const s = worstNear(x, z); if (s < best[0] - 0.002) best = [s, x, z]; }
    console.log(`cup ${n} ${c.name}: ${(worstNear(...c.at) * 100).toFixed(1)}% at [${c.at}] → ${(best[0] * 100).toFixed(1)}% at [${best[1]}, ${best[2]}]`);
  }
  process.exit(0);
}

// a fair leave for a decent amateur: 3 ft plus 12% of the putt (about 6 ft from 25 ft, 13 ft from 85 ft)
export const fairLeave = ft => 3 + 0.12 * ft;
let seed = 11; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
function hole(h) {
  seed = 1 + Math.abs(Math.round(h.start[0] * 37 + h.start[1] * 101 + h.cup * 7919)) % 2147483000;   // the same misses for the same hole every run
  const cup = CUPS[h.cup].at, from = h.start, d = Math.hypot(cup[0] - from[0], cup[1] - from[1]);
  const y0 = groundAt(...from), y1 = groundAt(...cup);
  const out = { cup: h.cup, name: CUPS[h.cup].name, start: from, at: cup, lengthFt: d / FT, fall: y1 - y0, cupSlope: worstNear(...cup) * 100, startSlope: worstNear(...from, 0.5) * 100,
    edgeCup: F.edgeAt(...cup), edgeStart: F.edgeAt(...from) };
  // over and under the straight line
  let over = -9, under = 9;
  for (let i = 1; i < 60; i++) { const t = i / 60, x = from[0] + (cup[0] - from[0]) * t, z = from[1] + (cup[1] - from[1]) * t, ln = y0 + (y1 - y0) * t, g = groundAt(x, z); over = Math.max(over, g - ln); under = Math.min(under, g - ln); }
  out.over = over; out.under = under;
  for (const s of [STIMP.design, STIMP.lo, STIMP.hi]) {
    const sol = solvePutt({ from, cup, groundAt, surfaceAt, stimp: s });
    const r = rollPutt({ from, heading: sol.heading, speed: sol.speed, groundAt, surfaceAt, cup, stimp: s });
    out[`s${s}`] = { ok: sol.ok, holed: r.outcome === 'holed', speed: sol.speed, aimDeg: (sol.heading - Math.atan2(cup[0] - from[0], -(cup[1] - from[1]))) * 180 / Math.PI };
    if (s === STIMP.design) {
      // the break: how far the holing path strays sideways from the straight line (+ right of it)
      const ux = (cup[0] - from[0]) / d, uz = (cup[1] - from[1]) / d; let br = 0;
      for (const q of r.pts) { const sd = (q.p[0] - from[0]) * -uz + (q.p[2] - from[1]) * ux; if (Math.abs(sd) > Math.abs(br)) br = sd; }
      out.breakFt = br / FT; out.path = r.pts.filter((_, i) => i % 6 === 0).map(q => [+q.p[0].toFixed(2), +q.p[2].toFixed(2)]);
      // twenty amateur putts and the second putt from where each stops
      const leaves = []; let made = 0, three = 0, offGreen = 0, maxSlope = 0;
      for (let k = 0; k < 40; k++) {
        const m = puttMiss(rand), rr = rollPutt({ from, heading: sol.heading + m.turn, speed: Math.min(sol.speed * m.pace, VMAX), groundAt, surfaceAt, cup, stimp: s });
        if (rr.outcome === 'holed') { made++; leaves.push(0); continue; }
        const e = [rr.end[0], rr.end[2]], lv = Math.hypot(e[0] - cup[0], e[1] - cup[1]) / FT; leaves.push(lv);
        if (surfaceAt(...e) !== 'green') offGreen++;
        maxSlope = Math.max(maxSlope, slopeAt(...e));
        if (!gimme(rr.end, cup) && lv > 10) three++;            // a second putt over 10 ft: a fair chance of a three-putt
      }
      leaves.sort((a, b) => a - b);
      out.amateur = { made, medianLeaveFt: leaves[20], worstLeaveFt: leaves[39], longSeconds: three, offGreen, restSlope: maxSlope * 100 };
    }
  }
  return out;
}

const result = {}, flags = [];
for (const [rid, R] of Object.entries(ROUTINGS)) {
  if (!R.length || (want.length && !want.includes(rid))) continue;
  console.log(`\n== ${rid} (${R.length} holes)`);
  const H = R.map(hole); result[rid] = H;
  H.forEach((o, i) => {
    const s9 = o[`s${STIMP.design}`], bad = [];
    if (o.cupSlope > 3) bad.push(`cup ${o.cupSlope.toFixed(1)}%`);
    if (o.startSlope > 5) bad.push(`start ${o.startSlope.toFixed(1)}%`);
    if (o.edgeCup < 3) bad.push('cup near edge'); if (o.edgeStart < 1.5) bad.push('start near edge');
    for (const s of [STIMP.design, STIMP.lo, STIMP.hi]) { const q = o[`s${s}`]; if (!q.holed) bad.push(`not holed at ${s}`); if (q.speed > VMAX) bad.push(`${q.speed.toFixed(1)} m/s at ${s}`); }
    if (o.lengthFt < 18 || o.lengthFt > 102) bad.push('length');
    if (o.amateur.offGreen > 4) bad.push(`${o.amateur.offGreen}/40 off the green`);
    if (o.amateur.medianLeaveFt > fairLeave(o.lengthFt)) bad.push(`median leave ${o.amateur.medianLeaveFt.toFixed(0)} ft`);
    bad.forEach(b => flags.push(`${rid} ${i + 1}: ${b}`));
    console.log(`${String(i + 1).padStart(2)} c${String(o.cup).padStart(2)} ${o.name.padEnd(20)} ${o.lengthFt.toFixed(0).padStart(3)} ft  fall ${o.fall >= 0 ? '+' : ''}${o.fall.toFixed(2)}  cup ${o.cupSlope.toFixed(1)}%  start ${o.startSlope.toFixed(1)}%  ${s9.speed.toFixed(2)} m/s aim ${s9.aimDeg.toFixed(1)}°  break ${o.breakFt.toFixed(1)} ft  over ${o.over.toFixed(2)} under ${o.under.toFixed(2)}  am: ${o.amateur.made} made, leave ${o.amateur.medianLeaveFt.toFixed(1)}/${o.amateur.worstLeaveFt.toFixed(0)} ft, >10ft ${o.amateur.longSeconds}  ${bad.length ? '!! ' + bad.join('; ') : ''}`);
  });
  // near-copies: length within 15%, fall within 0.3 m, break within 2 ft the same way
  for (let i = 0; i < H.length; i++) for (let j = i + 1; j < H.length; j++) {
    const a = H[i], b = H[j];
    if (Math.abs(a.lengthFt - b.lengthFt) / Math.max(a.lengthFt, b.lengthFt) < 0.15 && Math.abs(a.fall - b.fall) < 0.3 && Math.abs(a.breakFt - b.breakFt) < 2 && Math.abs(a.over - b.over) < 0.3 && Math.abs(a.under - b.under) < 0.3)
      flags.push(`${rid}: holes ${i + 1} and ${j + 1} alike (${a.lengthFt.toFixed(0)}/${b.lengthFt.toFixed(0)} ft, fall ${a.fall.toFixed(2)}/${b.fall.toFixed(2)}, break ${a.breakFt.toFixed(1)}/${b.breakFt.toFixed(1)})`);
  }
  const L = H.map(o => o.lengthFt);
  console.log(`total ${L.reduce((a, b) => a + b, 0).toFixed(0)} ft, ${Math.min(...L).toFixed(0)}-${Math.max(...L).toFixed(0)} ft; up ${H.filter(o => o.fall > 0.25).length}, down ${H.filter(o => o.fall < -0.25).length}, level ${H.filter(o => Math.abs(o.fall) <= 0.25).length}; break >3 ft ${H.filter(o => Math.abs(o.breakFt) > 3).length}`);
}
console.log(flags.length ? '\nFLAGS\n' + flags.join('\n') : '\nno flags');
fs.mkdirSync(path.join(HERE, 'out'), { recursive: true });
const prev = (() => { try { return JSON.parse(fs.readFileSync(path.join(HERE, 'out/check.json'))); } catch (e) { return {}; } })();
fs.writeFileSync(path.join(HERE, 'out/check.json'), JSON.stringify({ ...prev, ...result, flags }));
