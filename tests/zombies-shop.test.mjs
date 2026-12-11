// The zombies game, stage 2: the economy and the balls (src/zombies/zombies-logic.js, src/zombies/balls.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { PARK, YD, station, shopList, itemPose, roomWindow, route } from '../src/zombies/park-map.js';
import { createRun } from '../src/zombies/zombies-logic.js';
import { BALLS, MACHINE_BALLS, BOX_BALLS, BOX_ODDS, sleeveOf, arcChain, seekerTargets, rayHits, clusterPoints, boxPick } from '../src/zombies/balls.js';

const seeded = (s = 7) => () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0; return (s >>> 8) / 16777216; };
const rich = (o = {}) => { const r = createRun(PARK, { rng: seeded(3), ...o }); r.points = 100000; return r; };
// a zombie placed by hand, walking toward the north window
const put = (run, x, z, o = {}) => { const zb = { id: 900 + run.zombies.length, pack: 99, field: 'midway', x, z, state: 'walk', target: 'N', path: [[3, -14]], split: true, slot: -1, pullT: 0, speed: 1.14, ...o }; run.zombies.push(zb); return zb; };
const from = (() => { const s = station(PARK, 'N'); return { x: s.ball[0], z: s.ball[2] }; })();

test('the catalogue: five machine balls with prices and sleeves, seven box balls, the box odds', () => {
  assert.deepEqual(MACHINE_BALLS, ['cluster', 'skipper', 'fire', 'freeze', 'mine']);
  assert.deepEqual(BOX_BALLS, ['lure', 'ray', 'nuke', 'seeker', 'arc', 'hole', 'sentry']);
  assert.deepEqual(MACHINE_BALLS.map(b => [BALLS[b].price, BALLS[b].sleeve]), [[500, 3], [500, 3], [1250, 3], [1250, 3], [1500, 3]]);
  assert.equal(BALLS.nuke.sleeve, 1, 'the Nuke is one ball');
  for (const b of BOX_BALLS) assert.ok(BOX_ODDS[b] > 0);
  assert.ok(BOX_ODDS.cluster && BOX_ODDS.skipper, 'the duds');
  assert.equal(sleeveOf('fire', { sleeves: true }), 4); assert.equal(sleeveOf('nuke', { up: true }), 2); assert.equal(sleeveOf('cluster', { sleeves: true, up: true }), 5);
  // every machine sits in its room in the map
  for (const it of PARK.items.filter(i => i.kind === 'machine')) assert.equal(BALLS[it.ball].from, it.room);
});

test('the map: everything to buy has a place to stand, reachable through the doors, and the icons are spaced to tap', () => {
  const list = shopList(PARK);
  assert.equal(list.filter(i => i.kind === 'door').length, 3);
  assert.equal(list.filter(i => i.kind === 'box').length, 3);
  for (const it of list) {
    const p = itemPose(PARK, it); assert.ok(Number.isFinite(p.pos[0]) && Number.isFinite(p.look[1]));
    const hub = it.room; assert.ok(route(PARK, 'arcade', hub, new Set(['A', 'B', 'C'])), it.id);
  }
  for (const room of ['arcade', 'wing', 'loft']) {
    const own = list.filter(i => i.room === room && i.kind !== 'door');
    for (const a of own) for (const b of own) if (a !== b) assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1]) >= 3, `${a.id} and ${b.id}`);
  }
  assert.equal(roomWindow(PARK, 'arcade', 11, 0), 'E'); assert.equal(roomWindow(PARK, 'loft', 0, 5), 'US');
});

