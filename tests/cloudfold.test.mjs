// Cloudrest, land first (cloudfold): the course data, tees, tips and pins, the edges and the cloud, the arch and the walls, the
// shots each hole is built round flown as the game flies them, and the land's files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { createTreeField } from '../src/course/trees.js';
import { HOLES, COURSE } from '../src/course/cloudfold.js';
import { gone } from '../src/course/fold-land.js';
import { frameMath } from '../src/course/cavern.js';
import { courseById } from '../src/online/catalog.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const T = HOLES.map(h => { const t = createTerrain(h); t.tf = createTreeField(t.trees); return t; });
const phys = s => (s === 'tee' || s === 'fringe' || s === 'fairway' ? 'damp' : s === 'void' ? 'rough' : s);
const CLUB = { D2: [150, 12, 3000], D3: [132, 13, 3300], HY: [146, 10.2, 4437], I4: [137, 11, 4836], I5: [132, 12.1, 5361], I6: [127, 14.1, 6231], I7: [120, 16.3, 7097], I8: [115, 18.1, 7998], I9: [109, 20.4, 8647], PW: [102, 24.2, 9304] };
const ball = c => ({ Speed: CLUB[c][0], VLA: CLUB[c][1], TotalSpin: CLUB[c][2] });
function shoot(n, from, to, b) {
  const t = T[n - 1], y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => from[0] + x * c - z * s, wz = (x, z) => from[1] + x * s + z * c;
  let k = 7; const rng = () => (k = (k * 16807) % 2147483647) / 2147483647, turn = q => { if (!q || !q.length) return q; const r = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; r.soak = q.soak; return r; };
  const r = simulate({ HLA: 0, SpinAxis: 0, ...b }, { altFt: COURSE.altFt, rng, wallSoak: COURSE.wallSoak, voidY: t.voidY - y0,
    groundAt: (x, z) => { const g = t.groundAt(wx(x, z), wz(x, z)); return g === null ? null : g - y0; }, surfaceAt: (x, z) => phys(t.surfaceAt(wx(x, z), wz(x, z))),
    solidAt: (x, y, z) => turn(t.solidAt(wx(x, z), y0 + y, wz(x, z))), treeAt: (x, y, z) => { const q = t.tf.at(wx(x, z), y0 + y, wz(x, z)); return q && q.n ? { n: turn(q.n), soak: q.soak } : q; } });
  const e = r.pts.at(-1), end = [wx(e.p[0], e.p[2]), wz(e.p[0], e.p[2])];
  return { r, end, y: y0 + e.p[1], left: dist(end, HOLES[n - 1].pin) / YD, on: t.surfaceAt(...end) };
}
const W3 = { Speed: 142, VLA: 11, TotalSpin: 3900 };
const tee = (n, s = 'summit') => HOLES[n - 1].tees[s], aim = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, name); return [q.x, q.z]; };

