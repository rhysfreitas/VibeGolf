// The drills green's four modes (src/putting/drills.js) and a putt round each, through the real roll.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDrill, PACE_RUNGS, LAG_PUTTS } from '../src/putting/drills.js';
import * as DG from '../src/putting/drills-green.js';
import { rollPutt, puttResult, solvePutt } from '../src/putting/putt.js';

const FT = 0.3048;
const res = (o) => ({ holed: false, longFt: 0, sideFt: 0, leaveFt: 0, lineDeg: 0, ...o });

test('pace ladder: 10 to 60 ft on the lane to its hole; three in the zone in a row moves up a rung', () => {
  const d = createDrill('pace');
  let n = d.next();
  assert.deepEqual(n.from, [DG.LANE.x, DG.LANE.z0 + 10 * FT]); assert.equal(n.cup, 0);
  assert.equal(d.score(res({ longFt: 1.5 })).counts, true);
  assert.equal(d.score(res({ longFt: -0.4 })).counts, false);     // short: not in the zone, the streak starts again
  assert.equal(d.score(res({ longFt: 3.4 })).counts, false);      // past the zone
  for (let i = 0; i < 3; i++) d.score(res({ longFt: 1 }));
  assert.equal(d.rung, 1); assert.ok(Math.abs(d.next().from[1] - (DG.LANE.z0 + 20 * FT)) < 1e-9);
  for (let r = 1; r < PACE_RUNGS.length; r++) for (let i = 0; i < 3; i++) d.score(res({ holed: true }));
  assert.equal(d.done, true); assert.equal(d.next(), null); assert.match(d.status(), /done/);
});

test('make circle: eight points round each hole at 3, 6 and 9 ft, the 2% first; makes out of attempts', () => {
  const d = createDrill('circle'); const seen = [];
  for (let k = 0; k < 48; k++) {
    const n = d.next(); seen.push(n);
    const c = DG.CUPS[n.cup], r = Math.hypot(n.from[0] - c.x, n.from[1] - c.z) / FT;
    assert.ok([3, 6, 9].some(ft => Math.abs(ft - r) < 1e-6));
    d.score(res({ holed: k % 2 === 0 }));
  }
  assert.equal(seen[0].cup, 1); assert.equal(seen[24].cup, 2);
  assert.equal(d.next(), null); assert.equal(d.summary()[0].made, 4); assert.equal(d.summary()[0].of, 8);
});

test('lag putting: ten putts of 25 to 50 ft to the open holes from spots the page allows', () => {
  let s = 3; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ok = (x, z) => DG.inside(x, z) && DG.edgeDist(x, z) > 1.5;
  const d = createDrill('lag', { rng, ok });
  for (let k = 0; k < LAG_PUTTS; k++) {
    const n = d.next(), c = DG.CUPS[n.cup], ft = Math.hypot(n.from[0] - c.x, n.from[1] - c.z) / FT;
    assert.ok(n.cup >= 3 && ft >= 25 - 1e-6 && ft <= 50 + 1e-6 && ok(...n.from));
    d.score(res({ leaveFt: 2 + k }));
  }
  assert.equal(d.next(), null); assert.equal(d.summary().inside3, 2); assert.ok(Math.abs(d.summary().average - 6.5) < 1e-9);
});

test('free putting counts holes and three-putts', () => {
  const d = createDrill('free');
  d.score(res({})); d.score(res({})); d.score(res({ holed: true }));
  d.score(res({ holed: true }));
  assert.deepEqual(d.summary(), { putts: 4, holed: 2, threePutts: 1 });
});

test('on the green itself: a solved putt holes out on Tour, and the pace lane is level when called', () => {
  const S = DG.namedShape('tour', 'tour', 'pace');
  const g = (x, z) => DG.heightAt(x, z, S), from = [DG.LANE.x, DG.LANE.z0 + 30 * FT], cup = [DG.LANE.x, DG.LANE.z0];
  const sol = solvePutt({ from, cup, groundAt: g, stimp: 10 });
  const r = rollPutt({ from, heading: sol.heading, speed: sol.speed, groundAt: g, cup, stimp: 10 });
  assert.equal(r.outcome, 'holed');
  assert.ok(Math.abs(sol.heading) < 0.002, 'no break on a level lane');
  // across the tier and hump to hole 8 on a random shape
  const W = DG.makeShape({ seed: 4, severity: 'tour' }), gw = (x, z) => DG.heightAt(x, z, W);
  const f2 = [-6, 4], c2 = [DG.CUPS[7].x, DG.CUPS[7].z];
  const s2 = solvePutt({ from: f2, cup: c2, groundAt: gw, stimp: 10 });
  const r2 = rollPutt({ from: f2, heading: s2.heading, speed: s2.speed, groundAt: gw, cup: c2, stimp: 10 });
  assert.equal(r2.outcome, 'holed');
  const pr = puttResult({ from: f2, cup: c2, heading: s2.heading, end: r2.end, holed: true });
  assert.ok(pr.distFt > 70);
});