test('ball machines: a sleeve into an empty slot, two slots, a third replaces the one in hand, half-price restock', () => {
  const r = rich();
  assert.equal(r.buy('m-cluster').ok, true); assert.deepEqual(r.slots[0], { ball: 'cluster', up: false, left: 3 }); assert.equal(r.hand, 0);
  assert.equal(r.points, 99500);
  r.buy('m-skipper'); assert.equal(r.slots[1].ball, 'skipper'); assert.equal(r.hand, 1);
  // a third: wing machine (open the wing first), replaces the skipper in hand
  r.buy('door-A'); const res = r.buy('m-fire'); assert.equal(res.replaced, 'skipper'); assert.equal(r.slots[1].ball, 'fire');
  // restock: half price, back to a full sleeve
  r.select(0); r.useBall(); r.useBall(); assert.equal(r.slots[0].left, 1);
  const p0 = r.points, o = r.offer('m-cluster'); assert.equal(o.verb, 'Restock'); assert.equal(o.price, 250);
  r.buy('m-cluster'); assert.equal(r.slots[0].left, 3); assert.equal(p0 - r.points, 250);
  assert.equal(r.offer('m-cluster').ok, false, 'full sleeve');
  // poor: can't
  r.points = 100; assert.equal(r.offer('m-skipper').ok, false); assert.match(r.offer('m-skipper').why, /need/);
});

test('the ball in hand: the standard ball is unlimited, a sleeve runs out and drops back to the standard ball', () => {
  const r = rich();
  assert.deepEqual(r.inHand(), { ball: 'standard', up: false, left: Infinity });
  r.buy('m-skipper');
  for (let i = 0; i < 2; i++) assert.equal(r.useBall().ball, 'skipper');
  assert.equal(r.slots[0].left, 1); r.useBall();
  assert.equal(r.slots[0], null); assert.equal(r.hand, -1); assert.equal(r.inHand().ball, 'standard');
  assert.equal(r.select(0), false, 'an empty slot can\'t be picked'); assert.equal(r.select(-1), true);
});

test('doors: door A opens the wing (its fields go live the round after), the stairs open the loft; prices', () => {
  const r = createRun(PARK, { rng: seeded(4), tune: { firstWait: 0.1 } });
  r.step(0.2); assert.equal(r.round, 1);
  r.points = 750; assert.equal(r.buy('door-A').ok, true); assert.equal(r.points, 0);
  assert.ok(r.open.has('wing')); assert.ok(r.winLive('S') && r.winLive('W'));
  assert.ok(!r.liveFields().some(f => f.id === 'ferris'), 'not this round');
  r.round = 2; assert.ok(r.liveFields().some(f => f.id === 'ferris') && r.liveFields().some(f => f.id === 'coaster'));
  r.points = 1000; assert.equal(r.offer('door-C').ok, true); r.buy('door-C'); assert.ok(r.open.has('loft'));
  assert.equal(r.offer('door-B').price, 1250);
  // the loft machine sells once the loft is open
  r.points = 1500; assert.equal(r.buy('m-mine').ok, true);
  // a shut room's machine can't be bought
  const r2 = rich(); assert.match(r2.offer('m-fire').why, /shut/);
});

test('perks: Quick feet, Thick boards (8 a window), Full sleeves (a fourth ball), four at most', () => {
  const r = rich();
  r.buy('m-cluster'); r.buy('p-quick'); assert.ok(r.perks.has('quick'));
  assert.equal(r.offer('p-quick').ok, false);
  r.buy('door-A'); r.buy('p-thick'); assert.equal(r.windows.N.max, 8); assert.equal(r.windows.N.boards, 5, 'repaired up');
  assert.equal(r.repair('N'), true); assert.equal(r.windows.N.boards, 6);
  r.buy('door-B'); r.buy('p-sleeves'); assert.equal(r.slots[0].left, 4, 'topped up to the bigger sleeve');
  r.buy('p-wind'); assert.equal(r.perks.size, 4);
});

test('Second wind: the first breach rebuilds the window instead of ending the run, and the other perks go', () => {
  const r = createRun(PARK, { rng: seeded(5), tune: { firstWait: 0.1, walkYdS: 40, boardSecs: 0.5 } });
  r.points = 100000; r.buy('p-quick'); r.buy('door-B'); r.buy('p-wind'); r.buy('door-A'); r.buy('p-thick');
  let ev = []; for (let i = 0; i < 3000 && !ev.some(e => e.type === 'secondWind'); i++) ev = r.step(0.1);
  const sw = ev.find(e => e.type === 'secondWind'); assert.ok(sw, 'second wind used');
  assert.equal(r.over, false); assert.equal(r.perks.size, 0);
  assert.deepEqual(sw.lost.sort(), ['quick', 'thick']);
  assert.equal(r.windows[sw.win].boards, 5, 'rebuilt (back to 5 without Thick boards)');
  // the next breach ends it
  for (let i = 0; i < 5000 && !r.over; i++) r.step(0.1);
  assert.equal(r.over, true);
});

