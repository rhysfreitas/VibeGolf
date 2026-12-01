// The grander range (1 December 2026): the bay's between-shot sequence, the conditions, the reference shot and
// My game keeping conditioned shots out of the Bag.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBay, TIME } from '../src/range/bay.js';
import { DEFAULT, normalize, isSet, applyLie, envOf, refEnv, windOf, stamp, chipText, LIMITS } from '../src/range/conditions.js';
import { simulate } from '../src/physics.js';
import { practiceShots, bagStats } from '../src/mygame/stats.js';

// run the bay, checking the rule at every step: nothing moves once the ball is up
function run(bay, sec, events = {}) {
  let held = null, t = 0;
  for (let i = 0; i < sec * 60; i++, t += 1 / 60) {
    if (events[i]) events[i](bay);
    const before = bay.state; bay.step(1 / 60); const after = bay.state;
    if (before.ball > 0 && after.ball > 0) {
      assert.equal(after.angle, before.angle, `the carousel turned with the ball up at ${t.toFixed(2)} s`);
      assert.equal(after.up, before.up, `the deck tilted with the ball up at ${t.toFixed(2)} s`);
      assert.equal(after.side, before.side);
    }
    if (bay.ready && held == null) held = t;
  }
  return held;
}

test('between shots: pan, then tilt, then ball, about two seconds, and nothing moves once the ball is up', () => {
  const bay = createBay();
  assert.ok(bay.ready); assert.equal(bay.state.ball, 1);
  bay.shot(); assert.equal(bay.state.ball, 0); assert.ok(!bay.ready);
  bay.set({ surface: 'sand', up: 8, side: -4 });
  bay.step(1); assert.equal(bay.state.surface, 'fairway', 'nothing happens until next()');
  bay.next();
  const order = []; let last = '';
  for (let i = 0; i < 240; i++) { bay.step(1 / 60); if (bay.phase !== last) order.push(last = bay.phase); if (bay.ready) break; }
  assert.deepEqual(order, ['pan', 'tilt', 'raise', 'ready']);
  const s = bay.state;
  assert.equal(s.surface, 'sand'); assert.equal(s.angle, 180); assert.equal(s.up, 8); assert.equal(s.side, -4); assert.equal(s.ball, 1);
  assert.ok(Math.abs(TIME.pan + TIME.tilt + TIME.raise - 2) < 0.05, 'about two seconds in all');
  // the carousel takes the short way round (fairway → native is a quarter turn back, not three forward)
  const b2 = createBay(); b2.shot(); b2.set({ surface: 'desert' }); b2.next(); b2.step(TIME.pan / 2);
  assert.ok(b2.state.angle < 0 && b2.state.angle > -90);
});

test('a change while the ball is up lowers it first; changes mid-rise go back down', () => {
  const bay = createBay();
  run(bay, 7, { 5: b => b.set({ up: 12 }), 40: b => b.set({ surface: 'rough' }), 100: b => b.set({ side: 10, surface: 'fairway' }), 130: b => b.set({ up: -6 }) });
  assert.ok(bay.ready); assert.deepEqual([bay.state.surface, bay.state.up, bay.state.side], ['fairway', -6, 10]);
  // ready with the ball up, nothing changed: still
  const s = bay.state; bay.set({ surface: 'fairway', up: -6, side: 10 }); bay.step(1); assert.deepEqual(bay.state, s);
});

test('conditions: defaults, limits, the wind in the range frame and the recorder stamp', () => {
  assert.equal(isSet(DEFAULT), false); assert.equal(stamp(DEFAULT), null); assert.equal(chipText(DEFAULT), 'Flat · calm');
  const c = normalize({ up: 40, side: -40, mph: 99, from: -90, surface: 'mud' });
  assert.deepEqual([c.up, c.side, c.mph, c.from, c.surface], [LIMITS.up, -LIMITS.side, LIMITS.mph, 270, 'fairway']);
  const into = windOf(normalize({ mph: 10, from: 0 })), help = windOf(normalize({ mph: 10, from: 180 })), fromR = windOf(normalize({ mph: 10, from: 90 }));
  assert.ok(into.z > 4 && Math.abs(into.x) < 1e-9, 'into you blows toward the tee (+z)');
  assert.ok(help.z < -4); assert.ok(fromR.x < -4, 'from the right blows left');
  assert.equal(chipText(normalize({ up: 6, surface: 'rough', mph: 12, from: 0 })), 'Uphill 6% Rough · 12 mph into');
  assert.deepEqual(stamp(normalize({ mph: 8, from: 90 })), { up: 0, side: 0, lie: 'fairway', mph: 8, from: 90, tempF: 72, altFt: 1430, turf: 'normal' });
  const firm = envOf(normalize({ turf: 'firm' }), () => 'fairway');
  assert.equal(firm.surfaceAt(0, -100), 'links');
});

test('the reference shot ignores the lie and the conditions; the shot itself feels them', () => {
  const strike = { Speed: 120, VLA: 16.3, HLA: 0, TotalSpin: 7097, SpinAxis: 0 }, surf = () => 'fairway', ground = () => 0;
  const flat = simulate(strike, { ...refEnv(surf), groundAt: ground });
  const sea = simulate(strike, { tempF: 72, altFt: 0, groundAt: ground, surfaceAt: surf });
  assert.equal(flat.carry, sea.carry);
  for (const c of [{ up: 12, surface: 'rough' }, { mph: 20, from: 0 }, { altFt: 8500, tempF: 95 }, { side: -10, surface: 'sand', turf: 'firm' }].map(normalize)) {
    const ref = simulate(strike, { ...refEnv(surf), groundAt: ground });
    assert.equal(ref.carry, flat.carry, 'the reference is the same whatever is set');
    const r = simulate(applyLie(strike, c).shot, { ...envOf(c, surf), groundAt: ground });
    assert.ok(Math.abs(r.carry - flat.carry) > 2 || Math.abs(r.offline - flat.offline) > 1, JSON.stringify(c));
  }
  // 20 mph into you costs a 7 iron real distance; 8,500 ft adds about a tenth
  const into = simulate(strike, { ...envOf(normalize({ mph: 20, from: 0 }), surf), groundAt: ground });
  const high = simulate(strike, { ...envOf(normalize({ altFt: 8500 }), surf), groundAt: ground });
  assert.ok(into.carry < flat.carry * 0.9); assert.ok(high.carry > flat.carry * 1.05);
});

test("My game's Bag and Practice numbers leave out shots hit with a lie or conditions", () => {
  const shot = (carry, cond) => ({ id: String(Math.random()), t: 1, club: '7I', mode: 'range', practice: true, live: true, ball: { Speed: 120, VLA: 16, HLA: 0, TotalSpin: 7000, SpinAxis: 0 }, result: { carry, total: carry + 8, offline: 0, ...(cond ? { cond } : {}) } });
  const shots = [...Array.from({ length: 6 }, () => shot(160)), ...Array.from({ length: 6 }, () => shot(120, stamp(normalize({ up: 12, surface: 'sand' })))), shot(150, null)];
  assert.equal(practiceShots(shots).length, 7);
  const bag = bagStats(shots).find(r => r.club === '7I');
  if (bag) assert.ok(bag.carry > 150, 'the sand and slope shots do not drag the carry down');
});
