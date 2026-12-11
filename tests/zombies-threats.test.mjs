// The zombies game, stage 3: the special zombies and the rides as traps (src/zombies/zombies-logic.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARK, YD, station, fieldFrame, fieldOf, fromField, toField, makeGround } from '../src/zombies/park-map.js';
import { createRun, specialsFor, TUNE, SPECIAL_POINTS, packsInView } from '../src/zombies/zombies-logic.js';

const seeded = (s = 7) => () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0; return (s >>> 8) / 16777216; };
const from = (() => { const s = station(PARK, 'N'); return { x: s.ball[0], z: s.ball[2] }; })();
const mid = fieldFrame(PARK, fieldOf(PARK, 'midway'));
const at = (d, l = 0) => fromField(mid, d, l);
const put = (run, d, l, o = {}) => { const [x, z] = at(d, l); const zb = { id: 900 + run.zombies.length, pack: 99, field: 'midway', x, z, state: 'walk', kind: 'walker', target: 'N', path: [[3, -14]], split: true, slot: -1, pullT: 0, speed: 1.25 * YD, ...o }; run.zombies.push(zb); return zb; };
const quiet = (o = {}) => createRun(PARK, { rng: seeded(3), tune: { firstWait: 9999, ...o } });

test('specials are used sparingly: Bloaters from round 3, Sprinters from 5, a Brute every other round from 7, a General every third from 9', () => {
  assert.deepEqual(specialsFor(2), []);
  assert.deepEqual(specialsFor(3), ['bloater']);
  assert.deepEqual(specialsFor(5), ['bloater', 'sprinter']);
  assert.deepEqual(specialsFor(7), ['bloater', 'bloater', 'sprinter', 'brute']);
  assert.deepEqual(specialsFor(8), ['bloater', 'bloater', 'sprinter']);
  assert.deepEqual(specialsFor(9), ['bloater', 'bloater', 'bloater', 'sprinter', 'sprinter', 'brute', 'general']);
  assert.deepEqual(SPECIAL_POINTS, { bloater: 100, sprinter: 150, brute: 250, general: 400 });
});

test('a round brings its specials in its packs, one a pack', () => {
  const r = createRun(PARK, { rng: seeded(5), tune: { firstWait: 0.1, round1: 12 } });
  r.round = 4; r.step(0.2); // round 5
  for (let i = 0; i < 400 && r.queue > 0; i++) r.step(0.1);
  const kinds = r.zombies.map(z => z.kind);
  assert.equal(kinds.filter(k => k === 'bloater').length, 1); assert.equal(kinds.filter(k => k === 'sprinter').length, 1);
  const packs = {}; for (const z of r.zombies) if (z.kind !== 'walker') packs[z.pack] = (packs[z.pack] || 0) + 1;
  assert.ok(Object.values(packs).every(n => n === 1));
});

test('a Bloater bursts when it dies and takes its neighbours; at a window it takes three boards', () => {
  const r = quiet();
  const b = put(r, 80, 0, { kind: 'bloater' }), n1 = put(r, 82, 2), n2 = put(r, 79, -3), far = put(r, 92, 0);
  const res = r.blast({ x: b.x, z: b.z }, 1.5, from);
  assert.ok([b, n1, n2].every(z => z.state === 'dead')); assert.equal(far.state, 'walk');
  assert.equal(res.bursts.length, 1); assert.equal(res.kills.find(k => k.z === b).pts, SPECIAL_POINTS.bloater + 40);
  assert.equal(res.kills.find(k => k.z === n1).cause, 'burst');
  // at the window
  const r2 = createRun(PARK, { rng: seeded(4), tune: { firstWait: 9999 } });
  const w = put(r2, 3, 0, { kind: 'bloater', path: [[3, -12.5]], slot: 0 });
  let ev = []; for (let i = 0; i < 100 && w.state !== 'dead'; i++) ev.push(...r2.step(0.1));
  assert.ok(ev.some(e => e.type === 'bloaterWindow')); assert.equal(r2.windows.N.boards, 2); assert.equal(r2.points, 500, 'no points');
});

test('a Sprinter dashes about 40 yd, stands 6 to 8 s, and gets in in about a third of the time', () => {
  const r = quiet(), sp = put(r, 200, 0, { kind: 'sprinter', dash: TUNE.dashYd * YD, rest: 0 }), wk = put(r, 200, 5);
  let ev = [], t = 0, rest = null;
  for (; t < 30; t += 0.1) { const e = r.step(0.1); ev.push(...e); if (!rest && e.some(o => o.type === 'rest')) rest = { t, d: toField(mid, sp.x, sp.z).d }; }
  assert.ok(rest, 'it rested'); assert.ok(Math.abs(200 - rest.d - 40) < 3, `dashed ${200 - rest.d} yd`);
  // still while resting
  const r3 = quiet(), s3 = put(r3, 200, 0, { kind: 'sprinter', dash: 0.01, rest: 0 }); r3.step(0.1); const p = [s3.x, s3.z]; for (let i = 0; i < 50; i++) r3.step(0.1);
  assert.deepEqual([s3.x, s3.z], p);
  const dS = 200 - toField(mid, sp.x, sp.z).d, dW = 200 - toField(mid, wk.x, wk.z).d;
  assert.ok(dS / dW > 2.3 && dS / dW < 4, `sprinter ${dS.toFixed(0)} yd, walker ${dW.toFixed(0)} yd`);
});

