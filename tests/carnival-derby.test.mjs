// Carnival Derby: the rules (src/minigames/derby-logic.js) for its three scenes.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { simulate } from '../src/physics.js';
import { CLUBS } from '../src/minigames/shape-it-logic.js';
import { toolBall, amateurMiss } from '../src/minigames/aim.js';
import { solveLanding } from '../src/minigames/trouble-logic.js';
import * as DL from '../src/minigames/derby-logic.js';

const flat = b => simulate(b, { groundAt: () => 0, flightOnly: true });
const idealFor = (S, lane, stage) => { const at = DL.aimOf(S, lane, stage), sim = at.flat ? flat : b => simulate(b, { groundAt: S.groundAt, flightOnly: true }); return solveLanding(sim, CLUBS, at, { toolBall }).ball; };
const fly = (S, ball) => simulate(ball, { groundAt: S.groundAt }).pts;
const F = pts => pts.map(q => ({ phase: 'flight', ...q }));
const res = (o = {}) => ({ hit: true, gain: 1, best: false, ...o });

test('carnival derby: every scene has four lanes, the player in the lane straight ahead', () => {
  assert.equal(DL.LANE_X[DL.SEATS[0]], 0);
  for (const sc of DL.SCENES) { const S = DL.createSetup(sc.id, {}); assert.equal(S.targets ? S.targets.length : S.pads.length, 4, sc.id); assert.ok(sc.stance && sc.unit, sc.id); }
});

test('carnival derby: the Ideal swing scores in every scene and stage, at every difficulty', () => {
  for (const d of DL.DIFFICULTIES) {
    for (const lane of [DL.SEATS[0]]) {
      const sizes = [1, 1, 1, 1]; sizes[lane] = d.s;
      for (const id of ['derby', 'clown']) { const S = DL.createSetup(id, { sizes }), ball = idealFor(S, lane, 0), off = DL.aimOf(S, lane, 0).x; assert.ok(Math.abs(off - S.targets[lane].x) < 1e-6); const r = DL.judge(S, lane, fly(S, ball)); assert.ok(r.hit, `${id} ${d.id} lane ${lane}`); if (id === 'derby') assert.equal(r.gain, 3); }
      const S = DL.createSetup('rocket', { sizes });
      for (const stage of [0, 1, 2]) { const r = DL.judge(S, lane, fly(S, idealFor(S, lane, stage)), { stage }); assert.ok(r.hit && r.gain === 2, `rocket ${d.id} lane ${lane} stage ${stage}`); }
    }
  }
});

test('carnival derby: the Derby pays 3, 2, 1 by ring and nothing off it', () => {
  const S = DL.createSetup('derby', {}), T = S.targets[1], at = (dx, dz) => F([{ t: 0, p: [0, 0, 0] }, { t: 1, p: [T.x + dx, T.y + 20, T.z + dz + 20] }, { t: 2, phase: 'roll', p: [T.x + dx, S.groundAt(T.x + dx, T.z + dz), T.z + dz] }]);
  const sc = DL.DERBY;
  assert.equal(DL.judge(S, 1, at(0, 0)).gain, 3);
  assert.equal(DL.judge(S, 1, at(T.r * (sc.dot + sc.inner) / 2, 0)).gain, 2);
  assert.equal(DL.judge(S, 1, at(0, T.r * (sc.inner + 1) / 2)).gain, 1);
  const miss = DL.judge(S, 1, at(0, T.r * 1.2)); assert.equal(miss.gain, 0); assert.equal(miss.why, 'short');
  assert.equal(DL.judge(S, 1, at(T.r * 1.3, 0)).why, 'right');
});

