// The Online tile, stage 3 part A: the catalog against the game, the page's words and numbers, the Realtime client
// against a fake socket, the records the boards read, problem capture, and the friends migration's guards. The
// server functions themselves are tested through the Supabase connector as each role (claude/status-online.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COURSES, GAMES, placeOf } from '../src/online/catalog.js';
import { cleanCode, showCode, codeLink, toPar, ranked, feedLine, friendWords, CODE_CHARS } from '../src/online/view.js';
import { createRealtime } from '../src/online/realtime.js';
import { createPlayLog } from '../src/course/play-log.js';
import { createRecorder } from '../src/recorder.js';

const read = p => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; };

test('catalog: every course the course page plays, with its name and par', async () => {
  const main = read('src/course/main.js');
  const map = Object.fromEntries([...main.match(/const COURSES = \{([^}]+)\}/)[1].matchAll(/(\w+): '\.\/([\w-]+\.js)'/g)].map(m => [m[1], m[2]]));
  delete map.aerie2;
  assert.deepEqual(COURSES.map(c => c.id).sort(), Object.keys(map).sort());
  for (const c of COURSES) {
    const m = await import(`../src/course/${map[c.id]}`);
    assert.equal(c.name, m.COURSE.name, c.id);
    assert.equal(c.par, m.HOLES.reduce((a, h) => a + h.par, 0), c.id);
    assert.deepEqual(c.tees, m.COURSE.teeSets.map(t => ({ id: t.id, name: t.name, color: t.color })), c.id);
  }
});

test('catalog: every mini game on the menu, with its kit id and difficulties', async () => {
  const pages = [...read('games.html').matchAll(/href="([a-z-]+\.html)"/g)].map(m => m[1]);
  assert.deepEqual(GAMES.map(g => g.page).sort(), [...new Set(pages)].sort());
  const logic = { 'golf-bowling': 'minigames/bowling-logic.js', horse: 'minigames/horse-logic.js', 'shape-it': 'minigames/shape-it-logic.js', 'island-hopper': 'minigames/island-logic.js',
    'wedge-ladder': 'minigames/wedge-logic.js', 'carnival-booth': 'minigames/carnival-logic.js', 'shooting-gallery': 'minigames/gallery-logic.js', 'trouble-shooters': 'minigames/trouble-logic.js', 'cannon-duel': 'minigames/cannon-duel-logic.js', 'carnival-derby': 'minigames/derby-logic.js', 'spot-claim': 'minigames/spot-logic.js', 'on-a-roll': 'minigames/roll-logic.js', 'tumble-tower': 'minigames/tumble-logic.js', 'zombie-siege': 'minigames/zombie-logic.js', zombies: 'zombies/zombies-logic.js' };
  const kits = { 'golf-bowling': 'minigames/golf-bowling.js', horse: 'minigames/horse.js', 'shape-it': 'minigames/shape-it.js', 'island-hopper': 'minigames/island-hopper.js',
    'wedge-ladder': 'minigames/wedge-ladder.js', 'carnival-booth': 'minigames/carnival.js', 'shooting-gallery': 'minigames/shooting-gallery.js', 'trouble-shooters': 'minigames/trouble-shooters.js', 'cannon-duel': 'minigames/cannon-duel.js', 'carnival-derby': 'minigames/derby.js', 'spot-claim': 'minigames/spot-claim.js', 'on-a-roll': 'minigames/on-a-roll.js', 'tumble-tower': 'minigames/tumble-tower.js', 'zombie-siege': 'minigames/zombie-siege.js', zombies: 'zombies/main.js' };
  for (const g of GAMES) {
    assert.match(read(`src/${kits[g.id]}`), new RegExp(`id: '${g.id}', title: '${g.title}'`), g.id);
    const { DIFFICULTIES } = await import(`../src/${logic[g.id]}`);
    assert.deepEqual(g.difficulties, DIFFICULTIES.map(d => ({ id: d.id, label: d.label })), g.id);
  }
});