test('the mystery box: 950 a pull, an offer you don\'t already carry, take or leave, it moves after 4 pulls', () => {
  const r = rich();
  assert.equal(r.offer('box-2').ok, false, 'not here');
  r.buy('m-cluster');
  const res = r.buy('box-1'); assert.ok(res.offer); assert.notEqual(res.offer, 'cluster');
  assert.equal(r.offer('box-1').verb, 'Take'); assert.equal(r.points, 100000 - 500 - 950);
  const t = r.take(); assert.equal(t.took, res.offer); assert.equal(r.slots[1].ball, res.offer);
  r.buy('box-1'); assert.equal(r.leave(), true); r.buy('box-1'); r.leave();
  assert.equal(r.box.at, 'box-1', 'no other open room: it stays');
  r.buy('door-A'); r.buy('box-1'); r.leave();
  assert.equal(r.box.at, 'box-2', 'moved to the wing'); assert.equal(r.box.pulls, 0);
  // boxPick never returns what you carry
  const g = seeded(9); for (let i = 0; i < 200; i++) assert.ok(!['ray', 'nuke'].includes(boxPick(g, ['ray', 'nuke'])));
});

test('the High striker upgrades the special in hand: a full sleeve with one more ball and a quarter as much again of its effect', () => {
  const r = rich();
  assert.equal(r.offer('striker').ok, false);
  r.buy('m-cluster'); r.buy('door-B');
  assert.match(r.offer('striker').why, /^$/);
  r.useBall(); r.buy('striker');
  assert.equal(r.slots[0].up, true); assert.equal(r.slots[0].left, 4);
  assert.equal(r.eff(5, true), 6); assert.equal(r.eff(10), 12.5);
  assert.equal(r.offer('striker').ok, false, 'once');
});

test('Freeze holds walkers and stops zombies at a window pulling boards', () => {
  const r = createRun(PARK, { rng: seeded(6), tune: { firstWait: 9999 } });
  const a = put(r, 3, -60), b = put(r, 3, -200);
  r.freeze({ x: 3, z: -60 }, 15 * YD, 15);
  const z0 = a.z; r.step(1); assert.equal(a.z, z0, 'held'); assert.ok(b.z > -200, 'the far one walks');
  for (let i = 0; i < 150; i++) r.step(0.1);
  assert.ok(a.z > z0, 'walks on after 15 s');
  // at a window
  const w = put(r, 3, -9.6, { state: 'window', slot: 0, pullT: 0.5 }); w.frozen = 5;
  const boards = r.windows.N.boards; for (let i = 0; i < 30; i++) r.step(0.1);
  assert.equal(r.windows.N.boards, boards);
});

test('fire kills what walks through it; a mine waits, then goes off; both pay by distance', () => {
  const r = createRun(PARK, { rng: seeded(7), tune: { firstWait: 9999 } });
  const a = put(r, 3, -60, { path: [[3, -14]] });
  r.addZone('fire', { x: 3, z: -50, r: 4, t: 20, from });
  let ev = []; for (let i = 0; i < 150 && a.state !== 'dead'; i++) ev.push(...r.step(0.1));
  assert.equal(a.state, 'dead'); assert.ok(ev.some(e => e.type === 'kills' && e.cause === 'fire'));
  const b = put(r, 3, -90); const p0 = r.points;
  r.addZone('mine', { x: 3, z: -75, trig: 4 * YD, r: 11 * YD, t: Infinity, from });
  ev = []; for (let i = 0; i < 300 && b.state !== 'dead'; i++) ev.push(...r.step(0.1));
  assert.equal(b.state, 'dead'); assert.ok(ev.some(e => e.type === 'mine'));
  assert.equal(r.points - p0, 90, 'killed about 75 yd out: 90');
  assert.equal(r.zones.length, 1, 'only the fire is left'); // the mine went off
});