test('nine holes, par 36 (4 5 4 4 3 4 3 5 4), four tee sets, thin air and damp turf', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 5, 4, 4, 3, 4, 3, 5, 4]); assert.equal(HOLES.reduce((s, h) => s + h.yards.summit, 0), 3775); assert.equal(COURSE.turf, 'damp'); assert.equal(COURSE.altFt, 8500);
  for (const h of HOLES) { assert.deepEqual(Object.keys(h.tees), SETS); for (let i = 1; i < 4; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.equal(h.idea.length, 2); }
});
test('a tips tee on every hole, in the data and switched off', () => {
  assert.ok(!COURSE.teeSets.some(s => s.id === COURSE.tipsSet.id));
  HOLES.forEach((h, k) => { assert.ok(!('pinnacle' in h.tees) && !('pinnacle' in h.yards)); const back = dist(h.tips.tee, h.tees.summit) / YD; assert.ok(back > 8 && back < 52, `${h.name}: ${back.toFixed(0)} yd behind`); assert.ok(h.tips.yards > h.yards.summit + 5); assert.ok(!['fairway', 'green', 'sand', 'water', 'void'].includes(T[k].surfaceAt(...h.tips.tee)), h.name); });
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway', () => {
  HOLES.forEach((h, k) => { const t = T[k];
    for (const [id, p] of Object.entries(h.tees)) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 45; y += 1) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: something ${y} m over the tee`); }
    assert.equal(h.green.pins.length, 4, h.name);
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`); });
});
test("the sand is what it says it is, and the monastery's raked gravel plays as sand", () => {
  HOLES.forEach((h, k) => h.bunkers.forEach(b => assert.equal(b.lie, 'sand', h.name))); assert.equal(HOLES[4].bunkers.length, 0, 'the Wafer has none');
  assert.ok(HOLES[8].field.s.includes(12)); assert.equal(HOLES[8].field.codes[12], 'sand');
});
test('2: a long iron is safe on the upper terraces; from each of the back three tees that set\'s drive carries the water to the low steps', () => {
  assert.equal(shoot(2, tee(2), aim(2, 'The upper terraces'), ball('I5')).on, 'fairway');
  for (const [s, v] of [['summit', 150], ['ridge', 137], ['ledge', 126]]) { const o = shoot(2, tee(2, s), aim(2, 'The low steps'), { Speed: v, VLA: 12 + (150 - v) * 0.07, TotalSpin: 3100 }); assert.ok(['fairway', 'firstcut', 'rough', 'sand'].includes(o.on), `${s}: ${o.on}`); assert.ok(dist(o.end, HOLES[1].pin) < dist(tee(2, s), HOLES[1].pin) * 0.55, s); }
});
test('3: over the edge is a stroke; along it is fairway', () => {
  assert.equal(shoot(3, tee(3), aim(3, 'The edge'), W3).on, 'fairway');
  const [x, z] = aim(3, 'The edge'), o = shoot(3, tee(3), [x - 40, z], W3); assert.equal(o.on, 'void'); assert.ok(gone(COURSE.fold3d, HOLES[2], ...o.end, 0));
});
test('5: a wedge holds the top of the wall; right of it is gone; the ledge is a pitch below and an ordinary one gets back up', () => {
  const h = HOLES[4], t = T[4], g = t.groundAt(...h.pin), { toHole } = frameMath(h.frame); let best = 99; for (const c of ['I8', 'I9', 'PW']) { const o = shoot(5, tee(5), h.pin, ball(c)); if (o.on === 'green') best = Math.min(best, o.left); } assert.ok(best < 14, `${best}`);
  const ledge = toHole(194, -282), d = g - t.groundAt(...ledge); assert.ok(d > 4 && d < 8, `the ledge is ${d.toFixed(1)} m down`); assert.notEqual(t.surfaceAt(...ledge), 'void');
  let up = 0; for (let v = 34; v < 60; v++) if (shoot(5, ledge, h.pin, { Speed: v, VLA: 36, TotalSpin: 5500 }).on === 'green') up++; assert.ok(up >= 2, `${up} speeds at an ordinary launch hold the green`);
  assert.equal(shoot(5, tee(5), [h.pin[0] - 24, h.pin[1]], ball('I9')).on, 'void');
});
test('6: an iron finds either valley, and a drive goes the whole way over the ridge', () => {
  for (const n of ['East of the ridge', 'West of the ridge']) assert.equal(shoot(6, tee(6), aim(6, n), ball('I7')).on, 'fairway', n);
  assert.ok(shoot(6, tee(6), HOLES[5].pin, ball('D2')).left < 45);
});
test('7: an iron goes in under the arch, and a high one short of it meets the rock', () => {
  const h = HOLES[6], g = T[6].groundAt(...h.pin); let on = 0; for (const c of ['HY', 'I4', 'I5', 'I6']) if (shoot(7, tee(7), h.pin, ball(c)).left < 30) on++; assert.ok(on >= 1);
  for (let y = 1; y < 45; y++) assert.ok(!T[6].solidAt(h.pin[0], g + y, h.pin[1]), `clear ${y} m over the pin`); let roof = false; for (let y = 45; y < 80; y++) roof ||= !!T[6].solidAt(h.pin[0], g + y, h.pin[1]); assert.ok(roof, 'rock over the green');
});
test("9: the court's wall and the halls turn a ball back", () => { const h = HOLES[8], { toHole } = frameMath(h.frame), [x, z] = toHole(104, -517); assert.ok(T[8].solidAt(x, T[8].groundAt(x, z) + 6, z)); });
test('the land is in the course as files, and the catalog knows the course', () => {
  let n = 0; for (const f of fs.readdirSync(new URL('../assets/fold/', import.meta.url))) n += fs.statSync(new URL('../assets/fold/' + f, import.meta.url)).size; assert.ok(n < 11e6, `${(n / 1e6).toFixed(1)} MB`); assert.equal(courseById('cloudfold').name, COURSE.name);
});
