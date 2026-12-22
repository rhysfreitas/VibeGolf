// Red Mesa: the sampled land, the course data, the levels the nine uses, the shots its features ask for (the
// arch everyone plays through, the gap in the split butte, the second under the great arch), and its picture files.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simulate } from '../src/physics.js';
import { createTerrain } from '../src/course/terrain.js';
import { HOLES, COURSE } from '../src/course/canyon.js';
import { windVector, windInShot, suggestTee, rollWind, holeWind } from '../src/course/conditions.js';

const SETS = COURSE.teeSets.map(s => s.id), T = HOLES.map(createTerrain), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), YD = 0.9144;
const phys = s => (s === 'tee' || s === 'fringe' || s === 'fairway' ? 'fairway' : s === 'void' ? 'rough' : s);
function shoot(t, from, to, ball) {   // flown as the game flies it: 5,200 ft, rock and walls solid
  const y0 = t.groundAt(...from), yaw = Math.atan2(to[0] - from[0], -(to[1] - from[1])), c = Math.cos(yaw), s = Math.sin(yaw), wx = (x, z) => from[0] + x * c - z * s, wz = (x, z) => from[1] + x * s + z * c;
  const r = simulate({ HLA: 0, SpinAxis: 0, ...ball }, { altFt: COURSE.altFt, rng: () => 0.99, voidY: t.voidY - y0,
    groundAt: (x, z) => { const g = t.groundAt(wx(x, z), wz(x, z)); return g === null ? null : g - y0; }, surfaceAt: (x, z) => phys(t.surfaceAt(wx(x, z), wz(x, z))),
    solidAt: (x, y, z) => { const n = t.solidAt(wx(x, z), y0 + y, wz(x, z)); return n && [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; } });
  const P = r.pts.map(p => ({ x: wx(p.p[0], p.p[2]), y: y0 + p.p[1], z: wz(p.p[0], p.p[2]), d: Math.hypot(p.p[0], p.p[2]), hit: p.hit })); return { P, end: [P.at(-1).x, P.at(-1).z], r };
}
const W3 = { Speed: 158, VLA: 9.2, TotalSpin: 3655 }, I7 = { Speed: 120, VLA: 16.3, TotalSpin: 7097 }, DR = { Speed: 167, VLA: 10.9, TotalSpin: 2686 };

test('nine holes, par 36 (4 5 4 3 4 4 5 3 4), four tee sets, the tips switched off', () => {
  assert.deepEqual(HOLES.map(h => h.par), [4, 5, 4, 3, 4, 4, 5, 3, 4]); assert.equal(COURSE.theme, 'canyon'); assert.equal(COURSE.altFt, 5200);
  assert.equal(HOLES.reduce((s, h) => s + h.yards.canyon, 0), 3505);
  for (const h of HOLES) { for (let i = 1; i < SETS.length; i++) assert.ok(h.yards[SETS[i]] < h.yards[SETS[i - 1]], `${h.name} ${SETS[i]}`); assert.ok(h.tips.yards > h.yards.canyon && !(COURSE.tipsSet.id in h.tees)); }
});
test('tees are tees with nothing over them, pins are on the green at 3% or less, targets are on fairway', () => {
  HOLES.forEach((h, k) => { const t = T[k];
    for (const [id, p] of Object.entries(h.tees)) { assert.equal(t.surfaceAt(...p), 'tee', `${h.name} ${id}`); const g = t.groundAt(...p); for (let y = 1; y < 45; y += 2) assert.ok(!t.solidAt(p[0], g + y, p[1]), `${h.name} ${id}: rock ${y} m over the tee`); }
    assert.equal(h.green.pins.length, 4, h.name);
    for (const p of h.green.pins) { assert.equal(t.surfaceAt(...p), 'green', h.name); const s = t.slopeAt(p[0], p[1], 1); assert.ok(Math.hypot(s.x, s.z) <= 0.031, `${h.name} pin ${p}: ${(Math.hypot(s.x, s.z) * 100).toFixed(1)}%`); }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name} ${q.name}`);
  });
});
test('the nine uses every level of the place: the rim, the old river bed, the river', () => {
  const g = HOLES.map((h, k) => T[k].groundAt(...h.pin) + h.frame.base);   // over the river
  assert.ok(g[1] > 30 && g[1] < 45 && g[2] < 45 && g[3] < 45, 'the 2nd, 3rd and 4th finish on the bench'); assert.ok(g[4] < 9 && g[6] < 9, 'the 5th and 7th finish by the river'); assert.ok(g[0] > 60 && g[8] > 60, 'the 1st and 9th on the rim');
  const t = HOLES.map((h, k) => T[k].groundAt(...h.tees.canyon) + h.frame.base);
  assert.ok(t[6] - g[6] > 60, 'the 7th drops off the rim'); assert.ok(g[5] - t[5] > 38, 'the 6th climbs the ridge');
});
test('over the edge is gone on the holes above the gorge; on the river holes the canyon floor plays', () => {
  for (const n of [1, 2, 9]) { const F = HOLES[n - 1].field; T[n - 1]; assert.ok(F.h.some(Number.isNaN), `hole ${n} has open air`); }
  for (const n of [5, 6, 7]) assert.ok(!HOLES[n - 1].field.h.some(Number.isNaN), `hole ${n}: the floor is the hole`);
  assert.ok(T[0].voidY > -90, 'the fall ends at the floor you can see');
});
test('the Window: a 7 iron goes through it and finishes near the pin', () => {
  const h = HOLES[3], a = h.rocks.find(r => r.type === 'arch'); assert.ok(a);
  const s = shoot(T[3], h.tees.canyon, h.pin, { ...I7, Speed: 116 }); assert.ok(!s.P.some(p => p.hit === 'solid'), 'clean through'); assert.ok(dist(s.end, h.pin) < 22, `${dist(s.end, h.pin).toFixed(0)} m from the pin`);
  const at = s.P.find(p => dist([p.x, p.z], h.tees.canyon) >= dist([a.x, a.z], h.tees.canyon)); assert.ok(at.y - T[3].groundAt(a.x, a.z) < a.h - 6, 'under the crown with room');
});
test('the Dead River: a tour drive clears the gap in the split butte and gets to the green', () => {
  const h = HOLES[2], s = shoot(T[2], h.tees.canyon, h.pin, DR); assert.ok(dist(s.end, h.pin) < 45, `${dist(s.end, h.pin).toFixed(0)} m from the pin`);
});
test('the Great Arch: a 3 wood from the low fairway carries the river under the arch', () => {
  const h = HOLES[6], t = T[6], low = h.targets[0], from = [low.x, low.z], a = h.rocks.find(r => r.type === 'arch' && r.w > 150); assert.ok(a);
  const s = shoot(t, from, h.pin, W3); assert.ok(!s.P.slice(0, s.r.landIdx).some(p => t.solidAt(p.x, p.y, p.z)), 'nothing touched'); assert.ok(dist(s.end, h.pin) < 60, `${dist(s.end, h.pin).toFixed(0)} m short`);
  assert.equal(t.surfaceAt(h.targets[1].x, h.targets[1].z), 'fairway'); assert.ok(t.groundAt(h.targets[1].x, h.targets[1].z) - t.groundAt(low.x, low.z) > 8, 'the high side stands over the low one');
});
test("World's End has a way across for everyone: down onto the slide and up the other side, all of it mown", () => {
  const h = HOLES[8], t = T[8], s = h.targets.find(q => q.name === 'The slide'), rim = h.targets[0]; assert.ok(t.groundAt(rim.x, rim.z) - t.groundAt(s.x, s.z) > 12);
  assert.ok(dist([rim.x, rim.z], [s.x, s.z]) < 160 * YD);
});
test('every hole has its sand idea written down, and one has none', () => {
  for (const h of HOLES) assert.ok(h.idea.length === 2 && h.idea[1].length > 40, h.name); assert.equal(HOLES.filter(h => !h.bunkers.length).length, 1);
  assert.ok(HOLES[4].field.codes.includes('waste'));
});
test('the picture files are there and whole', () => {
  const dir = new URL('../assets/canyon/', import.meta.url); let sum = 0;
  for (const f of ['land.bin', ...HOLES.map(h => `hole-${h.n}.bin`)]) { const z = fs.readFileSync(new URL(f, dir)); sum += z.length; const b = zlib.gunzipSync(z), n = b.readUInt32LE(0), j = JSON.parse(b.subarray(4, 4 + n)); if (f !== 'land.bin') assert.ok(j.chunks.length > 100 && j.mask && j.light, f); }
  assert.ok(sum < 12e6, `${(sum / 1e6).toFixed(1)} MB`);
});

test('wind: bearings map into the hole and the shot frames', () => {
  const head = windVector({ mph: 10, from: 0 }, 0); // north wind, hole plays north
  assert.ok(head.z > 4.4 && Math.abs(head.x) < 1e-9, 'into your face');
  const cross = windVector({ mph: 10, from: 270 }, 0); // west wind, hole plays north: left to right
  assert.ok(cross.x > 4.4);
  const turned = windInShot(cross, Math.PI / 2); // aiming right (east): now a tailwind
  assert.ok(turned.z < -4.4);
  const roll = rollWind({ wind: 'breezy', windFrom: 225 }, () => 0.5);
  assert.equal(roll.from, 225); assert.ok(roll.mph >= 8 && roll.mph <= 14);
  assert.equal(holeWind(rollWind({ wind: 'calm' }), 3).mph, 0);
});

test('tee suggestion follows the median drive', () => {
  const sets = COURSE.teeSets;
  assert.equal(suggestTee(sets, []).id, 'mesa');
  assert.equal(suggestTee(sets, [270, 280, 250, 265]).id, 'canyon');
  assert.equal(suggestTee(sets, [230, 240, 200]).id, 'mesa');
  assert.equal(suggestTee(sets, [190, 200, 210]).id, 'sage');
  assert.equal(suggestTee(sets, [150, 170, 160]).id, 'lizard');
});

test('the first Red Mesa is retired: its address opens this course, and nothing of it is left on the menus', () => {
  const read = f => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'); assert.match(read('src/course/main.js'), /redmesa: 'canyon'/); assert.equal(COURSE.name, 'Red Mesa');
  for (const f of ['courses.html', 'src/menu-bg.js']) assert.ok(!/['=]redmesa\b/.test(read(f)), f); assert.ok(!fs.existsSync(new URL('../src/course/red-mesa.js', import.meta.url)));
});
