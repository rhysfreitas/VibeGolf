// Trouble Shooters: the rules (src/minigames/trouble-logic.js) on every scene's data (src/minigames/trouble/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as TL from '../src/minigames/trouble-logic.js';
import * as GK from '../src/minigames/trouble/greenkeeper.js';
import * as WF from '../src/minigames/trouble/wildfire.js';
import * as DM from '../src/minigames/trouble/dam.js';
import { local, worldOf, YD } from '../src/minigames/trouble/ground.js';
import { simulate } from '../src/physics.js';
import { CLUBS } from '../src/minigames/shape-it-logic.js';
import { toolBall, amateurMiss } from '../src/minigames/aim.js';

const lcg = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const run = (SC, st, sec, rnd) => { const ev = []; for (let t = 0; t < sec; t += 0.5) ev.push(...TL.step(SC, st, 0.5, rnd)); return ev; };
const CAM = { y: 1.6, back: 4.5 }, EDGE = 1.2;   // the tee camera and the shelf's front edge

for (const SC of [GK, WF, DM]) {
  test(`${SC.ID}: twelve spots, each in view from the tee and clear of the others`, () => {
    assert.equal(SC.SPOTS.length, 12);
    for (const g of SC.SPOTS) {
      assert.ok(Math.abs(SC.heightAt(g.x, g.d) - g.y) < 0.6, `${g.name}: its height is the ground's`);
      // nothing below the line from the camera through the shelf's edge is hidden: the spot's middle is above it
      const slope = -CAM.y / (CAM.back + EDGE), limit = CAM.y + slope * (g.d + CAM.back);
      assert.ok(g.y > limit, `${g.name}: in view over the shelf's edge (${g.y.toFixed(1)} > ${limit.toFixed(1)})`);
      // the dam's bays tile its face, so they are checked as the ovals they are; the others stand apart
      for (const o of SC.SPOTS) if (o !== g) { if (SC === DM) { const L = local(g, o.x, o.d); assert.ok(Math.hypot(L.a / (g.rx + o.rx), L.b / (g.rd + o.rd)) > 0.99, `${g.name} and ${o.name} don't overlap`); } else assert.ok(Math.hypot(o.x - g.x, o.d - g.d) > (g.rx + g.rd + o.rx + o.rd) / 2, `${g.name} and ${o.name} don't overlap`); }
    }
    assert.equal(SC.groundAt(0, 0), 0); assert.ok(SC.groundAt(0, -3) < -1, 'the ground falls away in front of the shelf');
  });

  test(`${SC.ID}: an Ideal shot lands on every spot; a decent amateur lands on most`, () => {
    const fsim = b => simulate(b, { groundAt: SC.groundAt, flightOnly: true }), rnd = lcg(11); let on = 0, n = 0;
    for (const g of [...SC.SPOTS, ...(SC.BEACON ? [SC.BEACON] : [])]) {
      const s = TL.solveLanding(fsim, CLUBS, g, { toolBall }), p = TL.cutAt(simulate(s.ball, { groundAt: SC.groundAt }).pts), q = p[p.length - 1].p;
      assert.ok(local(g, q[0], -q[2]).e < 0.5, `${g.name}: the Ideal shot lands near its middle (${local(g, q[0], -q[2]).e.toFixed(2)})`);
      if (g === SC.BEACON) continue;
      for (let k = 0; k < 40; k++) { const r = TL.cutAt(simulate(amateurMiss(s.ball, rnd), { groundAt: SC.groundAt }).pts), e = r[r.length - 1].p; n++; if (TL.spotAt(SC, e[0], -e[2]) === g.i) on++; }
    }
    assert.ok(on / n > 0.5 && on / n < 0.85, `amateur odds ${Math.round(100 * on / n)}%`);
  });

  test(`${SC.ID}: left alone, trouble grows, spreads along the links and reaches what you protect`, () => {
    const rnd = lcg(5), st = TL.createGame(SC, { rnd }), ev = run(SC, st, 600, rnd);
    assert.ok(st.over, 'the run ends'); assert.ok(st.t > 120, `not before two minutes (${st.t})`);
    assert.equal(ev.find(e => e.type === 'wave').n, 1);
    assert.equal(ev.filter(e => e.type === 'spawn').length >= TL.waveSize(1), true);
    for (const e of ev.filter(q => q.type === 'spread')) assert.ok(TL.neighbours(SC, e.from).includes(e.to), 'a spread follows a link');
    const last = ev[ev.length - 1]; assert.equal(last.type, 'over');
    if (SC.GOAL.spot >= 0) { assert.ok(TL.neighbours(SC, SC.GOAL.spot).includes(last.from)); assert.equal(st.spots[SC.GOAL.spot].stage, 0, 'the goal green never holds a gopher'); }
    else assert.ok(SC.GOAL.from.includes(last.from), 'the town (or the keystone) is reached from a spot beside it');
  });

  test(`${SC.ID}: a ball on the heart clears, elsewhere on the spot knocks it down a stage, off it misses`, () => {
    const rnd = lcg(3), st = TL.createGame(SC, { rnd }); run(SC, st, 62, rnd);
    const i = st.spots.findIndex(s => s.stage === 3); assert.ok(i >= 0, 'something has reached stage 3');
    const g = SC.SPOTS[i], s = st.spots[i];
    const far = worldOf(g, s.hu > 0 ? -0.9 : 0.9, 0), k = TL.land(SC, st, far.x, far.d);
    assert.equal(k.kind, 'knock'); assert.equal(s.stage, 2); assert.equal(s.to, TL.NONE);
    const h = worldOf(g, s.hu, s.hv), c = TL.land(SC, st, h.x, h.d);
    assert.equal(c.kind, 'clear'); assert.equal(c.heart, true); assert.equal(s.stage, 0); assert.equal(st.cleared, 1);
    assert.ok(c.points > k.points);
    assert.equal(TL.land(SC, st, 150, 20).kind, 'miss');
    assert.equal(TL.land(SC, st, g.x, g.d).kind, 'quiet');
  });

  test(`${SC.ID}: landing on the spot a trail is heading for cuts it off`, () => {
    const rnd = lcg(3), st = TL.createGame(SC, { rnd }); let from = -1;
    for (let t = 0; t < 200 && from < 0; t += 0.5) { TL.step(SC, st, 0.5, rnd); from = st.spots.findIndex(s => s.stage === 3 && s.to >= 0); }
    assert.ok(from >= 0); const to = st.spots[from].to, g = SC.SPOTS[to];
    const r = TL.land(SC, st, g.x, g.d);
    assert.equal(r.kind, 'cutoff'); assert.equal(st.spots[from].stage, 2); assert.equal(st.spots[from].to, TL.NONE); assert.equal(st.spots[to].stage, 0);
  });

  test(`${SC.ID}: a calm once it is clear, then a bigger wave; a bigger landing area for a Beginner`, () => {
    const rnd = lcg(9), st = TL.createGame(SC, { rnd }); run(SC, st, 6, rnd);
    assert.equal(st.wave, 1); const n1 = st.spots.filter(s => s.stage).length; assert.equal(n1, TL.waveSize(1));
    st.spots.forEach((s, i) => { if (s.stage) { const p = worldOf(SC.SPOTS[i], s.hu, s.hv); TL.land(SC, st, p.x, p.d); } });
    assert.equal(st.spots.filter(s => s.stage).length, 0);
    const ev = run(SC, st, TL.CALM_S + 2, rnd);
    assert.ok(ev.some(e => e.type === 'calm')); assert.equal(st.wave, 2); assert.equal(st.spots.filter(s => s.stage).length, TL.waveSize(2));
    assert.ok(TL.waveSize(3, 2) > TL.waveSize(3, 1));
    // just off a spot's edge (the dam's bays touch their neighbours, so step off the end of the dam)
    const gi = SC === DM ? DM.bay(0, 1) : 5, g = SC.SPOTS[gi], edge = worldOf(g, SC === DM ? -1.15 : 1.15, 0);
    assert.equal(TL.spotAt(SC, edge.x, edge.d, 1), -1); assert.equal(TL.spotAt(SC, edge.x, edge.d, 1.3), gi);
  });
}

