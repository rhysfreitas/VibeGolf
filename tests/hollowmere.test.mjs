// Hollowmere, laid into one solid cave (cavern.js): the course data, the ground and the rock from the volume, and the
// shots each hole is built round, flown in the game's own physics.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/physics.js';
import { CLUBS } from '../src/world/clubs.js';
import { createTerrain } from '../src/course/terrain.js';
import { lineProj } from '../src/course/terrain.js';
import { HOLES, COURSE } from '../src/course/hollowmere.js';

const T = HOLES.map(h => createTerrain(h)), club = id => { const c = CLUBS.find(c => c.id === id); return { Speed: c.Speed, VLA: c.VLA, TotalSpin: c.TotalSpin }; };
const yd = m => m / 0.9144, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const phys = s => (s === 'tee' || s === 'fringe' ? 'fairway' : s === 'void' ? 'rough' : s);
// a straight shot from a spot at another, still air, the cave solid; rng 0.99: no wall soaks the ball (0: every wall does)
function shoot(t, from, to, shot, rng = () => 0.99) {
  const o = { x: from[0], y: t.groundAt(from[0], from[1]), z: from[1] }, yaw = Math.atan2(to[0] - o.x, -(to[1] - o.z)), c = Math.cos(yaw), s = Math.sin(yaw);
  const wx = (x, z) => o.x + x * c - z * s, wz = (x, z) => o.z + x * s + z * c;
  const r = simulate({ HLA: 0, SpinAxis: 0, ...shot }, {
    groundAt: (x, z, y) => { const g = t.groundAt(wx(x, z), wz(x, z), y === undefined ? undefined : y + o.y); return g === null ? null : g - o.y; },
    surfaceAt: (x, z, y) => phys(t.surfaceAt(wx(x, z), wz(x, z), y === undefined ? undefined : y + o.y)),
    solidAt: (x, y, z) => { const n = t.solidAt(wx(x, z), o.y + y, wz(x, z)); if (!n) return null; const m = [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c]; m.soak = n.soak; return m; },
    voidY: t.voidY - o.y, altFt: 0, rng,
  });
  const P = r.pts.map(p => ({ x: wx(p.p[0], p.p[2]), y: o.y + p.p[1], z: wz(p.p[0], p.p[2]), hit: p.hit, phase: p.phase })), i = P.findIndex((p, k) => k > 5 && p.phase !== 'flight'), e = P.at(-1), l = P[i < 0 ? P.length - 1 : i];
  return { P, land: [l.x, l.z], landY: l.y, end: [e.x, e.z], endY: e.y, surf: t.surfaceAt(e.x, e.z, e.y), rock: r.rockHits || 0, carry: yd(dist([l.x, l.z], from)) };
}

test('nine holes, par 36, in an order no other course uses; four tee sets', () => {
  assert.equal(HOLES.map(h => h.par).join(''), '435445344');
  assert.equal(COURSE.theme, 'cave');
  for (const h of HOLES) for (const s of COURSE.teeSets) assert.ok(h.tees[s.id] && h.yards[s.id] > 50, `${h.name} ${s.id}`);
});

test('card yardages follow the line; tees get shorter', () => {
  for (const h of HOLES) {
    const ids = COURSE.teeSets.map(s => s.id), L = h.line;
    for (const id of ids) { let d = dist(h.tees[id], L[1]); for (let i = 2; i < L.length; i++) d += dist(L[i - 1], L[i]); assert.ok(Math.abs(yd(d) - h.yards[id]) < 3, `${h.name} ${id}: ${yd(d).toFixed(0)} on the ground, ${h.yards[id]} on the card`); }
    for (let i = 1; i < ids.length; i++) assert.ok(h.yards[ids[i]] < h.yards[ids[i - 1]], `${h.name} ${ids[i]}`);
  }
});

test('every tee and pin is on its ground, in the open, level enough, with the roof well up', () => {
  HOLES.forEach((h, k) => {
    const t = T[k];
    for (const [id, [x, z]] of Object.entries(h.tees)) {
      const g = t.groundAt(x, z); assert.equal(t.surfaceAt(x, z), 'tee', `${h.name} ${id}`);
      assert.equal(t.solidAt(x, g + 2, z), null, `${h.name} ${id} is inside rock`);
      const c = t.cave.ceilingAt(x, z); assert.ok(c === null || c - g > 45, `${h.name} ${id}: roof ${c && (c - g).toFixed(0)} m up`);
      for (const R of t.rocks) assert.ok(Math.hypot(R.x - x, R.z - z) > 7, `${h.name} ${id}: a stone on the tee`);
      for (const p of t.trees) assert.ok(Math.hypot(p.x - x, p.z - z) > 6, `${h.name} ${id}: a tree on the tee`);
    }
    for (const [x, z] of h.green.pins) {
      assert.equal(t.surfaceAt(x, z), 'green', h.name); const s = t.slopeAt(x, z); assert.ok(Math.hypot(s.x, s.z) <= 0.03, `${h.name} pin ${(100 * Math.hypot(s.x, s.z)).toFixed(1)}%`);
      assert.equal(t.solidAt(x, t.groundAt(x, z) + 2, z), null, h.name);
    }
    for (const q of h.targets) if (!q.pin) assert.equal(t.surfaceAt(q.x, q.z), 'fairway', `${h.name}: ${q.name}`);
  });
});