test('where a friend is, in a few words', () => {
  assert.equal(placeOf('/VibeGolf/course.html', '?c=redmesa'), 'Playing Red Mesa');
  assert.equal(placeOf('/VibeGolf/course.html', ''), 'Playing The Aerie');
  assert.equal(placeOf('/shape-it.html', ''), 'Shape It');
  assert.equal(placeOf('/range.html', '?mode=coach'), 'Practising');
  assert.equal(placeOf('/', ''), 'On the menu');
});

test('friend codes: typed, scanned or linked; nothing that can be mixed up', () => {
  assert.equal(CODE_CHARS.length, 31); assert.ok(!/[01OIL]/.test(CODE_CHARS));
  assert.equal(cleanCode('k7m·2qx'), 'K7M2QX');
  assert.equal(cleanCode(' K7M-2QX '), 'K7M2QX');
  assert.equal(cleanCode('https://rhysfreitas.github.io/VibeGolf/online.html#add=K7M2QX'), 'K7M2QX');
  assert.equal(cleanCode('K7M2Q'), null);
  assert.equal(cleanCode('K7M2Q0'), null, 'no zero in a code');
  assert.equal(showCode('K7M2QX'), 'K7M·2QX');
  assert.equal(codeLink('https://rhysfreitas.github.io/VibeGolf/online.html?x=1#y', 'K7M2QX'), 'https://rhysfreitas.github.io/VibeGolf/online.html#add=K7M2QX');
  assert.equal(codeLink('vibegolf://game/index.html', 'K7M2QX'), 'vibegolf://game/online.html#add=K7M2QX');
  assert.match(friendWords({ status: 'sent' }, 'Dave'), /Request sent to Dave/);
  assert.match(friendWords({ status: 'none' }), /No one has that code/);
});

test('scores and boards: to par, ties share a rank, feed lines', () => {
  assert.equal(toPar(3), '+3'); assert.equal(toPar(0), 'E'); assert.equal(toPar(-2), '−2');
  assert.deepEqual(ranked([{ total: 37 }, { total: 39 }, { total: 39 }, { total: 42 }], 'total').map(r => r.rank), [1, 2, 2, 4]);
  const c = feedLine({ mode: 'course', course: 'redmesa', total: 37, to_par: 1, tee_name: 'Canyon', tee_color: '#b5532f' });
  assert.equal(c.what, 'Red Mesa'); assert.equal(c.score, '+1'); assert.equal(c.sub, '37'); assert.deepEqual(c.tee, { name: 'Canyon', color: '#b5532f' });
  const g = feedLine({ mode: 'game', game: 'shape-it', difficulty: 'amateur', score: 212 });
  assert.equal(g.what, 'Shape It'); assert.equal(g.diff, 'Amateur'); assert.equal(g.score, '212'); assert.deepEqual(g.board, { kind: 'game', id: 'shape-it', difficulty: 'amateur' });
});

// a fake WebSocket the client talks to, run by the test
function fakeWS() {
  const socks = [];
  class WS {
    constructor(url) { this.url = url; this.sent = []; socks.push(this); }
    send(s) { this.sent.push(JSON.parse(s)); }
    close() { this.onclose && this.onclose(); }
    open() { this.onopen && this.onopen(); }
    msg(m) { this.onmessage && this.onmessage({ data: JSON.stringify(m) }); }
  }
  return { WS, socks };
}
const tick = () => new Promise(r => setTimeout(r, 0));