test("Greenkeeper's Nightmare: gophers come up on the outer greens and head for the Island; the Island can be defended", () => {
  const rnd = lcg(5), st = TL.createGame(GK, { rnd }); run(GK, st, 6, rnd);
  st.spots.forEach((s, i) => { if (s.stage) assert.ok(GK.ENTRY.includes(i), `${GK.SPOTS[i].name} is an outer green`); });
  assert.equal(GK.SPOTS[GK.GOAL.spot].name, 'The Island');
  assert.deepEqual(TL.neighbours(GK, GK.GOAL.spot).sort(), [0, 1, 5, 6]);
  // a gopher next to the Island goes for it, and a ball on the Island turns it back
  const s2 = TL.createGame(GK, { rnd }); s2.wave = 1; s2.calm = null; Object.assign(s2.spots[5], { stage: 3, t: 0 });
  TL.step(GK, s2, 0.5, rnd); assert.equal(s2.spots[5].to, TL.GOAL);
  const r = TL.land(GK, s2, GK.GOAL.x, GK.GOAL.d); assert.equal(r.kind, 'cutoff'); assert.equal(s2.spots[5].stage, 2);
  // left alone it arrives a stage later and the run is over
  Object.assign(s2.spots[5], { stage: 3, t: 0 }); const ev = run(GK, s2, TL.STAGE_S + 2, rnd);
  assert.ok(s2.over); assert.equal(ev[ev.length - 1].from, 5);
});

