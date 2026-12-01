// The putting core: green speed, hole capture, gimmes, the result readout, the solver, and the grid's beads.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/physics.js';
import { stimpToCrr, crrToStimp, DEFAULT_STIMP, STIMP_V, FT, restSlope } from '../src/putting/green-speed.js';
import { captureSpeed, crossCup, CUP_R } from '../src/putting/capture.js';
import { rollPutt, gimme, puttResult, readout, solvePutt, headingOf, pctToSpeed, speedToPct } from '../src/putting/putt.js';
import { gridFrame, gridLines, createBeads, beadSpeed, heightColour, linePoint, YD, BLUE, CORAL, PALE } from '../src/putting/putt-beads.js';

const flat = () => 0, green = () => 'green';
const roll = (o) => rollPutt({ groundAt: flat, surfaceAt: green, ...o });

test('the default green speed is the old crr 0.065, about stimp 8.6', () => {
  assert.ok(Math.abs(DEFAULT_STIMP - 8.6) < 0.05, `default stimp ${DEFAULT_STIMP}`);
  assert.ok(Math.abs(stimpToCrr(DEFAULT_STIMP) - 0.065) < 1e-9);
  assert.ok(Math.abs(crrToStimp(stimpToCrr(11.5)) - 11.5) < 1e-9);
});

for (const S of [8, 8.6, 10, 11.5, 13]) {
  test(`stimp ${S}: a ball rolling at 1.83 m/s rolls ${S} ft on a flat green (±3%)`, () => {
    const r = roll({ from: [0, 0], heading: 0, speed: STIMP_V, stimp: S });
    const ft = Math.hypot(r.end[0], r.end[2]) / FT;
    assert.ok(Math.abs(ft - S) / S < 0.03, `rolled ${ft.toFixed(2)} ft`);
    assert.equal(r.outcome, 'rest');
  });
}

test('with no stimp given the green rolls exactly as before (nothing else in the game moves)', () => {
  const chip = { Speed: 30, VLA: 30, HLA: 0, TotalSpin: 3000, SpinAxis: 0 };
  const a = simulate(chip, { groundAt: flat, surfaceAt: green });
  const b = simulate(chip, { groundAt: flat, surfaceAt: green, stimp: DEFAULT_STIMP });
  assert.ok(Math.abs(a.total - b.total) < 0.02, `${a.total} vs ${b.total}`);
});

test('a putt starts rolling at its spot and follows the ground height', () => {
  const r = rollPutt({ from: [3, -2], heading: 0, speed: 1, groundAt: () => 1.5, surfaceAt: green });
  assert.equal(r.pts[0].p[0], 3); assert.equal(r.pts[0].p[2], -2);
  assert.ok(r.pts.every(q => Math.abs(q.p[1] - 1.5) < 1e-9));
  assert.ok(r.end[2] < -2.5, 'it rolled down −z');
});

test('a faster green rolls further', () => {
  const s = roll({ from: [0, 0], heading: 0, speed: 2, stimp: 8 }), f = roll({ from: [0, 0], heading: 0, speed: 2, stimp: 13 });
  assert.ok(-f.end[2] > -s.end[2] * 1.5);
});

test('rest slope: a ball sits on 6% at stimp 8.6 but not on 6% at stimp 13', () => {
  assert.ok(restSlope(8.6) > 0.06 && restSlope(13) < 0.065);
  const slope = g => (x, z) => g * z;          // rising toward +z, so downhill is −z
  const at = (S, g) => roll({ from: [0, 0], heading: Math.PI, speed: 0.06, stimp: S, groundAt: slope(g) });
  assert.ok(Math.hypot(at(8.6, 0.06).end[0], at(8.6, 0.06).end[2]) < 0.3);
  assert.ok(Math.hypot(at(13, 0.07).end[0], at(13, 0.07).end[2]) > 1);
});

test('capture speed: about 1.6 m/s dead centre, nothing at the lip', () => {
  assert.ok(Math.abs(captureSpeed(0) - 1.6) < 1e-9);
  assert.ok(captureSpeed(CUP_R * 0.5) < 1.6 && captureSpeed(CUP_R * 0.5) > 1.2);
  assert.equal(captureSpeed(CUP_R), 0);
  assert.equal(captureSpeed(CUP_R * 1.2), 0);
});

