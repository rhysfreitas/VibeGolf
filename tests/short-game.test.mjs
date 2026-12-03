// The short-game turntable (claude/brief-short-game.md; Rhys's picks 2 December 2026): the table, its looks and the
// rules between shots (src/short/table.js, src/short/session.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../src/short/table.js';
import { createSession, lookOf, pickLook, pickRing, ringAt, ringSize, freeResult, landingResult, releaseOf, toolOnly } from '../src/short/session.js';
import { simulate } from '../src/physics.js';
import { restSlope } from '../src/putting/green-speed.js';
import { createRecorder } from '../src/recorder.js';
import { practiceShots } from '../src/mygame/stats.js';

const memStore = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('the table: 40 m, a 500-odd m² green, three bunkers of different styles, five holes', () => {
  let n = 0; for (let u = -20; u <= 20; u += 0.1) for (let w = -20; w <= 20; w += 0.1) if (T.onGreen(u, w)) n++;
  assert.ok(n * 0.01 > 470 && n * 0.01 < 540, `green ${n * 0.01} m²`);
  assert.deepEqual(T.BUNKERS.map(b => b.id), ['pot', 'flash', 'flat']);
  for (const h of T.HOLES) assert.ok(T.greenEdge(h.u, h.w) > 3.5, `hole ${h.n} sits well inside the green`);
  // every bunker on the table, off the green
  for (const B of T.BUNKERS) for (let a = 0; a < 6.3; a += 0.1) {
    const r = B.rot * Math.PI / 180, c = B.rx * Math.cos(a), d = B.rw * Math.sin(a), u = B.u + c * Math.cos(r) - d * Math.sin(r), w = B.w + c * Math.sin(r) + d * Math.cos(r);
    assert.ok(Math.hypot(u, w) < T.R - 1, `${B.id} inside the frame`);
  }
  assert.equal(T.surfaceLocal(0, 0), 'green');
  assert.equal(T.surfaceLocal(T.BUNKERS[0].u, T.BUNKERS[0].w), 'sand');
  assert.equal(T.surfaceLocal(25, 0), null);
  // the ground meets the frame at the campus's level, and the pot is the deepest bunker
  for (let a = 0; a < 6.3; a += 0.2) assert.ok(Math.abs(T.groundLocal(T.R * Math.cos(a) * 0.999, T.R * Math.sin(a) * 0.999, T.namedShape('tour'))) < 0.02);
  const S = T.namedShape('flat');
  const floor = B => T.groundLocal(B.u, B.w, S);
  assert.ok(floor(T.BUNKERS[0]) < floor(T.BUNKERS[1]) && floor(T.BUNKERS[0]) < floor(T.BUNKERS[2]));
  assert.ok(floor(T.BUNKERS[0]) < -0.9, 'the pot is a metre deep');
});

test('every hole sits on 3% or less in every shape, at every strength and angle', () => {
  let worst = 0;
  for (const sev of Object.keys(T.SEVERITY)) {
    const shapes = [...T.NAMED_IDS.map(id => T.namedShape(id, sev)), ...Array.from({ length: 80 }, (_, i) => T.makeShape(i + 1, sev))];
    for (const S of shapes) {
      assert.ok(S.max <= T.SEVERITY[sev].max + 1e-3, `${sev} ${S.id} ${S.seed}: ${(S.max * 100).toFixed(1)}% off the faces`);
      for (const h of T.HOLES) worst = Math.max(worst, T.shapeSlope(h.u, h.w, S));
    }
  }
  assert.ok(worst <= T.CUP_SLOPE, `steepest hole ${(worst * 100).toFixed(2)}%`);
  // the same in the page's frame, turned: the table carries its slopes round with it
  const S = T.makeShape(7, 'wild');
  for (const ang of [0, 45, 135, 250, 330]) for (let i = 0; i < T.HOLES.length; i++) {
    const [x, z] = T.holeAt(i, ang), look = { ang, shape: S }, e = 0.25;
    const g = (a, b) => T.groundAt(a, b, look);
    const s = Math.hypot((g(x + e, z) - g(x - e, z)) / (2 * e), (g(x, z + e) - g(x, z - e)) / (2 * e));
    assert.ok(s <= T.CUP_SLOPE + 1e-3, `hole ${i + 1} at ${ang}°: ${(s * 100).toFixed(2)}%`);
  }
});