test('realtime: joins private channels with the token, tracks after the join, follows presence, rejoins after a drop', async () => {
  const { WS, socks } = fakeWS(), timers = [];
  let tok = 'jwt-1';
  const rt = createRealtime({ url: 'https://x.supabase.co', key: 'sb_publishable_k', token: async () => tok, WS,
    schedule: (f, ms) => { timers.push(f); return timers.length; }, cancel: () => {}, every: () => 0, stop: () => {} });
  const seen = [];
  const mine = rt.channel('p:me', { presenceKey: 'd-1' });
  mine.track({ where: 'On the menu' });
  const fr = rt.channel('p:friend', { onPresence: m => seen.push(m) });
  await tick();
  const ws = socks[0];
  assert.match(ws.url, /^wss:\/\/x\.supabase\.co\/realtime\/v1\/websocket\?apikey=sb_publishable_k&vsn=1\.0\.0$/);
  ws.open();
  const joins = ws.sent.filter(m => m.event === 'phx_join');
  assert.deepEqual(joins.map(m => m.topic), ['realtime:p:me', 'realtime:p:friend']);
  assert.equal(joins[0].payload.config.private, true); assert.equal(joins[0].payload.access_token, 'jwt-1');
  assert.equal(joins[0].payload.config.presence.key, 'd-1');
  assert.equal(ws.sent.filter(m => m.event === 'presence').length, 0, 'no track before the join is answered');
  ws.msg({ topic: 'realtime:p:me', event: 'phx_reply', ref: joins[0].ref, payload: { status: 'ok', response: {} } });
  const tr = ws.sent.find(m => m.event === 'presence');
  assert.deepEqual(tr.payload, { type: 'presence', event: 'track', payload: { where: 'On the menu' } });
  ws.msg({ topic: 'realtime:p:friend', event: 'phx_reply', ref: joins[1].ref, payload: { status: 'ok' } });
  ws.msg({ topic: 'realtime:p:friend', event: 'presence_state', payload: { 'd-9': { metas: [{ phx_ref: 'a', where: 'Shape It' }] } } });
  assert.equal(seen.at(-1)['d-9'][0].where, 'Shape It');
  ws.msg({ topic: 'realtime:p:friend', event: 'presence_diff', payload: { joins: {}, leaves: { 'd-9': { metas: [{ phx_ref: 'a' }] } } } });
  assert.deepEqual(seen.at(-1), {});
  // a refused join (not a friend) says so and never tracks
  const no = rt.channel('p:stranger');
  const j3 = ws.sent.filter(m => m.event === 'phx_join').at(-1);
  ws.msg({ topic: 'realtime:p:stranger', event: 'phx_reply', ref: j3.ref, payload: { status: 'error', response: { reason: 'Unauthorized' } } });
  assert.equal(no.state, 'refused');
  // the socket drops: presence clears, it reconnects and every channel joins again
  ws.close();
  assert.deepEqual(seen.at(-1), {});
  tok = 'jwt-2';
  timers.shift()(); await tick();
  const ws2 = socks[1]; ws2.open();
  assert.deepEqual(ws2.sent.filter(m => m.event === 'phx_join').map(m => m.topic).sort(), ['realtime:p:friend', 'realtime:p:me', 'realtime:p:stranger']);
  assert.equal(ws2.sent[0].payload.access_token, 'jwt-2');
  rt.close();
});

test('realtime: signed out, it never opens a socket', async () => {
  const { WS, socks } = fakeWS();
  const rt = createRealtime({ url: 'https://x.supabase.co', key: 'k', token: async () => null, WS, schedule: () => 0 });
  rt.channel('p:me'); await tick();
  assert.equal(socks.length, 0);
});

test('course round records carry what the boards need: tee name and colour, par, simulated swings marked', () => {
  let t = 1e12; const now = () => (t += 1000);
  const log = createPlayLog({ storage: mem(), key: 'k', courseId: 'redmesa', now });
  log.start(); log.holeStart(0); log.shot(true); log.shot(true);
  const r = log.round({ scores: [4, 5, 3, 4, 4, 5, 3, 4, 4], pars: [4, 5, 3, 4, 4, 5, 3, 4, 4], tee: 'canyon', teeName: 'Canyon', teeColor: '#b5532f', courseName: 'Red Mesa', cond: {} }, true);
  assert.equal(r.holes, 9); assert.equal(r.total, 36); assert.equal(r.par, 36); assert.equal(r.toPar, 0);
  assert.equal(r.teeName, 'Canyon'); assert.equal(r.teeColor, '#b5532f'); assert.equal(r.courseName, 'Red Mesa');
  assert.equal(r.sim, false); assert.equal(r.live, true); assert.equal(r.finished, true);
  const log2 = createPlayLog({ storage: mem(), key: 'k', courseId: 'redmesa', now });
  log2.start(); log2.holeStart(0); log2.shot(true); log2.shot(false);
  assert.equal(log2.round({ scores: [4], pars: [4], tee: 'canyon', cond: {} }, true).sim, true, 'a simulated swing in it: never counts');
});

