// Online mini games: the turn log (src/online/game-room.js) keeps several devices on one game. A small turn-based game
// (its order depends on each shot's outcome, as HORSE's and Bowling's do) runs on three simulated devices against one
// shared log with network delay, the shots taking time to show; a host's skip, a drop, a return and a reload all
// have to leave every device with the same result, and a fresh device replaying the log gets it too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTurnLog, seatsAtStart, BACK_AHEAD } from '../src/online/game-room.js';
import { seeded } from '../src/online/room.js';

const SEATS = ['a', 'b', 'c'];
// the toy game: a shot scores pts; 7 or more and the same player goes again, else the next seat; 30 turns
const nextUp = (upIdx, pts) => (pts >= 7 ? upIdx : (upIdx + 1) % SEATS.length);
const TURNS = 30;

function makeServer() {
  // as room_post does: a dropped player's posts are refused until they rejoin
  const S = { log: [], seq: 0, subs: [], dropped: new Set() };
  S.post = (account, kind, data, now) => {
    if (S.dropped.has(account) && kind !== 'rejoin') return null;
    if (kind === 'drop') S.dropped.add(data.account);
    if (kind === 'rejoin') S.dropped.delete(account);
    const e = { seq: ++S.seq, account, kind, data }; S.log.push(e); for (const d of S.subs) d.hear(e, now); return e;
  };
  return S;
}

function makeDevice(me, server, { rand, lag = () => 0.2, loaded = false, silent = () => false } = {}) {
  const D = { me, log: createTurnLog({ me }), turn: 0, upIdx: 0, scores: Object.fromEntries(SEATS.map(s => [s, 0])), busyUntil: -1, pending: null,
    inbox: [], lastHeard: 0, mineAt: null, over: false, replay: false, history: [] };
  D.hear = (e, now) => { const at = Math.max(D.lastHeard, now + lag()); D.lastHeard = at; D.inbox.push({ at, e }); };
  const up = () => SEATS[D.upIdx];
  function beginTurn() {
    if (D.turn >= TURNS) { D.over = true; return; }
    D.turn++; D.mineAt = null;
    if (up() === me && !D.log.isGone(me, D.turn) && !silent()) D.mineAt = D.now + (D.replay ? 0 : 0.5 + rand() * 2);
  }
  function resolve(pts, dur) {
    D.scores[up()] += pts; D.history.push(`${D.turn}:${up()}:${pts}`);
    const nx = nextUp(D.upIdx, pts);
    if (D.replay) { D.upIdx = nx; beginTurn(); return; }
    D.busyUntil = D.now + dur; D.pending = nx;
  }
  function pump() {
    for (let guard = 0; guard < 500; guard++) {
      if (D.over) return;
      const ready = D.busyUntil < D.now && D.pending == null;
      const r = D.log.next({ turn: D.turn, up: up(), ready });
      if (!r) return;
      if (r.act === 'shot') resolve(r.e.data.pts, 3);
      else resolve(0, 1);
    }
  }
  D.step = now => {
    D.now = now;
    while (D.inbox.length && D.inbox[0].at <= now) D.log.push(D.inbox.shift().e);
    if (D.pending != null && D.busyUntil <= now) { D.upIdx = D.pending; D.pending = null; beginTurn(); }
    if (D.mineAt != null && now >= D.mineAt && D.pending == null && D.busyUntil < now && up() === me) {
      const pts = Math.floor(rand() * 10), t = D.turn; D.mineAt = null;
      D.log.played(t); resolve(pts, 3); server.post(me, 'shot', { turn: t, pts }, now);
    }
    pump();
  };
  // a load: the whole log played again from the start, at once
  D.load = (now, events) => {
    D.now = now; D.replay = true;
    for (const e of events) D.log.push(e, { loaded: true });
    beginTurn(); pump();
    D.replay = false;
    // carry on live: a turn that's ours gets its swing timed from now
    if (!D.over && up() === me && !D.log.isGone(me, D.turn)) D.mineAt = now + 0.5 + rand() * 2;
  };
  D.start = now => { D.now = now; beginTurn(); };
  server.subs.push(D);
  return D;
}

function run({ seed, script = () => {}, until = 400 }) {
  const rand = seeded(seed), server = makeServer(), devs = {};
  for (const s of SEATS) devs[s] = makeDevice(s, server, { rand, lag: () => 0.05 + rand() * 0.6 });
  for (const s of SEATS) devs[s].start(0);
  for (let t = 0; t < until; t += 0.1) {
    script(t, { server, devs, rand });
    for (const s of SEATS) if (devs[s]) devs[s].step(t);
    if (SEATS.every(s => !devs[s] || devs[s].over)) break;
  }
  return { server, devs, rand };
}
function replayAll(server) {
  const d = makeDevice('z', makeServer(), { rand: seeded(1) });
  d.load(0, server.log);
  return d;
}

test('three devices play the same game, and a replay of the log agrees', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const { server, devs } = run({ seed });
    for (const s of SEATS) assert.ok(devs[s].over, `seed ${seed}: ${s} finished`);
    const want = JSON.stringify(devs.a.scores);
    for (const s of SEATS) assert.equal(JSON.stringify(devs[s].scores), want, `seed ${seed}: ${s} agrees`);
    assert.equal(JSON.stringify(replayAll(server).scores), want, `seed ${seed}: the replay agrees`);
  }
});