// a putt at speed v that is v at the hole: roll it from just short of the cup on flat ground
// (it starts 0.3 m short of the cup's centre and comes over the rim about 0.25 m later)
const atCup = (v, off) => roll({ from: [off, 0.1], heading: 0, speed: Math.sqrt(v * v + 2 * 9.80665 * 0.065 * 0.25), cup: [0, -0.2] });
test('a centre putt at 1 m/s drops', () => assert.equal(atCup(1, 0).outcome, 'holed'));
test('a centre putt at 2 m/s doesn\'t drop (it runs over)', () => {
  const r = atCup(2, 0); assert.equal(r.outcome, 'rest'); assert.ok(r.end[2] < -0.6);
});
test('an edge putt at 1 m/s doesn\'t drop (it lips out)', () => {
  const r = atCup(1, CUP_R * 0.9); assert.equal(r.outcome, 'rest');
  assert.ok(r.end[0] > CUP_R * 0.9 + 0.01, 'turned away from the hole (right of a cup on its left)');
});
test('an edge putt dying at the hole drops', () => assert.equal(atCup(0.25, CUP_R * 0.85).outcome, 'holed'));
test('a putt that misses the cup by more than its radius never drops', () => assert.equal(atCup(0.5, CUP_R * 1.05).outcome, 'rest'));
test('a lip-out turns the ball away from the hole and slows it', () => {
  const c = crossCup([CUP_R * 0.8, 0], [0, -1.5], [0, -0.05]);
  assert.equal(c.drop, false);
  assert.ok(c.vel[0] > 0, 'cup on the left: turned right');
  assert.ok(Math.hypot(...c.vel) < 1.5);
});

test('gimmes: inside the distance only, off at 0', () => {
  assert.equal(gimme([0.8, 0, 0], [0, 0]), true);        // 2.6 ft, default 3 ft
  assert.equal(gimme([1.0, 0, 0], [0, 0]), false);       // 3.3 ft
  assert.equal(gimme([1.0, 0, 0], [0, 0], 4), true);
  assert.equal(gimme([0.3, 0, 0], [0, 0], 0), false);
});

test('the result readout: long or short along the line, the start line against the aim, no numbers when holed', () => {
  const from = [0, 0], cup = [0, -5];
  const long = puttResult({ from, cup, heading: 0.0175, end: [0.1, 0, -5.64] });
  assert.ok(Math.abs(long.longFt - 2.1) < 0.05 && long.lineDeg > 0.9);
  assert.equal(readout(long), '2.1 ft long · started 1° right of your aim');
  const short = puttResult({ from, cup, heading: -0.01, aim: 0, end: [0, 0, -4.5] });
  assert.match(readout(short), /^1\.6 ft short · started 0\.6° left of your aim$/);
  assert.equal(readout(puttResult({ from, cup, heading: 0, end: cup, holed: true })), 'Holed · started on your aim');
});

test('the bar sets pace: 100% is 6 m/s and back again', () => {
  assert.equal(pctToSpeed(100), 6); assert.equal(pctToSpeed(50), 3); assert.ok(Math.abs(speedToPct(1.5) - 25) < 1e-9);
});

// a test green: a tilt up toward −z with a ridge across it, as in the grid sample
const tilt = (x, z) => -0.02 * z + 0.12 * Math.exp(-((-z - 6 - 0.25 * x) ** 2) / 3) + 0.01 * x;
test('the solver holes a breaking putt over a ridge, at a green speed', () => {
  for (const stimp of [8.6, 12]) {
    const from = [-1, 0], cup = [1.5, -11];
    const s = solvePutt({ from, cup, groundAt: tilt, stimp });
    assert.ok(s.ok, 'converged');
    const r = rollPutt({ from, heading: s.heading, speed: s.speed, groundAt: tilt, surfaceAt: green, cup, stimp });
    assert.equal(r.outcome, 'holed', `stimp ${stimp}`);
    assert.ok(Math.abs(s.heading - headingOf(from, cup)) > 0.005, 'it played some break');
  }
});

/* ---------- the grid and its beads ---------- */
const inside = (x, z) => x * x / 121 + (z + 8) ** 2 / 225 < 1;
const frame = gridFrame([0, 0], [0, -9]);

test('grid: 1 yd squares anchored at the ball, lines through the ball and the hole', () => {
  const L = gridLines(frame, { inside });
  const along = L.filter(l => l.t === 'u'), across = L.filter(l => l.t === 'v');
  assert.ok(along.some(l => l.c === 0), 'a line along the putt through the ball and hole');
  assert.ok(across.some(l => Math.abs(l.c) < 1e-9), 'a line across through the ball');
  for (const l of L) assert.ok(Math.abs(l.c / YD - Math.round(l.c / YD)) < 1e-9, 'every line on the 1 yd grid');
  const w = frame.world(9, 0); assert.ok(Math.abs(w[1] + 9) < 1e-9 && Math.abs(w[0]) < 1e-9, 'u runs from the ball to the hole');
  const r = frame.world(0, 1); assert.ok(r[0] > 0.99, 'v runs to the right of the putt');
});

