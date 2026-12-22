// The Buried Kingdom (land first): the course data, tees, tips and pins, the sand, the ruins, the shots each hole is built
// round flown as the game flies them, and the land's files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { createTreeField } from '../src/course/trees.js';
import { HOLES, COURSE } from '../src/course/buriedkingdom.js';
import { climbBack } from '../src/course/dune-land.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const T = HOLES.map(h => { const t = createTerrain(h); t.tf = createTreeField(t.trees); return t; });
const phys = s => (s === 'tee' || s === 'fringe' || s === 'fairway' ? 'fairway' : s === 'void' ? 'rough' : s);
const DR = { Speed: 167, VLA: 10.9, TotalSpin: 2686 }, HY = { Speed: 146, VLA: 10.2, TotalSpin: 4437 }, I7 = { Speed: 120, VLA: 16.3, TotalSpin: 7097 }, PW = { Speed: 102, VLA: 24.2, TotalSpin: 9304 };
function shoot(n, from, to, ball, hla = 0) {
  const t = T[n - 1], y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => from[0] + x * c - z * s, wz = (x, z) => from[1] + x * s + z * c, up = y => (y === undefined ? y : y + y0);
  let k = 7; const rng = () => (k = (k * 16807) % 2147483647) / 2147483647, turn = q => { if (!q || !q.length) return q; const o = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; o.soak = q.soak; return o; };
  const r = simulate({ HLA: hla, SpinAxis: 0, ...ball }, { altFt: COURSE.altFt, rng, wallSoak: COURSE.wallSoak, voidY: t.voidY - y0,
    groundAt: (x, z, y) => { const g = t.groundAt(wx(x, z), wz(x, z), up(y)); return g === null ? null : g - y0; }, surfaceAt: (x, z, y) => phys(t.surfaceAt(wx(x, z), wz(x, z), up(y))),
    solidAt: (x, y, z) => turn(t.solidAt(wx(x, z), y0 + y, wz(x, z))), treeAt: (x, y, z) => { const q = t.tf.at(wx(x, z), y0 + y, wz(x, z)); return q && q.n ? { n: turn(q.n), soak: q.soak } : q; } });
  const P = r.pts.map(p => [wx(p.p[0], p.p[2]), y0 + p.p[1], wz(p.p[0], p.p[2])]), e = P.at(-1);
  return { r, P, end: { x: e[0], y: e[1], z: e[2] }, y: e[1], left: dist([e[0], e[2]], HOLES[n - 1].pin) / YD, on: t.surfaceAt(e[0], e[2], e[1]) };
}
const tee = (n, s = 'falcon') => HOLES[n - 1].tees[s], aim = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, name); return [q.x, q.z]; };

