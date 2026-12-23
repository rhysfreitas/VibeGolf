// Moonfall: the course data, tees, tips and pins, the pieces of the moon and what a ball does off them, the shots each hole is built
// round flown as the game flies them, no tree through a piece of the moon, and the land's files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { createTreeField } from '../src/course/trees.js';
import { HOLES, COURSE } from '../src/course/moonfall.js';
import { within, gone } from '../src/course/moon-land.js';
import { CLUBS } from '../src/world/clubs.js';
import { courseById } from '../src/online/catalog.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, C = COURSE.moon3d, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const T = HOLES.map(h => { const t = createTerrain(h); t.tf = createTreeField(t.trees); return t; });
const phys = s => (s === 'tee' || s === 'fringe' ? 'fairway' : s === 'void' ? 'rough' : s);
const CLUB = Object.fromEntries(CLUBS.filter(c => c.Speed).map(c => [c.id, [c.Speed, c.VLA, c.TotalSpin]]));   // the game's own
const ball = c => ({ Speed: CLUB[c][0], VLA: CLUB[c][1], TotalSpin: CLUB[c][2] }), punch = (c, k = 1) => ({ Speed: CLUB[c][0] * 0.93 * k, VLA: CLUB[c][1] * 0.62, TotalSpin: CLUB[c][2] * 0.8 });
function shoot(n, from, to, b, seed = 7) {
  const t = T[n - 1], y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => from[0] + x * c - z * s, wz = (x, z) => from[1] + x * s + z * c;
  let k = seed, hits = 0; const rng = () => (k = (k * 16807) % 2147483647) / 2147483647, turn = q => { if (!q || !q.length) return q; const r = [q[0] * c + q[2] * s, q[1], -q[0] * s + q[2] * c]; r.soak = q.soak; return r; };
  const r = simulate({ HLA: 0, SpinAxis: 0, ...b }, { altFt: COURSE.altFt, rng, wallSoak: COURSE.wallSoak, voidY: t.voidY - y0,
    groundAt: (x, z) => t.groundAt(wx(x, z), wz(x, z)) - y0, surfaceAt: (x, z) => phys(t.surfaceAt(wx(x, z), wz(x, z))),
    solidAt: (x, y, z) => { const q = t.solidAt(wx(x, z), y0 + y, wz(x, z)); if (q) hits++; return turn(q); }, treeAt: (x, y, z) => { const q = t.tf.at(wx(x, z), y0 + y, wz(x, z)); return q && q.n ? { n: turn(q.n), soak: q.soak } : q; } });
  const e = r.pts.at(-1), end = [wx(e.p[0], e.p[2]), wz(e.p[0], e.p[2])]; return { r, end, hits, left: dist(end, HOLES[n - 1].pin) / YD, on: t.surfaceAt(...end) };
}
const tee = (n, s = 'full') => HOLES[n - 1].tees[s], aim = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, name); return [q.x, q.z]; };

