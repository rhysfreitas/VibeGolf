// Playing together (stage 3, part B): the room's rules (src/online/room.js) and its plumbing (room-link.js), run as
// several "devices" against a fake server that keeps the migration's rules (supabase/migrations/20261212020000_rooms.sql).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, seeded, courseSettings, thinPath, REACTIONS, IDLE_MS } from '../src/online/room.js';
import { createRoomLink } from '../src/online/room-link.js';

// ---- a fake server: rooms, players, the event log and the room's Realtime topic ----
function fakeServer() {
  const rooms = new Map(), subs = new Map(); let id = 0, clock = 1000;
  const S = { rooms, now: () => clock, tick: ms => { clock += ms; }, dropNext: 0, offline: new Set() };
  const view = (r, after = 0, me) => ({
    room: { id: r.id, host: r.host, mode: r.mode, target: r.target, play: r.play, settings: r.settings, state: r.state, seq: r.seq },
    players: [...r.players.values()].filter(p => p.status !== 'declined').map(p => ({ ...p, me: p.account === me })).sort((a, b) => (a.seat || 99) - (b.seat || 99)),
    events: r.events.filter(e => e.seq > after),
  });
  function append(r, acc, kind, data = {}) {
    r.seq++; const e = { seq: r.seq, account: acc, kind, data, at: clock }; r.events.push(e);
    for (const f of subs.get(`room:${r.id}`) || []) { if (S.dropNext > 0) { S.dropNext--; continue; } f('ev', JSON.parse(JSON.stringify(e))); }
    return r.seq;
  }
  const fns = {
    room_open(me, a) { const r = { id: `r${++id}`, host: me, mode: a.p_mode, target: a.p_target, play: a.p_play, settings: {}, state: 'open', seq: 0, events: [], players: new Map() };
      rooms.set(r.id, r); r.players.set(me, { account: me, name: me.toUpperCase(), seat: 1, tee: null, status: 'joined' }); append(r, me, 'open', { mode: r.mode, target: r.target, play: r.play }); return view(r, 0, me); },
    room_invite(me, a) { const r = rooms.get(a.p_room); if (r.host !== me || r.state !== 'open') throw new Error('not your open room');
      r.players.set(a.p_friend, { account: a.p_friend, name: a.p_friend.toUpperCase(), seat: null, tee: null, status: 'invited' }); append(r, me, 'invite', { account: a.p_friend }); return { status: 'sent' }; },
    room_answer(me, a) { const r = rooms.get(a.p_room), p = r.players.get(me); if (!p) throw new Error('no such invite');
      if (!a.p_join) { p.status = 'declined'; append(r, me, 'decline'); return { status: 'declined' }; }
      if (p.status === 'invited' && r.state !== 'open') return { status: 'started' };
      const was = p.status; p.seat = p.seat || Math.max(0, ...[...r.players.values()].map(q => q.seat || 0)) + 1; p.status = 'joined';
      append(r, me, was === 'invited' ? 'join' : 'rejoin', { seat: p.seat, name: p.name }); return view(r, 0, me); },
    room_tee(me, a) { const r = rooms.get(a.p_room); const who = a.p_account || me; r.players.get(who).tee = a.p_tee; append(r, me, 'tee', { account: who, tee: a.p_tee }); return true; },
    room_start(me, a) { const r = rooms.get(a.p_room); if (r.host !== me) throw new Error('host only');
      if ([...r.players.values()].filter(p => p.status === 'joined').length < 2) return { status: 'alone' };
      r.state = 'playing'; r.settings = a.p_settings; for (const p of r.players.values()) if (p.status === 'invited') p.status = 'declined';
      append(r, me, 'start', { settings: a.p_settings }); return view(r, 0, me); },
    room_post(me, a) { const r = rooms.get(a.p_room), p = r.players.get(me); if (r.state !== 'playing' || !p || p.status !== 'joined') throw new Error('not playing');
      if (a.p_kind === 'drop') { if (me !== r.host) throw new Error('host'); r.players.get(a.p_data.account).status = 'dropped'; }
      if (a.p_kind === 'skip' && me !== r.host) throw new Error('host');
      return append(r, me, a.p_kind, a.p_data); },
    room_leave(me, a) { const r = rooms.get(a.p_room); r.players.get(me).status = 'left'; append(r, me, 'leave'); return true; },
    room_get(me, a) { const r = rooms.get(a.p_room); if (!r || !r.players.has(me)) return null; return view(r, a.p_after, me); },
  };
  S.rpcFor = me => async (name, args) => {
    if (S.offline.has(me)) return { ok: false, why: 'offline', status: 0 };
    try { return { ok: true, data: JSON.parse(JSON.stringify(fns[name](me, args))) }; } catch (e) { return { ok: false, why: 'error', status: 400, data: { message: e.message } }; }
  };
  S.channelFor = () => (topic, o) => { const l = subs.get(topic) || []; const f = (ev, p) => o.onBroadcast(ev, p); l.push(f); subs.set(topic, l);
    return { track() {}, leave() { subs.set(topic, (subs.get(topic) || []).filter(x => x !== f)); } }; };
  return S;
}
const flush = () => new Promise(r => setTimeout(r, 0));
async function settle(n = 6) { for (let i = 0; i < n; i++) await flush(); }
function device(server, me, roomId, holes = 3) {
  const seen = [];
  const link = createRoomLink({ roomId, me, holes, rpc: server.rpcFor(me), channel: server.channelFor(), onEvent: e => seen.push(e), now: server.now, schedule: (f) => setTimeout(f, 0) });
  return { link, seen, core: link.core, rpc: server.rpcFor(me), rid: roomId };
}
async function threeInRoom(play = 'turns') {
  const s = fakeServer();
  const o = await s.rpcFor('a')('room_open', { p_mode: 'course', p_target: 'redmesa', p_play: play });
  const rid = o.data.room.id;
  await s.rpcFor('a')('room_invite', { p_room: rid, p_friend: 'b' }); await s.rpcFor('a')('room_invite', { p_room: rid, p_friend: 'c' });
  await s.rpcFor('b')('room_answer', { p_room: rid, p_join: true }); await s.rpcFor('c')('room_answer', { p_room: rid, p_join: true });
  const A = device(s, 'a', rid), B = device(s, 'b', rid), C = device(s, 'c', rid);
  await A.link.start(); await B.link.start(); await C.link.start();
  await A.link.begin({ seed: 7 }); await settle();
  return { s, rid, A, B, C };
}
// a shot and its lie, as the course page posts them
function hit(D, h, s, d, ball = [0, 0, -d]) { D.link.post('shot', { h, s, from: [0, 0, 0], pts: [[0, 0, 0], ball] }); D.link.post('lie', { h, s, ball, lie: 'fairway', d }); }