test('carnival derby: the clown only counts the mouth, and a face stops the ball', () => {
  const S = DL.createSetup('clown', {}), T = S.targets[1], through = (x, y) => F([{ t: 0, p: [0, 0, 0] }, { t: 1, p: [x, y, T.z + 5] }, { t: 1.1, p: [x, y, T.z - 5] }]);
  const hit = DL.judge(S, 1, through(T.x, T.y)); assert.ok(hit.hit && hit.stop);
  const high = DL.judge(S, 1, through(T.x, T.y + T.h)); assert.ok(!high.hit); assert.equal(high.why, 'high'); assert.ok(high.face && high.stop, 'above the mouth is still the face');
  const wide = DL.judge(S, 1, through(T.x + T.w, T.y)); assert.equal(wide.why, 'right');
  const short = DL.judge(S, 1, F([{ t: 0, p: [0, 0, 0] }, { t: 1, p: [0, 5, -40] }, { t: 2, phase: 'roll', p: [0, S.groundAt(0, -60), -60] }])); assert.equal(short.why, 'short');
  // a bigger mouth for an easier level
  const B = DL.createSetup('clown', { sizes: [1, DL.DIFFICULTIES[0].s, 1, 1] }); assert.ok(B.targets[1].w > T.w && B.targets[1].h > T.h);
});

test('carnival derby: the clown\'s stream pays +1, +2, +3 and a miss breaks it', () => {
  const S = DL.createSetup('clown', {}), race = DL.createRace(S, [{ name: 'a' }, { name: 'b' }]);
  assert.deepEqual([1, 2, 3, 4].map(() => DL.apply(race, 0, res()).gain), [1, 2, 3, 3]);
  assert.equal(DL.apply(race, 0, { hit: false, gain: 0 }).gain, 0); assert.equal(race.racers[0].streak, 0);
  assert.equal(DL.apply(race, 0, res()).gain, 1);
  assert.equal(race.racers[0].prog, 10); assert.equal(race.racers[1].prog, 0);
});

test('carnival derby: the rocket fills three stages of four pumps in order, further out each time', () => {
  const S = DL.createSetup('rocket', {}), race = DL.createRace(S, [{ name: 'a' }]), R = race.racers[0];
  assert.ok(S.ladder[0] < S.ladder[1] && S.ladder[1] < S.ladder[2]);
  assert.ok(S.pads[1][0].r < S.pads[1][1].r && S.pads[1][1].r < S.pads[1][2].r, 'further pads are bigger');
  DL.apply(race, 0, res({ gain: 2, best: true })); DL.apply(race, 0, res({ gain: 1 })); assert.equal(R.stage, 0); assert.equal(R.pumps, 3);
  const o = DL.apply(race, 0, res({ gain: 2 })); assert.equal(o.gain, 1, 'a stage takes no more than it holds'); assert.ok(o.stageDone); assert.equal(R.stage, 1); assert.equal(R.pumps, 0);
  for (let k = 0; k < 8; k++) DL.apply(race, 0, res());
  assert.ok(R.done); assert.equal(R.prog, DL.GOAL); assert.equal(race.winner, 0);
  // a ball on another stage's pad is no fuel
  const P = S.pads[1][1], q = F([{ t: 0, p: [0, 0, 0] }, { t: 1, p: [P.x, P.y + 30, P.z + 20] }, { t: 2, phase: 'roll', p: [P.x, P.y, P.z] }]);
  const r = DL.judge(S, 1, q, { stage: 0 }); assert.ok(!r.hit); assert.equal(r.why, 'other-pad');
  // the ladder scales with the player
  assert.ok(DL.ladderFor(0.75)[2] < DL.ROCKET.ladder[2]); assert.deepEqual(DL.ladderFor(1), DL.ROCKET.ladder);
});

test('carnival derby: first to 12 wins, never past 12, and standings follow progress', () => {
  const S = DL.createSetup('derby', {}), race = DL.createRace(S, [{ name: 'a' }, { name: 'b' }, { name: 'c' }]);
  for (let k = 0; k < 3; k++) DL.apply(race, 1, res({ gain: 3 }));
  DL.apply(race, 2, res({ gain: 2 }));
  assert.deepEqual(DL.standings(race), [1, 2, 0]);
  const o = DL.apply(race, 1, res({ gain: 3 })); assert.ok(o.done); assert.equal(race.winner, 1);
  DL.apply(race, 1, res({ gain: 3 })); assert.equal(race.racers[1].prog, 12); assert.equal(race.racers[1].swings, 4, 'a finished racer swings no more');
});

