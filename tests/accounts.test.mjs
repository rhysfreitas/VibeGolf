// Accounts and sync (stage 2 of the profiles plan): the gate and its bypass, the account's session, and sync against
// a fake server that keeps the same rules as supabase/migrations/20261212000000_accounts.sql (the real functions are
// tested through the Supabase connector as each role; see claude/status-profiles.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { bypassed, toolRun, hasAccount, mustSignIn, ACCOUNT_KEY } from '../src/gate-rules.js';
import { createAccount } from '../src/account.js';
import { createProfiles } from '../src/profiles.js';
import { createRecorder } from '../src/recorder.js';
import { createSink } from '../src/telemetry/sink.js';
import { supabaseTransport } from '../src/telemetry/supabase.js';
import { createSync } from '../src/sync.js';

const mem = (init = {}) => { const m = { ...init }; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, m }; };
const SESSION = JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: 9e15, user: { id: 'u1', email: 'x@y.z' } });

test('gate: signed out, a play page needs the sign-in; tools and test mode never do', () => {
  const w = (o = {}) => ({ location: { search: '' }, navigator: {}, ...o });
  assert.equal(mustSignIn(w(), mem()), true);
  assert.equal(mustSignIn(w(), mem({ [ACCOUNT_KEY]: SESSION })), false);
  assert.equal(hasAccount(mem({ [ACCOUNT_KEY]: '{"user":{}}' })), false);
  assert.equal(bypassed(w({ navigator: { webdriver: true } }), mem()), true);
  assert.equal(bypassed(w({ __lowq: true }), mem()), true);
  assert.equal(bypassed(w({ __testMode: true }), mem()), true);
  assert.equal(bypassed(w({ location: { search: '?mode=range&test=1' } }), mem()), true);
  assert.equal(bypassed(w(), mem({ 'vibegolf.testMode': '1' })), true);
  assert.equal(bypassed(w({ navigator: { webdriver: true }, __gate: true }), mem()), false, '__gate forces it for the sign-in checks');
  assert.equal(toolRun(w({ navigator: { webdriver: true } })), true);
  assert.equal(toolRun(w({ __testMode: true })), false, 'test mode still syncs');
});

test('gate.js (the classic script) keeps the same rules and remembers the page to come back to', () => {
  const src = fs.readFileSync(new URL('../src/gate.js', import.meta.url), 'utf8');
  const run = ({ ls = {}, search = '', home = false, extra = {} } = {}) => {
    const out = { replaced: null, cls: '' };
    const ss = mem();
    const window = {
      localStorage: mem(ls), sessionStorage: ss, navigator: {}, ...extra,
      location: { search, pathname: '/VibeGolf/range.html', hash: '', replace: u => { out.replaced = u; } },
      document: { currentScript: { hasAttribute: a => home && a === 'data-home' }, documentElement: { style: {}, get className() { return out.cls; }, set className(v) { out.cls = v; } } },
    };
    vm.runInNewContext(src, { window });
    out.next = ss.getItem('vibegolf.signin.next');
    return out;
  };
  assert.equal(run().replaced, 'index.html');
  assert.equal(run({ search: '?mode=coach' }).next, 'range.html?mode=coach');
  assert.equal(run({ ls: { [ACCOUNT_KEY]: SESSION } }).replaced, null);
  assert.equal(run({ extra: { navigator: { webdriver: true } } }).replaced, null);
  assert.equal(run({ extra: { __lowq: true } }).replaced, null);
  assert.equal(run({ search: '?test=1' }).replaced, null);
  assert.equal(run({ ls: { 'vibegolf.testMode': '1' } }).replaced, null);
  const h = run({ home: true });
  assert.equal(h.replaced, null); assert.match(h.cls, /signin/);
});

