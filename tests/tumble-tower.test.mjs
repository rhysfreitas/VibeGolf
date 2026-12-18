// Tumble Tower: the rules (tumble-logic.js) and the physics (tumble/sim.js, cannon-es).
// The slow odds runs live in tools/minigames/knock-down/odds.mjs; these are the quick checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as TL from '../src/minigames/tumble-logic.js';
import { createSim } from '../src/minigames/tumble/sim.js';
import { PADS } from '../src/minigames/tumble/mine.js';

const seeded = (s = 1) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
const AM = TL.DIFFICULTIES.find(d => d.id === 'amateur');

test('builds: every tier has builds, every build has goblins and a best way in', () => {
  for (const t of [1, 2, 3, 4]) assert.ok(TL.BUILDS.some(b => !b.set && b.tier === t), `tier ${t}`);
  assert.ok(TL.SETS.length >= 3);
  for (const B of TL.BUILDS) {
    assert.ok(B.goblins >= 1, B.id); assert.equal(B.pieces.filter(p => p.m === 'goblin').length, B.goblins, B.id);
    assert.ok(B.pieces[B.weak], `${B.id} weak`); assert.notEqual(TL.wayName(B.pieces[B.weak]), 'the build', B.id);
  }
});

test('deck: small builds first, a set piece every fifth from the 10th, no build twice running', () => {
  assert.deepEqual([0, 1, 2, 3, 5, 6, 8, 9, 10, 14, 19].map(TL.tierAt), [1, 1, 1, 2, 2, 3, 3, 5, 4, 5, 5]);
  const d = TL.createDeck(seeded(7)); let last = null;
  for (let n = 0; n < 30; n++) { const B = d.next(n); assert.equal(B.set ? 5 : B.tier, TL.tierAt(n), `build ${n}`); assert.notEqual(B.id, last); last = B.id; }
  const r = TL.raceBuilds(seeded(3)); assert.equal(r.length, 3); assert.deepEqual(r.map(b => b.tier), [2, 2, 3]);
});

test('pads: tier 1 on the spur, never the same pad twice running', () => {
  const rnd = seeded(11);
  for (let i = 0; i < 20; i++) assert.equal(PADS[TL.padFor(1, null, rnd)].id, 'spur');
  let last = 0; for (let i = 0; i < 40; i++) { const p = TL.padFor(4, last, rnd); assert.notEqual(p, last); last = p; }
});

test('ball bank: 8 to start, a clear +2 (one-ball +3), one fewer from the 6th build, never under 1', () => {
  assert.equal(TL.BANK.start, 8);
  assert.equal(TL.refund(0, false), 2); assert.equal(TL.refund(0, true), 3);
  assert.equal(TL.refund(5, false), 1); assert.equal(TL.refund(5, true), 2); assert.equal(TL.refund(40, false), 1);
});

test('sizing: every build fits its pad at every level, and easier levels draw it bigger', () => {
  for (const B of TL.BUILDS) {
    let prev = Infinity;
    for (const L of TL.DIFFICULTIES) { const S = TL.sized(B, L); assert.ok(S.half * S.k <= TL.HW - 2.5 + 1e-9, `${B.id} ${L.id}`); assert.ok(S.k <= prev + 1e-9); prev = S.k; }
  }
  const S = TL.sized(TL.BUILDS[0], AM); S.pieces[0].pos[0] += 99; assert.notEqual(TL.BUILDS[0].pieces[0].pos[0], S.pieces[0].pos[0]);   // a copy
});

test('arrive: a flight into the pad comes in at its front; one into the hill short of it is null', () => {
  const pad = { x: 0, y: 10, d: 120, id: 'x' }, S = TL.sized(TL.BUILDS[0], AM);
  const line = (y0, y1) => Array.from({ length: 60 }, (_, i) => ({ t: i * 0.05, p: [0, y0 + (y1 - y0) * i / 59, -i * 2.5] }));
  const A = TL.arrive(line(14, 12), pad, S); assert.ok(A); const [u, h, w] = A.pos; assert.ok(Math.abs(u) < 1 && w < -TL.HD + 3 && h > 0); assert.ok(A.vel[2] > 0);
  assert.equal(TL.arrive(line(14, -60).map(q => ({ ...q, p: [q.p[0], q.p[1], q.p[2] * 0.6] })), pad, S), null);
});

const fireAt = (sim, S, i, speed = 40) => {
  const a = TL.aimNow(sim, S, i), from = [a[0], a[1] + 1.5, -TL.HD - 4], d = a.map((v, j) => v - from[j]), l = Math.hypot(...d);
  sim.fire(from, d.map(v => v / l * speed));
};

test('physics: every build stands when left alone', () => {
  for (const B of TL.BUILDS) {
    const S = TL.sized(B, AM), sim = createSim(S); sim.run(2.5);
    assert.equal(sim.left().length, B.goblins, `${B.id}: goblins`); assert.ok(sim.flat() < 0.1, `${B.id}: ${sim.flat()}`);
  }
});

test('physics: a ball on the best way in brings goblins out on every small build, most of them in all', () => {
  let out = 0, all = 0;
  for (const B of TL.BUILDS.filter(b => b.tier <= 2 && !b.set)) {
    const S = TL.sized(B, AM), sim = createSim(S); sim.run(0.5);
    fireAt(sim, S, TL.target(sim, S)); sim.run(8);
    const n = B.goblins - sim.left().length; assert.ok(n >= 1, `${B.id}: none out`); out += n; all += B.goblins;
  }
  assert.ok(out >= 0.5 * all, `${out} of ${all}`);
});