test('turns: the tee in the order players joined, then farthest from the hole first', async () => {
  const { A, B, C } = await threeInRoom();
  for (const D of [A, B, C]) assert.equal(D.core.turn(), 'a', 'first tee: seat order');
  hit(A, 0, 1, 150); await settle();
  for (const D of [A, B, C]) assert.equal(D.core.turn(), 'b');
  hit(B, 0, 1, 200); await settle(); hit(C, 0, 1, 120); await settle();
  for (const D of [A, B, C]) assert.equal(D.core.turn(), 'b', 'all off the tee: the farthest (200 m) goes');
  hit(B, 0, 2, 90); await settle();
  assert.equal(A.core.turn(), 'a', 'now A at 150 m');
});

test('turns: the honour on the next tee follows the last hole\'s scores', async () => {
  const { A, B, C } = await threeInRoom();
  A.link.post('hole', { h: 0, score: 5 }); B.link.post('hole', { h: 0, score: 3 }); C.link.post('hole', { h: 0, score: 4 }); await settle();
  for (const D of [A, B, C]) { assert.equal(D.core.groupHole(), 1); assert.equal(D.core.turn(), 'b'); }
  hit(B, 1, 1, 140); await settle(); assert.equal(A.core.turn(), 'c'); hit(C, 1, 1, 160); await settle(); assert.equal(A.core.turn(), 'a');
});

test('turns: a skipped player goes after the others until they hit; a dropped one is left out and comes back at the next tee', async () => {
  const { A, B, C } = await threeInRoom();
  hit(A, 0, 1, 150); await settle();
  A.link.post('skip', { account: 'b', h: 0, s: 0 }); await settle();
  assert.equal(C.core.turn(), 'c', 'B skipped: C tees off');
  hit(C, 0, 1, 170); await settle();
  assert.equal(C.core.turn(), 'b', 'only B left on the tee: B again');
  hit(B, 0, 1, 210); await settle();
  A.link.post('drop', { account: 'c' }); await settle();
  assert.ok(!A.core.active().some(p => p.account === 'c'), 'C dropped');
  assert.equal(A.core.turn(), 'b', 'the farthest of A and B');
  const res = await C.rpc('room_answer', { p_room: C.rid, p_join: true }); assert.ok(res.ok);
  await settle();
  assert.equal(A.core.player('c').from, 1, 'back at the next tee (shots were already hit on this hole)');
  assert.equal(A.core.groupHole(), 0, 'C does not hold the group back on hole 1');
  A.link.post('hole', { h: 0, score: 4 }); B.link.post('hole', { h: 0, score: 4 }); await settle();
  assert.equal(A.core.groupHole(), 1); assert.equal(A.core.holeOf('c'), 1);
});

