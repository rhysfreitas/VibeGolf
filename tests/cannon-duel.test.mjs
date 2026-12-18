// Cannon Duel: the rules (src/minigames/cannon-duel-logic.js) and its three scenes' data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/physics.js';
import { CLUBS } from '../src/minigames/shape-it-logic.js';
import { toolBall, amateurMiss } from '../src/minigames/aim.js';
import { solveAim } from '../src/minigames/gallery-logic.js';
import * as CD from '../src/minigames/cannon-duel-logic.js';
import '../tools/minigames/cannon-duel/fort.js';
import '../tools/minigames/cannon-duel/ships.js';

const fly = S => b => simulate(b, { groundAt: S.groundAt, flightOnly: true }).pts;
const flat = b => simulate(b, { groundAt: () => -30, flightOnly: true });
const solved = new Map(), solve = at => { const k = `${at.x}|${at.y}|${at.z}`; if (!solved.has(k)) solved.set(k, solveAim(flat, CLUBS, at, { toolBall })); return solved.get(k); };
const rng = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

test('cannon duel: three scenes, six pieces and a gun each, as the books drew them', () => {
  assert.deepEqual(CD.SCENES.map(s => s.id), ['forts', 'pirate', 'space']);
  const book = { forts: globalThis.FORT, pirate: globalThis.SCENES.pirate, space: globalThis.SCENES.space };
  for (const sc of CD.SCENES) {
    assert.equal(sc.PIECES.length, 7, sc.id); assert.equal(sc.PIECES[6].id, 'cannon'); assert.equal(sc.mine.length, 6); assert.deepEqual(sc.ease.slice().sort(), [0, 1, 2, 3, 4, 5]);
    sc.PIECES.forEach((p, i) => { const b = book[sc.id].PIECES[i]; for (const k of ['id', 'x', 'yd', 'w', 'h', 'dp']) assert.equal(p[k], b[k], `${sc.id} ${p.id} ${k}`); assert.ok(Math.abs(p.gy - b.gy) < 1e-9, `${sc.id} ${p.id} foot`); });
  }
  assert.deepEqual(CD.sceneById('pirate').swell, book.pirate.swell); assert.deepEqual(CD.sceneById('space').rocks, book.space.rocks);
});

test('cannon duel: the Ideal swing knocks down every piece, in every scene, at every size', () => {
  for (const sc of CD.SCENES) for (const d of CD.DIFFICULTIES) {
    const S = CD.createSetup(sc.id, { size: d.s }), calm = { ...S, scene: { ...sc, swell: null, rocks: null } };
    for (let i = 0; i < 7; i++) { const pts = fly(S)(solve(CD.aimPoint(S, i)).ball), mask = i === CD.GUN ? 0 : 1 << i, h = CD.findHit(calm, pts, mask);
      assert.equal(h.kind, 'piece', `${sc.id} ${d.id} ${S.pieces[i].id}`); assert.equal(h.i, i); }
  }
});

test('cannon duel: the gun only counts once the six are down, and a fallen piece lets the ball through', () => {
  const S = CD.createSetup('forts'), pts = fly(S)(solve(CD.aimPoint(S, CD.GUN)).ball);
  assert.equal(CD.findHit(S, pts, CD.FULL).i, 5, 'the keep shields the gun');
  assert.notEqual(CD.findHit(S, pts, 0b011111).kind, 'piece', 'with the keep down but others standing, the gun does not count');
  assert.equal(CD.findHit(S, pts, 0).i, CD.GUN);
  const gate = fly(S)(solve(CD.aimPoint(S, 1)).ball); assert.equal(CD.findHit(S, gate, CD.FULL).i, 1); assert.notEqual(CD.findHit(S, gate, CD.FULL & ~2).i, 1);
});

test('cannon duel: a miss is named against the piece aimed at', () => {
  const S = CD.createSetup('forts'), q = S.pieces[3], Z = -(q.d - q.dp / 2), line = (x, y) => [{ t: 0, p: [0, 0, 0], phase: 'flight' }, { t: 3, p: [x, y, Z + 1], phase: 'flight' }, { t: 3.1, p: [x, y, Z - 1], phase: 'flight' }];
  assert.equal(CD.nearOf(S, line(q.x, q.y), 3).why, null);
  assert.equal(CD.nearOf(S, line(q.x + q.w, q.y), 3).why, 'right'); assert.equal(CD.nearOf(S, line(q.x - q.w, q.y), 3).why, 'left');
  assert.equal(CD.nearOf(S, line(q.x, q.y + q.h), 3).why, 'high'); assert.equal(CD.nearOf(S, line(q.x, q.y - q.h), 3).why, 'low');
  assert.equal(CD.nearOf(S, [{ t: 0, p: [0, 0, 0], phase: 'flight' }, { t: 2, p: [0, 0, -50], phase: 'flight' }], 3).why, 'short');
  assert.ok(Math.abs(CD.nearOf(S, line(q.x + q.w / 2 + 3, q.y), 3).by - 3) < 1e-6);
});

