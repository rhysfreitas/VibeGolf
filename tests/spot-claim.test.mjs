// Spot Claim: the rules (src/minigames/spot-logic.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { simulate } from '../src/physics.js';
import { toolBall, amateurMiss } from '../src/minigames/aim.js';
import { solveLanding } from '../src/minigames/trouble-logic.js';
import { CLUBS } from '../src/minigames/shape-it-logic.js';
import * as SL from '../src/minigames/spot-logic.js';

const { YD, PITCH, MID } = SL;
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const sim = b => simulate(b, { groundAt: SL.groundAt, flightOnly: true });
const solve = (s, at) => solveLanding(s, CLUBS, at, { toolBall });

test('every seat sees rows at 115, 145 and 175 yd and columns 30 yd apart', () => {
  for (let seat = 0; seat < 4; seat++) {
    const seen = new Set();
    for (let i = 0; i < 9; i++) {
      const s = SL.spotFor(seat, i);
      assert.ok(near(s.d, (115 + 30 * s.row) * YD, 1e-6), `seat ${seat} spot ${i} row`);
      assert.ok(near(s.x, (s.col - 1) * PITCH, 1e-6), `seat ${seat} spot ${i} column`);
      seen.add(s.row * 3 + s.col);
    }
    assert.equal(seen.size, 9);
  }
});

test('opposite seats: one\'s near row is the other\'s far row; side seats see rows as columns', () => {
  for (let i = 0; i < 9; i++) {
    const a = SL.spotFor(0, i), b = SL.spotFor(2, i), c = SL.spotFor(1, i);
    assert.equal(a.row + b.row, 2); assert.equal(a.col + b.col, 2);
    assert.equal(c.row, 2 - a.col); assert.equal(c.col, a.row);
  }
  assert.deepEqual(SL.ORDER, [0, 2, 1, 3]);   // player 1 faces player 2, player 3 faces player 4
});

test('seat and board frames turn into each other', () => {
  for (let seat = 0; seat < 4; seat++) {
    const [X, Z] = SL.toBoard(seat, 12, -140), [x, z] = SL.toSeat(seat, X, Z);
    assert.ok(near(x, 12, 1e-9) && near(z, -140, 1e-9));
    const [cx, cz] = SL.toBoard(seat, 0, -MID); assert.ok(near(cx, 0, 1e-9) && near(cz, -MID, 1e-9));
  }
});

test('a landing is judged against the hitter\'s own spot size, with a centre', () => {
  const s = SL.spotFor(1, 5);
  const on = SL.judge(1, s.x + 5 * YD, -s.d, 14); assert.equal(on.hit, true); assert.equal(on.spot, 5); assert.equal(on.centre, false);
  const mid = SL.judge(1, s.x + 1 * YD, -s.d - 2 * YD, 14); assert.equal(mid.centre, true);
  const off = SL.judge(1, s.x + 8 * YD, -s.d, 14); assert.equal(off.hit, false); assert.equal(off.near, 5); assert.ok(near(off.off, 1, 0.01));
  assert.equal(SL.judge(1, s.x + 8 * YD, -s.d, 20).hit, true);      // the same ball is in for a Beginner
  assert.equal(SL.judge(1, s.x + 4 * YD, -s.d, 7).hit, false);      // and out for a Tour player
  const aimed = SL.judge(0, 3 * YD, -150 * YD, 14, 4); assert.ok(near(aimed.long, 5, 0.01) && near(aimed.right, 3, 0.01));
});

test('claim, steal (never locked), a line wins at once', () => {
  const G = SL.createGame([{ name: 'A' }, { name: 'B' }]);
  const hit = (i, centre = false) => ({ hit: true, spot: i, centre });
  let o = SL.apply(G, 0, hit(0)); assert.equal(o.claimed, true); assert.equal(G.own[0], 0);
  o = SL.apply(G, 1, hit(0, true)); assert.equal(o.stole, 0); assert.equal(G.own[0], 1); assert.equal(G.players[0].lost, 1);
  o = SL.apply(G, 0, hit(0, true)); assert.equal(o.stole, 1); assert.equal(G.own[0], 0);     // a centre hit did not lock it
  o = SL.apply(G, 0, hit(0)); assert.equal(o.kept, true);
  SL.apply(G, 0, hit(4)); assert.equal(G.winner, -1);
  o = SL.apply(G, 0, hit(8)); assert.equal(o.won, true); assert.equal(G.winner, 0); assert.deepEqual(G.line, [0, 4, 8]); assert.equal(G.by, 'line');
  assert.equal(SL.apply(G, 1, hit(1)).hit, false);                   // nothing after the win
  assert.equal(SL.apply(SL.createGame([{ name: 'A' }, { name: 'B' }]), 0, { hit: false }).hit, false);
});