test('together: everyone hits when ready; a player who holes out waits at the next tee for the others', async () => {
  const { A, B, C } = await threeInRoom('together');
  assert.equal(A.core.turn(), null, 'no turns');
  A.link.post('hole', { h: 0, score: 4 }); await settle();
  assert.deepEqual(A.core.waitingFor(1).map(p => p.account), ['b', 'c']);
  assert.equal(A.core.mayStart(1), false);
  B.link.post('hole', { h: 0, score: 5 }); C.link.post('hole', { h: 0, score: 3 }); await settle();
  assert.equal(A.core.mayStart(1), true);
  A.link.post('drop', { account: 'c' }); await settle();
  A.link.post('hole', { h: 1, score: 3 }); B.link.post('hole', { h: 1, score: 4 }); await settle();
  assert.equal(B.core.mayStart(2), true, 'a dropped player is not waited for');
});

test('a reload mid-hole rebuilds the same round from the log', async () => {
  const { s, rid, A, B } = await threeInRoom();
  hit(A, 0, 1, 150); hit(B, 0, 1, 180); await settle();
  const A2 = device(s, 'a', rid); await A2.link.start();
  assert.equal(A2.core.turn(), A.core.turn());
  assert.deepEqual(A2.core.player('b').ball[0], [0, 0, -180]);
  assert.equal(A2.core.player('a').strokes[0], 1);
  assert.equal(A2.core.room.state, 'playing');
});

test('a missed announcement is fetched: the next one shows the gap', async () => {
  const { s, A, B } = await threeInRoom();
  s.dropNext = 3;                     // the three devices miss this one
  A.link.post('shot', { h: 0, s: 1, from: [0, 0, 0], pts: [] }); await settle();
  assert.equal(B.core.player('a').strokes[0] || 0, 0, 'B missed the shot');
  A.link.post('lie', { h: 0, s: 1, ball: [0, 0, -150], lie: 'fairway', d: 150 }); await settle();
  assert.equal(B.core.player('a').strokes[0], 1, 'caught up when the next event showed the gap');
  assert.deepEqual(B.core.player('a').ball[0], [0, 0, -150]);
});

test('posts wait while offline and go in order', async () => {
  const { s, A, B } = await threeInRoom();
  s.offline.add('a');
  hit(A, 0, 1, 150); await settle();
  assert.equal(A.link.pending, 2); assert.equal(B.core.player('a').strokes[0] || 0, 0);
  s.offline.delete('a'); await new Promise(r => setTimeout(r, 20)); await settle(10);
  assert.equal(A.link.pending, 0); assert.equal(B.core.player('a').strokes[0], 1); assert.equal(B.core.turn(), 'b');
});

test('the host may skip a player up for two minutes; reactions show for a moment', async () => {
  const { s, A, B } = await threeInRoom();
  hit(A, 0, 1, 150); await settle();
  assert.equal(A.core.idle(s.now()), null);
  s.tick(IDLE_MS + 1);
  assert.equal(A.core.idle(s.now()), 'b');
  assert.equal(B.core.idle(s.now()), null, 'nobody idles at themselves');
  B.link.post('react', { r: 'nice' }); await settle();
  assert.deepEqual(A.core.recentReacts(s.now()).map(r => [r.account, r.r]), [['b', 'nice']]);
  assert.equal(A.core.recentReacts(s.now() + 5000).length, 0);
  const A2 = device(s, 'a', A.rid); await A2.link.start();
  assert.equal(A2.core.recentReacts(s.now()).length, 0, 'a reaction replayed on a load does not pop up again');
  assert.equal(REACTIONS.length, 6);
});

test('the room\'s seed gives every device the same conditions, wind and pins', () => {
  const rollWind = (c, r) => ({ mph: Math.round(r() * 20), holes: [r(), r()] }), rollPicks = (rl, r) => ({ tide: r() < 0.5 ? 'low' : 'high' });
  const holes = [{ green: { pins: [1, 2, 3] } }, { green: { pins: [1, 2] } }, {}];
  const a = courseSettings({ seed: 12345 }, { signature: { time: 'golden' }, rollWind, rollPicks, rolls: [{}], holes });
  const b = courseSettings({ seed: 12345 }, { signature: { time: 'golden' }, rollWind, rollPicks, rolls: [{}], holes });
  assert.deepEqual(a, b);
  const c = courseSettings({ seed: 54321 }, { signature: { time: 'golden' }, rollWind, rollPicks, rolls: [{}], holes });
  assert.notDeepEqual(a.windRoll, c.windRoll);
  const r = seeded(9); const xs = Array.from({ length: 1000 }, r); assert.ok(xs.every(x => x >= 0 && x < 1));
  const p = thinPath(Array.from({ length: 300 }, (_, i) => [i * 0.123, i, -i]), 48);
  assert.ok(p.length <= 48); assert.deepEqual(p[0], [0, 0, -0]); assert.deepEqual(p.at(-1), [36.8, 299, -299]);
});

test('the room is finished when everyone active has every hole', async () => {
  const { A, B, C } = await threeInRoom();
  for (let h = 0; h < 3; h++) for (const D of [A, B, C]) D.link.post('hole', { h, score: 4 });
  await settle(12);
  for (const D of [A, B, C]) assert.equal(D.core.finished(), true);
  assert.deepEqual(A.core.totals('b'), { tot: 12, n: 3 });
});