test("Greenkeeper's Nightmare: the gopher itself can be hit on the full, which also rattles its neighbours", () => {
  const rnd = lcg(5), st = TL.createGame(GK, { rnd }); st.wave = 1; st.calm = null;
  Object.assign(st.spots[6], { stage: 3, hu: 0, hv: 0 }); Object.assign(st.spots[8], { stage: 3 });
  const f = TL.figure(GK, st, 6), fsim = b => simulate(b, { groundAt: GK.groundAt, flightOnly: true });
  // a ball flown to land a little past the gopher goes through it on the way down
  const s = TL.solveLanding(fsim, CLUBS, { x: f.x, d: f.d + 1.2 }, { toolBall }), pts = simulate(s.ball, { groundAt: GK.groundAt }).pts, d = TL.findDirect(GK, st, pts);
  assert.ok(d && d.i === 6, 'the flight meets the gopher');
  const r = TL.land(GK, st, 0, 0, { direct: 6 });
  assert.equal(r.kind, 'clear'); assert.equal(r.direct, true); assert.equal(st.spots[6].stage, 0); assert.equal(st.spots[8].stage, 2);
  assert.equal(TL.findDirect(WF, TL.createGame(WF, {}), pts), null);
});

test('Wildfire: fire climbs first; the town is reached from its edge; the beacon is a 16 m pad at 234 yd', () => {
  const st = TL.createGame(WF, { rnd: lcg(2) }); st.wind = { x: 0, d: 0 };
  // from the Orchard (an edge sector) with no wind the fire goes uphill before it goes for the town
  st.wave = 1; st.calm = null; Object.assign(st.spots[3], { stage: 3 });
  const to = TL.nextFor(WF, st, 3, () => 0); assert.ok(to >= 0 && WF.SPOTS[to].y > WF.SPOTS[3].y, 'uphill first');
  // with every neighbour alight, the town is next
  for (const j of TL.neighbours(WF, 3)) st.spots[j].stage = 1;
  assert.equal(TL.nextFor(WF, st, 3, () => 0), TL.GOAL);
  // the wind pushes too: the same step ranks higher downwind than upwind
  const d = { x: WF.SPOTS[6].x - WF.SPOTS[3].x, d: WF.SPOTS[6].d - WF.SPOTS[3].d }, L = Math.hypot(d.x, d.d);
  const down = WF.rank(3, 6, { wind: { x: d.x / L, d: d.d / L } }), up = WF.rank(3, 6, { wind: { x: -d.x / L, d: -d.d / L } });
  assert.ok(down > up + 1);
  assert.equal(Math.round(Math.hypot(WF.BEACON.x, WF.BEACON.d) / YD), 234); assert.equal(WF.BEACON.rx * 2, 16);
  assert.equal(GK.BEACON, null);
});

test('Wildfire: the tanker puts out small and medium fires, drops the biggest to small, then reloads for three minutes', () => {
  const rnd = lcg(4), st = TL.createGame(WF, { rnd }); st.wave = 1; st.calm = null;
  st.spots[2].stage = 1; st.spots[4].stage = 2; st.spots[6].stage = 3; st.spots[6].to = 9;
  const r = TL.land(WF, st, WF.BEACON.x, WF.BEACON.d);
  assert.equal(r.kind, 'beacon'); assert.equal(r.n, 2);
  assert.deepEqual([st.spots[2].stage, st.spots[4].stage, st.spots[6].stage], [0, 0, 1]); assert.equal(st.spots[6].to, TL.NONE);
  assert.equal(st.beacon.ready, false); assert.equal(st.beacon.t, 180);
  assert.equal(TL.land(WF, st, WF.BEACON.x, WF.BEACON.d).kind, 'reload');
  const ev = run(WF, st, 181, rnd); assert.ok(ev.some(e => e.type === 'beacon')); assert.equal(st.beacon.ready, true);
});