test('the lure draws its field\'s walkers then explodes; the black hole pulls a pack together and lets go', () => {
  const r = createRun(PARK, { rng: seeded(8), tune: { firstWait: 9999 } });
  const zs = [put(r, -15, -115), put(r, 18, -125), put(r, 3, -170)];
  const other = put(r, 80, -3, { field: 'carousel', target: 'E', path: [[16, -4]] });
  r.addZone('lure', { x: 3, z: -100, r: 16 * YD, t: 10, field: 'midway', from });
  let ev = []; for (let i = 0; i < 110; i++) ev.push(...r.step(0.1));
  const lure = ev.find(e => e.type === 'lure'); assert.ok(lure);
  assert.equal(lure.kills.length, 2, 'the two within reach'); assert.ok(zs[2].state !== 'dead');
  assert.ok(other.state !== 'dead' && !other.lured);
  // black hole
  const r2 = createRun(PARK, { rng: seeded(9), tune: { firstWait: 9999 } });
  const pack = [put(r2, -10, -100), put(r2, 12, -95), put(r2, 0, -115)];
  r2.addZone('hole', { x: 0, z: -102, r: 22 * YD, t: 5, from });
  for (let i = 0; i < 30; i++) r2.step(0.1);
  for (const z of pack) assert.ok(Math.hypot(z.x, z.z + 102) < 3.5, 'pulled in');
  for (let i = 0; i < 40; i++) r2.step(0.1);
  assert.ok(pack.every(z => !z.held), 'let go'); assert.ok(pack.every(z => z.state === 'walk'));
});

test('a sentry picks off the nearest zombie in range every second or so for 30 s', () => {
  const r = createRun(PARK, { rng: seeded(10), tune: { firstWait: 9999 } });
  const zs = [put(r, 0, -80), put(r, 8, -85), put(r, 3, -200)];
  r.addZone('sentry', { x: 2, z: -78, range: 30 * YD, every: 1, t: 30, from });
  let ev = []; for (let i = 0; i < 40; i++) ev.push(...r.step(0.1));
  assert.equal(ev.filter(e => e.type === 'sentryShot').length, 2);
  assert.ok(zs[0].state === 'dead' && zs[1].state === 'dead' && zs[2].state !== 'dead');
  for (let i = 0; i < 300; i++) r.step(0.1);
  assert.equal(r.zones.length, 0, 'gone after 30 s');
});

test('ball geometry: the cluster strings along the line, the arc chains by hops, seekers take the nearest, the ray burns what it passes over', () => {
  const pts = clusterPoints({ x: 0, z: -100 }, [0, -1], 100, { rng: () => 0.5 });
  assert.equal(pts.length, 5); assert.ok(pts[0].z > pts[4].z, 'strung along the line'); assert.ok(pts.every(p => Math.abs(p.x) < 0.01));
  const Z = (x, z) => ({ x, z, state: 'walk' });
  const zs = [Z(0, -100), Z(5, -110), Z(9, -121), Z(60, -120), Z(-2, -98)];
  const chain = arcChain(zs, { x: 1, z: -101 }, { n: 10, startM: 10, hopM: 15 });
  assert.deepEqual(chain.map(z => zs.indexOf(z)), [0, 4, 1, 2]);
  assert.deepEqual(seekerTargets(zs, { x: 0, z: -100 }, { n: 2 }).map(z => zs.indexOf(z)), [0, 4]);
  // Rhys: a complete miss finds nothing (the darts reach 15 yd from where the ball comes down)
  assert.equal(seekerTargets(zs, { x: 40, z: -100 }, { n: 5, reachM: BALLS.seeker.reach * YD }).length, 0);
  assert.ok(BALLS.seeker.reach <= 15 && BALLS.ray.r <= 10 && BALLS.hole.r <= 14 && BALLS.sentry.range <= 20);
  const floor = () => 0;
  // across the ground: the same at any normal height (nothing depends on a punch shot)
  assert.equal(rayHits(zs, { x: 0, y: 30, z: -100 }, 15, floor).length, 3);
  assert.equal(rayHits(zs, { x: 0, y: 8, z: -100 }, 15, floor).length, 3);
  assert.equal(rayHits(zs, { x: 0, y: 90, z: -100 }, 15, floor).length, 0, 'not from the sky');
});