test('nine holes, par 36 (3 4 5 4 4 5 3 4 4), four tee sets, 3,510 yd', () => {
  assert.deepEqual(HOLES.map(h => h.par), [3, 4, 5, 4, 4, 5, 3, 4, 4]); assert.equal(HOLES.reduce((s, h) => s + h.yards.falcon, 0), 3510);
  for (const h of HOLES) { assert.deepEqual(Object.keys(h.tees), SETS); for (let i = 1; i < 4; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.equal(h.idea.length, 2); }
});
test('a tips tee on every hole, in the data and switched off', () => {
  assert.equal(COURSE.tipsSet.id, 'cobra'); assert.ok(!COURSE.teeSets.some(s => s.id === 'cobra'));
  HOLES.forEach((h, k) => { assert.ok(!('cobra' in h.tees) && !('cobra' in h.yards)); const [x, z] = h.tips.tee, t = T[k], back = dist(h.tips.tee, h.tees.falcon) / YD; assert.ok(back > 8 && back < 52, `${h.name}: ${back.toFixed(0)} yd behind`); assert.ok(h.tips.yards > h.yards.falcon + 5);
    assert.ok(!['fairway', 'green', 'sand', 'water'].includes(t.surfaceAt(x, z)), h.name); const g = t.groundAt(x, z); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) assert.ok(Math.abs(t.groundAt(x + a, z + b) - g) < 1.2, `${h.name}: not level`); });
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway', () => {
  HOLES.forEach((h, k) => { const t = T[k];
    for (const [id, p] of Object.entries(h.tees)) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 45; y += 1) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: something ${y} m over the tee`); }
    assert.equal(h.green.pins.length, 4, h.name);
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`);
  });
});
test('every tee set has a shot off the tee: none stops on something within 60 yards', () => {
  const clubs = [DR, { Speed: 150, VLA: 12, TotalSpin: 3000 }, { Speed: 132, VLA: 13, TotalSpin: 3300 }, { Speed: 115, VLA: 14.5, TotalSpin: 3300 }];
  for (const h of HOLES) SETS.forEach((s, i) => { const q = h.targets[0], to = q.pin ? h.pin : [q.x, q.z], o = shoot(h.n, h.tees[s], to, h.par === 3 ? I7 : clubs[i]); const l = o.P[o.r.landIdx] || o.P.at(-1); assert.ok(dist([l[0], l[2]], h.tees[s]) > 60 * YD, `${h.name} ${s}: ${o.r.outcome} ${dist([l[0], l[2]], h.tees[s]).toFixed(0)} m`); });
});
test('off the grass is firm sand you can play from; bunkers are soft; water is on the river holes only', () => {
  const n = {}; HOLES.forEach((h, k) => { const F = h.field, L = h.line; for (let i = 0; i < F.s.length; i += 3) { const x = F.x0 + i % F.nx, z = F.z0 + Math.floor(i / F.nx); if (F.codes[F.s[i]] === 'water' && dist([x, z], L[0]) < 400) n[k + 1] = 1; } for (const b of h.bunkers) { let s = 0; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (T[k].surfaceAt(b.x + b.rx * i / 5, b.z + b.rz * j / 5) === 'sand') s++; assert.ok(s > 8, `${h.name} bunker`); } });
  assert.ok(n[2]); for (const k of [4, 5, 6, 7, 8, 9]) assert.ok(!n[k], `water on ${k}`);
});
test('the Hall: an 8 iron or so down the middle holds the floor, and a column stops a ball hit into it', () => {
  const o = shoot(1, tee(1), HOLES[0].pin, { Speed: 111, VLA: 18.5, TotalSpin: 7998 }); assert.ok(o.left < 22, `${o.left.toFixed(0)} yd`);
  assert.ok([-14, -11, -8, 8, 11, 14].some(a => shoot(1, tee(1), HOLES[0].pin, { Speed: 111, VLA: 14, TotalSpin: 6000 }, a).left > 40));
});
test("the Builders' Ramp: a drive finds the first corner, and from there an iron flies the steps to the green", () => {
  const c = aim(3, 'The first corner'), o = shoot(3, tee(3), c, DR); assert.ok(dist([o.end.x, o.end.z], c) < 35, `${dist([o.end.x, o.end.z], c).toFixed(0)} m from it`);
  const best = Math.min(...[HY, { Speed: 142, VLA: 12.1, TotalSpin: 5361 }, { Speed: 132, VLA: 14.1, TotalSpin: 6231 }].map(b => shoot(3, c, HOLES[2].pin, b).left)); assert.ok(best < 40, `${best.toFixed(0)} yd`);
});
test('the Knife Edge: a ball down the dune is offered a way back up, on good ground', () => {
  let n = 0; for (const a of [4, 7, 10, -4, -7, -10]) { const o = shoot(4, tee(4), HOLES[3].pin, DR, a), t = T[3], pin = t.groundAt(...HOLES[3].pin); if (pin - o.y < 9) continue; const d = climbBack(HOLES[3], t, o.P.map(p => ({ x: p[0], z: p[2] })), { x: tee(4)[0], y: t.groundAt(...tee(4)), z: tee(4)[1] }, o.end); assert.ok(d, `${a} deg`); assert.ok(d.y > o.y + 6); n++; } assert.ok(n, 'something goes over the edge');
});
test('Between the Paws and the Cleft: the drops', () => {
  assert.ok(T[6].groundAt(...tee(7)) - T[6].groundAt(...HOLES[6].pin) > 30); const o = shoot(7, tee(7), HOLES[6].pin, PW); assert.ok(o.left < 40, `${o.left.toFixed(0)} yd`);
  const d = shoot(9, tee(9), aim(9, 'Right of the sand'), { Speed: 150, VLA: 12, TotalSpin: 3000 }); assert.equal(d.r.outcome, 'rest'); assert.ok(d.left < 260);
});
test('the ground is the same on neighbouring holes, and every file is there', () => {
  const C = COURSE.land3d; assert.equal(C.G.length, C.W * C.H); for (const f of ['index.bin', 'land.bin', 'light.bin', 'mesh.bin', 'props.bin']) assert.ok(zlib.gunzipSync(fs.readFileSync(new URL(`../assets/dune/${f}`, import.meta.url))).length > 100, f);
  for (const f of ['cliff-a', 'cliff-b', 'grain', 'turf', 'relief', 'sky', 'fill']) assert.ok(fs.statSync(new URL(`../assets/dune/${f}.webp`, import.meta.url)).size > 1000, f); for (let i = 1; i < 10; i++) assert.ok(fs.existsSync(new URL(`../assets/dune/mown-${i}.png`, import.meta.url)));
});
