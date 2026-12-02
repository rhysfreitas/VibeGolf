// My game: bag numbers and tendencies from the session record.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bagStats, practiceTendencies, courseTendencies, compare, practiceShots, MIN_SHOTS } from '../src/mygame/stats.js';
import { sampleShots } from '../src/mygame/sample.js';

const rec = (club, carry, extra = {}) => ({ t: 1, club, practice: true, live: true, mode: 'range', ball: { Speed: 110, VLA: 18, TotalSpin: 7000, SpinAxis: 2 },
  clubData: { Speed: 82, Path: -1, FaceToTarget: 1, AngleOfAttack: -4 }, trust: { club: null, spin: 'use' }, result: { carry, total: carry + 6, landOffline: 3 }, ...extra });

test('the bag uses Practice Ground shots only, and orders clubs from driver down with gaps', () => {
  const shots = [rec('7i', 150), rec('7i', 152), rec('7i', 154), rec('DR', 230), rec('DR', 240), rec('DR', 235),
    rec('7i', 90, { practice: false, mode: 'game' }), rec('7i', 60, { live: false }), rec('9i', 130)];
  const bag = bagStats(shots);
  assert.deepEqual(bag.map(r => r.club), ['DR', '7i', '9i']);
  assert.equal(bag[1].carry, 152); assert.equal(bag[0].gap, 235 - 152);
  assert.equal(bag[2].enough, false, 'one shot is not enough for a club');
  assert.equal(practiceShots(shots).length, 7);
});

test('ignored spin stays out of the bag\'s spin number', () => {
  const shots = [rec('7i', 150), rec('7i', 151), rec('7i', 152, { ball: { Speed: 110, VLA: 18, TotalSpin: 1200 }, trust: { club: null, spin: 'ignore' } })];
  assert.equal(bagStats(shots)[0].spin, 7000);
});

test('practice tendencies: the miss side, shape and path for each club with enough shots', () => {
  const shots = Array.from({ length: 6 }, (_, i) => rec('7i', 150, { result: { carry: 150, total: 156, landOffline: i < 4 ? 14 : 0 }, coach: i === 2 ? [{ type: 'read', id: 'flip' }] : null, feel: i === 1 ? 'thin' : null }));
  const [t] = practiceTendencies(shots);
  assert.ok(Math.abs(t.right - 4 / 6) < 1e-9); assert.equal(t.left, 0);
  assert.equal(t.path, -1); assert.equal(t.ftp, 2); assert.deepEqual(t.reads, [['flip', 1]]); assert.equal(t.feels.thin, 1);
});

test('course tendencies and how a club plays differently from practice, on the example data', () => {
  const S = sampleShots(Date.UTC(2026, 10, 11)), C = courseTendencies(S);
  assert.ok(C.n > 20 && C.rounds === 2);
  assert.ok(C.drive.n === 14 && C.drive.right > C.drive.left, 'the example player pushes the driver');
  const a = C.approaches.find(x => x.lo === 100);
  assert.ok(a.n > 0 && a.short > a.long, 'and comes up short with the irons');
  assert.ok(compare(bagStats(S), practiceTendencies(S), C).some(x => x.club === 'DR' && x.kind === 'side' && x.by > 0));
  assert.ok(MIN_SHOTS >= 3);
});

import { puttStats, puttShots } from '../src/mygame/stats.js';
const pt = (distFt, extra = {}) => ({ t: 1, kind: 'putt', mode: 'putt', practice: false, live: false, source: 'sim', drill: 'free', distFt, lineDeg: 0.5, longFt: -1, sideFt: 0.2, leaveFt: 1.02, holed: false, ...extra });

test('putting: makes by distance leave gimmes out, and only putt records count', () => {
  const shots = [pt(3, { holed: true }), pt(3, { holed: true, gimme: true }), pt(3), pt(15, { holed: true }), rec('7i', 150)];
  const P = puttStats(shots);
  assert.equal(P.n, 4); assert.equal(puttShots(shots).length, 4);
  assert.deepEqual(P.makes.map(b => [b.id, b.made, b.n]), [['3', 1, 3], ['6', 0, 0], ['9', 0, 0], ['10', 1, 1], ['20', 0, 0]]);
});

test('putting: lag putts, three-putts in free putting, the start line without Ideal putts', () => {
  const shots = [
    pt(30, { drill: 'lag', longFt: -4, leaveFt: 4 }), pt(40, { drill: 'lag', longFt: 2, leaveFt: 2 }), pt(26, { drill: 'lag', holed: true }),
    // a hole in three from 35 ft, then one in two from 12 ft
    pt(35, { strokes: 1, leaveFt: 6 }), pt(6, { strokes: 2, leaveFt: 2 }), pt(2, { strokes: 3, holed: true }),
    pt(12, { strokes: 1, leaveFt: 1 }), pt(1, { strokes: 2, holed: true }),
    pt(8, { ideal: true, lineDeg: 0 }),
  ];
  const P = puttStats(shots);
  assert.equal(P.lag.n, 4);                      // the three lag putts and the 35 footer
  assert.equal(P.free.holes, 2); assert.equal(P.free.three, 1); assert.equal(P.free.putts, 2.5);
  assert.deepEqual(P.free.byFirst.map(b => [b.n, b.three]), [[1, 0], [1, 1], [0, 0]]);
  assert.equal(P.line.n, shots.length - 1, 'the Ideal putt stays out of the start line');
});

test('the demo data has putts for the Putting tab', () => {
  const P = puttStats(sampleShots(1.8e12));
  assert.ok(P.n > 50 && P.free.holes > 5 && P.lag.n > 5);
});
