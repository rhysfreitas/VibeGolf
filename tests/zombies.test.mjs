// The zombies game's rules (src/zombies/zombies-logic.js) and its map as data (src/zombies/park-map.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARK, YD, makeGround, station, fieldFrame, toField, route, profileAt, fieldOf, contraptionAt, fromField } from '../src/zombies/park-map.js';
import { createRun, TUNE, blastYd, killPoints, roundSize, neighbours, cornerPoint, packsInView, POINTS } from '../src/zombies/zombies-logic.js';

const seeded = (s = 7) => () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0; return (s >>> 8) / 16777216; };
const runFor = (run, secs, dt = 0.1) => { const out = []; for (let t = 0; t < secs && !run.over; t += dt) out.push(...run.step(dt)); return out; };

test('the ground: the Midway crest and the Ferris wheel brow hide the far field from the ground floor, not from the loft', () => {
  const g = makeGround(PARK), mid = fieldFrame(PARK, fieldOf(PARK, 'midway'));
  const at = d => { const p = [mid.o[0] + mid.dir[0] * d * YD, mid.o[1] + mid.dir[1] * d * YD]; return g(p[0], p[1]); };
  assert.ok(Math.abs(at(60)) < 0.05, 'level to 90 yd');
  assert.ok(Math.abs(at(130) / YD - 2.2) < 0.15, 'the crest about 2.2 yd up at 130');
  // a zombie's head (1.7 m) at 200 yd: hidden from a ground-floor eye, seen from the loft
  const sees = (eyeY, d) => { const top = at(d) + 1.7; for (let k = 1; k < 60; k++) { const s = d * k / 60, y = eyeY + (top - eyeY) * k / 60; if (at(s) > y + 0.02 && s > 20) return false; } return true; };
  const eyeG = PARK.floors.ground + 1.6, eyeL = PARK.floors.loft + 1.6;
  assert.ok(Math.abs(eyeG / YD - 2.5) < 0.1 && Math.abs(eyeL / YD - 8) < 0.2, 'eyes at about 2.5 and 8 yd');
  assert.equal(sees(eyeG, 200), false); assert.equal(sees(eyeL, 200), true);
  assert.equal(sees(eyeG, 110), true);
  const fer = fieldFrame(PARK, fieldOf(PARK, 'ferris'));
  assert.ok(profileAt(fer.f, 250) < -6, 'the lake end about 6.5 yd down');
  assert.ok(Math.abs(g(0, -20)) < 1e-6, 'level by the building');
});

test('stations: the mat inside each window, facing out', () => {
  const n = station(PARK, 'N'), e = station(PARK, 'E');
  assert.deepEqual(n.dir.map(v => Math.round(v) + 0), [0, -1]);
  assert.deepEqual(e.dir.map(v => Math.round(v) + 0), [1, 0]);
  assert.ok(n.ball[2] > -9 && n.ball[2] < -6, 'north mat just inside the north wall');
  assert.equal(n.ball[1], PARK.floors.ground);
  assert.equal(station(PARK, 'UN').ball[1], PARK.floors.loft);
});

test('walking graph: doors must be open to pass', () => {
  assert.equal(route(PARK, 'arcade', 'wing'), null);
  assert.deepEqual(route(PARK, 'arcade', 'wing', new Set(['A'])), ['arcade', 'A-arc', 'A-wing', 'wing']);
  assert.ok(route(PARK, 'arcade', 'loft', new Set(['B'])).includes('B-top'));
});

test('blast size is the same at any speed; long kills pay more', () => {
  // the same at any speed (Rhys, 10 December 2026), still able to grow from the tuning panel
  assert.equal(blastYd(60), 10); assert.equal(blastYd(150), 10); assert.equal(blastYd(40), 10);
  assert.equal(blastYd(150, TUNE, 0.5), 5);
  const grow = { ...TUNE, blastMinYd: 4, blastMaxYd: 14 }; assert.ok(Math.abs(blastYd(105, grow) - 9) < 1e-9);
  assert.equal(killPoints(50, 5), POINTS.near); assert.equal(killPoints(100, 5), POINTS.mid); assert.equal(killPoints(170, 5), POINTS.far);
  assert.equal(killPoints(170, 1.5), POINTS.far + POINTS.direct);
  assert.equal(roundSize(1), 6); assert.equal(roundSize(4), 15);
});

