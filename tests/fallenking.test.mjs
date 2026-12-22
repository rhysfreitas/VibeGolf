// The Fallen King: the sampled land and the solid wood, the course data, and the shots its features ask for (the leap
// off the trunk, the missing rib, the second under the trunk, the drive between the roots), flown as the game flies them.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { createTreeField } from '../src/course/trees.js';
import { HOLES, COURSE } from '../src/course/fallenking.js';

const SETS = COURSE.teeSets.map(s => s.id), T = HOLES.map(createTerrain), TR = T.map(t => createTreeField(t.trees)), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), YD = 0.9144;
const phys = s => (s === 'tee' || s === 'fringe' || s === 'fairway' ? 'fairway' : s === 'void' ? 'rough' : s);
function shoot(n, from, to, [Speed, VLA, TotalSpin]) {   // rock, wood and trees solid
  const t = T[n - 1], tr = TR[n - 1], y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), X = (x, z) => from[0] + x * c - z * s, Z = (x, z) => from[1] + x * s + z * c, back = q => q && [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c];
  const r = simulate({ HLA: 0, SpinAxis: 0, Speed, VLA, TotalSpin }, { altFt: COURSE.altFt, rng: () => 0.99, voidY: t.voidY - y0, groundAt: (x, z) => { const g = t.groundAt(X(x, z), Z(x, z)); return g === null ? null : g - y0; }, surfaceAt: (x, z) => phys(t.surfaceAt(X(x, z), Z(x, z))), solidAt: (x, y, z) => back(t.solidAt(X(x, z), y0 + y, Z(x, z))), treeAt: (x, y, z) => { const q = tr.at(X(x, z), y0 + y, Z(x, z)); return q && q.n ? { ...q, n: back(q.n) } : q; } });
  const P = r.pts.map(p => ({ x: X(p.p[0], p.p[2]), y: y0 + p.p[1], z: Z(p.p[0], p.p[2]) })), e = P.at(-1); return { r, P, end: [e.x, e.z], clean: !(r.treeHits || r.rockHits), surf: r.outcome === 'void' ? 'void' : t.surfaceAt(e.x, e.z) };
}
const DR = [167, 10.9, 2686], D230 = [143, 12.6, 2900], W3 = [158, 9.2, 3655], I5 = [132, 12.1, 5361], I7 = [120, 16.3, 7097], PW = [102, 24.2, 9304];

