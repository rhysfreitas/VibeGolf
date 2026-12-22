// Emberfell (redrawn land first): the skeleton and the tips, tees, pins and targets, what is lava, sea, skylight and beach, the ring
// green and its vent, the shots each hole is built round flown as the game flies them, and the mountain's files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { HOLES, COURSE } from '../src/course/emberfell.js';
import { codeAt } from '../src/course/ember-land.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), C = COURSE.mountain;
const T = HOLES.map(h => createTerrain(h)), phys = s => (s === 'tee' || s === 'fringe' ? 'fairway' : s === 'void' ? 'rough' : s);
const DR = { Speed: 167, VLA: 10.9, TotalSpin: 2686 }, DM = { Speed: 150, VLA: 12, TotalSpin: 3000 }, DS = { Speed: 132, VLA: 13, TotalSpin: 3300 }, HY = { Speed: 146, VLA: 10.2, TotalSpin: 4437 }, I5 = { Speed: 132, VLA: 12.1, TotalSpin: 5361 }, I6 = { Speed: 127, VLA: 14.1, TotalSpin: 6231 }, I7 = { Speed: 120, VLA: 16.3, TotalSpin: 7097 }, I9 = { Speed: 109, VLA: 20.4, TotalSpin: 8647 };
function shoot(n, from, to, ball) {
  const t = T[n - 1], y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => from[0] + x * c - z * s, wz = (x, z) => from[1] + x * s + z * c;
  let k = 7; const rng = () => (k = (k * 16807) % 2147483647) / 2147483647;
  const r = simulate({ HLA: 0, SpinAxis: 0, ...ball }, { altFt: COURSE.altFt, rng, wallSoak: COURSE.wallSoak, voidY: t.voidY - y0, groundAt: (x, z) => { const g = t.groundAt(wx(x, z), wz(x, z)); return g === null ? null : g - y0; }, surfaceAt: (x, z) => phys(t.surfaceAt(wx(x, z), wz(x, z))) });
  const P = r.pts.map(p => [wx(p.p[0], p.p[2]), y0 + p.p[1], wz(p.p[0], p.p[2])]), e = P.at(-1); return { r, P, left: dist([e[0], e[2]], HOLES[n - 1].pin) / YD, on: t.surfaceAt(e[0], e[2]), at: [e[0], e[2]] };
}
const tee = (n, s = 'obsidian') => HOLES[n - 1].tees[s], aim = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); assert.ok(q, name); return [q.x, q.z]; }, dry = o => !['water', 'void'].includes(o.on);

