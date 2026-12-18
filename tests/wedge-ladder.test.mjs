// Wedge Ladder rules: judging landings, climbing and dropping, points, and the ideal shot per rung.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/physics.js';
import { solveShot } from '../src/minigames/aim.js';
import { YD, CLUBS, DIFFICULTIES, LATERAL_YD, judge, step, points, rungPoints } from '../src/minigames/wedge-logic.js';

const diff = id => DIFFICULTIES.find(d => d.id === id);
const at = (yd, xYd = 0) => ({ x: xYd * YD, z: -yd * YD });

test('judge: bands, perfects, long/short and off the runway', () => {
  const d = diff('amateur');
  let j = judge(at(60.4), d, 2); assert.ok(j.inBand && j.perfect);
  j = judge(at(63.5), d, 2); assert.ok(j.inBand && !j.perfect);
  j = judge(at(60 + d.band + 1.5), d, 2); assert.ok(!j.inBand && j.dir === 'long' && Math.abs(j.missYd - 1.5) < 1e-6);
  j = judge(at(52), d, 2); assert.equal(j.dir, 'short');
  j = judge(at(60, LATERAL_YD + 4), d, 2); assert.ok(!j.inBand && !j.onRunway && j.dir === 'right');
  assert.ok(judge(at(64.5), diff('beginner'), 2).inBand && !judge(at(63), diff('tour'), 2).inBand);
});

test('the ladder: climb on hits, drop on misses, hold the top', () => {
  assert.deepEqual(step(0, false, 6), { rung: 0, dropped: false });
  assert.equal(step(2, true, 6).rung, 3);
  assert.equal(step(3, false, 6).rung, 2);
  const top = step(5, true, 6); assert.ok(top.rung === 5 && top.held && !top.climbed);
});

test('points grow with the rung, double for a perfect, bonus at the top', () => {
  const d = diff('amateur'), n = d.rungs.length;
  assert.equal(points(0, { inBand: true, perfect: false }, n), rungPoints(0));
  assert.ok(points(4, { inBand: true, perfect: false }, n) > points(1, { inBand: true, perfect: false }, n));
  assert.equal(points(2, { inBand: true, perfect: true }, n), rungPoints(2) * 2);
  assert.ok(points(n - 1, { inBand: true, perfect: false }, n) > rungPoints(n - 1));
  assert.equal(points(3, { inBand: false }, n), 0);
});

test('the ideal shot lands in the perfect window on every rung', () => {
  const sim = b => simulate(b, { groundAt: () => 0, surfaceAt: () => 'fairway' });
  const d = diff('tour');
  d.rungs.forEach((yd, i) => {
    const s = solveShot(sim, CLUBS, { x: 0, z: -yd * YD }), r = sim(s.ball);
    const l = r.pts.find(p => p.phase !== 'flight').p;
    const j = judge({ x: l[0], z: l[2] }, d, i);
    assert.ok(j.perfect, `${yd} yd: landed ${j.yd.toFixed(1)}`);
  });
});

/* ---------- the race against the computer (17 December 2026) ---------- */
import * as WL from '../src/minigames/wedge-logic.js';
import * as RV from '../src/minigames/rivals.js';
import { amateurMiss } from '../src/minigames/aim.js';
function seeded(seed) { let s = seed >>> 0; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0; return (s >>> 8) / 16777216; }; }

test('race: a hit climbs one, a perfect two, a miss nothing, and nobody drops', () => {
  const d = diff('amateur'), n = d.rungs.length, race = WL.createRace([{ name: 'You' }, { name: 'Dusty', cpu: 'regular' }], n);
  const hit = i => judge(at(d.rungs[i] + 2), d, i), perfect = i => judge(at(d.rungs[i]), d, i), miss = i => judge(at(d.rungs[i] + 9), d, i);
  assert.equal(WL.raceStep(race, 0, hit(0)).gain, 1); assert.equal(WL.raceTarget(race, 0), 1);
  assert.equal(WL.raceStep(race, 0, miss(1)).gain, 0); assert.equal(race.racers[0].rung, 1, 'a miss does not drop');
  const o = WL.raceStep(race, 0, perfect(1)); assert.equal(o.gain, 2); assert.ok(o.skipped); assert.equal(race.racers[0].rung, 3);
  assert.equal(race.racers[0].swings, 3); assert.equal(race.racers[0].hits, 2); assert.equal(race.winner, -1);
});
test('race: clearing the top rung wins, and the first home stays the winner', () => {
  const d = diff('beginner'), n = d.rungs.length, race = WL.createRace([{ name: 'You' }, { name: 'Dusty' }], n), hit = (r, i) => WL.raceStep(race, r, judge(at(d.rungs[i] + 2), d, i));
  for (let k = 0; k < n - 1; k++) assert.equal(hit(1, WL.raceTarget(race, 1)).done, false);
  assert.equal(WL.raceTarget(race, 1), n - 1, 'on the top rung, not yet home');
  assert.ok(hit(1, n - 1).done); assert.equal(race.winner, 1);
  for (let k = 0; k < n; k++) hit(0, WL.raceTarget(race, 0));
  assert.ok(race.racers[0].done); assert.equal(race.winner, 1, 'the first home keeps the win');
  assert.deepEqual(WL.raceStandings(race), [1, 0]);
  // a perfect from the rung below the top goes straight home
  const r2 = WL.createRace([{ name: 'You' }], n); r2.racers[0].rung = n - 2;
  assert.ok(WL.raceStep(r2, 0, judge(at(d.rungs[n - 2]), d, n - 2)).done);
});
test('race: the rivals shoot at the Amateur\'s zones on the player\'s rungs, and finish in a sensible number of swings', () => {
  const tour = WL.rivalDiff(diff('tour')); assert.equal(tour.band, diff('amateur').band); assert.deepEqual(tour.rungs, diff('tour').rungs);
  const d = WL.rivalDiff(diff('amateur')), n = d.rungs.length, sim = b => simulate(b, { groundAt: () => 0 }), sols = new Map();
  const sol = yd => { if (!sols.has(yd)) sols.set(yd, solveShot(sim, CLUBS, { x: 0, z: -yd * YD })); return sols.get(yd); };
  const mean = k => { const rnd = seeded(5); let tot = 0; for (let g = 0; g < 25; g++) { const race = WL.createRace([{ name: 'r' }], n);
    while (race.winner < 0 && race.racers[0].swings < 80) { const i = WL.raceTarget(race, 0), lp = sim(RV.scattered(sol(d.rungs[i]).ball, k, amateurMiss, rnd)).pts.find(q => q.phase !== 'flight').p; WL.raceStep(race, 0, judge({ x: lp[0], z: lp[2] }, d, i)); }
    tot += race.racers[0].swings; } return tot / 25; };
  const rookie = mean(RV.skillById('rookie').k), sharp = mean(RV.skillById('sharp').k);
  assert.ok(sharp >= 6 && sharp <= 12, `Sharp home in ${sharp} swings`); assert.ok(rookie > sharp && rookie <= 20, `Rookie home in ${rookie} swings`);
});