test('the looks are absolute: after many new looks the table is exactly where the last one says', () => {
  const R_ = T.rng(42), ses = createSession({ look: lookOf({ ang: 0 }) });
  let want = null;
  for (let i = 0; i < 60; i++) {
    want = pickLook(ses.look, R_).look;
    assert.equal(ses.request(want), 'moving');
    for (let k = 0; k < 400 && ses.moving; k++) ses.step(1 / 30);
    assert.equal(ses.phase, 'ready');
  }
  const now = ses.current(), fresh = T.shapeOf(want.shape);
  assert.equal(now.ang, want.ang);
  for (const [u, w] of [[0, 0], [5, -3], [-8, 4], [3, 9]]) assert.equal(T.shapeAt(u, w, now.shape), T.shapeAt(u, w, fresh), 'the green is the recipe, not a sum of moves');
  // and the surface stays within a sensible band over many random shapes (nothing stacks up)
  let lo = 1e9, hi = -1e9;
  for (let s = 1; s <= 300; s++) { const S = T.makeShape(s, 'wild'); for (const [u, w] of [[0, 0], [6, 6], [-6, -6], [8, -2]]) { const h = T.shapeAt(u, w, S); lo = Math.min(lo, h); hi = Math.max(hi, h); } }
  assert.ok(lo > -1 && hi < 1, `the green stays within ${lo.toFixed(2)} to ${hi.toFixed(2)} m`);
  // the turn goes the short way round, eased, and ends exactly on the target
  assert.equal(T.turnDelta(350, 10), 20); assert.equal(T.turnDelta(10, 350), -20);
  assert.equal(T.angleAt(350, 10, 1), 10); assert.equal(T.angleAt(350, 10, 0), 350);
  for (let i = 0; i < 50; i++) { const a = T.nextAngle(i * 37 % 360, R_); assert.ok(Math.abs(T.turnDelta(i * 37 % 360, a)) >= 45); }
});

test('nothing moves once the ball is down: a new look waits for the shot, the ball waits for the table', () => {
  const ses = createSession({ look: lookOf({ ang: 0 }) }), R_ = T.rng(3);
  assert.equal(ses.phase, 'ready');
  assert.ok(ses.shot());
  const a = pickLook(ses.look, R_).look;
  assert.equal(ses.request(a), 'queued');
  // the shot is in the air: the table holds still however long it takes
  for (let i = 0; i < 300; i++) { assert.equal(ses.step(1 / 30), null); assert.equal(ses.current().ang, 0); }
  ses.done();                                   // the ball came to rest: now it moves
  assert.equal(ses.phase, 'moving');
  assert.equal(ses.shot(), false, 'no shot while the table moves');
  let prev = ses.current().ang, moved = false;
  while (ses.moving) { ses.step(1 / 30); const c = ses.current().ang; if (c !== prev) moved = true; prev = c; }
  assert.ok(moved);
  assert.equal(ses.phase, 'ready'); assert.equal(ses.current().ang, a.ang);
  // in 'ready' the table holds: stepping changes nothing
  for (let i = 0; i < 60; i++) { ses.step(1 / 30); assert.equal(ses.current().ang, a.ang); }
  // a look asked for while one is under way follows it, and the last asked for wins
  const b = pickLook(ses.look, R_).look, c = pickLook(b, R_).look;
  ses.request(b); ses.step(0.5); assert.equal(ses.request(c), 'queued'); ses.finish();
  assert.equal(ses.look.ang, c.ang);
});

