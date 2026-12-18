// Island Hopper rules: island options, landings, pads, falls, and the hop solver.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/physics.js';
import { CLUBS } from '../src/minigames/shape-it-logic.js';
import { YD, DIFFICULTIES, BANDS, startIsland, makeOptions, groundAt, islandAt, resolveHop, solveHop, padRadius, distYd, VOID_Y } from '../src/minigames/island-logic.js';

const diff = id => DIFFICULTIES.find(d => d.id === id);
function rng(seed) { let s = seed >>> 0; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0; return (s >>> 8) / 16777216; }; }
const local = (islands, from) => (x, z) => { const v = groundAt(islands, x + from.x, z + from.z); return v === null ? null : v - from.y; };
const fly = (ball, islands, from) => simulate(ball, { groundAt: local(islands, from), voidY: VOID_Y });

test('three options: short, mid, long, in their distance bands, never overlapping', () => {
  for (let s = 1; s < 40; s++) {
    const cur = startIsland(diff('amateur')), from = { x: 0, y: 0, z: 0 };
    const opts = makeOptions(from, s % 12, diff('amateur'), rng(s), [cur]);
    assert.equal(opts.length, 3);
    opts.forEach((I, i) => {
      const b = BANDS[i], yd = distYd(from, I);
      assert.ok(yd >= b.yd[0] - 0.01 && yd <= b.yd[1] + 0.01, `${b.id} at ${yd.toFixed(0)} yd`);
    });
    const all = [cur, ...opts];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) assert.ok(Math.hypot(all[i].x - all[j].x, all[i].z - all[j].z) > all[i].r + all[j].r);
  }
});

test('islands shrink as the run goes on', () => {
  const a = makeOptions({ x: 0, y: 0, z: 0 }, 0, diff('pro'), rng(3));
  const b = makeOptions({ x: 0, y: 0, z: 0 }, 10, diff('pro'), rng(3));
  assert.ok(b[1].r < a[1].r);
});

test('the ideal hop rests on its island, usually on the pad', () => {
  let pads = 0, n = 0;
  for (let s = 1; s <= 12; s++) {
    const cur = startIsland(diff('beginner')), from = { x: 0, y: 0, z: 0 };
    const opts = makeOptions(from, 0, diff('beginner'), rng(s * 7), [cur]), islands = [cur, ...opts];
    for (const I of opts) {
      const sol = solveHop(simulate, CLUBS, from, I, islands);
      const r = fly(sol.ball, islands, from);
      const res = resolveHop(r.pts, r.outcome, from, cur, opts);
      assert.equal(res.kind, 'hop', `seed ${s} ${I.band}: ${res.kind}`);
      assert.equal(res.island, I);
      n++; if (res.pad) pads++;
    }
  }
  assert.ok(pads / n >= 0.8, `pad rate ${pads}/${n}`);
});

test('a short ball falls into the clouds and reports the miss', () => {
  const cur = startIsland(diff('pro')), from = { x: 0, y: 0, z: 0 };
  const opts = makeOptions(from, 0, diff('pro'), rng(11), [cur]), islands = [cur, ...opts];
  const sol = solveHop(simulate, CLUBS, from, opts[2], islands);
  const r = fly({ ...sol.ball, Speed: sol.ball.Speed * 0.8 }, islands, from);
  const res = resolveHop(r.pts, r.outcome, from, cur, opts);
  if (res.kind === 'fall') assert.ok(Number.isFinite(res.missYd));
  else assert.notEqual(res.island, opts[2]);
});

test('a dribble stays on your own island', () => {
  const cur = startIsland(diff('beginner')), from = { x: 0, y: 0, z: 0 };
  const opts = makeOptions(from, 0, diff('beginner'), rng(5), [cur]);
  const r = fly({ Speed: 12, VLA: 20, HLA: 0, TotalSpin: 3000, SpinAxis: 0 }, [cur, ...opts], from);
  assert.equal(resolveHop(r.pts, r.outcome, from, cur, opts).kind, 'stayed');
});

