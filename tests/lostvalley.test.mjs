// The Lost Valley, land first: the sampled land, the edges, the shots its features ask for (the blades, the step, the
// crossing, the stair, the gorge), the tips tees, and its picture files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { CLUBS } from '../src/world/clubs.js';
import { createTerrain } from '../src/course/terrain.js';
import { HOLES, COURSE } from '../src/course/lostvalley.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), C = Object.fromEntries(CLUBS.map(c => [c.id, c]));
const T = HOLES.map(createTerrain), phys = s => (s === 'tee' || s === 'fringe' ? 'fairway' : s === 'void' ? 'rough' : s), up = (k, p) => T[k].groundAt(...p) + HOLES[k].frame.base;
function shoot(t, a, b, club) {
  const c = C[club], y0 = t.groundAt(...a), yaw = Math.atan2(b[0] - a[0], -(b[1] - a[1])), co = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => a[0] + x * co - z * s, wz = (x, z) => a[1] + x * s + z * co;
  const r = simulate({ HLA: 0, SpinAxis: 0, Speed: c.Speed, VLA: c.VLA, TotalSpin: c.TotalSpin }, { altFt: COURSE.altFt, rng: () => .99, groundAt: (x, z) => t.groundAt(wx(x, z), wz(x, z)) - y0, surfaceAt: (x, z) => phys(t.surfaceAt(wx(x, z), wz(x, z))),
    solidAt: (x, y, z) => { const n = t.solidAt(wx(x, z), y0 + y, wz(x, z)); return n && [n[0] * co + n[2] * s, n[1], -n[0] * s + n[2] * co]; } });
  const P = r.pts.map(p => ({ x: wx(p.p[0], p.p[2]), z: wz(p.p[0], p.p[2]), y: y0 + p.p[1], hit: p.hit })), e = P.at(-1); return { P, end: [e.x, e.z], surf: t.surfaceAt(e.x, e.z), hit: P.some(p => p.hit) };
}
const target = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, `${n} ${name}`); return [q.x, q.z]; };
const over = (t, s, surf) => s.P.some(p => t.surfaceAt(p.x, p.z) === surf);

