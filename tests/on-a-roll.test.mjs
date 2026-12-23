// On a Roll: the rules (src/minigames/roll-logic.js). The pace with the game's own flights is checked by
// tools/minigames/on-a-roll/odds.mjs (slow); these are the fast checks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as RL from '../src/minigames/roll-logic.js';

const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const game = (o = {}) => { let s = 3; return RL.createGame([{ name: 'You', blast: 1 }, { name: 'Dusty', cpu: 'regular', blast: 1 }], { rnd: () => (s = (s * 16807) % 2147483647) / 2147483647, ...o }); };

test('the field: two ledges at deck height, the field 14 m below them in a pit', () => {
  assert.equal(RL.heightAt(0, -3), 0); assert.equal(RL.heightAt(0, RL.FAR + 3), 0);
  for (const [x, d] of [[0, RL.MID], [-36, 104], [46, 100], [30, 152], [-50, 60], [50, 220]]) assert.equal(RL.field(x, d), -RL.DROP);   // a flat floor (Rhys)
  // the banks rise from the field's edge to their tops: the long sides to the ledges' height, the ends lower
  for (const [x, d, top] of [[RL.HALF[0] + RL.BANK.side[0], RL.MID, RL.BANK.side[1]], [0, RL.MID - RL.HALF[1] - RL.BANK.end[0], RL.BANK.end[1]]]) {
    const y = RL.heightAt(x, d) - RL.field(x, d); assert.ok(near(y, top, 0.01), `bank top ${y.toFixed(2)}`);
    assert.ok(RL.pastRim(x + Math.sign(x) * 5, d - (x ? 0 : 5)) > 0 && RL.pastRim(0, RL.MID) < 0);
  }
  // nowhere round the pit is lower than the field's edge: no hole to fall in
  for (let a = 0; a < 6.283; a += 0.1) for (const r of [0, 10, 25, 50]) { const x = Math.cos(a) * (RL.HALF[0] + r), d = RL.MID + Math.sin(a) * (RL.HALF[1] + r); assert.ok(RL.heightAt(x, d) >= -RL.DROP - 3.5, `${x.toFixed(0)}, ${d.toFixed(0)}`); }
  for (const L of RL.RINGS) assert.ok(RL.sdf(L.x, L.d) < -RL.RING_R, `ring ${L.n} inside the field`);
  // the steepest slope on the field is gentle enough that a resting snowball stays put
  let mx = 0; for (let x = -75; x <= 75; x += 3) for (let d = RL.MID - 60; d <= RL.MID + 60; d += 3) if (RL.sdf(x, d) < 0) { const g = RL.fieldGrad(x, d); mx = Math.max(mx, Math.hypot(...g)); }
  assert.ok((5 / 7) * mx < RL.MU, `steepest ${mx.toFixed(3)}`);
});

test('the whole floor shows from the tee: nothing in front of a ledge stands in the way of the near rings', () => {
  for (const seat of [0, 1]) for (const [ex, ey, ez] of [[0, 1.651, 4.5], [0, 1.651, 0]]) {   // the stance's eye, and the projector's
    for (const L of RL.RINGS) for (let a = 0; a < 6.283; a += 0.4) {
      const [x, z] = RL.toSeat(seat, L.x + 15 * Math.cos(a), L.d + 15 * Math.sin(a)), g = RL.groundFor(seat), y = g(x, z);
      for (let t = 0.05; t < 0.97; t += 0.01) { const px = ex + (x - ex) * t, pz = ez + (z - ez) * t; if (pz > -0.5) continue; assert.ok(g(px, pz) < ey + (y - ey) * t + 0.35, `ring ${L.n} from ledge ${seat}: hidden at ${(-pz).toFixed(0)} m`); }
    }
  }
});

