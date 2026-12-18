// On a Roll: the rules (src/minigames/roll-logic.js). The pace with the game's own flights is checked by
// tools/minigames/on-a-roll/odds.mjs (slow); these are the fast checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as RL from '../src/minigames/roll-logic.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const game = (o = {}) => { let s = 3; return RL.createGame([{ name: 'You', blast: 1 }, { name: 'Dusty', cpu: 'regular', blast: 1 }], { rnd: () => (s = (s * 16807) % 2147483647) / 2147483647, ...o }); };

test('the field: two ledges at deck height, the field 14 m below them, a crevasse round it', () => {
  assert.equal(RL.heightAt(0, -3), 0); assert.equal(RL.heightAt(0, RL.FAR + 3), 0);
  assert.ok(near(RL.field(0, RL.MID), -RL.DROP + 1 + RL.BUMPS.slice(0, 4).reduce((a, [x, d, h, r]) => a + h * Math.exp(-((0 - x) ** 2 + (RL.MID - d) ** 2) / (2 * r * r)), 0), 1e-9));
  assert.ok(RL.sdf(0, RL.MID) < 0 && RL.sdf(0, RL.MID - RL.HALF[1] - RL.MOAT / 2) > 0);
  assert.ok(RL.heightAt(0, RL.MID - RL.HALF[1] - RL.MOAT / 2) < -RL.DROP - 25, 'the crevasse is deep');
  for (const L of RL.RINGS) assert.ok(RL.sdf(L.x, L.d) < -RL.RING_R, `ring ${L.n} inside the field`);
  // the steepest slope on the field is gentle enough that a resting snowball stays put
  let mx = 0; for (let x = -75; x <= 75; x += 3) for (let d = RL.MID - 60; d <= RL.MID + 60; d += 3) if (RL.sdf(x, d) < 0) { const g = RL.fieldGrad(x, d); mx = Math.max(mx, Math.hypot(...g)); }
  assert.ok((5 / 7) * mx < RL.MU, `steepest ${mx.toFixed(3)}`);
});

test('the seats: each ledge sees the field straight ahead, and the frames round-trip', () => {
  for (const seat of [0, 1]) {
    const [X, D] = RL.toField(seat, 0, -RL.MID); assert.ok(near(X, 0) && near(D, RL.MID));
    const [x, z] = RL.toSeat(seat, 12, 40), [X2, D2] = RL.toField(seat, x, z); assert.ok(near(X2, 12) && near(D2, 40));
    assert.equal(RL.groundFor(seat)(0, 2), 0);
  }
  assert.deepEqual(RL.toField(1, 5, -10), [-5, RL.FAR - 10]);   // ledge B is turned round: its right is A's left
});

test('a game: the snowball starts in the middle, a ring is lit and the next is another', () => {
  const g = game();
  assert.ok(near(g.ball.x, RL.RINGS[0].x) && near(g.ball.d, RL.RINGS[0].d));
  assert.notEqual(g.live, 0); assert.notEqual(g.next, g.live); assert.notEqual(g.next, 0);
  assert.equal(RL.bonusOf(g), 60);
  assert.equal(RL.bonusOf(RL.createGame([{ name: 'A' }, { name: 'B' }], { mode: 'turns' })), 120);
});

test('the shove: full inside 26 m, fading to nothing at 38 m, scaled by the player\'s level', () => {
  assert.equal(RL.shoveOf(20), 1); assert.equal(RL.shoveOf(26), 1); assert.ok(near(RL.shoveOf(32), 0.5)); assert.equal(RL.shoveOf(38.5), 0);
  assert.equal(RL.shoveOf(40, 1.25), 1 - (40 - 26 * 1.25) / (12 * 1.25));
  const g = game(), b = g.ball, x0 = b.x, d0 = b.d;
  const out = RL.apply(g, 0, { kind: 'land', at: [x0, d0 - 20], t: 5 });       // landed 20 m short (toward ledge A)
  assert.equal(out.kind, 'shove'); assert.ok(near(out.dir[1], 1) && near(out.dir[0], 0), 'straight away from the landing');
  // on the flat it would roll about SHOVE metres; here it rolls on and stops
  for (let i = 0; i < 200; i++) RL.roll(g, 0.1);
  assert.ok(!RL.rolling(g)); const moved = Math.hypot(g.ball.x - x0, g.ball.d - d0); assert.ok(moved > 8 && moved < 26, `rolled ${moved.toFixed(1)} m`);
  const g2 = game(); assert.equal(RL.apply(g2, 0, { kind: 'land', at: [g2.ball.x + 40, g2.ball.d], t: 5 }).kind, 'miss');
  assert.equal(g2.players[0].swings, 1); assert.equal(g2.players[0].misses, 1);
});