test('nine holes, par 37 (4 3 4 4 5 4 5 3 5), four tee sets each shorter than the last', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 3, 4, 4, 5, 4, 5, 3, 5]); assert.equal(COURSE.theme, 'valley'); assert.equal(COURSE.id, 'lostvalley');
  for (const h of HOLES) for (let i = 1; i < SETS.length; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`);
});
test('a tips tee is designed on every hole, a proper pad behind the back tee, and switched off', () => {
  assert.equal(COURSE.tipsSet.id, 'brachio'); assert.ok(!SETS.includes('brachio'));
  HOLES.forEach((h, k) => { const p = h.tips.tee; assert.ok(!('brachio' in h.tees) && !('brachio' in h.yards), h.name); assert.ok(h.tips.yards - h.yards.titan >= 18 && h.tips.yards - h.yards.titan <= 36, `${h.name}: ${h.tips.yards} against ${h.yards.titan}`);
    assert.equal(T[k].surfaceAt(...p), 'tee', h.name); const s = T[k].slopeAt(p[0], p[1], 2); assert.ok(Math.hypot(s.x, s.z) < 0.03, `${h.name}: level`); });
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway', () => {
  HOLES.forEach((h, k) => { const t = T[k];
    for (const [id, p] of [...Object.entries(h.tees), ['tips', h.tips.tee]]) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 45; y += 2) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: rock ${y} m over the tee`); }
    assert.equal(h.green.pins.length, 4, h.name);
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`);
  });
});
test('the Blades: open lanes from the right side, a wall from the easy side', () => {
  const h = HOLES[0], a = shoot(T[0], target(1, 'The open side'), h.pin, '6i'); assert.ok(!a.hit, 'nothing touched'); assert.ok(dist(a.end, h.pin) < 15);
for (const c of ['5i', '6i', '7i', '8i', 'PW']) assert.ok(dist(shoot(T[0], target(1, 'The easy side'), h.pin, c).end, h.pin) > 50, `${c} drops at the foot of the blades`);
});
test('the Fallen Slab: a tour drive clears the step; it climbs 30 m', () => {
  const h = HOLES[2], s = shoot(T[2], h.tees.titan, target(3, 'Over the step'), 'DR'); assert.equal(s.surf, 'fairway'); assert.ok(dist(s.end, h.pin) < 140 * YD); assert.ok(up(2, h.pin) - up(2, h.tees.titan) > 30);
});
test('the Cross: straight over the crossing with a driver, or round either side; the cracks are a stroke', () => {
  const h = HOLES[3], t = T[3], s = shoot(t, h.tees.titan, h.pin, 'DR'); assert.ok(!s.hit); assert.ok(over(t, s, 'void'), 'over the crossing'); assert.ok(dist(s.end, h.pin) < 40, `${dist(s.end, h.pin).toFixed(0)} m`);
  assert.ok(up(3, target(4, 'The high corner, right')) - up(3, target(4, 'The low corner, left')) > 9, 'one corner stands over the other'); assert.ok(h.targets.find(q => q.pin).bold);
});
test('the Stair: block to block with nothing joined; a driver goes over everything', () => {
  const h = HOLES[5], t = T[5]; for (const [name, club] of [['The big block', '7i'], ['The small block', '5i']]) { const s = shoot(t, h.tees.titan, target(6, name), club); assert.equal(s.surf, 'fairway', name); assert.ok(over(t, s, 'void'), 'over open air'); }
  assert.equal(shoot(t, h.tees.titan, target(6, 'The big block'), 'DR').surf, 'void'); assert.ok(up(5, h.tees.titan) - up(5, h.pin) > 50);
});
test('the Teeth: the gorge comes across three times, and there is a dry way over the last two', () => {
  const h = HOLES[6], t = T[6], L = [h.tees.titan, ...h.line.slice(1)]; let n = 0, was = false; for (let i = 1; i < L.length; i++) for (let k = 0; k < 200; k++) { const f = k / 200, v = t.surfaceAt(L[i - 1][0] + (L[i][0] - L[i - 1][0]) * f, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * f) === 'void'; if (v && !was) n++; was = v; } assert.equal(n, 3);
  // from the first tooth to the green on foot, never over an edge
  const F = h.field, at = (x, z) => [Math.round((x - F.x0) / F.cell), Math.round((z - F.z0) / F.cell)], ok = (i, j) => i >= 0 && j >= 0 && i < F.nx && j < F.nz && !['void', 'water'].includes(F.codes[F.s[j * F.nx + i]]), [a, b] = at(...target(7, 'The first tooth')), [c, d] = at(...h.pin), seen = new Uint8Array(F.nx * F.nz), Q = [[a, b]]; seen[b * F.nx + a] = 1; let there = false;
  while (Q.length) { const [i, j] = Q.pop(); if (i === c && j === d) { there = true; break; } for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + u, q = j + v; if (ok(p, q) && !seen[q * F.nx + p] && Math.abs(F.h[q * F.nx + p] - F.h[j * F.nx + i]) < 2) { seen[q * F.nx + p] = 1; Q.push([p, q]); } } } assert.ok(there);
});
test('the Slot: a 7 iron flies the crack without touching it, 35 m down', () => {
  const h = HOLES[7], s = shoot(T[7], h.tees.titan, h.pin, '7i'); assert.ok(!s.hit); assert.ok(dist(s.end, h.pin) < 12); assert.ok(up(7, h.tees.titan) - up(7, h.pin) > 34);
});
test('the round uses every level, and finishes in the gorge under the falls', () => {
  const g = HOLES.map((h, k) => up(k, h.pin)); assert.ok(g[0] < 12 && g[1] < 12 && g[6] < 12); assert.ok(g[3] > 78 && g[4] > 76); assert.ok(g[7] < -20 && g[8] < -20);
});
test('tar and the river are wet, edges and cliff tops are a lost ball, and every hole says what its sand does', () => {
  const has = (k, s) => HOLES[k].field.s.includes(HOLES[k].field.codes.indexOf(s)); assert.ok(has(1, 'water') && has(8, 'water')); for (const k of [2, 3, 4, 5, 6]) assert.ok(has(k, 'void'), HOLES[k].name);
  for (const h of HOLES) assert.ok(h.idea.length === 2 && h.idea[1].length > 40, h.name); assert.equal(HOLES[1].bunkers.length, 0);
});
test('the picture files are there and whole', () => {
  const dir = new URL('../assets/valley/', import.meta.url); let sum = 0;
  for (const f of ['land.bin', ...HOLES.map(h => `hole-${h.n}.bin`)]) { const z = fs.readFileSync(new URL(f, dir)); sum += z.length; const b = zlib.gunzipSync(z), n = b.readUInt32LE(0), j = JSON.parse(b.subarray(4, 4 + n)); if (f !== 'land.bin') assert.ok(j.mesh.some(m => m.k === 'rock') && j.mask && j.light && j.props.far, f); }
  assert.ok(sum < 14e6, `${(sum / 1e6).toFixed(1)} MB`);
});
