// Wrecker's Reach (land first): the course data, tees, tips and pins, the sand, the ships and masts, the shots each hole is
// built round flown as the game flies them, and the land's files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { createTreeField } from '../src/course/trees.js';
import { HOLES, COURSE } from '../src/course/reach.js';
import { frameMath } from '../src/course/cavern.js';
import { inHer } from '../src/course/reach-wreck.js';
import { courseById } from '../src/online/catalog.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const T = HOLES.map(h => { const t = createTerrain(h); t.tf = createTreeField(t.trees); return t; });
const phys = s => (s === 'tee' || s === 'fringe' || s === 'fairway' ? 'links' : s === 'void' ? 'rough' : s);
const CLUB = { DR: [167, 10.9, 2686], D2: [150, 12, 3000], D3: [132, 13, 3300], D4: [115, 14.5, 3300], W3: [158, 9.2, 3655], HY: [146, 10.2, 4437], I5: [132, 12.1, 5361], I6: [127, 14.1, 6231], I7: [120, 16.3, 7097], I8: [115, 18.1, 7998], I9: [109, 20.4, 8647], PW: [102, 24.2, 9304] };
const ball = c => ({ Speed: CLUB[c][0], VLA: CLUB[c][1], TotalSpin: CLUB[c][2] });
function shoot(n, from, to, b, o = {}) {
  const t = T[n - 1], y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => from[0] + x * c - z * s, wz = (x, z) => from[1] + x * s + z * c;
  let k = 7; const rng = () => (k = (k * 16807) % 2147483647) / 2147483647, turn = q => { if (!q || !q.length) return q; const r = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; r.soak = q.soak; return r; };
  const r = simulate({ HLA: 0, SpinAxis: 0, ...b }, { altFt: COURSE.altFt, rng, wallSoak: COURSE.wallSoak, voidY: t.voidY - y0, ...o,
    groundAt: (x, z) => { const g = t.groundAt(wx(x, z), wz(x, z)); return g === null ? null : g - y0; }, surfaceAt: (x, z) => phys(t.surfaceAt(wx(x, z), wz(x, z))),
    solidAt: (x, y, z) => turn(t.solidAt(wx(x, z), y0 + y, wz(x, z))), treeAt: (x, y, z) => { const q = t.tf.at(wx(x, z), y0 + y, wz(x, z)); return q && q.n ? { n: turn(q.n), soak: q.soak } : q; } });
  const P = r.pts.map(p => [wx(p.p[0], p.p[2]), y0 + p.p[1], wz(p.p[0], p.p[2])]), e = P.at(-1);
  return { r, P, end: [e[0], e[2]], y: e[1], left: dist([e[0], e[2]], HOLES[n - 1].pin) / YD, on: t.surfaceAt(e[0], e[2]) };
}
const tee = (n, s = 'galleon') => HOLES[n - 1].tees[s], aim = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, name); return [q.x, q.z]; };

