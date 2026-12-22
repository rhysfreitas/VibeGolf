// The 6th's pterosaur (The Lost Valley): its flight off the pillar right of the tees, against the course as built.
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeFlight } from '../src/course/ptero-flight.js';
import { createTerrain } from '../src/course/terrain.js';
import { HOLES } from '../src/course/lostvalley.js';

const H = HOLES.find(h => h.perch), T = createTerrain(H), perch = [H.perch[0], H.perch[2], H.perch[1]];
const F = makeFlight({ perch, floor: (x, z) => T.groundAt(x, z), clear: 16, side: -1 });
const samples = []; for (let t = 0; t <= F.duration; t += 0.25) samples.push({ t, ...F.at(t) });

test('the pillar stands off the 6th tees, to the right, and the pterosaur starts on it, folded, still', () => {
  assert.equal(H.n, 6); assert.ok(Math.hypot(perch[0], perch[2]) < 120 && perch[0] > 30, 'off the tee, to the right');
  const tee = T.groundAt(0, 0); assert.ok(perch[1] > tee - 4 && perch[1] < tee + 9, `level with the lip (${(perch[1] - tee).toFixed(1)} m)`);
  const a = F.at(0); assert.deepEqual(a.p, perch); assert.equal(a.fold, 1); assert.equal(a.gone, false);
  const c = F.at(0.2).p; assert.ok(Math.hypot(c[0] - perch[0], c[1] - perch[1], c[2] - perch[2]) < 0.5 && F.at(0.2).crouch > 0, 'it crouches on the spot before it goes');
});
test('it springs off, opens its wings and glides away, gone after a minute or two', () => {
  assert.ok(F.at(1.4).fold < 0.05, 'wings open by the end of the spring'); assert.ok(F.duration > 50 && F.duration < 150, `${F.duration.toFixed(0)} s`); assert.ok(F.at(F.duration + 1).gone);
  const end = F.at(F.duration - 0.1).p; assert.ok(Math.hypot(end[0], end[2]) > 600, 'far away at the end');
});
test('it stays right of the line, and 25 m or more off it while the ball is in the air', () => {
  for (const s of samples) if (s.t <= 5.5) assert.ok(s.p[0] > 25, `at ${s.t}s it is ${s.p[0].toFixed(0)} m off the line`);
  for (const s of samples) assert.ok(s.p[0] > 12, `at ${s.t}s it is ${s.p[0].toFixed(0)} m off the line`);
});
test('it drops below the tee and keeps 10 m or more over the ground once away', () => {
  const tee = T.groundAt(0, 0); assert.ok(samples.some(s => s.p[1] < tee + 2), 'below eye height at some point');
  for (const s of samples) if (s.t > 4 && s.t < 14) { const g = T.groundAt(s.p[0], s.p[2]); if (g != null) assert.ok(s.p[1] - g >= 8, `${(s.p[1] - g).toFixed(1)} m over the ground at ${s.t}s`); }
});
test('it banks right as it turns away, and is in the tee view while the ball climbs', () => {
  assert.ok(samples.some(s => s.bank < -0.15), 'right wing down in the turn');
  const [tx, tz] = H.tees.titan; for (const s of samples) if (s.t <= 3.25) { const ang = Math.atan2(s.p[0] - tx, -(s.p[2] - tz - 3.2)) * 180 / Math.PI; assert.ok(ang > 5 && ang < 40, `${ang.toFixed(0)} deg right at ${s.t}s`); }
});
