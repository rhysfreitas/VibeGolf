// The drills green's shapes: random landforms within the severity's limits, the named shapes, the drills calling the
// shape, and the nine holes that never move.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as D from '../src/putting/drills-green.js';
import { rollPutt } from '../src/putting/putt.js';

const SEEDS = [1, 2, 3, 5, 8, 13, 21, 34];
const cupSlope = (S, c) => D.slopeAt(c.x, c.z, S).s;
const onCircle = (S, c) => (c.n === 2 || c.n === 3) && S.drills.includes('circles');

test('the green: about 1,300 m², the nine holes on it, 2 m or more in from the edge', () => {
  const a = D.area(); assert.ok(a > 1250 && a < 1360, `area ${a}`);
  assert.equal(D.CUPS.length, 9);
  for (const c of D.CUPS) assert.ok(D.edgeDist(c.x, c.z) > 1.8, `cup ${c.n}`);
});

test('a seed always makes the same shape; different seeds make different ones', () => {
  const a = D.makeShape({ seed: 11 }), b = D.makeShape({ seed: 11 }), c = D.makeShape({ seed: 12 });
  assert.deepEqual(a.pieces, b.pieces); assert.equal(D.difference(a, b), 0);
  assert.ok(D.difference(a, c) > 0.05);
});

for (const sev of ['gentle', 'tour', 'wild']) {
  test(`${sev}: off the faces under the limit, every hole on 3% or less, the holes never move`, () => {
    const lim = D.SEVERITY[sev].maxSlope;
    for (const seed of SEEDS) {
      const S = D.makeShape({ seed, severity: sev });
      assert.ok(D.maxSlope(S, 0.75).s <= lim + 0.002, `seed ${seed}: ${S.maxSlope}`);
      assert.deepEqual(S.cups, D.CUPS.map(c => [c.x, c.z]));
      for (const c of D.CUPS) assert.ok(cupSlope(S, c) <= 0.03, `seed ${seed} cup ${c.n}: ${(cupSlope(S, c) * 100).toFixed(1)}%`);
      for (const c of D.CUPS) assert.ok(!D.isFace(c.x, c.z, S), `seed ${seed}: cup ${c.n} on a face`);
    }
  });
}

test('pieces are no narrower than the actuators can make (about 4 m), one face-maker a shape at most', () => {
  let faces = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const S = D.makeShape({ seed });
    const fm = S.pieces.filter(f => f.k === 'tier' || f.k === 'shelf').length; assert.ok(fm <= 1); faces += fm;
    for (const f of S.pieces) {
      if (f.k === 'mound') assert.ok(Math.min(f.sa, f.sb) >= 2.4);
      if (f.k === 'ridge') assert.ok(f.s >= 2.2);
      if (f.k === 'tier' || f.k === 'shelf') assert.ok(f.w >= 2.8);
    }
  }
  assert.ok(faces >= 12, `tiers and shelves turn up often enough (${faces} of 40)`);
});

test('a new shape is redrawn when it is too like a recent one', () => {
  const A = D.makeShape({ seed: 3 }), B = D.makeShape({ seed: 3, recent: [A] });
  assert.ok(D.difference(A, B) > 0.05);
});

test('named shapes stay within Tour\'s limits with their holes on 3% or less', () => {
  for (const id of D.NAMED_IDS) {
    const S = D.namedShape(id, 'tour');
    assert.ok(S.maxSlope <= 0.057, `${id} ${S.maxSlope}`);
    for (const c of D.CUPS) assert.ok(cupSlope(S, c) <= 0.03, `${id} cup ${c.n}`);
  }
  assert.equal(D.maxSlope(D.namedShape('flat', 'tour')).s, 0);
});

test('the drills call the shape: the lane comes up level, the circles on a steady 2% and 4%', () => {
  for (const seed of [2, 7, 9]) {
    const P = D.makeShape({ seed, drill: 'pace' });
    for (let z = D.LANE.z0 - 0.5; z <= D.LANE.z0 + D.LANE.len; z += 1) for (const dx of [-1, 0, 1]) assert.ok(D.slopeAt(D.LANE.x + dx, z, P).s < 0.001, `seed ${seed} lane at ${z}`);
    const C = D.makeShape({ seed, drill: 'circle' });
    for (const c of D.CIRCLES) for (const r of D.RINGS) for (let a = 0; a < 6.3; a += 0.7) {
      const s = D.slopeAt(c.x + r * Math.cos(a), c.z + r * Math.sin(a), C).s;
      assert.ok(Math.abs(s - c.slope) < 0.001, `seed ${seed} ${c.id} ring ${r.toFixed(2)}: ${s}`);
    }
    for (const c of D.CUPS) if (!onCircle(C, c)) assert.ok(cupSlope(C, c) <= 0.03);
    assert.ok(Math.abs(cupSlope(C, D.CUPS[1]) - 0.02) < 0.001 && Math.abs(cupSlope(C, D.CUPS[2]) - 0.04) < 0.001);
  }
});

test('a reshape blends from one surface to the next', () => {
  const A = D.makeShape({ seed: 1 }), B = D.namedShape('tour', 'tour');
  assert.equal(D.blendHeight(3, 4, A, B, 0), D.heightAt(3, 4, A));
  assert.equal(D.blendHeight(3, 4, A, B, 1), D.heightAt(3, 4, B));
});

test('on Wild at its top green speed every putt comes to rest', () => {
  const S = D.makeShape({ seed: 5, severity: 'wild' }), stimp = D.SEVERITY.wild.maxStimp;
  for (const c of [D.CUPS[3], D.CUPS[6], D.CUPS[8]]) for (let a = 0; a < 6.3; a += 0.9) {
    const r = rollPutt({ from: [c.x, c.z], heading: a, speed: 2.2, groundAt: (x, z) => (D.onDeck(x, z) ? D.heightAt(x, z, S) : null), surfaceAt: (x, z) => D.surfaceAt(x, z) || 'rough', stimp, voidY: -5 });
    assert.ok(r.time < 39, `from cup ${c.n} heading ${a.toFixed(1)}: still rolling`);
  }
});
