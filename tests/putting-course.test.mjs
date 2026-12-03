// The putting course (claude/brief-putting-course.md): the baked ground against the plan book's landforms, the banks
// meeting the campus, the surfaces, the cups, and every hole of every routing holing out within the bar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { courseGround } from '../src/putting/course-ground.js';
import { CUPS, ROUTINGS, PAR, VMAX, STIMP } from '../src/putting/course-holes.js';
import { solvePutt, rollPutt, FT } from '../src/putting/putt.js';
import * as LF from '../tools/putting-course/landforms.mjs';

const G = courseGround(), L = LF.layout('peaks');
let seed = 7; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const worst = (x, z, r = 1) => { let m = G.slopeAt(x, z); for (let a = 0; a < 16; a++) for (const k of [0.35, 0.7, 1]) m = Math.max(m, G.slopeAt(x + Math.cos(a * Math.PI / 8) * r * k, z + Math.sin(a * Math.PI / 8) * r * k)); return m; };

test('the baked ground matches the plan book\'s landforms on the course (within 1 cm)', () => {
  let n = 0, worstD = 0;
  while (n < 1500) {
    const x = -206 + R() * 118, z = -62 + R() * 107;
    if (L.edgeDist(x, z) < -5) continue;
    worstD = Math.max(worstD, Math.abs(G.heightAt(x, z) - L.heightAt(x, z))); n++;
  }
  assert.ok(worstD < 0.01, `worst ${worstD.toFixed(4)} m`);
});

test('about 11,000 m² of putting surface, sunk below the campus; the banks meet the campus at 0 on the box\'s edges', () => {
  assert.ok(L.area > 10500 && L.area < 11500, `area ${L.area}`);
  const F = G.FIELD;
  for (let t = 0; t <= 1; t += 0.05) for (const [x, z] of [[F.x0 + 0.01, F.z0 + t * (F.z1 - F.z0)], [F.x1 - 0.01, F.z0 + t * (F.z1 - F.z0)], [F.x0 + t * (F.x1 - F.x0), F.z0 + 0.01], [F.x0 + t * (F.x1 - F.x0), F.z1 - 0.01]])
    assert.ok(Math.abs(G.heightAt(x, z)) < 0.005, `edge ${x.toFixed(1)}, ${z.toFixed(1)}: ${G.heightAt(x, z)}`);
  for (const c of Object.values(CUPS)) assert.ok(G.heightAt(...c.at) < -1, 'the course sits in a hollow');
});

test('surfaces: green, then the collar, the run-off, the banks, and the burn as water', () => {
  for (let i = 0; i < 2000; i++) {
    const x = -228 + R() * 162, z = -85 + R() * 152, e = G.edgeAt(x, z), s = G.surfaceAt(x, z);
    const want = e > 0 ? 'green' : e > -1.5 ? 'fringe' : e > -5.5 ? 'firstcut' : null;
    if (want) assert.equal(s, want, `${x}, ${z}`); else assert.ok(s === 'rough' || s === 'water', s);
  }
  const [bx, bz] = G.FIELD.burn[6];
  assert.equal(G.surfaceAt(bx, bz), 'water');
  const b = G.burnAt(bx, bz); assert.ok(G.heightAt(bx, bz) < b.y - 0.2, 'the burn\'s bed is under its water');
});

test('18 cups, each on the green and on 3% or less within 1 m', () => {
  assert.equal(Object.keys(CUPS).length, 18);
  for (const [n, c] of Object.entries(CUPS)) {
    assert.ok(G.edgeAt(...c.at) > 1.5, `cup ${n} on the green`);
    assert.ok(worst(...c.at) <= 0.03, `cup ${n}: ${(worst(...c.at) * 100).toFixed(1)}%`);
  }
});

test('three routings: the full 18 and long putts (par 36) and the quick nine (par 18), every cup once', () => {
  assert.equal(ROUTINGS.full.length, 18); assert.equal(ROUTINGS.long.length, 18); assert.equal(ROUTINGS.quick.length, 9);
  for (const k of ['full', 'long']) assert.deepEqual(ROUTINGS[k].map(h => h.cup).sort((a, b) => a - b), Array.from({ length: 18 }, (_, i) => i + 1));
  assert.equal(new Set(ROUTINGS.quick.map(h => h.cup)).size, 9);
  assert.equal(ROUTINGS.full.length * PAR, 36);
  const ft = r => r.reduce((s, h) => s + Math.hypot(CUPS[h.cup].at[0] - h.start[0], CUPS[h.cup].at[1] - h.start[1]), 0) / FT;
  assert.ok(ft(ROUTINGS.long) > ft(ROUTINGS.full) && ft(ROUTINGS.full) > ft(ROUTINGS.quick));
});

for (const k of ['full', 'quick', 'long']) {
  test(`${k}: every hole starts on the green and holes out at stimp ${STIMP.design} within the ${VMAX} m/s bar`, () => {
    for (const [i, h] of ROUTINGS[k].entries()) {
      const cup = CUPS[h.cup].at;
      assert.ok(G.edgeAt(...h.start) > 0.5, `${k} ${i + 1}: start on the green`);
      const sol = solvePutt({ from: h.start, cup, groundAt: G.heightAt, surfaceAt: G.surfaceAt, stimp: STIMP.design });
      assert.ok(sol.speed <= VMAX, `${k} ${i + 1}: ${sol.speed.toFixed(2)} m/s`);
      const r = rollPutt({ from: h.start, heading: sol.heading, speed: sol.speed, groundAt: G.heightAt, surfaceAt: G.surfaceAt, cup, stimp: STIMP.design });
      assert.equal(r.outcome, 'holed', `${k} ${i + 1} (cup ${h.cup})`);
    }
  });
}