test('nine holes, par 37 (4 4 5 3 4 5 4 3 5), four tee sets, 3,716 yd, the tips on every hole and switched off', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 4, 5, 3, 4, 5, 4, 3, 5]); assert.equal(HOLES.reduce((s, h) => s + h.yards.obsidian, 0), 3716);
  assert.equal(COURSE.tipsSet.id, 'magma'); assert.ok(!SETS.includes('magma'));
  HOLES.forEach((h, k) => {
    assert.deepEqual(Object.keys(h.tees), SETS); for (let i = 1; i < 4; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.equal(h.idea.length, 2);
    assert.ok(h.tips.yards > h.yards.obsidian + 10 && !('magma' in h.tees) && !('magma' in h.yards), h.name); const y = []; for (let a = -4; a <= 4; a += 2) for (let b = -4; b <= 4; b += 2) y.push(T[k].groundAt(h.tips.tee[0] + a, h.tips.tee[1] + b)); assert.ok(Math.max(...y) - Math.min(...y) < 1, `${h.name}: the tips spot is level`); assert.ok(['rough', 'desert'].includes(T[k].surfaceAt(...h.tips.tee)), h.name);
  });
});
test('tees are tees, pins are on the green at 3% or less, targets are on fairway', () => {
  HOLES.forEach((h, k) => { const t = T[k];
    for (const [id, p] of Object.entries(h.tees)) assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`);
    assert.equal(h.green.pins.length, 4, h.name);
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`);
  });
});
test('no abrupt steps in a fairway: a ball struck from any of it gets away', () => {
  let n = 0, bad = []; HOLES.forEach((h, k) => { const t = T[k], F = h.field; for (let j = 2; j < F.nz - 2; j += 2) for (let i = 2; i < F.nx - 2; i += 2) { if (F.s[j * F.nx + i] !== 2) continue; const x = F.x0 + i, z = F.z0 + j, s = t.slopeAt(x, z, 1); n++; if (Math.hypot(s.x, s.z) > 0.42) bad.push(`${h.n}: ${x},${z}`); } });
  assert.ok(n > 9000 && bad.length < n * 0.002, `${bad.length} of ${n}: ${bad.slice(0, 5)}`);
});
test('every tee set has a shot off the tee: none stops on something within 60 yards', () => {
  const clubs = [DR, DM, { Speed: 142, VLA: 12.5, TotalSpin: 3150 }, DS];
  for (const h of HOLES) SETS.forEach((s, i) => { const q = h.targets[0], to = q.pin ? h.pin : [q.x, q.z], o = shoot(h.n, h.tees[s], to, h.par === 3 ? I7 : clubs[i]), l = o.P[o.r.landIdx] || o.P.at(-1); assert.ok(dist([l[0], l[2]], h.tees[s]) > 60 * YD, `${h.name} ${s}: ${dist([l[0], l[2]], h.tees[s]).toFixed(0)} m`); });
});
test('lava, sea, skylights and the vent are penalties; the beach is sand you play from', () => {
  const n = {}; for (const k of C.k) n[k] = (n[k] || 0) + 1; for (const k of [8, 9, 10, 11, 12]) assert.ok(n[k] > 40, `${k}: ${n[k]}`);
  for (const k of [8, 9, 10, 12]) assert.equal(HOLES[0].field.codes[k], 'water'); assert.equal(HOLES[0].field.codes[11], 'waste');
});
test('Landfall: a drive across the bay leaves about 110 yards; safe leaves nearly twice that', () => {
  const b = shoot(1, tee(1), aim(1, 'Across the bay'), DR), s = shoot(1, tee(1), aim(1, 'The wide side'), DM); assert.ok(dry(b) && b.left < 135, `${b.on} ${b.left}`); assert.ok(dry(s) && s.left > b.left + 40);
});
test('Skylights: three holes in the fairway, and a drive past the first two stays short of the third', () => {
  const o = shoot(2, tee(2), aim(2, 'Past the first two'), DR); assert.equal(o.on, 'fairway'); const h = HOLES[1]; let s = 0; for (let j = 0; j < h.field.nz; j++) for (let i = 0; i < h.field.nx; i++) if (h.field.s[j * h.field.nx + i] === 10) s++; assert.ok(s > 250, `${s} m2 of openings`);
});
test('The Rift: a 5 iron gets up the step, and a shorter 7 iron does too', () => {
  for (const b of [I5, { Speed: 106, VLA: 18, TotalSpin: 6500 }]) { const o = shoot(3, aim(3, 'Beside the river'), aim(3, 'Over the step'), b); assert.ok(dry(o) && T[2].groundAt(...o.at) - T[2].groundAt(...aim(3, 'Beside the river')) > 14, o.on); }
});
test('The Crucible: the green is a ring, the vent in the middle of it takes a ball, a 9 iron at the flag stays', () => {
  const h = HOLES[3], V = [h.vent.x, h.vent.z]; assert.notEqual(T[3].surfaceAt(...V), 'green'); assert.equal(codeAt(C, h, ...V), 12);
  for (let a = 0; a < 6.28; a += 0.4) assert.equal(T[3].surfaceAt(V[0] + Math.cos(a) * 19, V[1] + Math.sin(a) * 19), 'green', `round it at ${a.toFixed(1)}`);
  for (const p of h.green.pins) assert.ok(dist(p, V) > h.vent.r + 2); const o = shoot(4, tee(4), h.pin, I9); assert.equal(o.on, 'green'); assert.equal(shoot(4, [V[0] + 30, V[1]], V, { Speed: 39, VLA: 48, TotalSpin: 3000 }).on, 'water');
});
test('The Plates: a drive reaches the second raft, and there is lava between the rafts', () => {
  const o = shoot(5, tee(5), aim(5, 'The second raft'), DR); assert.equal(o.on, 'fairway'); const a = aim(5, 'The first raft'), b = aim(5, 'The second raft'); let w = 0; for (let i = 0; i <= 100; i++) if (T[4].surfaceAt(a[0] + (b[0] - a[0]) * i / 100, a[1] + (b[1] - a[1]) * i / 100) === 'water') w++; assert.ok(w > 2);
});
test('High Mark: a hybrid from the near horn carries the bay to the green; a 7 iron falls short of it', () => {
  const o = shoot(6, aim(6, 'The near horn'), HOLES[5].pin, HY); assert.equal(o.on, 'green'); assert.ok(shoot(6, aim(6, 'The near horn'), HOLES[5].pin, I7).left > 25); const e = HOLES[5]; let n = 0; for (const s of e.field.s) if (s === 13) n++; assert.ok(n > 5000, 'off the ledge is lost');
});
test('The Blade: a tour drive clears the wall on the bold line and leaves a wedge; a slower one does not', () => {
  const o = shoot(7, tee(7), aim(7, 'Over the wall'), DR); assert.ok(dry(o) && o.left < 110, `${o.on} ${o.left}`); assert.ok(shoot(7, tee(7), aim(7, 'Over the wall'), { Speed: 122, VLA: 12, TotalSpin: 3300 }).left > 135);
});
test('The Forge: a 6 iron carries the lava', () => { const o = shoot(8, tee(8), HOLES[7].pin, I6); assert.equal(o.on, 'green'); });
test('The Tongs: both arms take a drive, and the island can be reached from the high one', () => {
  for (const q of ['The high arm', 'The low arm']) assert.ok(dry(shoot(9, tee(9), aim(9, q), DR)), q); assert.equal(shoot(9, aim(9, 'The high arm'), HOLES[8].pin, I6).on, 'green');
});
test("the mountain's files are whole", () => {
  const D = 'assets/emberfell/'; let kb = 0; for (const f of fs.readdirSync(D)) { const b = fs.readFileSync(D + f); kb += b.length / 1024; if (f.endsWith('.bin')) assert.ok(zlib.gunzipSync(b).length > 500, f); }
  assert.ok(kb < 8000, `${kb.toFixed(0)} kB`); for (const f of ['index.bin', 'land.bin', 'cols.bin', 'light.bin', 'lava.bin', 'sea.bin', 'props.bin', 'rocks.bin', 'mask.png', 'albedo.webp', 'sky.webp', 'crust.webp']) assert.ok(fs.existsSync(D + f), f);
});