test('carnival derby: rivals swing down their own lane, and a sharper rival finishes sooner', () => {
  const swingsOf = (id, k, seed) => { let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const S = DL.createSetup(id, {}), race = DL.createRace(S, [{ name: 'a' }, { name: 'b' }]), R = race.racers[1]; let n = 0;
    while (!R.done && n < 90) { const off = DL.aimOf(S, R.lane, R.stage).x, gAt = (x, z) => S.groundAt(x + off, z);
      const ball = DL.rivalBall(S, R.lane, R.stage, k, { sims: { flat, ground: b => simulate(b, { groundAt: gAt, flightOnly: true }) }, solve: (sim, at) => solveLanding(sim, CLUBS, at, { toolBall }), miss: b => amateurMiss(b, rnd), rnd, from: off });
      const pts = simulate(ball, { groundAt: gAt }).pts.map(q => ({ ...q, p: [q.p[0] + off, q.p[1], q.p[2]] })); DL.apply(race, 1, DL.judge(S, R.lane, pts, { stage: R.stage })); n++; }
    return n; };
  for (const id of ['derby', 'clown', 'rocket']) {
    const avg = k => [11, 222, 3333, 44444].reduce((a, s) => a + swingsOf(id, k, s), 0) / 4, rookie = avg(DL.RIVALS[0].k), sharp = avg(DL.RIVALS[2].k);
    assert.ok(sharp < rookie, `${id}: sharp ${sharp} < rookie ${rookie}`); assert.ok(sharp >= 4 && rookie < 60, `${id}: ${sharp}..${rookie}`);
  }
});

test('carnival derby: a cut flight ends where the ball stopped', () => {
  const pts = F([{ t: 0, p: [0, 0, 0] }, { t: 1, p: [0, 10, -50] }, { t: 2, p: [0, 12, -100] }, { t: 3, p: [0, 0, -150] }]);
  const c = DL.crossAt(pts, -75); assert.ok(Math.abs(c.t - 1.5) < 1e-9); assert.ok(Math.abs(c.y - 11) < 1e-9);
  const cut = DL.cutAt(pts, { t: c.t, p: c.p }); assert.equal(cut.length, 4); assert.deepEqual(cut[2].p, c.p); assert.equal(cut[3].phase, 'rest');
});

test('carnival derby: the launch site is one place for every player, and every pad stands clear of it', () => {
  const stock = DL.createSetup('rocket', {});
  for (const f of [0.4, 0.55, 0.75, 1, 1.1]) for (const d of DL.DIFFICULTIES) {
    const S = DL.createSetup('rocket', { sizes: [1, d.s, 1, 1], ladder: DL.ladderFor(f) });
    for (let z = 0; z > -300; z -= 7) assert.equal(S.hAt(z), stock.hAt(z), `ground at ${z} for ${f}`);
    for (const p of S.pads[1]) for (const k of [-1, -0.5, 0, 0.5, 1]) assert.ok(p.y - k * p.r * p.sl > S.hAt(p.z + k * p.r) + 0.5, `pad ${p.stage} at ${f}, ${d.id}`);
    const p = S.pads[1][0]; assert.ok((1.6 - (p.y - p.r * p.sl)) / (5.2 - p.z - p.r) < 0.211, `the first pad shows over the kerb at ${f}, ${d.id}`);
  }
});

test('carnival derby: every part the scenes ask for was baked, with its depth', () => {
  const dir = new URL('../assets/plates/', import.meta.url), has = f => fs.existsSync(new URL(f, dir));
  const want = { derby: ['r0_a', 'r1_b', 'r1_a', 'r1_p', 'r1_t', 'r2_a', 'r3_a'], clown: ['c_b', 'c_a', 'c_p', 'c_t', 'b0_a', 'b1_a', 'b2_a', 'b3_a'], rocket: [0, 1, 2, 3].flatMap(i => [`rk${i}_a`, `rk${i}_f`, `tk${i}_a`]) };
  for (const [s, parts] of Object.entries(want)) {
    const M = JSON.parse(fs.readFileSync(new URL(`derby/${s}.json`, dir), 'utf8'));
    for (const p of parts) assert.ok(M.layers[p] && has(`derby/${s}_${p}_wide.webp`) && has(`derby/${s}_${p}_wide_z.png`), `${s} ${p}`);
    for (const e of ['wide', 'screen']) assert.ok(has(`pf_${s}_${e}.webp`) && has(`pf_${s}_${e}_z.png`), `${s} ${e}`);
  }
  for (const f of ['derby_horses', 'rocket_pads', 'rocket_drum']) assert.ok(has(`derby/${f}.webp`), f);
});
