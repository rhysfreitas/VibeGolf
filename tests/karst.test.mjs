// Emerald Bay: the sampled land, the rock that hangs over it, the shots its features ask for (the keyhole, the leap
// over the blue hole, the cave everyone plays through), Two Shorelines as Rhys asked for it, the tide, and its picture files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { applyPicks } from '../src/course/versions.js';
import { HOLES, COURSE } from '../src/course/karst.js';

const SETS = COURSE.teeSets.map(s => s.id), YD = 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
applyPicks(COURSE, HOLES, { tide: 'high' }); const HIGH = HOLES.map(createTerrain), HT = HOLES[2].targets; applyPicks(COURSE, HOLES, { tide: 'low' }); const T = HOLES.map(createTerrain);
const phys = s => (s === 'tee' || s === 'fringe' ? 'fairway' : s === 'void' ? 'rough' : s);
function shoot(t, a, b, ball, rng = () => 0.99) {
  const y0 = t.groundAt(...a), yaw = Math.atan2(b[0] - a[0], -(b[1] - a[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => a[0] + x * c - z * s, wz = (x, z) => a[1] + x * s + z * c;
  const r = simulate({ HLA: 0, SpinAxis: 0, ...ball }, { altFt: COURSE.altFt, rng, groundAt: (x, z) => t.groundAt(wx(x, z), wz(x, z)) - y0, surfaceAt: (x, z) => phys(t.surfaceAt(wx(x, z), wz(x, z))),
    solidAt: (x, y, z) => { const n = t.solidAt(wx(x, z), y0 + y, wz(x, z)); return n && [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; } });
  const P = r.pts.map(p => ({ x: wx(p.p[0], p.p[2]), y: y0 + p.p[1], z: wz(p.p[0], p.p[2]), hit: p.hit })), e = P.at(-1); return { P, end: [e.x, e.z], surf: t.surfaceAt(e.x, e.z), hit: P.some(p => p.hit), r };
}
const DR = { Speed: 167, VLA: 10.9, TotalSpin: 2686 }, H3 = { Speed: 146, VLA: 10.2, TotalSpin: 4437 }, I4 = { Speed: 137, VLA: 11, TotalSpin: 4836 };
const target = (n, name) => { const q = HOLES[n - 1].targets.find(t => t.name === name); return [q.x, q.z]; };

test('nine holes, par 36 (3 4 5 4 5 4 4 3 4), four tee sets, the tips switched off', () => {
  assert.deepEqual(HOLES.map(h => h.par), [3, 4, 5, 4, 5, 4, 4, 3, 4]); assert.equal(COURSE.theme, 'karst');
  for (const h of HOLES) { for (let i = 1; i < SETS.length; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.ok(h.tips.yards > h.yards.marlin && !(COURSE.tipsSet.id in h.tees)); }
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway, at both tides', () => {
  for (const TT of [T, HIGH]) HOLES.forEach((h, k) => { const t = TT[k];
    for (const [id, p] of Object.entries(h.tees)) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 45; y += 2) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: rock ${y} m over the tee`); }
    assert.equal(h.green.pins.length, 4, h.name);
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.n === 3 && TT === HIGH ? HT : h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`);
  });
});
test('Two Shorelines: one bunker cuts the upper fairway, so you lay up to about 185; a drive pushed along the cliff leaves 140 to 150', () => {
  const h = HOLES[1], t = T[1], tee = h.tees.marlin, up = target(2, 'Short of the sand'), low = target(2, 'Along the cliff'), left = p => dist(p, h.pin) / YD; const far = h.bunkers.filter(b => dist([b.x, b.z], h.pin) > 40); assert.equal(far.length, 1);      // the others stand by the green
  const b = far[0]; assert.ok(t.groundAt(...up) - t.groundAt(...low) > 8, 'one stands over the other'); assert.ok(dist([b.x, b.z], low) > 45, 'no sand trap below');
  assert.ok(Math.abs(left(up) - 187) < 8, `the lay-up leaves ${left(up).toFixed(0)}`);
  for (let x = -14; x <= 8; x += 2) { let sand = 0; for (let z = -285; z <= -225; z++) if (t.surfaceAt(x, z) === 'sand') sand++; assert.ok(sand > 20, `a way through at x ${x}: ${sand} m of sand`); }
  assert.equal(shoot(t, tee, [0, -250], DR).surf, 'sand', 'a full tour drive up top finds it');
  const s = shoot(t, tee, low, DR); assert.equal(s.surf, 'fairway'); assert.ok(left(s.end) > 138 && left(s.end) < 153, `the push leaves ${left(s.end).toFixed(0)}`);
  assert.ok(left(target(2, 'The wide beach')) > 210, 'the easy way down there is a long way out');
});
test('the Keyhole: a tour drive goes through the window and gets to the green; a ball at the wall stops there', () => {
  const h = HOLES[3], s = shoot(T[3], h.tees.marlin, h.pin, DR); assert.ok(!s.hit, 'clean through'); assert.ok(dist(s.end, h.pin) < 25, `${dist(s.end, h.pin).toFixed(0)} m from the pin`);
  assert.ok(s.P.some(p => [...Array(20)].some((_, i) => T[3].solidAt(p.x, p.y + 4 + i * 3, p.z))), 'there is rock over the ball on the way');
});
test('the Blue Hole: a drive to the side, then a hybrid over the water to the green, either way round', () => {
  const h = HOLES[4]; for (const side of ['Right of the hole', 'Left of the hole']) { const d = shoot(T[4], h.tees.marlin, target(5, side), DR); assert.equal(d.surf, 'fairway', side); const s = shoot(T[4], d.end, h.pin, H3); assert.ok(dist(s.end, h.pin) < 30, `${side}: ${dist(s.end, h.pin).toFixed(0)} m`); assert.ok(s.P.some(p => T[4].surfaceAt(p.x, p.z) === 'water'), 'over the hole'); }
});
test('the Hong: the second goes through the cave under its roof and finishes by the green', () => {
  const h = HOLES[8], s = shoot(T[8], target(9, 'The beach'), h.pin, I4); assert.ok(!s.hit, 'nothing touched'); assert.ok(dist(s.end, h.pin) < 25); assert.ok(s.P.some(p => [...Array(25)].some((_, i) => T[8].solidAt(p.x, p.y + 3 + i * 3, p.z))), 'the roof is over it');
});
test('the nine uses every level: the sea, the old shoreline, the top of the island, a sinkhole', () => {
  const g = HOLES.map((h, k) => T[k].groundAt(...h.pin) + h.frame.base); assert.ok(g[2] < 7 && g[3] < 7 && g[8] < 7); assert.ok(g[1] > 12 && g[1] < 17); assert.ok(g[5] > 46 && g[6] > 46);
  const t = HOLES.map((h, k) => T[k].groundAt(...h.tees.marlin) + h.frame.base); assert.ok(g[5] - t[5] > 40, 'the 6th climbs'); assert.ok(t[7] - g[7] > 44, 'the 8th drops');
});
test('the shafts on the 7th go through to the sea, and the jungle and the tower tops are lost balls', () => {
  const h = HOLES[6], t = T[6], F = h.field; let wet = 0; for (let k = 0; k < F.h.length; k++) if (F.h[k] + h.frame.base < 0.3) wet++; assert.ok(wet > 300); assert.ok(F.codes.includes('void') && F.s.includes(F.codes.indexOf('void')));
  for (const q of h.targets) if (!q.pin) assert.ok(t.groundAt(q.x, q.z) + h.frame.base > 44);
});
test('high tide cuts the Serpent into islands; it has its own targets', () => {
  const wet = t => { let n = 0; const h = HOLES[2], F = h.field; for (let j = 0; j < F.nz; j += 2) for (let i = 0; i < F.nx; i += 2) { const k = j * F.nx + i; if (F.codes[F.s[k]] === 'fairway' && t.surfaceAt(F.x0 + i * F.cell, F.z0 + j * F.cell) === 'water') n++; } return n; };
  assert.equal(wet(T[2]), 0, 'dry at low tide'); assert.ok(wet(HIGH[2]) > 40, `${wet(HIGH[2])} cells of fairway under the sea`); assert.notDeepEqual(HT.map(q => q.name), HOLES[2].targets.map(q => q.name));
});
test('every hole has its sand idea written down, and two have none', () => {
  for (const h of HOLES) assert.ok(h.idea.length === 2 && h.idea[1].length > 40, h.name); assert.deepEqual(HOLES.filter(h => !h.bunkers.length).map(h => h.n), [1, 8]);
});
test('the picture files are there and whole', () => {
  const dir = new URL('../assets/karst/', import.meta.url); let sum = 0;
  for (const f of ['land.bin', ...HOLES.map(h => `hole-${h.n}.bin`)]) { const z = fs.readFileSync(new URL(f, dir)); sum += z.length; const b = zlib.gunzipSync(z), n = b.readUInt32LE(0), j = JSON.parse(b.subarray(4, 4 + n)); if (f !== 'land.bin') assert.ok(j.mesh.some(m => m.k === 'rock') && j.mask && j.bed && j.light && j.props.far, f); }
  assert.ok(sum < 12e6, `${(sum / 1e6).toFixed(1)} MB`);
});
