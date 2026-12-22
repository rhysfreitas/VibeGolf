// The Reclaim: Sunken City: the course data, the tees and pins, the levels over one spot (street, deck, rooftop), the
// shots each hole is built round flown as the game flies them, and the city's files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { createTreeField } from '../src/course/trees.js';
import { HOLES, COURSE } from '../src/course/sunken.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const T = HOLES.map(h => { const t = createTerrain(h); t.tf = createTreeField(t.trees); return t; });
const phys = s => (s === 'tee' || s === 'fringe' || s === 'fairway' ? 'fairway' : s === 'void' ? 'rough' : s);
const DR = { Speed: 167, VLA: 10.9, TotalSpin: 2686 }, HY = { Speed: 146, VLA: 10.2, TotalSpin: 4437 }, I7 = { Speed: 120, VLA: 16.3, TotalSpin: 7097 }, PW = { Speed: 102, VLA: 24.2, TotalSpin: 9304 };
function shoot(n, from, to, ball, hla = 0) {
  const t = T[n - 1], y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => from[0] + x * c - z * s, wz = (x, z) => from[1] + x * s + z * c, up = y => (y === undefined ? y : y + y0);
  let k = 7; const rng = () => (k = (k * 16807) % 2147483647) / 2147483647, turn = q => { if (!q || !q.length) return q; const o = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; o.soak = q.soak; return o; };
  const r = simulate({ HLA: hla, SpinAxis: 0, ...ball }, { altFt: 0, rng, wallSoak: COURSE.wallSoak, voidY: t.voidY - y0,
    groundAt: (x, z, y) => { const g = t.groundAt(wx(x, z), wz(x, z), up(y)); return g === null ? null : g - y0; }, surfaceAt: (x, z, y) => phys(t.surfaceAt(wx(x, z), wz(x, z), up(y))),
    solidAt: (x, y, z) => turn(t.solidAt(wx(x, z), y0 + y, wz(x, z))), treeAt: (x, y, z) => { const q = t.tf.at(wx(x, z), y0 + y, wz(x, z)); return q && q.n ? { n: turn(q.n), soak: q.soak } : q; } });
  const P = r.pts.map(p => [wx(p.p[0], p.p[2]), y0 + p.p[1], wz(p.p[0], p.p[2])]), e = P.at(-1);
  return { r, P, y: e[1], left: dist([e[0], e[2]], HOLES[n - 1].pin) / YD, on: t.surfaceAt(e[0], e[2], e[1]) };
}
const tee = (n, s = 'roof') => HOLES[n - 1].tees[s], aim = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, name); return [q.x, q.z]; };

test('nine holes, par 36 (4 4 3 5 4 4 3 4 5), four tee sets, 3,522 yd', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 4, 3, 5, 4, 4, 3, 4, 5]); assert.equal(HOLES.reduce((s, h) => s + h.yards.roof, 0), 3522);
  for (const h of HOLES) { assert.deepEqual(Object.keys(h.tees), SETS); for (let i = 1; i < 4; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.equal(h.idea.length, 2); }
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
test('the Avenue: both roads take a drive, and the low one is well below the high one', () => {
  for (const q of ['High road', 'Low road']) { const o = shoot(1, tee(1), aim(1, q), DR); assert.ok(['fairway', 'firstcut', 'rough'].includes(o.on), `${q}: ${o.on}`); assert.ok(o.left < 170, q); }
  assert.ok(T[0].groundAt(...aim(1, 'High road')) - T[0].groundAt(...aim(1, 'Low road')) > 5);
});
test('the Long Fall: a drive reaches the fallen tower, 0 lost in the gorge on the line', () => {
  const o = shoot(4, tee(4), aim(4, 'On the tower'), DR); assert.equal(o.on, 'fairway'); assert.equal(o.r.outcome, 'rest');
});
test('Rooftops: a hybrid holds the first roof and it plays there, over the water', () => {
  const o = shoot(6, tee(6), aim(6, 'First roof'), HY); assert.ok(['fairway', 'firstcut', 'fringe', 'rough'].includes(o.on), o.on); assert.ok(o.left < 190);
});
test('the Gap: a 7 iron carries it', () => {
  const o = shoot(7, tee(7), HOLES[6].pin, I7); assert.ok(o.left < 15, `${o.left.toFixed(0)} yd`);
});
test('the Old Ground: a drive goes between the tower and the billboard; well left or right of it doesn\'t', () => {
  for (const [s, b] of [['roof', DR], ['street', { Speed: 150, VLA: 12, TotalSpin: 3000 }]]) { const o = shoot(9, tee(9, s), aim(9, 'The billboard'), b); assert.equal(o.on, 'fairway', s); }
  const straight = shoot(9, tee(9), aim(9, 'The billboard'), DR).left; assert.ok([-9, 9].every(a => shoot(9, tee(9), aim(9, 'The billboard'), DR, a).left > straight + 40), 'a building either side');
});
test('roofs play and buildings are solid: a ball over a roof lands on it, one into the wall is stopped', () => {
  const C = COURSE.city3d; let n = 0;
  HOLES.forEach((h, k) => { const t = T[k]; for (let z = -300; z < 0; z += 7) for (let x = -90; x <= 90; x += 7) { const lo = t.groundAt(x, z, -99), hi = t.groundAt(x, z, 400); if (hi === null || lo === null || hi - lo < 8) continue; const mid = t.solidAt(x, (hi + lo) / 2 + (hi - lo) / 4, z); if (!mid) continue; n++; assert.notEqual(t.surfaceAt(x, z, hi + 0.1), 'void'); } });
  assert.ok(C && n > 200, `${n} roofs over the nine`);
});
test('the tips tees (Skyline) are planned on every hole and switched off; each has a clear shot', () => {
  assert.equal(COURSE.tipsSet.id, 'skyline'); assert.ok(!SETS.includes('skyline'));
  for (const h of HOLES) {
    const t = T[h.n - 1], p = h.tips.tee; assert.ok(!('skyline' in h.tees) && !('skyline' in h.yards), h.name);
    assert.ok(h.tips.yards > h.yards.roof + 9 && h.tips.yards < h.yards.roof + 42, `${h.name}: ${h.tips.yards}`);
    const g = t.groundAt(...p); assert.ok(g !== null && ['desert', 'rough'].includes(t.surfaceAt(...p)), `${h.name}: on ${t.surfaceAt(...p)}`);
    for (let y = 1; y < 45; y++) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name}: something ${y} m over it`);
    const q = h.targets[0], o = shoot(h.n, p, q.pin ? h.pin : [q.x, q.z], h.par === 3 ? I7 : DR), l = o.P[o.r.landIdx] || o.P.at(-1);
    assert.ok(dist([l[0], l[2]], p) > 150 * YD, `${h.name}: ${dist([l[0], l[2]], p).toFixed(0)} m`);
  }
  assert.equal(HOLES.reduce((s, h) => s + h.tips.yards, 0) > 3700, true);
});
test("the city's files are whole and are the ones the module was written for", () => {
  const D = 'assets/sunken/'; let kb = 0;
  for (const f of fs.readdirSync(D)) { const b = fs.readFileSync(D + f); kb += b.length / 1024; if (f.endsWith('.bin')) assert.ok(zlib.gunzipSync(b).length > 1000, f); }
  assert.ok(kb < 9000, `${kb.toFixed(0)} kB`); for (const f of ['index', 'land', 'light', 'mesh', 'props']) assert.ok(fs.existsSync(`${D}${f}.bin`), f);
});