test('nine holes, par 36 (4 5 4 3 4 3 5 4 4), four tee sets, 3,663 yd, links turf', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 5, 4, 3, 4, 3, 5, 4, 4]); assert.equal(HOLES.reduce((s, h) => s + h.yards.galleon, 0), 3663); assert.equal(COURSE.turf, 'links');
  for (const h of HOLES) { assert.deepEqual(Object.keys(h.tees), SETS); for (let i = 1; i < 4; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.equal(h.idea.length, 2); }
});
test('a tips tee on every hole, in the data and switched off', () => {
  assert.equal(COURSE.tipsSet.id, 'manofwar'); assert.ok(!COURSE.teeSets.some(s => s.id === 'manofwar'));
  HOLES.forEach((h, k) => { assert.ok(!('manofwar' in h.tees) && !('manofwar' in h.yards)); const [x, z] = h.tips.tee, t = T[k], back = dist(h.tips.tee, h.tees.galleon) / YD; assert.ok(back > 8 && back < 52, `${h.name}: ${back.toFixed(0)} yd behind`); assert.ok(h.tips.yards > h.yards.galleon + 5);
    assert.ok(!['fairway', 'green', 'sand', 'pot', 'water'].includes(t.surfaceAt(x, z)), h.name); const g = t.groundAt(x, z); for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) assert.ok(Math.abs(t.groundAt(x + a, z + b) - g) < 1.2, `${h.name}: not level`); });
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway', () => {
  HOLES.forEach((h, k) => { const t = T[k];
    for (const [id, p] of Object.entries(h.tees)) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 45; y += 1) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: something ${y} m over the tee`); }
    assert.equal(h.green.pins.length, 4, h.name);
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`);
  });
});
test('the 1st and the 8th share one green, each with its own flags', () => {
  const [a, b] = [HOLES[0], HOLES[7]], land = (h, p) => { const [fx, fy] = h.frame.dir; return [h.frame.at[0] + p[0] * fy - p[1] * fx, h.frame.at[1] - p[0] * fx - p[1] * fy]; };
  for (const p of a.green.pins) for (const q of b.green.pins) assert.ok(dist(land(a, p), land(b, q)) > 8); assert.ok(dist(land(a, a.pin), land(b, b.pin)) > 25);
});
test('pots play as pots, blowouts and the timbered pits as sand, and the 7th has a field of pots', () => {
  HOLES.forEach((h, k) => h.bunkers.forEach(b => assert.ok(['pot', 'sand'].includes(b.lie), h.name))); assert.ok(HOLES[6].bunkers.filter(b => b.lie === 'pot').length >= 24);
  for (const s of ['pot', 'sand', 'tussock', 'beach', 'waste', 'water', 'rough']) assert.ok(HOLES.some(h => h.field.s.includes(h.field.codes.indexOf(s))), s);
});
test("a ball rolls straight over the harbour's timber into the pit", () => {
  const h = HOLES[8], b = h.bunkers.find(q => q.lie === 'sand'); let n = 0, m = 0;
  for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; let r = 0; while (T[8].surfaceAt(b.x + Math.cos(a) * r, b.z + Math.sin(a) * r) === 'sand') r += 0.2; const f = [b.x + Math.cos(a) * (r + 2), b.z + Math.sin(a) * (r + 2)]; if (T[8].surfaceAt(...f) !== 'fairway') continue; m++; if (shoot(9, f, [b.x, b.z], { Speed: 3.2 * 2.237, VLA: 0, TotalSpin: 0 }, { putt: true }).on === 'sand') n++; }
  assert.ok(m > 12 && n >= m - 1, `${n} of ${m}`);
});
test('the Reef: a drive reaches the long flat', () => { const o = shoot(2, tee(2), aim(2, 'The long flat'), ball('DR')); assert.equal(o.on, 'fairway'); assert.ok(o.left < 300, o.left); });
test('the Fleet: a drive holds the second deck, and a short iron from there holds the green in the bow', () => {
  const o = ['DR', 'W3'].map(c => shoot(3, tee(3), aim(3, 'Second deck'), ball(c))).find(q => q.on === 'fairway' && q.y > T[2].groundAt(...aim(3, 'Between the ships')) + 3.5); assert.ok(o, 'on the deck');
  assert.ok(['I8', 'I9', 'PW'].some(c => shoot(3, aim(3, 'Second deck'), HOLES[2].pin, ball(c)).on === 'green'));
});
test('the Dell: over the dune, and the bowl gathers a ball that lands on its bank', () => {
  assert.ok(['I6', 'I7', 'I8'].some(c => shoot(4, tee(4), HOLES[3].pin, ball(c)).on === 'green'));
  let n = 0; for (const c of ['I6', 'I7', 'I8']) for (const e of [-8, -4, 4, 8]) { const p = HOLES[3].pin, o = shoot(4, tee(4), [p[0] + e, p[1]], ball(c)); if (o.on === 'green' || o.on === 'fringe') n++; } assert.ok(n >= 7, `${n} of 12`);
});
test('the Stopgap: over the ship to the far side; her hull and the masts stop a ball', () => {
  const o = shoot(8, tee(8), aim(8, 'Over the ship'), ball('DR')); assert.equal(o.on, 'fairway'); const C = COURSE.coast3d; assert.ok(C.M.caps.length >= 3 && C.M.boxes.length >= 8);
  const h = HOLES[7], w = h.solidWorld.rock(), b = C.M.boxes[0], dx = b[0] - h.frame.at[0], dy = b[1] - h.frame.at[1], [fx, fy] = h.frame.dir; assert.ok(w.solidAt(dx * fy - dy * fx, 8 - h.frame.base, -(dx * fx + dy * fy)));
});
test('every tee set has a shot off the tee', () => {
  const D = ['DR', 'D2', 'D3', 'D4'], I = ['I6', 'I7', 'I8', 'I9'];
  for (const h of HOLES) SETS.forEach((s, i) => { const q = h.targets[0], o = shoot(h.n, h.tees[s], q.pin ? h.pin : [q.x, q.z], ball(h.par === 3 ? I[i] : D[i])), l = o.P[o.r.landIdx] || o.P.at(-1); assert.ok(dist([l[0], l[2]], h.tees[s]) > 60 * YD, `${h.name} ${s}`); });
});
test('every file is there', () => {
  const C = COURSE.coast3d; assert.equal(C.G.length, C.W * C.H); for (const f of ['index.bin', 'land.bin', 'light.bin', 'mesh.bin', 'props.bin']) assert.ok(zlib.gunzipSync(fs.readFileSync(new URL(`../assets/reach/${f}`, import.meta.url))).length > 100, f);
  for (const f of ['fill.webp', 'far.webp', 'grain.webp', 'turf.webp', 'sky.webp', 'mown.png', ...HOLES.map((h, i) => `mown-${i + 1}.png`)]) assert.ok(fs.statSync(new URL(`../assets/reach/${f}`, import.meta.url)).size > 500, f);
});
test("the first Wrecker's Reach has gone: its address opens this one and rounds on it still have a name", () => {
  const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); assert.match(read('src/course/main.js'), /wreckersreach: 'reach'/); assert.equal(courseById('wreckersreach').name, "Wrecker's Reach"); assert.ok(courseById('wreckersreach').gone);
  for (const f of ['courses.html', 'src/menu-bg.js']) assert.ok(!read(f).includes('wreckersreach'), f); assert.ok(!fs.existsSync(new URL('../src/course/wreckersreach.js', import.meta.url)));
});
test('the Slide: a wreck round the back of the green keeps a long ball, leaves the right club alone and stays off the 7th', () => {
  const h = HOLES[5], t = T[5], fm = frameMath(h.frame), n = 60; let k = 11; const U = () => (k = (k * 16807) % 2147483647) / 2147483647, G = () => Math.sqrt(-2 * Math.log(U() + 1e-9)) * Math.cos(6.2832 * U());
  const go = c => { let inside = 0, green = 0; for (let i = 0; i < n; i++) { const b = ball(c), o = shoot(6, tee(6), h.pin, { ...b, Speed: b.Speed * (1 + 0.03 * G()), HLA: 2.2 * G() }); if (inHer(...fm.toCourse(...o.end))) inside++; if (o.on === 'green') green++; } return { inside, green }; };
  const right = go('I7'), long = go('I6'); assert.ok(right.green > n * 0.6 && right.inside < 4, JSON.stringify(right)); assert.ok(long.inside > n * 0.2, JSON.stringify(long));
  for (const p of h.green.pins) for (let y = 0; y < 30; y += 0.5) assert.ok(!t.solidAt(p[0], t.groundAt(...p) + y, p[1]), 'nothing over a flag');
  for (const s of SETS) for (const q of HOLES[6].targets.filter(v => !v.pin)) assert.ok(!shoot(7, tee(7, s), [q.x, q.z], ball('D3')).r.pts.slice(0, 60).some(p => p.hit), `7 ${s} ${q.name}`);
});
