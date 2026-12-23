// node tools/moonfall/keel.mjs : the 6th in the game's physics. How many of 60 get under the Keel from the floor (full irons, punches)
// and over it from the banks, at three speeds, and where they finish. Run it after moving the Keel or its pool.
import { simulate } from '../../src/physics.js';
import { createTerrain } from '../../src/course/terrain.js';
import { CLUBS } from '../../src/world/clubs.js';
import { HOLES, COURSE } from '../../src/course/moonfall.js';
const h = HOLES[5], t = createTerrain(h), by = Object.fromEntries(CLUBS.map(c => [c.id, c])), phys = s => (s === 'tee' || s === 'fringe' ? 'fairway' : s === 'void' ? 'rough' : s);
let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, gs = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(6.2832 * rnd());
function fly(from, to, b) { const y0 = t.groundAt(...from), a = Math.atan2(to[0] - from[0], from[1] - to[1]), c = Math.cos(a), s = Math.sin(a), w = (x, z) => [from[0] + x * c - z * s, from[1] + x * s + z * c]; let hit = 0; const r = simulate(b, { altFt: COURSE.altFt, rng: rnd, wallSoak: COURSE.wallSoak, voidY: -90, groundAt: (x, z) => t.groundAt(...w(x, z)) - y0, surfaceAt: (x, z) => phys(t.surfaceAt(...w(x, z))), solidAt: (x, y, z) => { const p = w(x, z), q = t.solidAt(p[0], y0 + y, p[1]); if (!q) return q; hit = 1; const n = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; n.soak = q.soak; return n; } }), e = r.pts.at(-1).p, end = w(e[0], e[2]); return { hit, on: t.surfaceAt(...end), left: Math.hypot(end[0] - h.pin[0], end[1] - h.pin[1]) / 0.9144 }; }
const kinds = { full: [1, 1, 1], punch: [0.62, 0.8, 0.93] };
for (const [who, pl] of [['long', 1], ['solid', 0.9], ['short', 0.8]]) for (const [spot, x, z] of [['floor', 1, -185], ['floor', 1, -205], ['floor', 1, -218], ['right bank', 113, -215], ['left bank', -111, -215]]) for (const k of spot === 'floor' ? ['full', 'punch'] : ['full']) {
  let B; for (const id of k === 'full' ? ['3H', '4i', '5i', '6i', '7i', '8i'] : ['3W', '3H', '3i', '4i', '5i', '6i']) for (const q of k === 'full' ? [1, 0.95] : [1, 0.94, 0.88]) { const c = by[id], o = { hit: 0, green: 0, near: 0, water: 0 }; for (let i = 0; i < 60; i++) { const r = fly([x, z], h.pin, { Speed: c.Speed * pl * q * kinds[k][2] * (1 + gs() * 0.02), VLA: c.VLA * kinds[k][0] * (pl < 0.9 ? 1.12 : 1) + gs() * 0.8, HLA: gs() * 2, SpinAxis: gs() * 3.5, TotalSpin: c.TotalSpin * kinds[k][1] * (0.5 + 0.5 * pl) }); o.hit += r.hit; o.green += r.on === 'green'; o.near += r.left < 25; o.water += r.on === 'water'; } if (!B || o.near - o.hit > B.o.near - B.o.hit) B = { id, q, o }; }
  console.log(who.padEnd(6), spot.padEnd(11), Math.round(-z), k.padEnd(6), B.id, B.q, JSON.stringify(B.o));
}