test('a live swing during a move is held and played when the ball is ready', () => {
  const played = [];
  const ses = createSession({ look: lookOf({ ang: 0 }), play: s => played.push(s) });
  ses.request(pickLook(ses.look, T.rng(9)).look);
  assert.equal(ses.live({ id: 'swing' }), 'held');
  assert.equal(played.length, 0);
  ses.finish();
  assert.deepEqual(played, [{ id: 'swing' }], 'played as soon as the ball was down');
  // while ready it plays at once
  assert.equal(ses.live({ id: 'two' }), 'played');
  // and one made during the result waits for the next ball
  ses.shot(); ses.done(); assert.equal(ses.live({ id: 'three' }), 'held'); ses.next();
  assert.equal(played.at(-1).id, 'three');
});

test('a ball left on ground too steep to hold it runs down to rest', () => {
  // find a steep tier face on a Wild shape
  let found = null;
  for (let s = 1; s < 400 && !found; s++) {
    const S = T.makeShape(s, 'wild');
    if (!S.pieces.some(p => p.k === 'tier')) continue;
    for (let u = -10; u <= 10 && !found; u += 0.5) for (let w = -10; w <= 10 && !found; w += 0.5) {
      if (!T.onGreen(u, w) || T.greenEdge(u, w) < 3 || !T.isFace(u, w, S)) continue;
      if (T.shapeSlope(u, w, S) > restSlope(10) * 1.5) found = { S, u, w };
    }
  }
  assert.ok(found, 'a steep face to test on');
  const look = { ang: 30, shape: found.S }, [x, z] = T.toWorld(found.u, found.w, 30);
  const [ex, ez] = T.settle(x, z, look, { simulate, stimp: 10 });
  assert.ok(Math.hypot(ex - x, ez - z) > 0.2, 'it ran down');
  const e = 0.2, g = (a, b) => T.groundAt(a, b, look), s = Math.hypot((g(ex + e, ez) - g(ex - e, ez)) / (2 * e), (g(ex, ez + e) - g(ex, ez - e)) / (2 * e));
  assert.ok(s < restSlope(10) * 1.15, `it stopped on ${(s * 100).toFixed(1)}%`);
  // a ball on gentle ground stays put
  const flat = { ang: 0, shape: T.namedShape('flat', 'gentle') };
  assert.deepEqual(T.settle(0, -2, flat, { simulate, stimp: 10 }), [0, -2]);
});

test('the spots: one line hitting north, the nearest on the apron after every turn, never in sand', () => {
  assert.deepEqual(T.SPOTS, [17, 25, 35, 50, 75, 100]);
  for (const yd of T.SPOTS.slice(1)) { const s = T.spotAt(yd); assert.equal(s.x, 0); assert.ok(s.z > T.R, `${yd} yd off the table`); assert.ok(Math.abs(s.z / T.YD - yd) < 1e-9); }
  for (let a = 0; a < 360; a += 5) {
    const s = T.spotAt(17, { ang: a }), surf = T.surfaceAt(s.x, s.z, { ang: a });
    assert.ok(s.yd > 15 && s.yd < 22, `nearest spot ${s.yd.toFixed(1)} yd at ${a}°`);
    assert.ok(surf && surf !== 'sand' && surf !== 'green' && surf !== 'fringe', `on the apron, rough or run-off at ${a}° (${surf})`);
  }
});

test('no pod overlaps the table, the strip or the line of spots', () => {
  for (const p of T.PODS) {
    const d = Math.hypot(p.x - T.SITE.x, p.z - T.SITE.z);
    assert.ok(d > T.R + p.r + 3, `the ${p.yd} yd pod is ${(d - T.R - p.r).toFixed(1)} m off the table`);
    assert.ok(Math.abs(p.x - T.SITE.x) > T.STRIP.half + T.STRIP.rough + p.r, `the ${p.yd} yd pod clears the strip`);
  }
});