test('cannon duel: the swell lifts her ship and sways her sails; your aim is where she sits level', () => {
  const sc = CD.sceneById('pirate'), S = CD.createSetup('pirate');
  assert.equal(CD.heave(sc, 0), 0); assert.ok(Math.abs(CD.heave(sc, sc.swell.T / 4) - sc.swell.A) < 1e-9); assert.ok(Math.abs(CD.heave(sc, sc.swell.T * 0.75) + sc.swell.A) < 1e-9);
  const main = S.pieces.findIndex(p => p.id === 'main'), bow = S.pieces.findIndex(p => p.id === 'bow');
  assert.ok(S.pieces[main].sway && !S.pieces[bow].sway);
  assert.ok(Math.abs(CD.pieceAt(S, main, 0).x - S.pieces[main].x - sc.swell.roll) < 1e-9); assert.equal(CD.pieceAt(S, bow, 0).x, S.pieces[bow].x);
  // a ball skimming just over the bow's top hits it when she is up and misses when she is down
  const q = S.pieces[bow], y = q.gy + q.h + 2, pts = [{ t: 0, p: [q.x, y, -q.d + 30], phase: 'flight' }, { t: 0.5, p: [q.x, y, -q.d - 30], phase: 'flight' }];
  assert.equal(CD.findHit(S, pts, 1 << bow, { t0: sc.swell.T / 4 - 0.25 }).kind, 'piece'); assert.notEqual(CD.findHit(S, pts, 1 << bow, { t0: sc.swell.T * 0.75 - 0.25 }).kind, 'piece');
});

test('cannon duel: an asteroid drifts across, comes round again, and stops a shot that meets it', () => {
  const sc = CD.sceneById('space'), S = CD.createSetup('space'), [d, y, r, v] = sc.rocks[0];
  for (const t of [0, 13, 400, 12345]) for (let i = 0; i < sc.rocks.length; i++) assert.ok(Math.abs(CD.rockX(sc, i, t)) <= sc.lane);
  assert.ok(Math.abs(CD.rockX(sc, 0, 10) - CD.rockX(sc, 0, 0) - v * 10) < 1e-9); assert.ok(Math.abs(CD.rockX(sc, 0, 2 * sc.lane / Math.abs(v)) - CD.rockX(sc, 0, 0)) < 1e-6);
  const x = CD.rockX(sc, 0, 5), through = [{ t: 0, p: [x, y, -d + 20], phase: 'flight' }, { t: 0.2, p: [x, y, -d], phase: 'flight' }, { t: 0.4, p: [x, y, -d - 20], phase: 'flight' }];
  const h = CD.findHit(S, through, CD.FULL, { t0: 5 - 0.2 }); assert.equal(h.kind, 'rock'); assert.equal(h.i, 0);
  assert.notEqual(CD.findHit(S, through, CD.FULL, { t0: 5 + 30 }).kind, 'rock', 'half a minute later it has moved on');
  assert.equal(CD.rockOnLine(sc, through, 5), true); assert.equal(CD.rockOnLine(sc, through, 60), false);
});

test('cannon duel: pieces fall off the other side, the gun opens when six are down, and hitting it wins', () => {
  const duel = CD.createDuel([{ name: 'You' }, { name: 'Them', cpu: 'regular' }]), hit = i => ({ kind: 'piece', i });
  assert.equal(CD.apply(duel, 0, { kind: 'ground' }).piece, -1); assert.equal(duel.sides[0].swings, 1); assert.equal(duel.sides[0].run, 0);
  for (let i = 0; i < 5; i++) { const o = CD.apply(duel, 0, hit(i)); assert.equal(o.piece, i); assert.equal(o.opened, false); }
  assert.equal(CD.left(duel.sides[1]), 1); assert.equal(CD.left(duel.sides[0]), 6); assert.equal(duel.sides[0].bestRun, 5);
  assert.equal(CD.apply(duel, 1, hit(2)).piece, 2); assert.equal(CD.left(duel.sides[0]), 5); assert.deepEqual(duel.sides[0].order, [2]);
  assert.equal(CD.apply(duel, 0, hit(5)).opened, true); assert.ok(CD.gunOpen(duel.sides[1])); assert.equal(duel.winner, -1);
  const w = CD.apply(duel, 0, hit(CD.GUN)); assert.ok(w.win); assert.equal(duel.winner, 0);
  assert.equal(CD.apply(duel, 1, hit(0)).piece, -1, 'nothing after the duel is won');
});

test('cannon duel: the default target is the likeliest standing piece, then the gun', () => {
  for (const sc of CD.SCENES) { assert.equal(CD.suggest(sc, CD.FULL), sc.ease[0]); assert.equal(CD.suggest(sc, CD.FULL & ~(1 << sc.ease[0])), sc.ease[1]); assert.equal(CD.suggest(sc, 0), CD.GUN); }
  assert.ok(CD.canAim(CD.FULL, 3)); assert.ok(!CD.canAim(CD.FULL, CD.GUN)); assert.ok(CD.canAim(0, CD.GUN)); assert.ok(!CD.canAim(0b110, 0));
});