test('the host skips the player who is up: every device takes the skip at the same turn', () => {
  for (let seed = 3; seed <= 8; seed++) {
    let skipped = false;
    const { server, devs } = run({ seed, script: (t, { server, devs }) => {
      const a = devs.a, upC = SEATS[a.upIdx] === 'c' && a.pending == null && a.busyUntil < t;
      if (t > 20 && upC && !skipped) { skipped = true; server.post('a', 'skip', { account: 'c', turn: a.turn }, t); }
    } });
    const want = JSON.stringify(devs.a.scores);
    for (const s of SEATS) assert.equal(JSON.stringify(devs[s].scores), want, `seed ${seed}: ${s} agrees`);
    assert.equal(JSON.stringify(replayAll(server).scores), want, `seed ${seed}: the replay agrees`);
    assert.ok(skipped, 'a skip was posted');
  }
});

test('a skip racing a swing: whichever the log has first counts, the other is dropped; the device that lost reloads', () => {
  // c swings for its turn locally while the host's skip for the same turn reaches the log first
  const rand = seeded(42), server = makeServer();
  const devs = {}; for (const s of SEATS) devs[s] = makeDevice(s, server, { rand, lag: () => 0.3 });
  for (const s of SEATS) devs[s].start(0);
  let raced = false, reloaded = false;
  for (let t = 0; t < 400; t += 0.1) {
    const c = devs.c;
    if (!raced && SEATS[c.upIdx] === 'c' && c.mineAt != null && c.turn > 3 && c.pending == null) {
      raced = true; server.post('a', 'skip', { account: 'c', turn: c.turn }, t);   // in the log before c's swing
      c.mineAt = t;                                                                   // c swings at once
    }
    for (const s of SEATS) devs[s].step(t);
    if (devs.c.log.conflict && !reloaded) {                                          // c sees the skip of a turn it played: reload
      reloaded = true; server.subs = server.subs.filter(d => d !== devs.c);
      devs.c = makeDevice('c', server, { rand, lag: () => 0.3 }); devs.c.load(t, server.log.slice());
    }
    if (SEATS.every(s => devs[s].over)) break;
  }
  assert.ok(raced && reloaded, 'the race happened and c reloaded');
  const want = JSON.stringify(devs.a.scores);
  for (const s of SEATS) assert.equal(JSON.stringify(devs[s].scores), want, `${s} agrees`);
  assert.equal(JSON.stringify(replayAll(server).scores), want, 'the replay agrees');
});

test('dropped, then back: turns pass over them without a penalty, and they play again from the turn they named', () => {
  for (let seed = 20; seed <= 26; seed++) {
    let dropped = false, back = false;
    const silentC = { on: false };
    const rand = seeded(seed), server = makeServer();
    const devs = {};
    for (const s of SEATS) devs[s] = makeDevice(s, server, { rand, lag: () => 0.05 + rand() * 0.6, silent: s === 'c' ? () => silentC.on : () => false });
    for (const s of SEATS) devs[s].start(0);
    for (let t = 0; t < 500; t += 0.1) {
      if (!dropped && t > 15) { dropped = true; silentC.on = true; server.post('a', 'drop', { account: 'c' }, t); }
      if (dropped && !back && t > 45) {
        // c comes back: the server's rejoin, then a fresh load on its device and its 'back' from two turns ahead
        back = true; silentC.on = false; server.post('c', 'rejoin', { seat: 3 }, t);
        server.subs = server.subs.filter(d => d !== devs.c);
        devs.c = makeDevice('c', server, { rand, lag: () => 0.05 + rand() * 0.6 }); devs.c.load(t, server.log.slice());
        server.post('c', 'back', { from: devs.c.log.backFor(devs.c.turn) }, t);
      }
      for (const s of SEATS) devs[s].step(t);
      if (SEATS.every(s => devs[s].over)) break;
    }
    const want = JSON.stringify(devs.a.scores);
    for (const s of SEATS) assert.equal(JSON.stringify(devs[s].scores), want, `seed ${seed}: ${s} agrees`);
    assert.equal(JSON.stringify(replayAll(server).scores), want, `seed ${seed}: the replay agrees`);
    const fromTurn = server.log.find(e => e.kind === 'back').data.from;
    const cTurns = devs.a.history.filter(h => h.split(':')[1] === 'c').map(h => +h.split(':')[0]);
    assert.ok(cTurns.some(t => t >= fromTurn), `seed ${seed}: c played again after turn ${fromTurn}`);
  }
});

test('BACK_AHEAD keeps a return two turns out', () => {
  assert.equal(createTurnLog({ me: 'x' }).backFor(5), 5 + BACK_AHEAD);
  assert.ok(BACK_AHEAD >= 2);
});

test('seats: those joined at the start, in seat order, with the difficulty each picked', () => {
  const view = {
    players: [{ account: 'h', name: 'Rhys', seat: 1, tee: 'pro' }, { account: 'd', name: 'Dave', seat: 2, tee: null }, { account: 'j', name: 'Jo', seat: 3 }, { account: 'x', name: 'Max', seat: 4 }],
    events: [
      { seq: 1, kind: 'open', account: 'h', data: {} }, { seq: 2, kind: 'invite', account: 'h', data: { account: 'd' } },
      { seq: 3, kind: 'join', account: 'j', data: { seat: 3, name: 'Jo' } }, { seq: 4, kind: 'join', account: 'd', data: { seat: 2, name: 'Dave' } },
      { seq: 5, kind: 'join', account: 'x', data: { seat: 4, name: 'Max' } }, { seq: 6, kind: 'leave', account: 'x', data: {} },
      { seq: 7, kind: 'start', account: 'h', data: { settings: { seed: 3 } } }, { seq: 8, kind: 'drop', account: 'h', data: { account: 'j' } },
    ],
  };
  assert.deepEqual(seatsAtStart(view).map(s => `${s.account}:${s.seat}:${s.diff}`), ['h:1:pro', 'd:2:null', 'j:3:null']);
});