test('the kit marks its rounds and seats for the boards', () => {
  const kit = read('src/minigames/kit.js');
  assert.match(kit, /else R0\.sim = true/);
  assert.match(kit, /sim: !!R0\.sim/);
  assert.match(kit, /player: q\.remote \? null : seatPlayer\(q\)/);   // online: a friend's seat carries no player of ours
});

test('problems: what, a short message, no player; the same one once, 20 a page, 100 a day', () => {
  let t = Date.UTC(2026, 11, 12, 10);
  const rec = createRecorder({ storage: mem(), now: () => (t += 1000), stamp: () => ({ player: 'p-1', account: 'u-1', build: 'abc', device: { kind: 'phone' } }) });
  const id = rec.problem({ what: 'error', message: 'x is not defined', page: 'range.html', line: 12 });
  const p = rec.get(id);
  assert.equal(p.kind, 'problem'); assert.equal(p.what, 'error'); assert.equal(p.account, 'u-1'); assert.equal(p.build, 'abc');
  assert.equal(p.player, undefined, 'no player on a problem');
  assert.equal(rec.problem({ what: 'error', message: 'x is not defined' }), null, 'the same one once a page');
  for (let i = 0; i < 30; i++) rec.problem({ what: 'error', message: `e${i}` });
  assert.equal(rec.problems.length, 20, '20 a page load');
  assert.ok(rec.problem({ what: 'error', message: 'z'.repeat(500) }) === null);
});

test('problems: the R10 link: time to connect, a connect that gave up, a fault', () => {
  let t = 1e12;
  const rec = createRecorder({ storage: mem(), now: () => (t += 500), stamp: () => ({}) });
  const lm = new EventTarget(); lm.source = 'ble';
  rec.attach(lm, { page: 'range', mode: 'range' });
  const st = s => lm.dispatchEvent(new CustomEvent('status', { detail: { status: s, detail: s } }));
  st('connecting'); st('connecting'); st('ready');
  st('off'); st('connecting'); st('off');
  lm.dispatchEvent(new CustomEvent('fault', { detail: { cause: 'lowBattery' } }));
  const ps = rec.problems.map(p => p.what);
  assert.deepEqual(ps, ['r10-connect', 'r10-failed', 'r10-fault']);
  assert.ok(rec.problems[0].ms > 0); assert.equal(rec.problems[0].source, 'ble');
});

test('the friends migration: friends read only through functions; the internals and owner data stay shut', () => {
  const sql = read('supabase/migrations/20261212010000_friends.sql');
  for (const t of ['friend_codes', 'friend_links']) { assert.match(sql, new RegExp(`alter table public\\.${t} enable row level security`)); assert.match(sql, new RegExp(`revoke all on table public\\.${t} from anon, authenticated`)); }
  for (const f of ['holder_of\\(uuid\\)', 'are_friends\\(uuid, uuid\\)', 'friend_circle\\(\\)', 'holder_name\\(uuid\\)', 'circle_rounds\\(\\)', 'owner_ok\\(\\)']) {
    assert.match(sql, new RegExp(`revoke all on function public\\.${f} from public, anon, authenticated`), f);
    assert.doesNotMatch(sql, new RegExp(`grant execute on function public\\.${f} to`), f);
  }
  assert.doesNotMatch(sql, /grant select on table public\.(play_records|players)/, 'no new reads of records or players');
  assert.match(sql, /r\.record->>'finished' = 'true' and r\.record->>'live' = 'true' and coalesce\(r\.record->>'sim', 'false'\) <> 'true'/);
  for (const f of ['owner_plays_by_day', 'owner_active', 'owner_abandoned', 'owner_feel', 'owner_problems']) assert.match(sql, new RegExp(`function public\\.${f}[\\s\\S]*?if not public\\.owner_ok\\(\\) then raise`), f);
  assert.match(sql, /continue when probs >= 60/);
});
