// The shared lie rules (src/lie.js): the course gets the same numbers as before they moved, and the range's grades
// turn into the same slope the course reads off the ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lieAdjust, lieShot, slopeFromGradient, slopeFromPercent, applySlope } from '../src/lie.js';

// a frozen copy of src/course/main.js before the move (1 December 2026, 1a6990d): lieAdjust, lieSlope's maths, lieShot
const OLD = {
  lieAdjust(shot, lie) {
    const s = { ...shot };
    if (lie === 'firstcut') { s.Speed *= 0.98; s.TotalSpin *= 0.88; s.VLA += 0.3; }
    else if (lie === 'rough') { s.Speed *= 0.94; s.TotalSpin *= 0.7; s.VLA += 0.8; }
    else if (lie === 'sand') { s.Speed *= 0.86; s.TotalSpin *= 0.65; s.VLA += 2; }
    else if (lie === 'waste') { s.Speed *= 0.94; s.TotalSpin *= 0.78; s.VLA += 0.6; }
    else if (lie === 'desert') { s.Speed *= 0.9; s.TotalSpin *= 0.62; s.VLA += 1; }
    else if (lie === 'powder') { s.Speed *= 0.78; s.TotalSpin *= 0.55; s.VLA += 3; }
    else if (lie === 'pot') { s.Speed = Math.min(s.Speed * 0.86, 70); s.TotalSpin *= 0.65; s.VLA = Math.max(s.VLA + 2, 30); }
    else if (lie === 'tussock') { s.Speed = Math.min(s.Speed * 0.86, 50); s.TotalSpin *= 0.65; s.VLA = Math.max(s.VLA + 2, 34); }
    else if (lie === 'beach') { s.Speed *= 0.97; s.TotalSpin *= 0.85; s.VLA += 0.3; }
    return s;
  },
  slope(g, yaw) { const sy = Math.sin(yaw), cy = Math.cos(yaw), deg = v => Math.atan(v) * 180 / Math.PI; return { up: deg(g.x * sy - g.z * cy), side: deg(g.x * cy + g.z * sy) }; },
  lieShot(raw, lie, L, luck, R, gauss) {
    const s = OLD.lieAdjust(raw, lie); let bad = false;
    if (Math.abs(L.up) > 0.6) { s.VLA = Math.max(1.5, s.VLA + 0.8 * L.up); s.TotalSpin *= 1 + 0.015 * L.up; }
    if (Math.abs(L.side) > 0.6) { s.HLA -= 0.35 * L.side; s.SpinAxis -= 0.7 * L.side; }
    if (luck && lie === 'desert' && R() < 0.4) { s.Speed *= 0.82 + 0.1 * R(); s.HLA += gauss() * 2.5; s.TotalSpin *= 0.7; bad = true; }
    return { shot: s, badLie: bad };
  },
};
const LIES = ['tee', 'fairway', 'fringe', 'firstcut', 'rough', 'sand', 'waste', 'desert', 'green', 'powder', 'pot', 'tussock', 'beach', 'ice'];
const SHOTS = [{ Speed: 167, VLA: 10.9, HLA: 0, TotalSpin: 2686, SpinAxis: 0 }, { Speed: 120, VLA: 16.3, HLA: 1.5, TotalSpin: 7097, SpinAxis: -3 }, { Speed: 72, VLA: 31, HLA: -2, TotalSpin: 9300, SpinAxis: 2 }];
const seq = vals => { let i = 0; return () => vals[i++ % vals.length]; };

test('the course gets the same numbers from the shared lie module', () => {
  for (const shot of SHOTS) for (const lie of LIES) assert.deepEqual(lieAdjust(shot, lie), OLD.lieAdjust(shot, lie), lie);
  for (const g of [{ x: 0, z: 0 }, { x: 0.05, z: -0.08 }, { x: -0.12, z: 0.03 }, { x: 0.2, z: 0.2 }]) for (const yaw of [0, 0.4, -1.2, 2.5]) assert.deepEqual(slopeFromGradient(g, yaw), OLD.slope(g, yaw));
  for (const shot of SHOTS) for (const lie of LIES) for (const L of [{ up: 0, side: 0 }, { up: 4.2, side: -0.3 }, { up: -6, side: 5 }, { up: 0.5, side: -3 }]) {
    for (const luck of [false, true]) for (const r of [[0.1, 0.7, 0.3, 0.9], [0.6, 0.2]]) {
      const g = seq([0.8, -1.1]);
      const a = lieShot(shot, lie, L, { luck, rand: seq(r), gaussFn: g }), b = OLD.lieShot(shot, lie, L, luck, seq(r), seq([0.8, -1.1]));
      assert.deepEqual(a, b, `${lie} ${JSON.stringify(L)} ${luck}`);
    }
  }
});

test("the range's grades read as the same slope the course measures", () => {
  // 12% uphill on the tilting tee is the ground rising 0.12 m a metre straight down the aim
  assert.deepEqual(slopeFromPercent(12, 0), OLD.slope({ x: 0, z: -0.12 }, 0));
  assert.deepEqual(slopeFromPercent(0, 10), OLD.slope({ x: 0.10, z: 0 }, 0));
  assert.deepEqual(slopeFromPercent(-8, -6), OLD.slope({ x: -0.06, z: 0.08 }, 0));
  // uphill launches higher, a ball above the feet starts left and curves left
  const up = applySlope({ ...SHOTS[1] }, slopeFromPercent(12, 0)), above = applySlope({ ...SHOTS[1] }, slopeFromPercent(0, 10));
  assert.ok(up.VLA > SHOTS[1].VLA + 5 && up.TotalSpin > SHOTS[1].TotalSpin);
  assert.ok(above.HLA < SHOTS[1].HLA && above.SpinAxis < SHOTS[1].SpinAxis);
  // a flat fairway lie leaves the shot alone, and no luck without asking
  assert.deepEqual(lieShot(SHOTS[0], 'fairway').shot, SHOTS[0]);
  for (let i = 0; i < 20; i++) assert.equal(lieShot(SHOTS[0], 'desert').badLie, false);
});