test('the two ends are alike: turned round, every ring falls on another, so one set of pictures serves both ledges', () => {
  RL.RINGS.forEach((L, k) => { const M = RL.RINGS[RL.TWIN[k]]; assert.ok(near(M.x, -L.x) && near(M.d, RL.FAR - L.d)); });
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

test('rings: rolling through the lit ring counts it, adds time, lights the next; the banks keep it in', () => {
  const g = game(), L = RL.RINGS[g.live], before = g.clock, lit = g.live, nxt = g.next;
  // set it rolling straight at the lit ring, from 20 m short of it
  const dx = L.x - g.ball.x, dd = L.d - g.ball.d, l = Math.hypot(dx, dd);
  g.ball.x = L.x - dx / l * 20; g.ball.d = L.d - dd / l * 20; g.ball.vx = dx / l * 6; g.ball.vd = dd / l * 6; g.lastBy = 1;
  let ev = []; for (let i = 0; i < 100 && !ev.some(e => e.kind === 'ring'); i++) ev = ev.concat(RL.roll(g, 0.05));
  const r = ev.find(e => e.kind === 'ring'); assert.ok(r, 'the ring counted');
  assert.equal(r.by, 1); assert.equal(g.players[1].through, 1); assert.equal(g.rings, 1); assert.equal(g.clock, before + RL.bonusOf(g));
  assert.equal(g.live, nxt); assert.notEqual(g.next, lit); assert.deepEqual(g.home, [L.x, L.d]);
  // now send it hard at each bank: it rolls up, comes back down, and never reaches the top
  for (const [x, d, vx, vd] of [[RL.HALF[0] - 10, RL.MID, 9, 0], [0, RL.MID - RL.HALF[1] + 10, 0, -9], [-RL.HALF[0] + 20, RL.MID + RL.HALF[1] - 20, -6.5, 6.5]]) {
    Object.assign(g.ball, { x, d, vx, vd }); let top = -1e9;
    for (let i = 0; i < 400; i++) { RL.roll(g, 0.05); top = Math.max(top, RL.sdf(g.ball.x, g.ball.d)); }
    assert.ok(!RL.rolling(g), 'it settles'); assert.ok(RL.pastRim(g.ball.x, g.ball.d) < -10, 'still in the pit');
    assert.ok(top > -RL.R, `it reached the bank (${top.toFixed(1)})`); assert.ok(RL.sdf(g.ball.x, g.ball.d) < 4, `and came back off it (${RL.sdf(g.ball.x, g.ball.d).toFixed(1)})`);
  }
});

test('the wall: a ball landed up the bank behind the snowball pushes it back off the wall', () => {
  const g = game(), W = RL.BANK.side[0];
  Object.assign(g.ball, { x: RL.HALF[0] - 4, d: RL.MID, vx: 0, vd: 0 });
  const at = [RL.HALF[0] + 0.6 * W, RL.MID];                                     // up the bank, behind it
  assert.ok(RL.heightAt(...at) > -RL.DROP + 3, 'that spot is up the bank');
  const out = RL.apply(g, 0, { kind: 'land', at, t: 3 });
  assert.equal(out.kind, 'shove'); assert.ok(out.wall); assert.equal(g.players[0].walls, 1); assert.ok(g.ball.vx < 0);
  // the suggestion goes up the bank too, when that's the way to push it
  Object.assign(g.ball, { vx: 0 }); const P = RL.plan(g, 0);
  assert.ok(RL.pastRim(...P.aim) <= 12);
});

test('the suggestion: from either ledge, a landing on the field clear of the snowball, or a hit when the ring is straight on', () => {
  for (let k = 0; k < 40; k++) {
    let s = k + 1; const g = RL.createGame([{ name: 'A' }, { name: 'B' }], { rnd: () => (s = (s * 48271) % 2147483647) / 2147483647 });
    g.ball.x = -50 + (k * 37) % 100; g.ball.d = RL.MID - 45 + (k * 53) % 90;
    for (const seat of [0, 1]) {
      const P = RL.plan(g, seat);
      if (P.kind === 'hit') { assert.deepEqual(P.aim, [g.ball.x, g.ball.d]); continue; }
      assert.ok(RL.pastRim(...P.aim) <= 12, 'lands in the pit or just over it');
      const m = Math.hypot(P.aim[0] - g.ball.x, P.aim[1] - g.ball.d); assert.ok(m > RL.R && m <= RL.REACH, `${m.toFixed(1)} m from it`);
    }
  }
});

test('the clock: time up ends it', () => {
  const g = game(); assert.equal(RL.left(g), RL.START); g.t = RL.START; assert.ok(RL.timeUp(g));
});