test('nine holes, par 36 (4 5 4 3 5 4 4 3 4), four tee sets on every hole, the tips switched off', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 5, 4, 3, 5, 4, 4, 3, 4]); assert.equal(COURSE.theme, 'king'); assert.equal(HOLES.reduce((s, h) => s + h.yards.king, 0), 3687);
  for (const h of HOLES) { for (let i = 1; i < SETS.length; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.ok(h.tips.yards > h.yards.king && !(COURSE.tipsSet.id in h.tees)); assert.ok(h.idea.length === 2 && h.card.length > 40); }
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway', () => {
  HOLES.forEach((h, k) => { const t = T[k];
    for (const [id, p] of Object.entries(h.tees)) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 45; y += 2) { assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: wood ${y} m over the tee`); assert.ok(!TR[k].at(p[0], g + y, p[1]), `${h.name} ${id}: a tree over the tee`); } }
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`);
  });
});
test('five levels: the trunk, the forest, the old shore, the lake bed and the gorge', () => {
  const g = HOLES.map((h, k) => T[k].groundAt(...h.pin) + h.frame.base), t = HOLES.map((h, k) => T[k].groundAt(...h.tees.king) + h.frame.base);
  assert.ok(t[1] > 95, 'the 2nd tees off on the trunk'); assert.ok(g[4] > 8 && g[4] < 18, 'the 5th is on the old shore'); assert.ok(g[5] < -5 && g[8] < -5, 'the 6th and 9th finish in the gorge'); assert.ok(t[7] - g[7] > 45, 'the 8th drops off the limbs');
});
test("the King's Back: off its sides is gone, a rim of bark along each edge, and a leap off the end reaches the green", () => {
  const h = HOLES[1], t = T[1], a = h.targets[0], end = [a.x, a.z]; assert.ok(h.field.h.some(Number.isNaN));
  assert.equal(t.groundAt(a.x + 60, a.z), null); assert.equal(t.groundAt(a.x - 60, a.z), null);
  for (const sd of [-1, 1]) { let top = -99, edge = t.groundAt(a.x + sd * 20, a.z); for (let x = 20; x < 40; x += 1) { const g = t.groundAt(a.x + sd * x, a.z); if (g !== null) top = Math.max(top, g); } assert.ok(top > edge - 2.2, 'the rim stands up from the falling side'); }
  const s = shoot(2, end, h.pin, W3); assert.ok(dist(s.end, h.pin) < 40, `${dist(s.end, h.pin).toFixed(0)} m from the pin`); assert.notEqual(s.surf, 'void');
});
test('the Ribs: a tour drive goes through the gap clean and leaves a wedge', () => {
  const h = HOLES[2], b = h.targets.find(q => q.bold), s = shoot(3, h.tees.king, [b.x, b.z], DR); assert.ok(s.clean); assert.equal(s.surf, 'fairway'); assert.ok(dist(s.end, h.pin) < 125 * YD);
  const u = shoot(3, h.tees.king, [h.targets[0].x, h.targets[0].z], DR); assert.ok(u.clean, 'and up the middle too');
});
test('the Breakout: the second goes under the trunk; one hit too high meets it', () => {
  const h = HOLES[5], a = [h.targets[0].x, h.targets[0].z], s = shoot(6, a, h.pin, I5); assert.ok(s.clean, 'clean underneath'); assert.ok(dist(s.end, h.pin) < 25, `${dist(s.end, h.pin).toFixed(0)} m from the pin`);
  assert.ok([18, 22, 26, 30, 34].some(v => { const hi = shoot(6, a, h.pin, [125, v, 6500]); return hi.r.rockHits > 0; }), 'a towering one hits the bark');
});
test('the Stilts: the drive between the roots reaches the green; off line it meets one', () => {
  const h = HOLES[6], s = shoot(7, h.tees.king, h.pin, DR); assert.ok(s.clean); assert.ok(dist(s.end, h.pin) < 20, `${dist(s.end, h.pin).toFixed(0)} m`);
  const p = h.pin, t = h.tees.king, w = [t[0] + (p[0] - t[0]) + 90, p[1]], m = shoot(7, t, w, DR); const w2 = shoot(7, t, [p[0] - 90, p[1]], DR); assert.ok(!m.clean || !w2.clean, 'ten or so degrees either way is wood');
});
test('the Limbs: a deck for every tee set, a drop off its edge, and a wedge to the shelf', () => {
  const h = HOLES[7], t = T[7], s = shoot(8, h.tees.king, h.pin, PW); assert.ok(s.clean); assert.ok(['green', 'fringe'].includes(s.surf), s.surf);
  for (const id of SETS) { const p = h.tees[id], g = t.groundAt(...p); assert.ok(t.groundAt(p[0], p[1] - 12) === null || g - t.groundAt(p[0], p[1] - 12) > 6, `${id}: open air in front`); }
});
test('the picture files are there and whole', () => {
  const dir = new URL('../assets/king/', import.meta.url); let sum = 0; for (const f of ['land.bin', 'plants.bin']) { const z = fs.readFileSync(new URL(f, dir)); sum += z.length; const b = zlib.gunzipSync(z), n = b.readUInt32LE(0); JSON.parse(b.subarray(4, 4 + n)); }
  for (const f of ['bark_d', 'bark_n', 'crown', 'sap', 'fern', 'sky', 'turf_d']) assert.ok(fs.existsSync(new URL(`tex/${f}.webp`, dir)), f); assert.ok(sum < 3e6 && fs.existsSync(new URL('mask.webp', dir)));
});