test('a Brute takes three blasts or one landing within 2 yd, pulls two boards at a time, and goes straight at its window', () => {
  const r = quiet(), b = put(r, 80, 0, { kind: 'brute', hp: 3 });
  for (let i = 0; i < 2; i++) { r.blast({ x: b.x + 4, z: b.z }, 6, from); assert.equal(b.state, 'walk'); }
  const res = r.blast({ x: b.x + 4, z: b.z }, 6, from); assert.equal(b.state, 'dead'); assert.equal(res.kills[0].pts, SPECIAL_POINTS.brute);
  const b2 = put(r, 80, 0, { kind: 'brute', hp: 3 }); r.blast({ x: b2.x + 1, z: b2.z }, 3, from); assert.equal(b2.state, 'dead', 'a landing within 2 yd');
  // two boards a pull
  const r2 = createRun(PARK, { rng: seeded(4), tune: { firstWait: 9999, boardSecs: 1 } });
  const w = put(r2, 3, 0, { kind: 'brute', hp: 3, path: [[3, -12.5]], slot: 0, noSplit: true });
  for (let i = 0; i < 40 && r2.windows.N.boards === 5; i++) r2.step(0.1);
  assert.equal(r2.windows.N.boards, 3);
});

test('the General stands on a ride platform on a long field; his packs come bigger and together; they falter when he falls', () => {
  const r = createRun(PARK, { rng: seeded(6), tune: { firstWait: 0.1, packGap: 2 } });
  r.round = 8; r.step(0.2); // round 9
  const g = r.zombies.find(z => z.kind === 'general'); assert.ok(g);
  assert.equal(g.field, 'midway', 'the only long field open');
  const { d } = toField(mid, g.x, g.z); assert.ok(Math.abs(d - 148) < 1); assert.equal(g.state, 'stand');
  // seen over the crest from the ground floor
  const st = station(PARK, 'N'), packs = packsInView(r, st, { groundAt: makeGround(PARK) });
  assert.ok(packs.some(p => p.zs.includes(g)), 'seen from the north window');
  for (let i = 0; i < 300 && !r.zombies.some(z => z.general === g.id && z.field === 'midway'); i++) r.step(0.1);
  const his = r.zombies.filter(z => z.general === g.id);
  assert.ok(his.length >= TUNE.packMin + TUNE.generalPack - 1);
  assert.equal(new Set(his.filter(z => z.kind === 'walker').map(z => z.speed)).size, 1, 'one pace');
  assert.ok(his.every(z => z.noSplit));
  // the round can't end while he stands
  for (const z of r.zombies) if (z !== g) { z.state = 'dead'; z.diedAt = r.t; } r.queue = 0; r.step(0.1); assert.equal(r.phase, 'round');
  // he falls: his walkers falter
  const w = put(r, 120, 0, { general: g.id });
  const res = r.blast({ x: g.x, z: g.z }, 3, from); assert.equal(res.kills[0].pts, SPECIAL_POINTS.general + 40);
  const p0 = [w.x, w.z]; for (let i = 0; i < 30; i++) r.step(0.1); assert.deepEqual([w.x, w.z], p0);
  for (let i = 0; i < 20; i++) r.step(0.1); assert.notDeepEqual([w.x, w.z], p0);
});

test('rides as traps: a ball within 8 yd runs the ride once and clears what is near it; the coaster sweeps the field', () => {
  const r = quiet();
  const sw = r.rides.swing, near = put(r, 150, 10), brute = put(r, 165, -8, { kind: 'brute', hp: 3 }), far = put(r, 200, 0);
  const res = r.blast({ x: sw.xz[0] + 5, z: sw.xz[1] }, 1, from);
  assert.deepEqual(res.rides.map(x => x.id), ['swing']); assert.equal(res.rides[0].kills, 2);
  assert.equal(near.state, 'dead'); assert.equal(brute.state, 'dead', 'a ride kills a Brute outright'); assert.equal(far.state, 'walk');
  assert.equal(r.rides.swing.armed, false);
  assert.equal(r.blast({ x: sw.xz[0], z: sw.xz[1] }, 1, from).rides.length, 0, 'spent');
  // off target: nothing
  assert.equal(r.blast({ x: r.rides.carousel.xz[0] + 12, z: r.rides.carousel.xz[1] }, 1, from).rides.length, 0);
  // the coaster train: everything within 12 yd of its track, all the way across
  const co = fieldFrame(PARK, fieldOf(PARK, 'coaster'));
  const mk = (d, l) => { const [x, z] = fromField(co, d, l); const zb = { id: 950 + r.zombies.length, field: 'coaster', x, z, state: 'walk', kind: 'walker', path: [[x, z]], split: true, slot: -1 }; r.zombies.push(zb); return zb; };
  const a = mk(110, -50), b = mk(120, 45), c = mk(140, 0);
  const res2 = r.blast({ x: r.rides.coaster.xz[0], z: r.rides.coaster.xz[1] }, 1, from);
  assert.equal(res2.rides[0].id, 'coaster'); assert.ok(a.state === 'dead' && b.state === 'dead'); assert.equal(c.state, 'walk');
  // re-armed at the ride controls in the wing, 500 a ride
  r.points = 2000; assert.match(r.offer('controls').why, /shut/);
  r.buy('door-A'); assert.equal(r.offer('controls').ride, 'swing'); assert.equal(r.offer('controls', 'coaster').ride, 'coaster');
  r.buy('controls', 'coaster'); assert.equal(r.rides.coaster.armed, true); assert.equal(r.points, 2000 - 750 - 500);
});