test('2, the Geode: a 3 hybrid or a 5 wood from the back, and the crystal wall gives a ball back', () => {
  const h = HOLES[1], t = T[1], pin = h.pin;
  assert.ok(h.yards.eagle >= 215 && h.yards.eagle <= 240, `${h.yards.eagle} yd`);
  for (const id of ['3H', '5W']) { const r = shoot(t, h.tees.eagle, pin, club(id)); assert.ok(r.surf === 'green' && yd(dist(r.end, pin)) < 15 && !r.rock, `${id} ends ${yd(dist(r.end, pin)).toFixed(0)} yd away on ${r.surf}`); }
  const long = shoot(t, h.tees.eagle, pin, club('DR')); assert.ok(long.rock > 0 || dist(long.end, pin) < 40, 'the driver meets the wall'); assert.ok(yd(dist(long.end, pin)) < 45, `and stays in the geode: ${yd(dist(long.end, pin)).toFixed(0)} yd`);
});

test('3, the Hollow: over the chasm is a fairway wood; short of it is in the Deep', () => {
  const h = HOLES[2], t = T[2], a = [h.targets[0].x, h.targets[0].z];
  let lost = 0; for (let i = 0; i <= 100; i++) { const x = a[0] + (h.pin[0] - a[0]) * i / 100, z = a[1] + (h.pin[1] - a[1]) * i / 100; if (t.surfaceAt(x, z) === 'water') lost++; }
  assert.ok(lost > 15, `${lost}% of the short way is over the Deep`);
  const r = shoot(t, h.tees.eagle, a, club('DR')); assert.equal(r.surf, 'fairway'); assert.equal(r.rock, 0);
  assert.ok(t.groundAt(...h.tees.eagle) - t.groundAt(...h.pin) > 35, 'off the gallery, down to the floor');
});

test('6, the Last Roof: the holes in the plateau lose a ball, the strip between them holds one', () => {
  const h = HOLES[5], t = T[5], s = h.targets.find(q => q.name === 'The strip');
  assert.equal(t.surfaceAt(s.x, s.z), 'fairway');
  const F = h.field; let lost = 0; for (const c of F.m) if (c === 9) lost++; assert.ok(lost > 9000, `${lost} square metres of holes`);
  const tee = t.groundAt(...h.tees.eagle), low = F.h.reduce((a, v) => Math.min(a, v), 1e9); assert.ok(tee - low > 120, 'the cave floor far below shows through');
});

test('7, Through the Roof: a wedge drops through to the green, a longer club stays up on the roof', () => {
  const h = HOLES[6], t = T[6];
  const w = shoot(t, h.tees.eagle, h.pin, club('52°')); assert.ok(w.landY < -70, 'down in the cave'); assert.ok(yd(dist(w.end, h.pin)) < 25 && ['green', 'fairway', 'fringe', 'waste'].includes(w.surf), `ends ${yd(dist(w.end, h.pin)).toFixed(0)} yd away on ${w.surf}`);
  const i = shoot(t, h.tees.eagle, h.pin, club('6i')); assert.ok(i.landY > -20 && i.endY > -20, `the 6 iron lands on the roof (${i.landY.toFixed(0)} m)`);
  assert.ok(t.groundAt(h.pin[0], h.pin[1] - 25, 5) - t.groundAt(h.pin[0], h.pin[1] - 25) > 55, 'two levels over the back of the green');
});

test('8 and 9: the lake is a stroke, and a drive through the eye meets no rock', () => {
  const b = HOLES[7], tb = T[7], q = b.targets.find(q => q.bold); let wet = 0;
  for (let i = 0; i <= 100; i++) if (tb.surfaceAt(b.tees.eagle[0] + (q.x - b.tees.eagle[0]) * i / 100, b.tees.eagle[1] + (q.z - b.tees.eagle[1]) * i / 100) === 'water') wet++;
  assert.ok(wet > 20, `${wet}% of the bold line is lake`);
  const h = HOLES[8], t = T[8], r = shoot(t, h.tees.eagle, h.pin, club('DR')); assert.equal(r.rock, 0, 'through the eye'); assert.ok(yd(dist(r.end, h.pin)) < 60, `${yd(dist(r.end, h.pin)).toFixed(0)} yd left`);
  let wall = 0; const [ax, az] = h.tees.eagle; for (let s = 0.3; s < 0.7; s += 0.01) for (const o of [-34, 34]) { const x = ax + (h.pin[0] - ax) * s + o, z = az + (h.pin[1] - az) * s; if (t.solidAt(x, t.groundAt(x, z) + 25, z)) wall++; } assert.ok(wall > 0, 'the wall stands either side of it');
});

test('the usual drive on every par 4 and 5 meets no rock and stays out of trouble', () => {
  HOLES.forEach((h, k) => {
    if (h.par < 4) return; const q = h.targets[0];
    const ids = ['DR', '3W', '5W', '3H', '4i', '5i', '6i', '7i'], d = yd(dist(h.tees.eagle, [q.x, q.z]));
    const ok = ids.filter(id => { const r = shoot(T[k], h.tees.eagle, [q.x, q.z], club(id)); return !r.rock && ['fairway', 'firstcut', 'rough'].includes(r.surf); });
    assert.ok(ok.length >= 3, `${h.name} (${d.toFixed(0)} yd to ${q.name}): only ${ok.join(', ') || 'none'} clean`);
  });
});

test('walls soak: a ball flown into one often drops at its foot; the ground meets every hole\'s own edges', () => {
  const h = HOLES[1], t = T[1], r = shoot(t, h.tees.eagle, [h.tees.eagle[0] - 100, h.tees.eagle[1]], club('7i'), () => 0);
  assert.ok(dist(r.end, h.tees.eagle) < 75, `a 7 iron at the wall 40 m away ends ${dist(r.end, h.tees.eagle).toFixed(0)} m off`);
  for (const [k, g] of HOLES.entries()) for (const v of g.field.h) assert.ok(Number.isFinite(v), `${HOLES[k].name}: no holes in the ground`);
  assert.ok(lineProj(h.line, ...h.pin).d < 1);
});