test('a hit in flight: a flight that meets the snowball stops there and shoves it along the shot', () => {
  const g = game(), b = g.ball;
  // a straight flight from ledge A at head height through the snowball's middle
  const pts = []; const cy = RL.centreY(b.x, b.d);
  for (let i = 0; i <= 200; i++) { const d = i; pts.push({ t: i * 0.03, p: [0, cy, -d], phase: d < 200 ? 'flight' : 'bounce' }); }
  const s = RL.strike(g, 0, pts);
  assert.equal(s.kind, 'hit'); assert.ok(near(s.at[1], b.d - RL.R, 1.1), `met it at ${s.at[1].toFixed(1)}`);
  assert.ok(s.dir[1] > 0.99 && s.along > 0.99);
  const cut = RL.cutAt(pts, s); assert.ok(cut.length <= s.k + 1); assert.ok(cut.at(-1).t <= s.t + 1e-9);
  const out = RL.apply(g, 0, s); assert.equal(out.kind, 'hit'); assert.equal(g.players[0].hits, 1); assert.ok(g.ball.vd > 0);
  // one that passes high overhead lands and shoves from where it lands
  const hi = pts.map(q => ({ ...q, p: [q.p[0], q.p[1] + 60, q.p[2]] })); hi[hi.length - 1] = { t: 6, p: [0, RL.field(0, 175), -175], phase: 'bounce' };
  assert.equal(RL.strike(game(), 0, hi).kind, 'land');
});

test('rings: rolling through the lit ring counts it, adds time, lights the next; over the edge comes back', () => {
  const g = game(), L = RL.RINGS[g.live], before = g.clock, lit = g.live, nxt = g.next;
  // set it rolling straight at the lit ring, from 20 m short of it
  const dx = L.x - g.ball.x, dd = L.d - g.ball.d, l = Math.hypot(dx, dd);
  g.ball.x = L.x - dx / l * 20; g.ball.d = L.d - dd / l * 20; g.ball.vx = dx / l * 6; g.ball.vd = dd / l * 6; g.lastBy = 1;
  let ev = []; for (let i = 0; i < 100 && !ev.some(e => e.kind === 'ring'); i++) ev = ev.concat(RL.roll(g, 0.05));
  const r = ev.find(e => e.kind === 'ring'); assert.ok(r, 'the ring counted');
  assert.equal(r.by, 1); assert.equal(g.players[1].through, 1); assert.equal(g.rings, 1); assert.equal(g.clock, before + RL.bonusOf(g));
  assert.equal(g.live, nxt); assert.notEqual(g.next, lit); assert.deepEqual(g.home, [L.x, L.d]);
  // now send it off the edge
  g.ball.x = RL.HALF[0] - 3; g.ball.d = RL.MID; g.ball.vx = 8; g.ball.vd = 0;
  let f = []; for (let i = 0; i < 40 && !f.some(e => e.kind === 'fall'); i++) f = f.concat(RL.roll(g, 0.05));
  assert.ok(f.some(e => e.kind === 'fall')); assert.equal(g.falls, 1); assert.ok(g.ball.gone > 0);
  assert.equal(RL.apply(g, 0, { kind: 'land', at: [0, 100], t: 1 }).kind, 'gone');
  let back = []; for (let i = 0; i < 60; i++) back = back.concat(RL.roll(g, 0.05));
  assert.ok(back.some(e => e.kind === 'back')); assert.ok(near(g.ball.x, L.x) && near(g.ball.d, L.d));
});

test('the suggestion: from either ledge, a landing on the field clear of the snowball, or a hit when the ring is straight on', () => {
  for (let k = 0; k < 40; k++) {
    let s = k + 1; const g = RL.createGame([{ name: 'A' }, { name: 'B' }], { rnd: () => (s = (s * 48271) % 2147483647) / 2147483647 });
    g.ball.x = -50 + (k * 37) % 100; g.ball.d = RL.MID - 45 + (k * 53) % 90;
    for (const seat of [0, 1]) {
      const P = RL.plan(g, seat);
      if (P.kind === 'hit') { assert.deepEqual(P.aim, [g.ball.x, g.ball.d]); continue; }
      assert.ok(RL.sdf(...P.aim) < 0, 'lands on the field');
      const m = Math.hypot(P.aim[0] - g.ball.x, P.aim[1] - g.ball.d); assert.ok(m > RL.R && m <= RL.REACH, `${m.toFixed(1)} m from it`);
    }
  }
});

test('the clock: time up ends it', () => {
  const g = game(); assert.equal(RL.left(g), RL.START); g.t = RL.START; assert.ok(RL.timeUp(g));
});
