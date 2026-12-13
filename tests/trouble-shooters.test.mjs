// Trouble Shooters: the rules (src/minigames/trouble-logic.js) on both scenes' data (src/minigames/trouble/).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as TL from '../src/minigames/trouble-logic.js';
import * as GK from '../src/minigames/trouble/greenkeeper.js';
import * as WF from '../src/minigames/trouble/wildfire.js';
import { local, worldOf, YD } from '../src/minigames/trouble/ground.js';
import { simulate } from '../src/physics.js';
import { CLUBS } from '../src/minigames/shape-it-logic.js';
import { toolBall, amateurMiss } from '../src/minigames/aim.js';

const lcg = (s = 7) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const run = (SC, st, sec, rnd) => { const ev = []; for (let t = 0; t < sec; t += 0.5) ev.push(...TL.step(SC, st, 0.5, rnd)); return ev; };
const CAM = { y: 1.6, back: 4.5 }, EDGE = 1.2;   // the tee camera and the shelf's front edge

for (const SC of [GK, WF]) {
  test(`${SC.ID}: twelve spots, each in view from the tee and clear of the others`, () => {
    assert.equal(SC.SPOTS.length, 12);
    for (const g of SC.SPOTS) {
      assert.ok(Math.abs(SC.heightAt(g.x, g.d) - g.y) < 0.6, `${g.name}: its height is the ground's`);
      // nothing below the line from the camera through the shelf's edge is hidden: the spot's middle is above it
      const slope = -CAM.y / (CAM.back + EDGE), limit = CAM.y + slope * (g.d + CAM.back);
      assert.ok(g.y > limit, `${g.name}: in view over the shelf's edge (${g.y.toFixed(1)} > ${limit.toFixed(1)})`);
      for (const o of SC.SPOTS) if (o !== g) assert.ok(Math.hypot(o.x - g.x, o.d - g.d) > (g.rx + g.rd + o.rx + o.rd) / 2, `${g.name} and ${o.name} don't overlap`);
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
    else assert.ok(SC.GOAL.from.includes(last.from), 'the town is reached from an edge sector');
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
    const g = SC.SPOTS[5], edge = worldOf(g, 1.15, 0);
    assert.equal(TL.spotAt(SC, edge.x, edge.d, 1), -1); assert.equal(TL.spotAt(SC, edge.x, edge.d, 1.3), 5);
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