test('nine holes, par 36 (4 3 4 5 3 4 4 4 5), four tee sets', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 3, 4, 5, 3, 4, 4, 4, 5]); assert.equal(HOLES.reduce((s, h) => s + h.yards.full, 0), 3532);
  for (const h of HOLES) { assert.deepEqual(Object.keys(h.tees), SETS); for (let i = 1; i < 4; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.equal(h.idea.length, 2); }
});
test('a tips tee on every hole, in the data and switched off', () => {
  assert.ok(!COURSE.teeSets.some(s => s.id === COURSE.tipsSet.id));
  HOLES.forEach((h, k) => { assert.ok(!('eclipse' in h.tees) && !('eclipse' in h.yards)); const back = dist(h.tips.tee, h.tees.full) / YD; assert.ok(back > 20 && back < 40, `${h.name}: ${back.toFixed(0)}`); assert.ok(h.tips.yards > h.yards.full + 15); assert.ok(!['fairway', 'green', 'sand', 'water', 'void'].includes(T[k].surfaceAt(...h.tips.tee)), h.name); });
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway', () => {
  HOLES.forEach((h, k) => { const t = T[k];
    for (const [id, p] of Object.entries(h.tees)) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 60; y++) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: something ${y} m over the tee`); }
    assert.equal(h.green.pins.length, 4, h.name);
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.03, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`); });
});
test('no tree, boulder or chip stands in or through a piece of the moon', () => {   // Rhys, 23 December 2026: "Lets make sure they make sense"
  const P = C.props.pine; let n = 0;
  for (let i = 0; i < P.length; i += 13) { const [x, y, z] = P.subarray(i, i + 3), H = P[i + 4], lx = P[i + 10], ly = P[i + 11];
    for (const f of [0.02, 0.15, 0.3, 0.5, 0.7, 0.9, 1]) { const r = f < 0.1 ? 0.02 * H : 0.2 * H * (1 - f) ** 0.75, X = x + lx * f * H, Y = y + ly * f * H, Z = z + f * H; for (const q of C.shards) { if (Math.hypot(X - q.c[0], Y - q.c[1], Z - q.c[2]) > q.r * 1.15 + q.t + r) continue; for (let a = 0; a < 6.2; a += 0.785) assert.ok(!within(q, X + r * Math.cos(a), Y + r * Math.sin(a), Z), `a pine at ${x.toFixed(0)}, ${y.toFixed(0)} is in ${q.name}`); } } n++; }
  assert.ok(n > 3000, `${n} pines`);
  const B = C.props.stone; for (let i = 0; i < B.length; i += 13) for (let j = 0; j < P.length; j += 13) if (Math.hypot(B[i] - P[j], B[i + 1] - P[j + 1]) < B[i + 4]) assert.fail(`a pine grows out of a boulder at ${B[i].toFixed(0)}, ${B[i + 1].toFixed(0)}`);
});
test('1: a drive finds either lane, and one at the Blade comes back off it', () => { for (const n of ['Left of the Blade', 'Right of the Blade']) assert.ok(['fairway', 'firstcut', 'rough'].includes(shoot(1, tee(1), aim(1, n), ball('3W')).on), n); let hit = 0; for (const c of ['DR', '3W', '3i', '4i']) if (shoot(1, tee(1), [-16, -238], ball(c)).hits) hit++; assert.ok(hit >= 2, `${hit}`); });
test('2: the dish feeds a ball in', () => { const h = HOLES[1]; let n = 0; for (const dx of [-12, -6, 0, 6, 12]) for (const c of ['5i', '6i', '7i']) if (['green', 'fringe', 'fairway'].includes(shoot(2, tee(2), [h.pin[0] + dx, h.pin[1]], ball(c)).on)) n++; assert.ok(n >= 9, `${n} of 15`); });
test('3: past the crater on the left, or into it', () => { assert.equal(HOLES[2].bunkers.length, 5); const [x, z] = [8, -256]; assert.equal(T[2].surfaceAt(x, z), 'sand'); assert.equal(T[2].surfaceAt(...aim(3, 'Left of the crater')), 'fairway'); });
test('4: a low ball goes through the arch, and the slab is over the ledge', () => { const p = aim(4, 'Under the slab'), g = T[3].groundAt(...p); assert.ok(!T[3].solidAt(p[0], g + 8, p[1])); let roof = false; for (let y = 10; y < 70; y++) roof ||= !!T[3].solidAt(p[0], g + y, p[1]); assert.ok(roof); assert.equal(shoot(4, aim(4, 'On the ledge'), p, punch('3i')).hits, 0); });
test('5: a high iron goes through the hole to the green', () => { const h = HOLES[4]; let on = 0; for (const c of ['4i', '5i', '6i', '7i', '8i']) { const o = shoot(5, tee(5), h.pin, ball(c)); if (!o.hits && o.left < 25) on++; } assert.ok(on >= 1); assert.ok(T[4].solidAt(-45, T[4].groundAt(-45, -108) + 25, -108) || T[4].solidAt(45, T[4].groundAt(45, -108) + 25, -108), 'the shell stands round it'); });
test('6: from the floor a full iron hits the Keel and a punch goes under it; from a bank it goes over', () => {
  const h = HOLES[5], floor = [1, -205]; assert.ok(['5i', '6i', '7i'].every(c => shoot(6, floor, h.pin, ball(c)).hits), 'full irons meet it');
  let under = 0; for (const c of ['4i', '5i']) for (let s = 1; s < 6; s++) { const o = shoot(6, floor, h.pin, punch(c, 0.95), s * 97); if (!o.hits && o.left < 30) under++; } assert.ok(under >= 8, `${under} of 10 punches get under and finish by the green`);
  let over = 0; for (const c of ['6i', '7i']) { const o = shoot(6, [-111, -215], h.pin, ball(c)); if (!o.hits && o.left < 30) over++; } assert.ok(over >= 1);
});
test('6: the far bank of the pool is gentle: a punch that comes up low runs on instead of rolling back in', () => {   // Rhys, 23 December 2026
  const t = T[5]; for (const x of [-12, 0, 12]) for (let s = 272; s < 300; s += 2) { const up = (t.groundAt(x, -s - 2) - t.groundAt(x, -s)) / 2; assert.ok(up < 0.24, `${x}, ${s}: ${(up * 100).toFixed(0)}%`); }
  let wet = 0; for (const v of [0.76, 0.79, 0.82, 0.85, 0.88]) { const o = shoot(6, [1, -205], [0, -330], { Speed: CLUB['4i'][0] * v, VLA: 5.4, TotalSpin: 3600 }), k = o.r.pts.find(p => p.phase !== 'flight'); if (k && -k.p[2] > 70 && o.on === 'water') wet++; } assert.equal(wet, 0);
});
test('7: into the crack is a stroke, and the game says where it went', () => { const f = HOLES[6].field, k = f.s.indexOf(10); assert.ok(k > 0); assert.equal(f.codes[10], 'void'); const x = f.x0 + k % f.nx, z = f.z0 + Math.floor(k / f.nx); assert.equal(gone(C, HOLES[6], x, z), 'Into the glow'); });
test('8: past the top of the shell a ball runs on to the green side, and one short of it stays', () => { const h = HOLES[7]; let past = 0, n = 0; for (let s = 1; s < 9; s++) { const o = shoot(8, [4, -150], [6, -300 - s], ball('8i'), s * 31); n++; if (-o.end[1] > 330) past++; } assert.ok(past >= n / 2, `${past} of ${n}`); assert.ok(-shoot(8, [4, -150], [6, -290], ball('PW')).end[1] < 300); });
test('9: over the bluff leaves a shot at the green over the water; the great bunker is ninety yards long', () => { const b = HOLES[8].bunkers.reduce((a, q) => (q.rz * q.rx > a.rz * a.rx ? q : a)); assert.ok(b.rz * 2 / YD > 80, `${(b.rz * 2 / YD).toFixed(0)} yd`); assert.ok(HOLES[8].field.s.includes(4)); });
test('the land is in the course as files, and the catalog knows the course', () => {
  let n = 0; for (const f of fs.readdirSync(new URL('../assets/moonfall/', import.meta.url))) { const b = fs.readFileSync(new URL('../assets/moonfall/' + f, import.meta.url)); n += b.length; if (f.endsWith('.bin')) assert.ok(zlib.gunzipSync(b).length > 100, f); }
  assert.ok(n < 9e6, `${(n / 1e6).toFixed(1)} MB`); assert.equal(courseById('moonfall').name, COURSE.name);
});