test('beads: one per four squares of line', () => {
  const L = gridLines(frame, { inside });
  const b = createBeads(L, frame, { heightAt: tilt });
  const expect = L.reduce((n, l) => n + Math.max(1, Math.round((l.b - l.a) / (YD * 4))), 0);
  assert.equal(b.list.length, expect);
});

test('beads run downhill along their line, capped, and stand still on flat ground', () => {
  const L = gridLines(frame, { inside });
  let checked = 0;
  for (const line of L) for (const f of [0.2, 0.5, 0.8]) {
    const one = createBeads([line], frame, { heightAt: tilt, stimp: 10, rng: () => 0.5 }), x = one.list[0];
    const s0 = line.a + f * (line.b - line.a), sl = one.slopeAlong(line, s0);
    if (Math.abs(sl) < 0.004) continue;
    x.s = s0; x.age = 0; x.life = 99; const born = x.born, y0 = one.position(x)[1];
    one.step(0.02);
    if (x.born !== born) continue;                       // ran off its line
    assert.ok(one.position(x)[1] < y0, 'moved downhill');
    assert.ok(Math.abs(x.s - s0) <= 1.4 * 0.02 + 1e-9, 'speed cap');
    checked++;
  }
  assert.ok(checked > 20, `checked ${checked}`);
  assert.equal(beadSpeed(0.003, 13), 0);
  assert.equal(beadSpeed(0.2, 13), 1.4);
  assert.ok(Math.abs(beadSpeed(0.02, 10) - 0.5) < 1e-9);
  const still = createBeads(gridLines(frame, { inside }), frame, { heightAt: () => 0.4 });
  const before = still.list.map(x => x.s); for (const x of still.list) { x.age = 0; x.life = 99; }
  still.step(0.5);
  assert.deepEqual(still.list.map(x => x.s), before);
});

test('beads read the ground along their line, not the grid corners', () => {
  // a ridge that sits between grid lines' corners: a bead on a line across it still feels it
  const ridge = (x, z) => 0.05 * Math.exp(-((z + 4.6) ** 2) / 0.05);
  const L = gridLines(frame, { inside }).find(l => l.t === 'u' && l.c === 0);
  const b = createBeads([L], frame, { heightAt: ridge });
  assert.ok(Math.abs(b.slopeAlong(L, 4.4)) > 0.05);
  assert.ok(b.slopeAlong(L, 4.4) > 0 && b.slopeAlong(L, 4.8) < 0);
});

test('beads respawn: when their life runs out or they run off their line', () => {
  const L = gridLines(frame, { inside });
  const b = createBeads(L, frame, { heightAt: tilt });
  const x = b.list[0], born = x.born; x.age = x.life + 0.01; b.step(0.001);
  assert.ok(x.born > born && x.age < 0.01);
  const y = b.list[1], yb = y.born; y.s = y.L.b + 1; b.step(0.001);
  assert.ok(y.born > yb && y.s >= y.L.a && y.s <= y.L.b);
  assert.ok(b.alpha({ age: 0, life: 4 }) === 0 && b.alpha({ age: 2, life: 4 }) === 0.9);
});

test('grid colour: blue below the ball, pale level, coral above, full at ±0.3 m', () => {
  assert.deepEqual(heightColour(-0.3), BLUE); assert.deepEqual(heightColour(0), PALE); assert.deepEqual(heightColour(0.5), CORAL);
  const half = heightColour(0.15); assert.ok(half[0] > PALE[0] - 1 && half[2] < PALE[2]);
  assert.deepEqual(linePoint({ t: 'v', c: 2 }, 3), [2, 3]);
});

test('recorder: a putt is its own record, kept out of the Bag and the practice numbers', async () => {
  const { createRecorder } = await import('../src/recorder.js');
  const { bagStats, practiceShots, courseShots } = await import('../src/mygame/stats.js');
  const mem = {}, storage = { getItem: k => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const rec = createRecorder({ storage });
  const id = rec.putt({ source: 'sim', auto: false, drill: 'free', distFt: 12.34, stimp: 8.6, longFt: 1.234, holed: false });
  const r = rec.get(id);
  assert.equal(r.kind, 'putt'); assert.equal(r.mode, 'putt'); assert.equal(r.practice, false); assert.equal(r.live, false);
  assert.equal(r.distFt, 12.34); assert.equal(r.longFt, 1.23);
  assert.equal(practiceShots(rec.shots).length, 0); assert.equal(courseShots(rec.shots).length, 0);
  assert.deepEqual(bagStats(rec.shots), bagStats([]));
  assert.equal(rec.get(rec.putt({ source: 'cam' })).live, true);
});
