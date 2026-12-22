// node tools/eldergrove/king/fly.mjs : every hole's usual, bold and second shots flown in the game's terrain, trees and wood included
import { simulate } from '../../../src/physics.js';
import { createTerrain } from '../../../src/course/terrain.js';
import { createTreeField } from '../../../src/course/trees.js';
import { COURSE, HOLES } from '../../../src/course/fallenking.js';
const only = process.argv.slice(2).map(Number), YD = .9144;
export const SHOTS = { 'driver tour': [167, 10.9, 2686], 'driver 230': [143, 12.6, 2900], 'driver 200': [128, 13.5, 3200], '3w tour': [158, 9.2, 3655], '3w am': [136, 11.5, 3900], '5i tour': [132, 12.1, 5361], '7i tour': [120, 16.3, 7097], 'PW tour': [102, 24.2, 9304], '5i am': [115, 14.5, 5200], '7i am': [104, 18.5, 6300] };
const phys = s => (s === 'tee' || s === 'fringe' || s === 'fairway' ? 'fairway' : s === 'void' ? 'rough' : s);
export function world(h) { const T = createTerrain(h), t = createTreeField(h.plants.map(p => ({ ...p, y: (T.groundAt(p.x, p.z) ?? -99) + (p.dy || 0) }))); return { h, T, t }; }
export function fly({ T, t }, a, b, name, hla = 0) {
  const [Speed, VLA, TotalSpin] = SHOTS[name], yaw = Math.atan2(b[0] - a[0], -(b[1] - a[1])), c = Math.cos(yaw), s = Math.sin(yaw), X = (x, z) => a[0] + x * c - z * s, Z = (x, z) => a[1] + x * s + z * c, y0 = T.groundAt(...a), back = n => n && Object.assign([n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c], { soak: n.soak });
  const r = simulate({ Speed, VLA, TotalSpin, HLA: hla, SpinAxis: 0 }, { altFt: COURSE.altFt, rng: () => .4, wallSoak: COURSE.wallSoak, voidY: T.voidY - y0, groundAt: (x, z) => { const g = T.groundAt(X(x, z), Z(x, z)); return g === null ? null : g - y0; }, surfaceAt: (x, z) => phys(T.surfaceAt(X(x, z), Z(x, z))), solidAt: (x, y, z) => back(T.solidAt(X(x, z), y0 + y, Z(x, z))), treeAt: (x, y, z) => { const q = t.at(X(x, z), y0 + y, Z(x, z)); return q && q.n ? { ...q, n: back(q.n) } : q; } });
  const P = r.pts.map(p => ({ x: X(p.p[0], p.p[2]), y: y0 + p.p[1], z: Z(p.p[0], p.p[2]), hit: p.hit })), e = P.at(-1), l = P[r.landIdx ?? P.length - 1] || e;
  return { r, P, end: [e.x, e.z], land: [l.x, l.z], hits: [r.treeHits || 0, r.rockHits || 0], surf: r.outcome === 'void' ? 'void' : T.surfaceAt(e.x, e.z), landOn: T.surfaceAt(l.x, l.z) };
}
const D = (a, b) => Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / YD);
if (process.argv[1].endsWith('fly.mjs')) for (const h of HOLES) { if (only.length && !only.includes(h.n)) continue;
  const W = world(h), say = (t, a, b, n) => { const s = fly(W, a, b, n); console.log('  ', t.padEnd(26), n.padEnd(12), `lands ${s.landOn} ${D(a, s.land)}, stops ${s.surf} ${D(a, s.end)}, ${D(s.end, h.pin)} left${s.hits[0] || s.hits[1] ? '  HITS tree ' + s.hits[0] + ' wood ' + s.hits[1] : ''}`); return s; };
  console.log(h.n, h.name); const TG = h.targets.filter(t => !t.pin).map(t => [t.name, [t.x, t.z]]);
  for (const [id, n] of [['king', 'driver tour'], ['root', 'driver 230'], ['bough', 'driver 200']]) { const a = h.tees[id]; if (h.par === 3) { for (const c of ['5i tour', '7i tour', 'PW tour', '5i am', '7i am']) say(id, a, h.pin, c); continue; } for (const [t, b] of TG) if (D(a, b) < 330) say(`${id}: ${t}`, a, b, n); if (h.targets.at(-1).bold) say(`${id}: at the pin`, a, h.pin, n); }
  if (h.par > 3) for (const [t, b] of TG) for (const c of ['3w tour', '5i tour', '7i tour', 'PW tour', '3w am', '5i am', '7i am']) { const want = D(b, h.pin), car = { '3w tour': 250, '5i tour': 200, '7i tour': 175, 'PW tour': 140, '3w am': 200, '5i am': 160, '7i am': 135 }[c]; if (Math.abs(want - car) < 26) say(`from ${t} (${want})`, b, h.pin, c); }
}