test('neighbours and corners', () => {
  assert.deepEqual(neighbours(PARK, 'N').map(n => n.id).sort(), ['E', 'W']);
  assert.equal(neighbours(PARK, 'N').find(n => n.id === 'E').side, 1, 'east is on the Midway\'s right');
  const c = cornerPoint(PARK, 'N', 'E');
  assert.ok(c[0] > 12 && c[1] < -9, 'round the north-east corner');
});

test('round 1: six zombies in packs from the two live fields, walking at 1.25 yd/s', () => {
  const run = createRun(PARK, { rng: seeded(3) });
  assert.equal(run.points, 500);
  let ev = runFor(run, TUNE.firstWait + 0.2);
  assert.ok(ev.some(e => e.type === 'round' && e.round === 1 && e.total === 6));
  ev = runFor(run, 30);
  const fields = new Set(run.zombies.map(z => z.field));
  assert.equal(run.zombies.length, 6);
  assert.deepEqual([...fields].sort(), ['carousel', 'midway']);
  const z = run.zombies[0], x0 = z.x, z0 = z.z; run.step(1);
  assert.ok(Math.abs(Math.hypot(z.x - x0, z.z - z0) / YD - 1.25) < 0.12);
});

test('packs split about 100 yd out, only toward windows of open rooms', () => {
  const run = createRun(PARK, { rng: seeded(11) });
  const ev = runFor(run, 260);
  assert.ok(ev.some(e => e.type === 'split'));
  const targets = new Set(run.zombies.map(z => z.target));
  for (const t of targets) assert.ok(['N', 'E'].includes(t), `only the arcade's windows (got ${t})`);
  const mid = run.zombies.filter(z => z.field === 'midway');
  if (mid.length >= 2) assert.ok(mid.some(z => z.target === 'E'), 'some Midway zombies round the corner to the east window');
});

test('at a window: a board every 10 s, the last gone and they climb through: the run ends', () => {
  const run = createRun(PARK, { rng: seeded(5), tune: { firstWait: 0.1, walkYdS: 40 } });
  const ev = runFor(run, 200);
  const pulls = ev.filter(e => e.type === 'pull');
  assert.ok(pulls.length >= 5);
  assert.ok(ev.some(e => e.type === 'climb'));
  assert.equal(run.over, true);
  assert.ok(['N', 'E'].includes(run.breached));
});

test('repair puts a board back for 10 points and stops a climb', () => {
  const run = createRun(PARK, { rng: seeded(5) });
  run.windows.N.boards = 2;
  const p = run.points;
  assert.equal(run.repair('N'), true); assert.equal(run.windows.N.boards, 3); assert.equal(run.points, p + 10);
  run.windows.N.boards = 5; assert.equal(run.repair('N'), false);
});

test('a blast kills inside its radius and pays by distance from the ball', () => {
  const run = createRun(PARK, { rng: seeded(9), tune: { firstWait: 0.1 } });
  runFor(run, 40);
  const st = station(PARK, 'N'), from = { x: st.ball[0], z: st.ball[2] };
  const target = run.zombies.find(z => z.field === 'midway');
  const others = run.zombies.filter(z => z.field === 'midway' && Math.hypot(z.x - target.x, z.z - target.z) < 6).length;
  const p0 = run.points, res = run.blast({ x: target.x, z: target.z }, 6, from);
  assert.equal(res.kills.length, others);
  assert.ok(res.kills.every(k => k.distYd > 150 && k.pts >= POINTS.far));
  assert.equal(run.points, p0 + res.pts);
  assert.equal(run.stats.longKills, res.kills.length);
});

test('the round clears when all are down, pays 100, and a breather follows', () => {
  const run = createRun(PARK, { rng: seeded(2), tune: { firstWait: 0.1, packGap: 0.5 } });
  runFor(run, 5);
  const from = { x: 0, z: 0 };
  for (const z of run.zombies) run.blast({ x: z.x, z: z.z }, 1, from);
  const ev = runFor(run, 2);
  assert.ok(ev.some(e => e.type === 'clear' && e.round === 1));
  assert.equal(run.phase, 'breather');
  run.skipBreather(); runFor(run, 1);
  assert.equal(run.round, 2);
});

test('the wing\'s fields go live the round after it opens', () => {
  const run = createRun(PARK, { rng: seeded(4), tune: { firstWait: 0.1 } });
  runFor(run, 1);
  run.openRoom('wing');
  assert.deepEqual(run.liveFields().map(f => f.id).sort(), ['carousel', 'midway']);
  run.round++;
  assert.deepEqual(run.liveFields().map(f => f.id).sort(), ['carousel', 'coaster', 'ferris', 'midway']);
});