test('every play page has the gate first; the home page shows the sign-in itself; the camera pages and the hub have none', () => {
  const dir = new URL('../', import.meta.url);
  const pages = fs.readdirSync(dir).filter(f => f.endsWith('.html'));
  const none = ['app.html', 'camera.html', 'cam-check.html', 'zombie-look.html'];
  for (const f of pages) {
    const s = fs.readFileSync(new URL(f, dir), 'utf8');
    const i = s.indexOf('src/gate.js'), firstModule = s.search(/<script[^>]*type="module"/);
    if (none.includes(f)) { assert.equal(i, -1, f); continue; }
    assert.ok(i > 0 && (firstModule < 0 || i < firstModule), `${f} loads src/gate.js before its modules`);
    if (f === 'index.html') assert.match(s, /src\/gate\.js" data-home/);
  }
});

// ---- a fake Supabase: Auth (codes, refresh) and the database functions, with the migration's rules ----
function fakeServer() {
  const S = { users: new Map(), codes: new Map(), tokens: new Map(), players: new Map(), records: new Map(), offers: new Map(), former: [], online: true, seq: 0, clock: 1e12, sent: [] };
  const userOf = email => { if (!S.users.has(email)) S.users.set(email, { id: `user-${S.users.size + 1}`, email }); return S.users.get(email); };
  const issue = u => { const t = `tok-${++S.seq}`, r = `ref-${S.seq}`; S.tokens.set(t, u); S.tokens.set(r, u); return { access_token: t, refresh_token: r, expires_in: 3600, user: u }; };
  const res = (status, data) => ({ ok: status < 300, status, text: async () => (data === undefined ? '' : JSON.stringify(data)) });
  const iso = ms => new Date(ms).toISOString();
  async function fetch(url, init = {}) {
    if (!S.online) throw new Error('offline');
    const u = new URL(url), body = init.body ? JSON.parse(init.body) : null, auth = (init.headers.Authorization || '').replace('Bearer ', '');
    const me = S.tokens.get(auth) || null;
    if (u.pathname === '/auth/v1/otp') { S.codes.set(body.email, '123456'); S.sent.push(body.email); return res(200, {}); }
    if (u.pathname === '/auth/v1/verify') { if (S.codes.get(body.email) !== body.token) return res(403, { error_code: 'otp_expired' }); S.codes.delete(body.email); return res(200, issue(userOf(body.email))); }
    if (u.pathname === '/auth/v1/token') { const x = S.tokens.get(body.refresh_token); return x ? res(200, issue(x)) : res(400, { error_code: 'refresh_token_not_found' }); }
    if (u.pathname === '/auth/v1/logout') { S.tokens.delete(auth); return res(204); }
    if (u.pathname.startsWith('/rest/v1/rpc/')) {
      const fn = u.pathname.slice(13);
      if (!me) return res(401, { message: 'sign in first' });
      const mine = id => { const p = S.players.get(id); return p && p.account === me.id && !p.deleted ? p : null; };
      if (fn === 'sync_players') {
        for (const r of body.p_rows || []) {
          const p = S.players.get(r.id);
          if (p && p.account !== me.id) continue;
          const up = r.updated;
          if (!p) S.players.set(r.id, { ...r, account: me.id, updated: up });
          else if (p.updated < up) S.players.set(r.id, { ...p, ...r, account: me.id, deleted: p.deleted || !!r.deleted, updated: up });
        }
        return res(200, [...S.players.values()].filter(p => p.account === me.id).map(p => ({ ...p, updated: iso(p.updated) })));
      }
      if (fn === 'add_play_records') {
        let n = 0;
        for (const r of body.records) {
          if (r.live === false) continue;
          if (!r.guest && !mine(r.player)) continue;
          const k = `${body.device}|${r.id}`, old = S.records.get(k);
          if (old && old.account && old.account !== me.id) continue;
          S.records.set(k, { device: body.device, id: r.id, account: me.id, player: r.player, kind: r.kind || 'shot', t: r.t, record: r, updated_at: ++S.clock }); n++;
        }
        return res(200, n);
      }
      if (fn === 'claim_device') { let n = 0; for (const x of S.records.values()) if (x.device === body.device && !x.account) { x.account = me.id; n++; } return res(200, n); }
      if (fn === 'merge_players') {
        if (!mine(body.p_from) || !mine(body.p_into)) return res(400, { message: 'not your players' });
        let n = 0; for (const x of S.records.values()) if (x.account === me.id && x.player === body.p_from) { x.player = body.p_into; x.record = { ...x.record, player: body.p_into }; x.updated_at = ++S.clock; n++; }
        S.players.get(body.p_from).deleted = true; S.players.get(body.p_from).updated = Date.now() + 1;
        return res(200, n);
      }
      if (fn === 'offer_player') { if (!mine(body.p_player)) return res(400, { message: 'not your player' }); const s = `secret-${++S.seq}`; S.offers.set(s, { player: body.p_player, account: me.id, used: false }); return res(200, s); }
      if (fn === 'accept_player') {
        const o = S.offers.get(body.p_secret);
        if (!o || o.used) return res(400, { message: 'offer not valid' });
        if (o.account === me.id) return res(400, { message: 'already yours' });
        o.used = true; const p = S.players.get(o.player);
        S.former.push({ account: o.account, id: p.id, name: p.name }); p.account = me.id;
        for (const x of [...S.records.values()]) if (x.account === o.account && x.player === p.id) {
          if (x.kind === 'round' || x.kind === 'hole') S.records.set(`${x.device}|${x.id}.m`, { ...x, id: `${x.id}.m`, account: me.id, record: { ...x.record, id: `${x.id}.m` }, updated_at: ++S.clock });
          else { x.account = me.id; x.updated_at = ++S.clock; }
        }
        return res(200, p);
      }
      if (fn === 'delete_my_data') { for (const [k, x] of S.records) if (x.account === me.id) S.records.delete(k); for (const [k, p] of S.players) if (p.account === me.id) S.players.delete(k); return res(204); }
      return res(404, {});
    }
    if (u.pathname === '/rest/v1/play_records') {
      if (!me) return res(401, {});
      const q = u.searchParams, eq = k => { const v = q.get(k); return v && v.startsWith('eq.') ? v.slice(3) : null; };
      let rows = [...S.records.values()].filter(x => x.account === eq('account'));
      const dn = q.get('device'); if (dn) rows = rows.filter(x => x.device !== dn.slice(4));
      const pl = eq('player'); if (pl) rows = rows.filter(x => x.player === pl);
      const ug = q.get('updated_at'); if (ug) rows = rows.filter(x => x.updated_at > Date.parse(ug.slice(3)));
      const tl = q.get('t'); if (tl) rows = rows.filter(x => x.t < Date.parse(tl.slice(3)));
      const ord = q.get('order') || '';
      rows.sort(ord.startsWith('t.desc') ? (a, b) => b.t - a.t : ord === 'updated_at.desc' ? (a, b) => b.updated_at - a.updated_at : (a, b) => a.updated_at - b.updated_at);
      rows = rows.slice(0, +(q.get('limit') || 1000));
      return res(200, rows.map(x => ({ device: x.device, record: x.record, updated_at: iso(x.updated_at) })));
    }
    return res(404, {});
  }
  return { S, fetch, code: () => '123456' };
}

// one device: its storage, account, household, recorder, sink (as the page builds them) and sync
// one clock for every device in a test (each tick a second), as real devices roughly share one
let T = 1.7e12;
const clockNow = () => (T += 1000);
function device(server, name) {
  const ls = mem();
  const now = clockNow;
  const account = createAccount({ url: 'https://x.supabase.co', key: 'sb_publishable_x', storage: ls, fetchFn: server.fetch, now: () => Date.now() });
  const profiles = createProfiles({ storage: ls, now });
  const recorder = createRecorder({ storage: ls, now, stamp: () => { const p = profiles.current(); return { player: p ? p.id : `d-${name}`, account: account.id, device: { kind: 'pc' } }; }, carryOf: () => 150 });
  let sync = null;
  const tr = supabaseTransport({ cfg: { url: 'https://x.supabase.co', key: 'sb_publishable_x' }, device: `d-${name}`, fetchFn: server.fetch,
    auth: async () => { const tk = await account.token(); return tk ? { id: account.id, token: tk } : null; }, prepare: () => sync.beforeUpload() });
  const sink = createSink({ storage: ls, transport: { kind: 'supabase', queues: true, ...tr }, getRecord: id => recorder.get(id), schedule: () => 0, cancel: () => {} });
  recorder.setSink(sink);
  sync = createSync({ account, profiles, recorder, storage: ls, device: () => `d-${name}`, now, schedule: () => 0 });
  const shot = (club = '7i', extra = {}) => recorder.capture({ Speed: 120, VLA: 18, HLA: 0, TotalSpin: 6500, SpinAxis: 0, ...extra }, { club });
  return { ls, account, profiles, recorder, sink, sync, shot, now };
}
// the sink sends a batch, then the rest; wait until nothing is left (or it can't send)
const drain = async d => { for (let i = 0; i < 30; i++) { await d.sink.flush(); await new Promise(r => setTimeout(r, 1)); if (!d.sink.pending) break; } };
const signIn = async (d, email) => { assert.ok((await d.account.sendCode(email)).ok); const r = await d.account.verify(email, '123456'); assert.ok(r.ok); return d.sync.signedIn(); };

test('account: a code signs in and keeps the session; a wrong code, a bad email, offline and a refused refresh', async () => {
  const sv = fakeServer(), ls = mem();
  let clock = 1e12;
  const a = createAccount({ url: 'https://x.supabase.co', key: 'sb_publishable_x', storage: ls, fetchFn: sv.fetch, now: () => clock });
  assert.equal((await a.sendCode('nope')).why, 'email');
  await a.sendCode('Rhys@Example.com');
  assert.deepEqual(sv.S.sent, ['rhys@example.com']);
  assert.equal((await a.verify('rhys@example.com', '000000')).why, 'wrong');
  await a.sendCode('rhys@example.com');
  assert.ok((await a.verify('rhys@example.com', '123456')).ok);
  assert.equal(a.email, 'rhys@example.com'); assert.ok(a.signedIn);
  // survives a reload
  const b = createAccount({ url: 'https://x.supabase.co', key: 'sb_publishable_x', storage: ls, fetchFn: sv.fetch, now: () => clock });
  assert.equal(b.id, a.id);
  // refreshes itself near the end
  const t1 = await b.token(); clock += 3600e3; const t2 = await b.token();
  assert.ok(t1 && t2 && t1 !== t2);
  // offline: still signed in, no token, nothing lost
  sv.S.online = false; clock += 3600e3;
  assert.equal(await b.token(), null); assert.ok(b.signedIn); assert.equal(b.needsCode, false);
  sv.S.online = true;
  // the server refuses the refresh (expired while away): play carries on, a new code is asked for
  sv.S.tokens.clear();
  assert.equal(await b.token(), null); assert.ok(b.signedIn); assert.ok(b.needsCode);
  await b.signOut(); assert.equal(b.signedIn, false); assert.equal(ls.getItem(ACCOUNT_KEY), null);
});

test('first sign-in: stage 1 players join the account as they are, earlier records are claimed and go up', async () => {
  const sv = fakeServer(), A = device(sv, 'phone');
  A.profiles.add({ name: 'Rhys', level: 'long' }); A.profiles.add({ name: 'Sam', level: 'short' });
  const rhys = A.profiles.players[0].id;
  A.shot('7i'); A.shot('DR');
  // a record the device sent before accounts (no account on the server yet)
  sv.S.records.set('d-phone|old.1', { device: 'd-phone', id: 'old.1', account: null, player: rhys, kind: 'shot', t: 1, record: { id: 'old.1', t: 1 }, updated_at: 1 });
  const r = await signIn(A, 'rhys@example.com');
  assert.equal(r.how, 'first');
  const acct = A.account.id;
  assert.deepEqual([...sv.S.players.values()].map(p => [p.name, p.account]), [['Rhys', acct], ['Sam', acct]]);
  assert.equal(sv.S.records.get('d-phone|old.1').account, acct, 'claimed');
  await drain(A);
  assert.equal([...sv.S.records.values()].filter(x => x.account === acct && x.device === 'd-phone').length, 3);
  assert.equal(A.sink.pending, 0);
  assert.equal(A.profiles.dirtyRows().length, 0);
});

test('a second device gets the players and their records, newest first; changes go both ways and the latest wins', async () => {
  const sv = fakeServer(), A = device(sv, 'phone'), B = device(sv, 'pc');
  A.profiles.add({ name: 'Rhys', level: 'long' });
  await signIn(A, 'rhys@example.com');
  for (let i = 0; i < 5; i++) A.shot('7i');
  await drain(A);
  const r = await signIn(B, 'rhys@example.com');
  assert.equal(r.how, 'first');
  assert.deepEqual(B.profiles.players.map(p => p.name), ['Rhys']);
  await B.sync.pullRecords();
  const rhys = B.profiles.players[0].id;
  assert.equal(B.recorder.shots.filter(s => s.player === rhys).length, 5, 'the phone\'s shots arrived');
  assert.ok(B.recorder.shots.every(s => s.from === 'd-phone'), 'kept as copies');
  // a copy never goes up again
  B.recorder.tag(B.recorder.shots[0].id, 'pure');
  assert.equal(B.sink.pending, 0);
  // B renames later than A changes the level: B's change is the latest, and wins everywhere
  A.profiles.update(rhys, { level: 'tour' });
  B.profiles.update(rhys, { name: 'Rhys F' });
  await B.sync.syncPlayers(); await A.sync.syncPlayers(); await B.sync.syncPlayers();
  assert.equal(A.profiles.get(rhys).name, 'Rhys F'); assert.equal(B.profiles.get(rhys).name, 'Rhys F');
  // a new shot on the PC reaches the phone
  B.shot('PW'); await drain(B); await A.sync.pullRecords();
  assert.equal(A.recorder.shots.filter(s => s.from === 'd-pc').length, 1);
  // a player removed on one device goes from the other
  B.profiles.add({ name: 'Mia', level: 'junior' }); await B.sync.syncPlayers(); await A.sync.syncPlayers();
  const mia = A.profiles.players.find(p => p.name === 'Mia');
  assert.ok(mia);
  A.profiles.remove(mia.id); await A.sync.syncPlayers(); await B.sync.syncPlayers();
  assert.equal(B.profiles.get(mia.id), null);
  assert.equal(sv.S.players.get(mia.id).deleted, true);
});

test('another account signing in on a device starts with its own players only; the first account\'s queued shots wait for it', async () => {
  const sv = fakeServer(), A = device(sv, 'phone');
  A.profiles.add({ name: 'Rhys' });
  await signIn(A, 'rhys@example.com');
  sv.S.online = false; A.shot('7i'); await drain(A); sv.S.online = true;
  assert.equal(A.sink.pending, 1, 'offline: queued');
  await A.account.signOut();
  const r = await signIn(A, 'jo@example.com');
  assert.equal(r.how, 'switch');
  assert.equal(A.profiles.players.length, 0, 'no automatic merging, ever');
  await drain(A);
  assert.equal(A.sink.pending, 1, 'Rhys\'s shot stays queued');
  assert.equal([...sv.S.records.values()].length, 0);
  await A.account.signOut(); await signIn(A, 'rhys@example.com');
  assert.equal(A.profiles.players.map(p => p.name).join(), 'Rhys');
  await drain(A);
  assert.equal(A.sink.pending, 0); assert.equal(sv.S.records.size, 1);
});

test('merge: one player\'s records become the other\'s, here and on the server, and the merged one goes', async () => {
  const sv = fakeServer(), A = device(sv, 'phone');
  A.profiles.add({ name: 'Sam', level: 'average' });
  const sam = A.profiles.players[0].id;
  A.shot('7i');
  await signIn(A, 'rhys@example.com');
  // a second Sam joins from another device's stage 1 household
  const B = device(sv, 'pc'); B.profiles.add({ name: 'Sam', level: 'short' }); B.shot('8i'); B.shot('9i');
  await signIn(B, 'rhys@example.com'); await drain(B);
  assert.equal(B.profiles.sameNames().length, 1, 'the Merge note');
  const sam2 = B.profiles.players.find(p => p.id !== sam).id;
  const m = await B.sync.merge(sam2, sam);
  assert.ok(m.ok);
  assert.deepEqual(B.profiles.players.map(p => p.id), [sam]);
  assert.equal(B.recorder.shots.filter(s => s.player === sam).length, 3, 'its own two and the phone\'s one');
  assert.ok([...sv.S.records.values()].every(x => x.player === sam));
  await A.sync.syncPlayers();
  assert.deepEqual(A.profiles.players.map(p => p.id), [sam]);
});

test('moving a player out: their shots go to their own account, the rounds stay on the old one\'s scorecards as a copy', async () => {
  const sv = fakeServer(), A = device(sv, 'phone');
  A.profiles.add({ name: 'Rhys' }); A.profiles.add({ name: 'Sam' });
  const sam = A.profiles.players[1].id;
  A.profiles.setActive(sam); A.shot('7i'); A.recorder.putt({ distFt: 6, holed: true, source: 'r10' });
  A.recorder.round({ kind: 'hole', rid: 'h1', score: 4 });
  await signIn(A, 'rhys@example.com'); await drain(A);
  const me = A.account.id;
  const o = await A.sync.offer(sam); assert.ok(o.ok);
  await A.account.sendCode('sam@example.com');
  assert.equal((await A.sync.moveOut(sam, o.secret, 'sam@example.com', '000000')).why, 'wrong');
  await A.account.sendCode('sam@example.com');
  const r = await A.sync.moveOut(sam, o.secret, 'sam@example.com', '123456');
  assert.ok(r.ok);
  assert.equal(A.account.id, me, 'this device stays signed in as before');
  assert.deepEqual(A.profiles.players.map(p => p.name), ['Rhys']);
  const samAcct = sv.S.users.get('sam@example.com').id;
  const recs = [...sv.S.records.values()];
  assert.equal(recs.filter(x => x.account === samAcct && x.kind !== 'hole').length, 2, 'the shot and the putt moved');
  assert.equal(recs.filter(x => x.account === samAcct && x.kind === 'hole').length, 1, 'a copy of the hole');
  assert.equal(recs.filter(x => x.account === me && x.kind === 'hole').length, 1, 'the scorecard keeps it');
  assert.equal(sv.S.former[0].name, 'Sam');
  // the offer can't be used twice
  await A.account.sendCode('sam@example.com');
  assert.equal((await A.sync.moveOut(sam, o.secret, 'sam@example.com', '123456')).ok, false);
});

test('offline play: shots queue and go up once the device is back; a signed-out device sends nothing', async () => {
  const sv = fakeServer(), A = device(sv, 'phone');
  A.profiles.add({ name: 'Rhys' });
  await signIn(A, 'rhys@example.com');
  sv.S.online = false;
  A.shot(); A.shot(); A.shot();
  await drain(A);
  assert.equal(A.sink.pending, 3);
  sv.S.online = true;
  await drain(A);
  assert.equal(A.sink.pending, 0); assert.equal(sv.S.records.size, 3);
  await A.account.signOut(); A.shot();
  await drain(A); assert.equal(A.sink.pending, 1);
});
