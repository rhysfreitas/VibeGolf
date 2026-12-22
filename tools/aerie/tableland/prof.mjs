// node prof.mjs hole x0 z0 x1 z1 | node prof.mjs hole teeId targetIndex : heights along a line, every 5 yd
import { createTerrain } from '../../../src/course/terrain.js'; import { HOLES } from '../../../src/course/aerie.js';
const [n, ...q] = process.argv.slice(2), h = HOLES[n - 1], t = createTerrain(h); let a, b;
const spot = s => h.tees[s] || (s === 'pin' ? h.pin : [h.targets[s].x, h.targets[s].z]);
if (q.length === 2) { a = spot(q[0]); b = spot(q[1]); } else { a = [+q[0], +q[1]]; b = [+q[2], +q[3]]; }
const l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = []; for (let d = 0; d <= l; d += 4.572) { const x = a[0] + (b[0] - a[0]) * d / l, z = a[1] + (b[1] - a[1]) * d / l, y = t.groundAt(x, z); o.push(`${Math.round(d / .9144)}:${y === null ? '--' : y.toFixed(1)}${t.surfaceAt(x, z)[0]}`); } console.log(o.join(' '));