test('packs in view from a window, most zombies first', () => {
  const run = createRun(PARK, { rng: seeded(6), tune: { firstWait: 0.1, packGap: 1 } });
  runFor(run, 4);
  const packs = packsInView(run, station(PARK, 'N'));
  assert.ok(packs.length >= 1);
  assert.ok(packs.every(p => p.zs.every(z => z.field === 'midway' || z.target === 'N')));
  assert.ok(packs[0].distYd > 200);
});

test('the zombies game\'s live shots are recorded with no club and stay out of My game\'s numbers', async () => {
  const { createRecorder } = await import('../src/recorder.js');
  const m = new Map(), store = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
  const rec = createRecorder({ storage: store, now: () => 1e12 });
  const lm = new EventTarget();
  // as the kit attaches with recordClub: false
  rec.attach(lm, { page: 'zombies', mode: 'game', club: () => null });
  const s = { Speed: 140, VLA: 12, HLA: 1, TotalSpin: 3000, SpinAxis: 2 };
  lm.dispatchEvent(new CustomEvent('shot', { detail: s }));
  const r = rec.get(rec.idOf(s));
  assert.equal(r.club, null); assert.equal(r.mode, 'game'); assert.equal(r.practice, false);
});

test('a full swing onto a window\'s far target fires its contraption, clearing the field to 80 yd; re-armed for points at the window', () => {
  const run = createRun(PARK, { rng: seeded(5), tune: { firstWait: 0.1, walkYdS: 40 } });
  for (let i = 0; i < 400 && !run.zombies.some(z => z.state === 'window' && z.target === 'N'); i++) run.step(0.1);
  const atN = run.zombies.filter(z => z.state === 'window' && z.target === 'N');
  assert.ok(atN.length > 0);
  const st = station(PARK, 'N'), from = { x: st.ball[0], z: st.ball[2] }, trap = contraptionAt(PARK, 'N');
  assert.equal(run.windows.N.trap.kind, 'breaker');
  const trapYd = Math.hypot(trap[0] - from.x, trap[1] - from.z) / YD;
  assert.ok(trapYd > 115 && trapYd < 145, `the breaker's target a full swing out (${trapYd.toFixed(0)} yd)`);
  // a walker in the field 60 yd out and one 110 yd out (both coming at the window)
  const mk = (d, id) => { const [x, z] = fromField(fieldFrame(PARK, fieldOf(PARK, 'midway')), d, 0); const zb = { id, pack: 99, field: 'midway', x, z, state: 'walk', kind: 'walker', target: 'N', path: [], split: true, slot: -1, pullT: 0, speed: 1, wob: 0 }; run.zombies.push(zb); return zb; };
  const near = mk(60, 9001), far = mk(110, 9002);
  // a ball well off the target does nothing at the window
  let res = run.blast({ x: trap[0] + 9, z: trap[1] }, 2 * YD, from);
  assert.ok(atN.every(z => z.state !== 'dead')); assert.equal(res.fired.length, 0); assert.equal(run.windows.N.armed, true);
  // on it: the breaker fires, the window is cleared, it's spent
  res = run.blast({ x: trap[0] + 2, z: trap[1] - 1 }, 2 * YD, from);
  assert.equal(res.fired.length, 1); assert.equal(res.fired[0].kind, 'breaker');
  assert.ok(atN.every(z => z.state === 'dead'));
  assert.equal(near.state, 'dead', 'the one 60 yd out is inside the kill zone');
  assert.notEqual(far.state, 'dead', 'the one 110 yd out is past it');
  assert.equal(run.windows.N.armed, false);
  // again while spent: nothing
  assert.equal(run.blast({ x: trap[0], z: trap[1] }, 1, from).fired.length, 0);
  // re-armed for 500 points
  run.points = 400; assert.equal(run.rearm('N'), false);
  run.points = 900; assert.equal(run.rearm('N'), true); assert.equal(run.points, 400); assert.equal(run.windows.N.armed, true);
  assert.equal(run.rearm('N'), false, 'already armed');
});

test('every ground window has its contraption: breaker, gas, gondola, coaster car', () => {
  const run = createRun(PARK, {});
  assert.deepEqual(['N', 'E', 'S', 'W'].map(w => run.windows[w].trap.kind), ['breaker', 'gas', 'gondola', 'car']);
  assert.equal(run.windows.UN.trap, null);
  // a closed window's contraption doesn't fire
  const t = contraptionAt(PARK, 'S'); assert.equal(run.blast({ x: t[0], z: t[1] }, 1, { x: 0, z: 0 }).fired.length, 0);
});