test('the landing ring sits on the green, sized to the shot', () => {
  const R_ = T.rng(5);
  for (const yd of T.SPOTS) for (let i = 0; i < 20; i++) {
    const look = { ang: i * 37 % 360 }, spot = T.spotAt(yd, look), ring = pickRing(spot, look, R_);
    assert.ok(T.greenEdge(ring.u, ring.w) > ring.r, 'the ring is on the green');
    const w = ringAt(ring, look.ang);
    assert.ok(Math.abs(ring.r - ringSize(Math.hypot(w.x - spot.x, w.z - spot.z))) < 1e-9);
  }
  assert.ok(ringSize(10) < ringSize(80));
  const r = landingResult({ start: [0, 30], land: [0.5, 2], rest: [0.5, -3], ring: { x: 0, z: 2.5, r: 1.5 } });
  assert.ok(r.inRing); assert.ok(Math.abs(r.rollYd - 5 / T.YD) < 0.1);
  const f = freeResult({ start: [0, 30], land: [0, 5], rest: [0, -1], pin: [0, 0] });
  assert.ok(f.longFt > 0 && Math.abs(f.leftFt - 1 / 0.3048) < 0.1);
  assert.deepEqual(releaseOf([{ club: 'PW', rollYd: 4, onGreen: true }, { club: 'PW', rollYd: 6, onGreen: true }, { club: 'PW', rollYd: 9, onGreen: false }]).PW, { n: 2, roll: 6 });
  assert.equal(toolOnly(8, 0), false); assert.equal(toolOnly(8, 10), true); assert.equal(toolOnly(12, 10), false);
});

test('short-game shots go to the recorder as such and stay out of the Bag and Practice numbers', () => {
  const rec = createRecorder({ storage: memStore() });
  rec.setContext({ page: 'short', mode: 'short', club: () => 'SW' });
  const shot = { Speed: 40, VLA: 30, HLA: 0, TotalSpin: 5000, SpinAxis: 0 };
  rec.capture(shot, { live: true });
  rec.result(shot, { carry: 30, total: 33, offline: 0.5, short: { spot: 35, mode: 'free', pinFt: 6 } });
  const r = rec.shots[0];
  assert.equal(r.mode, 'short'); assert.equal(r.practice, false); assert.equal(r.result.short.spot, 35);
  assert.equal(practiceShots(rec.shots).length, 0);
});

test('the grouping: long is up, right is right, against each shot\'s own line', async () => {
  const S = await import('../src/short/session.js');
  // hitting north (start south of the pin): a ball east of the pin is right, north of it is long
  let g = S.groupPoint([0, 30], [0, 0], [2, 0]); assert.ok(Math.abs(g.side - 2) < 1e-9 && Math.abs(g.along) < 1e-9);
  g = S.groupPoint([0, 30], [0, 0], [0, -1.5]); assert.ok(Math.abs(g.along - 1.5) < 1e-9 && Math.abs(g.side) < 1e-9);
  // hitting east: a ball south of the pin is right
  g = S.groupPoint([-30, 0], [0, 0], [0, 1]); assert.ok(Math.abs(g.side - 1) < 1e-9);
  // the readout agrees (it had left and right swapped)
  const r = S.freeResult({ start: [0, 30], land: [2, 0], rest: [2, 0], pin: [0, 0] });
  assert.ok(r.rightFt > 6 && Math.abs(r.longFt) < 0.1);
  assert.match(S.freeText(r), /right/);
  // the group's numbers and the line under the map
  const st = S.groupStats([{ along: 1, side: 0 }, { along: 1, side: 1 }, { along: 1, side: -1 }]);
  assert.equal(st.n, 3); assert.ok(Math.abs(st.along - 1) < 1e-9 && Math.abs(st.side) < 1e-9);
  assert.match(S.groupText(st), /3 shots · avg .* ft · centre 3\.3 long/);
  assert.match(S.groupText(S.groupStats([])), /^Your group for this pin and look/);
  assert.match(S.groupText(S.groupStats([{ along: -0.9144, side: 0 }]), { mode: 'landing', inRing: 0 }), /0 of 1 in the ring · centre 1\.0 short/);
});