test('The Dam: a mirrored canyon with a ledge each side; leaks start at the ends and crack inward to the keystone', () => {
  // the ground is the same either side of the centre line, and ledge 2 is ledge 1's mirror image, 208 yd away
  for (const [x, d] of [[-30, 60], [10, 40], [40, 120], [-60, 20], [5, 95]]) { const m = DM.mirror(x, d); assert.ok(Math.abs(DM.heightAt(x, d) - DM.heightAt(m[0], m[1])) < 1e-6); assert.ok(Math.abs(DM.bare(x, d) - DM.bare(m[0], m[1])) < 1e-6); }
  assert.equal(Math.round(Math.hypot(DM.LEDGE2.x, DM.LEDGE2.d) / YD), 208); assert.equal(DM.heightAt(DM.LEDGE2.x, DM.LEDGE2.d), 0);
  for (const g of DM.SPOTS) { const t = DM.SPOTS[g.twin], m = DM.mirror(g.x, g.d); assert.equal(t.twin, g.i); assert.ok(Math.hypot(m[0] - t.x, m[1] - t.d) < 1e-6, `${g.name}: its twin is its mirror image`); assert.equal(t.tier, g.tier); }
  // the range Rhys asked for: about 90 to 200 yd, the near wing short and the far wing long
  const yd = DM.SPOTS.map(g => Math.hypot(g.x, g.d) / YD); assert.ok(Math.min(...yd) > 90 && Math.min(...yd) < 100 && Math.max(...yd) > 190 && Math.max(...yd) < 200);
  // the face slopes, so a ball lands on it: a bay's middle is on the dam, 8 m above or below the ledge
  for (const g of DM.SPOTS) { assert.equal(Math.round(DM.heightAt(g.x, g.d)), DM.TIER_Y[g.tier]); const k = DM.onDam(g.x, g.d); assert.ok(k.r > 0 && k.r < DM.RMAX && Math.abs(k.s - g.s) < 1e-6); }
  // leaks start in the outer columns, and only the four bays beside the keystone can reach it
  const rnd = lcg(5), st = TL.createGame(DM, { rnd }); run(DM, st, 6, rnd);
  st.spots.forEach((s, i) => { if (s.stage) assert.ok([0, 5].includes(DM.SPOTS[i].col), `${DM.SPOTS[i].name} is in an outer column`); });
  assert.deepEqual(DM.GOAL.from.map(i => DM.SPOTS[i].col).sort(), [2, 2, 3, 3]);
  for (const [a, b] of DM.LINKS) assert.equal(DM.SPOTS[a].col < 3, DM.SPOTS[b].col < 3, 'no crack crosses the keystone');
  // a crack runs inward: from an outer bay to the next column, from an inner bay to the keystone
  const s2 = TL.createGame(DM, { rnd }); s2.wave = 1; s2.calm = null;
  assert.equal(DM.SPOTS[TL.nextFor(DM, s2, DM.bay(0, 0), () => 0)].col, 1); assert.equal(TL.nextFor(DM, s2, DM.bay(2, 1), () => 0), TL.GOAL);
});

test('The Dam: a ball on the keystone does nothing; the barge pumps grout like the tanker drops water', () => {
  const rnd = lcg(4), st = TL.createGame(DM, { rnd }); st.wave = 1; st.calm = null;
  // a crack on its way to the keystone is not stopped by a ball on the keystone (Rhys, 13 December 2026)
  const from = DM.bay(2, 0); Object.assign(st.spots[from], { stage: 3, t: 0 }); TL.step(DM, st, 0.5, rnd); assert.equal(st.spots[from].to, TL.GOAL);
  assert.equal(TL.spotAt(DM, DM.GOAL.x, DM.GOAL.d, 1.3), -1); assert.equal(TL.land(DM, st, DM.GOAL.x, DM.GOAL.d).kind, 'miss'); assert.equal(st.spots[from].to, TL.GOAL);
  // the barge: mid-stream on the centre line, the hopper 9 m across, its deck above the pool
  const p = DM.pq(DM.BARGE.x, DM.BARGE.d); assert.ok(Math.abs(p.p - DM.CH / 2) < 1e-6);
  assert.equal(DM.BEACON.rx * 2, 9); const by = Math.hypot(DM.BEACON.x, DM.BEACON.d) / YD; assert.ok(by > 105 && by < 124, `the hopper is ${by.toFixed(0)} yd out`);
  assert.equal(DM.heightAt(DM.BEACON.x, DM.BEACON.d), DM.WATER + DM.BARGE.deck); assert.equal(DM.heightAt(DM.BARGE.x + 30 * DM.U[0], DM.BARGE.d + 30 * DM.U[1]), DM.WATER, 'a ball in the pool stops on the water');
  st.spots[from].stage = 3; st.spots[DM.bay(0, 1)].stage = 1; st.spots[DM.bay(5, 0)].stage = 2;
  const r = TL.land(DM, st, DM.BEACON.x, DM.BEACON.d);
  assert.equal(r.kind, 'beacon'); assert.equal(r.n, 2);
  assert.deepEqual([st.spots[DM.bay(0, 1)].stage, st.spots[DM.bay(5, 0)].stage, st.spots[from].stage], [0, 0, 1]); assert.equal(st.spots[from].to, TL.NONE);
  assert.equal(st.beacon.t, 180); assert.equal(TL.land(DM, st, DM.BEACON.x, DM.BEACON.d).kind, 'reload');
});
