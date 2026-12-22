// Halcyon Ring (land first): the course data, tees, tips and pins, the ring's climb, the glass, the walls, the shots each
// hole is built round flown as the game flies them, and the land's files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { createTreeField } from '../src/course/trees.js';
import { HOLES, COURSE } from '../src/course/halcyon.js';
import { circ, isGlass, RR } from '../src/course/ring-land.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), C = COURSE.ring3d;
const T = HOLES.map(h => { const t = createTerrain(h); t.tf = createTreeField(t.trees); return t; });
const phys = s => (s === 'tee' || s === 'fringe' || s === 'fairway' ? 'fairway' : s === 'void' ? 'rough' : s);
const DR = { Speed: 167, VLA: 10.9, TotalSpin: 2686 }, DM = { Speed: 150, VLA: 12, TotalSpin: 3000 }, I7 = { Speed: 120, VLA: 16.3, TotalSpin: 7097 }, I8 = { Speed: 115, VLA: 18.1, TotalSpin: 7998 }, I9 = { Speed: 109, VLA: 20.4, TotalSpin: 8647 }, PW = { Speed: 102, VLA: 24.2, TotalSpin: 9304 }, GW = { Speed: 94, VLA: 27, TotalSpin: 9500 };
function shoot(n, from, to, ball, hla = 0) {
  const t = T[n - 1], y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => from[0] + x * c - z * s, wz = (x, z) => from[1] + x * s + z * c, up = y => (y === undefined ? y : y + y0);
  let k = 7; const rng = () => (k = (k * 16807) % 2147483647) / 2147483647, turn = q => { if (!q || !q.length) return q; const o = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; o.soak = q.soak; return o; };
  const r = simulate({ HLA: hla, SpinAxis: 0, ...ball }, { altFt: COURSE.altFt, rng, wallSoak: COURSE.wallSoak, voidY: t.voidY - y0,
    groundAt: (x, z, y) => { const g = t.groundAt(wx(x, z), wz(x, z), up(y)); return g === null ? null : g - y0; }, surfaceAt: (x, z, y) => phys(t.surfaceAt(wx(x, z), wz(x, z), up(y))),
    solidAt: (x, y, z) => turn(t.solidAt(wx(x, z), y0 + y, wz(x, z))), treeAt: (x, y, z) => { const q = t.tf.at(wx(x, z), y0 + y, wz(x, z)); return q && q.n ? { n: turn(q.n), soak: q.soak } : q; } });
  const P = r.pts.map(p => [wx(p.p[0], p.p[2]), y0 + p.p[1], wz(p.p[0], p.p[2])]), e = P.at(-1), l = P.find((p, i) => i > 8 && p[1] - (t.groundAt(p[0], p[2], p[1]) ?? -99) < 0.2) || e;
  return { r, P, end: [e[0], e[2]], y: e[1], land: [l[0], l[2]], left: dist([e[0], e[2]], HOLES[n - 1].pin) / YD, on: t.surfaceAt(e[0], e[2], e[1]) };
}
const tee = (n, s = 'zenith') => HOLES[n - 1].tees[s], aim = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, name); return [q.x, q.z]; };

