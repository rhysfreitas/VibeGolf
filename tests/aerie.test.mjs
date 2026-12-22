// Glenn Aerie: the sampled land with open air all round it, the shots its breaks ask for (either side of the crack, the
// drive at the green over the shards, the leap across the zigzag, between the two cliffs, under the mountain, over the
// bite), the waterfall, the cloud drop, and its picture files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { cloudDrop } from '../src/course/relief.js';
import { HOLES, COURSE } from '../src/course/aerie.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), T = HOLES.map(createTerrain);
const phys = s => (s === 'tee' || s === 'fringe' ? 'fairway' : s === 'void' ? 'rough' : s);
function shoot(t, a, b, ball) {
  const y0 = t.groundAt(...a), yaw = Math.atan2(b[0] - a[0], -(b[1] - a[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => a[0] + x * c - z * s, wz = (x, z) => a[1] + x * s + z * c;
  const r = simulate({ HLA: 0, SpinAxis: 0, ...ball }, { rng: () => 0.99, voidY: t.voidY - y0, groundAt: (x, z) => { const g = t.groundAt(wx(x, z), wz(x, z)); return g === null ? null : g - y0; }, surfaceAt: (x, z) => phys(t.surfaceAt(wx(x, z), wz(x, z))),
    treeAt: (x, y, z) => (t.curtainAt(wx(x, z), y0 + y, wz(x, z)) ? { density: 3 } : null), solidAt: (x, y, z) => { const n = t.solidAt(wx(x, z), y0 + y, wz(x, z)); return n && [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; } });
  const P = r.pts.map(p => ({ x: wx(p.p[0], p.p[2]), y: y0 + p.p[1], z: wz(p.p[0], p.p[2]), hit: p.hit })), e = P.at(-1); return { P, end: [e.x, e.z], surf: r.outcome === 'void' ? 'void' : t.surfaceAt(e.x, e.z), hit: P.some(p => p.hit), r, air: P.filter(p => t.groundAt(p.x, p.z) === null) };
}
const DR = { Speed: 167, VLA: 10.9, TotalSpin: 2686 }, W3 = { Speed: 158, VLA: 9.2, TotalSpin: 3655 }, H2 = { Speed: 151, VLA: 9.8, TotalSpin: 4050 }, I2 = { Speed: 144, VLA: 9.8, TotalSpin: 4400 }, I3 = { Speed: 142, VLA: 10.4, TotalSpin: 4630 }, I5 = { Speed: 132, VLA: 12.1, TotalSpin: 5361 }, I4 = { Speed: 137, VLA: 11, TotalSpin: 4836 };
const target = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); return [q.x, q.z]; }, near = (s, p, m, w) => assert.ok(dist(s.end, p) < m, `${w}: ${dist(s.end, p).toFixed(0)} m away on ${s.surf}`);

test('nine holes, par 36 (4 4 5 3 4 3 5 4 4), four tee sets, the tips planned and switched off', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 4, 5, 3, 4, 3, 5, 4, 4]); assert.equal(COURSE.name, 'Glenn Aerie'); assert.equal(COURSE.layout, 2); assert.equal(SETS.length, 4);
  assert.ok(COURSE.tipsSet.id && !SETS.includes(COURSE.tipsSet.id));
  HOLES.forEach((h, k) => { assert.ok(h.yards.eagle > h.yards.hawk - 2 && h.yards.swift > h.yards.wren, h.name); assert.ok(h.tips.yards > h.yards.eagle && !(COURSE.tipsSet.id in h.tees) && T[k].groundAt(...h.tips.tee) !== null, h.name); });
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway', () => HOLES.forEach((h, k) => {
  const t = T[k]; for (const [id, p] of Object.entries(h.tees)) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 45; y += 2) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: rock ${y} m over the tee`); }
  assert.equal(h.green.pins.length, 4, h.name);
  for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
  for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`);
}));
test('The Split: either side of the crack is a drive, and only the narrow half has a short second', () => {
  const h = HOLES[0], t = T[0], w = shoot(t, h.tees.eagle, target(1, 'The wide half'), H2), n = shoot(t, h.tees.eagle, target(1, 'The narrow half'), W3); assert.equal(w.surf, 'fairway'); assert.equal(n.surf, 'fairway');
  assert.ok(dist(w.end, h.pin) - dist(n.end, h.pin) > 30, 'the brave side is 30 m nearer'); const l = []; for (let k = 0; k <= 60; k++) l.push(t.groundAt(w.end[0] + (h.pin[0] - w.end[0]) * k / 60, w.end[1] + (h.pin[1] - w.end[1]) * k / 60)); assert.ok(l.filter(v => v === null).length > 15, 'the crack lies between the wide half and the green');
});
test('The Shards: a fairway wood reaches the green over open air', () => { const h = HOLES[1], s = shoot(T[1], h.tees.eagle, h.pin, W3); near(s, h.pin, 20, 'the drive'); assert.ok(s.air.length > 5); });
test('The Zigzag: from the first corner a long iron leaps the gap to the green', () => { const h = HOLES[2], s = shoot(T[2], target(3, 'First corner'), h.pin, I2); near(s, h.pin, 18, 'the leap'); let a = 0; const p = target(3, 'First corner'); for (let k = 0; k <= 100; k++) if (T[2].groundAt(p[0] + (h.pin[0] - p[0]) * k / 100, p[1] + (h.pin[1] - p[1]) * k / 100) === null) a++; assert.ok(a / 100 * dist(p, h.pin) / YD > 100, 'over 100 yd of air'); });
test('The Chockstone: straight goes between the cliffs, a pull meets one', () => {
  const h = HOLES[5], a = h.tees.hawk, s = shoot(T[5], a, h.pin, { Speed: 116, VLA: 17, TotalSpin: 7400 }); assert.ok(!s.hit, 'clean through'); near(s, h.pin, 22, 'the tee shot'); const g = T[5].groundAt(...h.pin);
  let wall = 0; for (let z = -60; z <= 60; z += 3) for (let x = -60; x <= 60; x += 3) if ((T[5].groundAt(h.pin[0] + x, h.pin[1] + z) ?? -99) > g + 35) wall++; assert.ok(wall > 40, 'cliffs stand over the green');
});
test('Under the Mountain: the drive flies under it, and the waterfall knocks a pulled one down', () => {
  const h = HOLES[7], t = T[7], s = shoot(t, h.tees.eagle, target(8, 'Under the mountain'), DR); assert.ok(!s.hit, 'nothing touched'); assert.equal(s.surf, 'fairway'); assert.ok(s.P.some(p => [...Array(40)].some((_, i) => t.solidAt(p.x, p.y + 3 + i * 3, p.z))), 'the mountain is over it');
  assert.equal(h.curtains.length, 1); const C = h.curtains[0], from = target(8, 'Into the shade'), w = shoot(t, from, [C.x, C.z], I4); assert.ok(w.P.some(p => t.curtainAt(p.x, p.y, p.z)), 'into the water'); assert.ok(dist(w.end, from) < dist([C.x, C.z], from) + 45, 'and it stays near its foot');
});
test('The Source: over the bite leaves far less than going round it', () => { const h = HOLES[8]; const s = shoot(T[8], h.tees.eagle, target(9, 'Over the bite'), I3); assert.equal(s.surf, 'fairway'); assert.ok(dist(target(9, 'Round the bite'), h.pin) - dist(s.end, h.pin) > 45); });
test('the clouds: a ball off the edge is lost to them, and drops beside where it left', () => {
  const h = HOLES[3], t = T[3], a = h.tees.eagle, s = shoot(t, a, [a[0] + 60, a[1] - 100], DR); assert.equal(s.surf, 'void'); const d = cloudDrop({ track: s.P.map(p => [p.x, p.z]), pin: h.pin, groundAt: t.groundAt, surfaceAt: t.surfaceAt }); assert.ok(d && t.groundAt(d.x, d.z) !== null && dist([d.x, d.z], a) < 45);
});
test('the nine climbs a mountain it has just been under', () => { const g = HOLES.map((h, k) => T[k].groundAt(...h.pin) + h.frame.base); assert.ok(g[8] - g[7] > 130); assert.ok(g[4] - (T[4].groundAt(...HOLES[4].tees.eagle) + HOLES[4].frame.base) > 25, 'the 5th climbs'); });
test('no hole is laid out round a circle: none keeps turning one way through 120 degrees', () => { for (const h of HOLES) { let run = 0, most = 0; const L = h.line; for (let i = 1; i < L.length - 1; i++) { const a = Math.atan2(L[i][1] - L[i - 1][1], L[i][0] - L[i - 1][0]), b = Math.atan2(L[i + 1][1] - L[i][1], L[i + 1][0] - L[i][0]), t = Math.atan2(Math.sin(b - a), Math.cos(b - a)) * 57.3; run = Math.sign(t) === Math.sign(run) ? run + t : t; most = Math.max(most, Math.abs(run)); } assert.ok(most < 120, `${h.name}: ${most.toFixed(0)}`); } });
test('every hole has its sand idea written down; the splinter has none', () => { for (const h of HOLES) assert.ok(h.idea.length === 2 && h.idea[1].length > 40, h.name); assert.deepEqual(HOLES.filter(h => !h.bunkers.length).map(h => h.n), [4]); });
test('the picture files are there and whole', () => {
  const dir = new URL('../assets/aerie/', import.meta.url); let sum = 0;
  for (const f of ['land.bin', ...HOLES.map(h => `hole-${h.n}.bin`)]) { const z = fs.readFileSync(new URL(f, dir)); sum += z.length; const b = zlib.gunzipSync(z), n = b.readUInt32LE(0), j = JSON.parse(b.subarray(4, 4 + n)); if (f !== 'land.bin') assert.ok(j.mesh.some(m => m.k === 'rock') && j.mesh.some(m => m.k === 'ground') && j.mask && j.props.tuft, f); }
  assert.ok(sum < 13e6, `${(sum / 1e6).toFixed(1)} MB`);
});