test('cannon duel: the computer keeps your pace', () => {
  const P = CD.createPace(); assert.equal(P.mid, CD.PACE.seed); P.note(30); assert.equal(P.mid, CD.PACE.seed, 'one gap is not a pace yet');
  P.note(34); P.note(28); assert.equal(P.mid, 30); P.note(2); P.note(500); assert.equal(P.gaps.length, 3, 'a double read or a long break is not a gap');
  for (const g of [4, 5, 5, 6, 5]) P.note(g); assert.equal(P.mid, CD.PACE.min); for (const g of [90, 80, 100, 70, 95]) P.note(g); assert.equal(P.mid, CD.PACE.max);
  const r = rng(7); for (let i = 0; i < 50; i++) { const n = P.next(r); assert.ok(n >= P.mid * (1 - CD.PACE.wobble) - 1e-9 && n <= P.mid * (1 + CD.PACE.wobble) + 1e-9); const f = P.first(r); assert.ok(f >= CD.PACE.first[0] && f <= CD.PACE.first[1]); }
});

test('cannon duel: the computer knocks your fort down by the same rule, and a sharper one sooner', () => {
  for (const sc of CD.SCENES) {
    const S0 = CD.createSetup(sc.id), swings = k => { const r = rng(11); let tot = 0; for (let g = 0; g < 12; g++) { let mask = CD.FULL, n = 0; for (; n < 80; n++) { const o = CD.cpuSwing(S0, mask, k, { solve, fly: fly(S0), miss: amateurMiss, rnd: r }); assert.ok(CD.canAim(mask, o.aim)); if (o.hit.kind === 'piece') { if (o.hit.i === CD.GUN) break; mask &= ~(1 << o.hit.i); } } tot += n + 1; } return tot / 12; };
    const rookie = swings(CD.OPPONENTS[0].k), sharp = swings(CD.OPPONENTS[2].k);
    assert.ok(sharp < rookie, `${sc.id}: sharp ${sharp} rookie ${rookie}`); assert.ok(sharp > 7 && rookie < 30, `${sc.id}: ${sharp} to ${rookie} swings`);
  }
});

/* ---------- two players in turns at one device (17 December 2026) ---------- */
test('turns: the second player wins outright, and gets a swing to answer when the first takes the gun', () => {
  const hit = i => ({ kind: 'piece', i }), miss = { kind: 'ground' }, both = duel => { for (let i = 0; i < 6; i++) { CD.apply(duel, 0, hit(i)); CD.apply(duel, 1, hit(i)); } };
  // side 1 takes the gun on its own swing: no answer owed (they have swung the same number of times)
  let d = CD.createDuel([{ name: 'A' }, { name: 'B' }], { turns: true }); both(d);
  CD.apply(d, 0, miss); let o = CD.apply(d, 1, hit(CD.GUN)); assert.ok(o.win); assert.equal(d.winner, 1); assert.ok(CD.over(d));
  // side 0 takes the gun with its own in the open: side 1 answers; a miss and side 0 has won
  d = CD.createDuel([{ name: 'A' }, { name: 'B' }], { turns: true }); both(d);
  o = CD.apply(d, 0, hit(CD.GUN)); assert.ok(o.reply); assert.equal(o.win, false); assert.equal(d.winner, -1); assert.equal(d.pending, 0); assert.ok(!CD.over(d));
  o = CD.apply(d, 1, miss); assert.ok(o.lost); assert.equal(d.winner, 0); assert.equal(d.draw, false);
  // the answer takes the gun too: a draw
  d = CD.createDuel([{ name: 'A' }, { name: 'B' }], { turns: true }); both(d);
  CD.apply(d, 0, hit(CD.GUN)); o = CD.apply(d, 1, hit(CD.GUN)); assert.ok(o.draw); assert.ok(d.draw); assert.equal(d.winner, -1); assert.ok(CD.over(d));
  assert.equal(CD.apply(d, 0, hit(CD.GUN)).piece, -1, 'nothing after the end');
  // side 0 takes the gun while its own six still stand: no answer could matter, so it has won
  d = CD.createDuel([{ name: 'A' }, { name: 'B' }], { turns: true });
  for (let i = 0; i < 6; i++) { CD.apply(d, 0, hit(i)); CD.apply(d, 1, miss); }
  assert.ok(CD.apply(d, 0, hit(CD.GUN)).win); assert.equal(d.winner, 0);
  // against the computer nothing changes: the gun wins at once
  d = CD.createDuel([{ name: 'You' }, { name: 'Them', cpu: 'regular' }]); both(d);
  assert.ok(CD.apply(d, 0, hit(CD.GUN)).win); assert.equal(d.pending, -1);
});