test('the backup: most spots when the clock or the swings run out; level is a draw', () => {
  const G = SL.createGame([{ name: 'A' }, { name: 'B' }], { mode: 'live', clock: 60 });
  SL.apply(G, 0, { hit: true, spot: 0 }); SL.apply(G, 0, { hit: true, spot: 5 }); SL.apply(G, 1, { hit: true, spot: 7 });
  G.t = 59; assert.equal(SL.timeUp(G), false); G.t = 60; assert.equal(SL.timeUp(G), true); assert.equal(G.winner, 0); assert.equal(G.by, 'count');
  const T = SL.createGame([{ name: 'A' }, { name: 'B' }], { mode: 'turns', swings: 1 });
  SL.apply(T, 0, { hit: true, spot: 0 }); assert.equal(SL.timeUp(T), false);
  SL.apply(T, 1, { hit: true, spot: 1 }); assert.equal(SL.timeUp(T), true); assert.equal(T.draw, true); assert.equal(SL.over(T), true);
  assert.deepEqual(SL.standings(G), [0, 1]);
});

test('the pick: finish my line, else take the open third of theirs, else build', () => {
  const G = SL.createGame([{ name: 'A' }, { name: 'B' }]);
  G.own = [0, 0, -1, -1, 1, -1, -1, -1, -1]; assert.equal(SL.pick(G, 0), 2);
  G.own = [1, 1, -1, -1, 0, -1, -1, -1, -1]; assert.equal(SL.pick(G, 0), 2);
  G.own = [1, 1, 0, -1, -1, -1, -1, -1, -1]; assert.notEqual(SL.pick(G, 0), 2);
  assert.equal(SL.pick(SL.createGame([{ name: 'A' }, { name: 'B' }]), 0), 4);
  G.own = [-1, -1, -1, -1, 1, -1, -1, -1, -1]; assert.notEqual(SL.pick(G, 0), 4, 'no trading the middle spot back and forth');
});

test('an ideal swing from any seat lands in its spot, 25 m below the tee', () => {
  for (const seat of [0, 1, 2, 3]) for (const i of [0, 4, 8]) {
    const at = SL.spotFor(seat, i), ball = solve(sim, at).ball, q = SL.landOf(sim(ball).pts);
    assert.ok(near(q.p[1], -SL.DROP, 0.6), 'lands on the board');
    const res = SL.judge(seat, q.p[0], q.p[2], 7); assert.equal(res.hit, true, `seat ${seat} spot ${i}`); assert.equal(res.spot, i);
  }
});

test('the book\'s odds hold: an Amateur lands in the near row about 57%, the far row about 29%', () => {
  let s = 99; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, N = 400;
  const rate = i => { const at = SL.spotFor(0, i), ideal = solve(sim, at).ball; let n = 0;
    for (let k = 0; k < N; k++) { const q = SL.landOf(sim(amateurMiss(ideal, rnd)).pts); if (SL.judge(0, q.p[0], q.p[2], 14).spot === i) n++; } return n / N; };
  const nearRow = rate(1), farRow = rate(7);
  assert.ok(nearRow > 0.47 && nearRow < 0.67, `near ${nearRow}`); assert.ok(farRow > 0.2 && farRow < 0.39, `far ${farRow}`);
});

test('a rival\'s swing is a real ball aimed at its spot from its own seat', () => {
  let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const b = SL.rivalBall(2, 4, 0, { sim, solve, miss: amateurMiss, rnd }), q = SL.landOf(sim(b).pts);
  assert.equal(SL.judge(2, q.p[0], q.p[2], 14).spot, 4);
});