test('nine holes, par 35 (4 5 3 4 4 3 5 4 3), four tee sets, 3,245 yd', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 5, 3, 4, 4, 3, 5, 4, 3]); assert.equal(HOLES.reduce((s, h) => s + h.yards.zenith, 0), 3245);
  for (const h of HOLES) { assert.deepEqual(Object.keys(h.tees), SETS); for (let i = 1; i < 4; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.equal(h.idea.length, 2); }
});
test('a tips tee on every hole, in the data and switched off', () => {
  assert.equal(COURSE.tipsSet.id, 'kingfisher'); assert.ok(!COURSE.teeSets.some(s => s.id === 'kingfisher'));
  HOLES.forEach((h, k) => { assert.ok(!('kingfisher' in h.tees) && !('kingfisher' in h.yards)); const [x, z] = h.tips.tee, t = T[k], back = dist(h.tips.tee, h.tees.zenith) / YD; assert.ok(back > 8 && back < 52, `${h.name}: ${back.toFixed(0)} yd behind`); assert.ok(h.tips.yards > h.yards.zenith + 5);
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
  const clubs = [DR, DM, { Speed: 132, VLA: 13, TotalSpin: 3300 }, { Speed: 115, VLA: 14.5, TotalSpin: 3300 }];
  for (const h of HOLES) SETS.forEach((s, i) => { const q = h.targets[0], par3 = h.par === 3, o = shoot(h.n, h.tees[s], par3 ? h.pin : [q.x, q.z], par3 ? I8 : clubs[i]); assert.ok(dist(o.land, h.tees[s]) > 60 * YD, `${h.name} ${s}: ${o.r.outcome}`); });
});
test("the ground climbs up the ring from the back tee, and the rim walls keep a ball in", () => {
  const h = HOLES[6], a = h.tees.zenith, p = h.pin, d = Math.abs(p[1] - a[1]); assert.ok(d > 480); assert.ok(circ(d) > 23 && Math.abs(circ(d) - (RR - Math.sqrt(RR * RR - d * d))) < 1e-6);
  assert.ok(T[6].groundAt(...p) - T[6].groundAt(...a) > 14);
  const o = shoot(2, tee(2), [tee(2)[0], tee(2)[1] - 100], { Speed: 180, VLA: 14, TotalSpin: 2500 }), F = h.frame; void F; assert.ok(o.r.outcome !== 'void');
});
test('the glass is lost, and it is glass and not a pond', () => {
  const o = shoot(9, tee(9), HOLES[8].pin, { Speed: 80, VLA: 30, TotalSpin: 9000 }); assert.equal(o.on, 'water'); assert.ok(isGlass(C, HOLES[8], ...o.end));
  assert.ok(T[8].groundAt(...tee(9)) - o.y > 20);
});
test('the Keys: a drive to the third key leaves less than one down the lawn', () => {
  const k = shoot(1, tee(1), aim(1, 'Third key'), DR), l = shoot(1, tee(1), aim(1, 'The wide lawn'), DR); assert.equal(k.on, 'fairway'); assert.ok(k.left < l.left - 15, `${k.left.toFixed(0)} against ${l.left.toFixed(0)}`);
});
test('the Banked Turn: the bank turns a drive round the corner', () => {
  const best = [-2, 0, 2, 4].map(a => shoot(2, tee(2), aim(2, 'The foot of the bank'), DR, a)).filter(o => o.on === 'fairway'); assert.ok(best.length >= 2); const o = best.reduce((a, b) => (a.left < b.left ? a : b)); assert.ok(o.left < 240, `${o.left.toFixed(0)} yd left`); assert.ok(dist(o.end, o.land) > 25, `${dist(o.end, o.land).toFixed(0)} m of run`);
});
test('the Glasshouse: a short iron drops in through the roof, and the glass turns one away', () => {
  const o = shoot(3, tee(3), HOLES[2].pin, I8); assert.ok(o.left < 15, `${o.left.toFixed(0)} yd`); assert.equal(o.on, 'green');
  assert.ok([-9, -8, -7, 7, 8, 9].some(a => shoot(3, tee(3), HOLES[2].pin, I8, a).r.rockHits > 0));
});
test('the Gate: a 7 iron goes between the legs, and a pull from there hits one', () => {
  const f = aim(4, 'Over the chasm'); assert.ok([I7, I8].some(b => { const o = shoot(4, f, HOLES[3].pin, b); return !o.r.rockHits && o.left < 25; })); assert.ok([-12, -10, -8, 8, 10, 12].some(a => shoot(4, f, HOLES[3].pin, { Speed: 122, VLA: 13, TotalSpin: 6500 }, a).r.rockHits > 0));
});
test('the Cradle and the Great Window: the green holds the right club and the glass takes a short one', () => {
  assert.ok([PW, GW].some(b => { const o = shoot(6, tee(6), HOLES[5].pin, b); return o.on === 'green' && o.left < 15; })); assert.equal(shoot(6, tee(6), HOLES[5].pin, { Speed: 76, VLA: 30, TotalSpin: 9000 }).on, 'water');
  assert.ok([I7, I8, I9].some(b => { const o = shoot(9, tee(9), HOLES[8].pin, b); return o.on === 'green' && o.left < 20; }));
});
test('the Louvres: a drive holds the third lawn; the Weir: a driver carries the V', () => {
  const o = shoot(7, tee(7), aim(7, 'Third lawn'), DR); assert.equal(o.on, 'fairway'); assert.ok(dist(o.end, aim(7, 'Third lawn')) < 40);
  const w = shoot(8, tee(8), HOLES[7].pin, DR); assert.ok(w.left < 40 && w.on !== 'water', `${w.left.toFixed(0)} ${w.on}`);
});
test('every file of the land is there', () => {
  assert.equal(C.G.length, C.W * C.H); for (const f of ['index.bin', 'land.bin', 'light.bin', 'mesh.bin', 'props.bin']) assert.ok(zlib.gunzipSync(fs.readFileSync(new URL(`../assets/ring/${f}`, import.meta.url))).length > 100, f);
  for (const f of ['turf.webp', 'sky.webp', 'earth.webp', 'floor.webp', 'fill.webp', 'lip.png', 'mown.png']) assert.ok(fs.statSync(new URL(`../assets/ring/${f}`, import.meta.url)).size > 1000, f); for (let i = 1; i < 10; i++) assert.ok(fs.existsSync(new URL(`../assets/ring/mown-${i}.png`, import.meta.url)));
});