test('pad size and points', () => {
  const I = { r: 20 }; assert.ok(Math.abs(padRadius(I) - 4.4) < 1e-9);
  assert.deepEqual(BANDS.map(b => b.points), [100, 200, 350]);
  assert.ok(islandAt([startIsland(diff('pro'))], 0, -4));
});

test('the next tee is on the front of the island you landed on', async () => {
  const { teeSpot, islandAt } = await import('../src/minigames/island-logic.js');
  const I = { id: 99, band: 'mid', x: 10, y: -5, z: -120, r: 15, seed: 2 };
  const t = teeSpot(I);
  assert.ok(t.z < I.z && islandAt([I], t.x, t.z) === I);
});

/* ---------- the race against the computer (17 December 2026) ---------- */
import * as IL from '../src/minigames/island-logic.js';
import * as RV from '../src/minigames/rivals.js';
import { amateurMiss } from '../src/minigames/aim.js';

test('race: a hop is worth its band, a fall or a stay costs only the swing, first to the goal wins', () => {
  const race = IL.createRace([{ name: 'You' }, { name: 'Dusty', cpu: 'regular' }]), hop = b => ({ kind: 'hop', island: { band: b } });
  assert.equal(IL.raceApply(race, 0, hop('short')).gain, 1); assert.equal(IL.raceApply(race, 0, hop('mid')).gain, 2); assert.equal(IL.raceApply(race, 0, hop('long')).gain, 3);
  assert.equal(IL.raceApply(race, 0, { kind: 'fall' }).gain, 0); assert.equal(IL.raceApply(race, 0, { kind: 'stayed' }).gain, 0);
  assert.equal(race.racers[0].prog, 6); assert.equal(race.racers[0].swings, 5); assert.equal(race.racers[0].hops, 3);
  IL.raceApply(race, 1, hop('long')); IL.raceApply(race, 1, hop('long')); IL.raceApply(race, 1, hop('long'));
  assert.deepEqual(IL.raceStandings(race), [1, 0]);
  const o = IL.raceApply(race, 1, hop('long')); assert.equal(o.gain, 1, 'never past the goal'); assert.ok(o.done); assert.equal(race.winner, 1);
  IL.raceApply(race, 0, hop('long')); IL.raceApply(race, 0, hop('long')); assert.ok(race.racers[0].done); assert.equal(race.winner, 1);
});
test('race: a rival hops a real chain of its own and gets home in a sensible number of swings', () => {
  const mean = k => { const rnd = rng(11); let tot = 0; for (let g = 0; g < 12; g++) { const race = IL.createRace([{ name: 'r' }]), ch = IL.rivalChain(rnd);
    while (race.winner < 0 && race.racers[0].swings < 80) { const R = race.racers[0], I = IL.rivalPick(ch, IL.RACE_GOAL - R.prog, 0, rnd);
      assert.ok(ch.options.includes(I)); if (IL.RACE_GOAL - R.prog === 1) assert.equal(I.band, 'short', 'no further than it needs');
      const hops = ch.hop, o = IL.rivalSwing(ch, I, k, { simulate, clubs: CLUBS, scatter: (b, kk) => RV.scattered(b, kk, amateurMiss, rnd), rnd });
      if (o.res.kind === 'hop') { assert.equal(ch.hop, hops + 1); assert.equal(ch.current, o.res.island); assert.equal(ch.options.length, 3); } else assert.equal(ch.hop, hops);
      assert.ok(o.seconds > 1); IL.raceApply(race, 0, o.res); }
    tot += race.racers[0].swings; } return tot / 12; };
  const rookie = mean(RV.skillById('rookie').k), sharp = mean(RV.skillById('sharp').k);
  assert.ok(sharp >= 6 && sharp <= 14, `Sharp home in ${sharp} swings`); assert.ok(rookie > sharp && rookie <= 24, `Rookie home in ${rookie} swings`);
});
test('race: a trailing rival goes long more often', () => {
  const rnd = rng(3), ch = IL.rivalChain(rnd), count = behind => { let n = 0; for (let k = 0; k < 400; k++) if (IL.rivalPick(ch, 10, behind, rnd).band === 'long') n++; return n; };
  assert.ok(count(4) > count(0) * 1.5);
});
