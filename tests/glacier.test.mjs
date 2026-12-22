// Rimeholm Glacier (land first): the course data, tees, tips and pins, the crevasses, the ship, the shots each hole is built
// round flown as the game flies them, and the land's files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { createTreeField } from '../src/course/trees.js';
import { HOLES, COURSE } from '../src/course/glacier.js';
import { isLost } from '../src/course/glacier-land.js';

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
const tee = (n, s = 'mammoth') => HOLES[n - 1].tees[s], aim = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, name); return [q.x, q.z]; };

test('nine holes, par 36 (5 4 4 3 4 5 4 3 4), four tee sets, 3,644 yd', () => {
  assert.deepEqual(HOLES.map(h => h.par), [5, 4, 4, 3, 4, 5, 4, 3, 4]); assert.equal(HOLES.reduce((s, h) => s + h.yards.mammoth, 0), 3644);
  for (const h of HOLES) { assert.deepEqual(Object.keys(h.tees), SETS); for (let i = 1; i < 4; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.equal(h.idea.length, 2); }
});
test('a tips tee on every hole, in the data and switched off', () => {
  assert.equal(COURSE.tipsSet.id, 'bear'); assert.ok(!COURSE.teeSets.some(s => s.id === 'bear'));
  HOLES.forEach((h, k) => { assert.ok(!('bear' in h.tees) && !('bear' in h.yards)); const [x, z] = h.tips.tee, t = T[k], back = dist(h.tips.tee, h.tees.mammoth) / YD; assert.ok(back > 8 && back < 52, `${h.name}: ${back.toFixed(0)} yd behind`); assert.ok(h.tips.yards > h.yards.mammoth + 5);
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
test('a ball down a crevasse is lost, and there are crevasses on the ice holes', () => {
  const C = COURSE.ice3d, n = HOLES.map((h, k) => { const F = h.field; let c = 0; for (let i = 0; i < F.s.length; i += 5) { const x = F.x0 + i % F.nx, z = F.z0 + Math.floor(i / F.nx); if (F.s[i] === 9 && dist([x, z], h.pin) < 520) { c++; assert.equal(T[k].surfaceAt(x, z), 'water'); assert.ok(isLost(C, h, x, z)); } } return c; });
  for (const k of [3, 4, 5]) assert.ok(n[k - 1] > 50, `hole ${k}: ${n[k - 1]}`);
});
test('the Iceberg: carry it, or land short on the bay ice and let it slide on', () => {
  const pin = HOLES[7].pin, carry = [116, 118, 120, 122, 124].map(v => shoot(8, tee(8), pin, { ...I7, Speed: v }).left); assert.ok(Math.min(...carry) < 20, carry.map(v => v.toFixed(0)).join(' '));
  const low = []; for (let v = 90; v <= 125; v += 5) for (const a of [12, 14, 16]) { const o = shoot(8, tee(8), pin, { Speed: v, VLA: a, TotalSpin: 6000 }), l = o.P[o.r.pts.findIndex(p => p.phase !== 'flight')]; if (T[7].surfaceAt(l[0], l[2]) === 'bayice') low.push(o); } assert.ok(low.length > 2); assert.ok(low.some(o => o.on === 'green' || o.on === 'fringe'), low.map(o => `${o.on} ${o.left.toFixed(0)}`).join(', '));
});
test('the Wreck: a gap between the halves to play through, and masts that stop a ball', () => {
  const from = aim(9, 'The wide snow'), pin = HOLES[8].pin, C = COURSE.ice3d; assert.ok(C.M.caps.length >= 3 && C.M.boxes.length > 3);
  const best = Math.min(...[132, 126, 120, 114, 108].map(v => shoot(9, from, pin, { ...I7, Speed: v }).left)); assert.ok(best < 25, `${best.toFixed(0)} yd`);
  const fr = HOLES[8].frame, w = HOLES[8].solidWorld.rock(); let hit = 0; for (const c of C.M.caps) { const X = (c[0] + c[3]) / 2, Y = (c[1] + c[4]) / 2, Z = (c[2] + c[5]) / 2, dx = X - fr.at[0], dy = Y - fr.at[1], [fx, fy] = fr.dir; if (w.solidAt(dx * fy - dy * fx, Z - fr.base, -(dx * fx + dy * fy))) hit++; } assert.ok(hit >= 3, `${hit} masts`);
});
test('the Icefall: a shot to the upper shelf stays up there', () => {
  const q = aim(5, 'Upper shelf'), ok = [[150, 12, 3000], [146, 10.2, 4437], [142, 12.1, 5361], [132, 14.1, 6231]].map(([Speed, VLA, TotalSpin]) => shoot(5, tee(5), q, { Speed, VLA, TotalSpin })).filter(o => o.on === 'fairway' && dist([o.end.x, o.end.z], q) < 60); assert.ok(ok.length > 0);
});
test('every file is there', () => {
  const C = COURSE.ice3d; assert.equal(C.G.length, C.W * C.H); for (const f of ['index.bin', 'land.bin', 'light.bin', 'mesh.bin', 'props.bin']) assert.ok(zlib.gunzipSync(fs.readFileSync(new URL(`../assets/glacier/${f}`, import.meta.url))).length > 100, f);
  for (const f of ['fill.webp', 'top.webp', 'far.webp', 'grain.webp', 'mown.png', ...HOLES.map((h, i) => `mown-${i + 1}.png`)]) assert.ok(fs.statSync(new URL(`../assets/glacier/${f}`, import.meta.url)).size > 500, f);
});
test('the first Rimeholm is retired: its address opens this course, and nothing of it is left on the menus', () => {
  const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); assert.match(read('src/course/main.js'), /rimeholm: 'glacier'/);
  for (const f of ['courses.html', 'src/online/catalog.js', 'src/menu-bg.js']) assert.ok(!/['=]rimeholm\b/.test(read(f)), f); assert.ok(!fs.existsSync(new URL('../src/course/rimeholm.js', import.meta.url)));
});
