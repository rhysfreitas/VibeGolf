// node tools/redmesa/canyon/shots.mjs hole tee [x z] : fly the game's own shots from a tee at a spot (hole frame; default the
// first point of the line, then the bold target): carry, the least air under the ball, the height it passes the middle at, where it stops.
// For the hero shots (docs/COURSE-DESIGN.md P9): try it on the land before drawing the hole up.
import { simulate } from '../../../src/physics.js';
import { createTerrain } from '../../../src/course/terrain.js';
import { COURSE, HOLES } from '../../../src/course/canyon.js';
const [n = 1, tee = 'canyon', x, z] = process.argv.slice(2), h = HOLES[n - 1], T = createTerrain(h), a = tee === 'tips' ? h.tips.tee : h.tees[tee];
const SHOTS = { 'driver 167': [167, 10.9, 2686], 'driver 150': [150, 12, 3000], 'driver 132': [132, 13, 3300], '3-wood': [158, 9.2, 3655], '5-iron': [132, 12.1, 5361], '7-iron': [120, 16.3, 7097], wedge: [102, 24.2, 9304] };
const G = (p, q) => T.groundAt(p, q) ?? -1e3, y0 = G(...a);
const fly = (b, name) => {
  const [Speed, VLA, TotalSpin] = SHOTS[name], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, W = (p, q) => [a[0] - ux * q - uz * p, a[1] - uz * q + ux * p];
  const r = simulate({ HLA: 0, SpinAxis: 0, Speed, VLA, TotalSpin }, { groundAt: (p, q) => G(...W(p, q)) - y0, surfaceAt: (p, q) => T.surfaceAt(...W(p, q)), altFt: COURSE.altFt });
  const P = r.pts.map(q => ({ d: Math.hypot(q.p[0], q.p[2]), up: q.p[1] + y0, air: q.p[1] + y0 - G(...W(q.p[0], q.p[2])) })), c = P.findIndex((p, i) => i > 8 && p.air < .12), f = P.slice(0, c < 0 ? P.length : c), e = r.pts.at(-1).p, w = W(e[0], e[2]), mid = f.filter(p => p.d > 20 && p.d < f.at(-1).d - 15), yd = m => Math.round(m / .9144);
  return `${name.padEnd(11)} carries ${yd(f.at(-1).d)}, stops ${yd(P.at(-1).d)} yd out at ${w.map(Math.round)} on ${T.surfaceAt(...w)}; top ${Math.round(Math.max(...f.map(p => p.up - y0)))} m, least air ${mid.length ? Math.round(Math.min(...mid.map(p => p.air))) : '-'} m`;
};
const at = x !== undefined ? [['the spot', [+x, +z]]] : [['the line', h.line[1] || h.pin], ...h.targets.filter(t => t.bold && !t.pin).map(t => [t.name, [t.x, t.z]])];
console.log(`${h.n} ${h.name}, ${tee} tee`); for (const [k, b] of at) { console.log(`at ${k} (${Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .9144)} yd)`); for (const s in SHOTS) console.log('  ' + fly(b, s)); }
