// Headless checks for the players screens (claude/brief-profiles-stage1.md), served straight from the repo:
// the home grid with the chip, My game's Profile and Bag tabs, New player, Who's playing (a course and a mini game),
// and Who's hitting on the range, at 844×390, 667×375 and desktop. Screenshots to tools/profiles/out/, and a line per
// screen saying whether anything overflows the window.
// Stage 2 (accounts): `gate` (a play page signed out goes to the home page's sign-in), `signin` (email, code, wrong
// code, signed in), `account` (My game › Profile with the account, the Merge note, Merge, Give their own account),
// against a stand-in for the Supabase server (FAKE below; chats can't reach supabase.co).
//   node tools/profiles/check.mjs [--only=home,mygame,new,whos,range,course,game,gate,signin,account] [--sizes=844x390,667x375,1280x800]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(REPO, 'tools/profiles/out'); fs.mkdirSync(OUT, { recursive: true });
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const ONLY = arg('only', 'home,mygame,new,whos,range').split(',');
const SIZES = arg('sizes', '844x390,667x375,1280x800').split(',').map(s => s.split('x').map(Number));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

// a household of three, with some range shots for Rhys (the old device shots) so the Bag has numbers
const SEED = () => {
  const now = Date.now(), H = { v: 1, active: 'p-rhys', updated: now, profiles: [
    { id: 'p-rhys', name: 'Rhys', level: 'long', lefty: false, picsDetail: true, tees: 'suggested', bag: ['DR', '3W', '3H', '4i', '5i', '6i', '7i', '8i', '9i', 'PW', '52°', '56°', '60°'], created: now, updated: now },
    { id: 'p-sam', name: 'Sam', level: 'average', lefty: true, picsDetail: false, tees: 'suggested', bag: ['DR', '3W', '5W', '4H', '5H', '6i', '7i', '8i', '9i', 'PW', '52°', '56°', '60°'], created: now, updated: now },
    { id: 'p-mia', name: 'Mia', level: 'junior', lefty: false, picsDetail: false, tees: 2, bag: ['DR', '5W', '5H', '6i', '7i', '8i', '9i', 'PW', '56°'], created: now, updated: now }] };
  localStorage.setItem('vibegolf.players.v1', JSON.stringify(H));
  const C = { DR: 248, '3W': 226, '3H': 208, '4i': 196, '5i': 186, '6i': 175, '7i': 163, '8i': 151, '9i': 139, PW: 126 };
  const shots = []; let k = 0;
  for (const [club, c] of Object.entries(C)) for (let i = 0; i < (club === '9i' ? 3 : 10); i++) shots.push({ id: `s1.${++k}`, t: now - 1e6 + k, club: club === '3H' ? 'HY' : club, mode: 'range', practice: true, live: true, player: 'p-rhys', ball: { Speed: 120, VLA: 16, TotalSpin: 7000 }, result: { carry: c + (i % 5 - 2) * 3, total: c + 8, offline: (i % 3 - 1) * 4 } });
  localStorage.setItem('vibegolf.sessions.v1', JSON.stringify({ v: 1, sessions: [{ id: 's1', start: now - 1e6, mode: 'range', page: 'range', shots }] }));
};

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// the server: codes are 123456; sync_players echoes the household (with a second Sam from another device)
const SUPA = 'xazdfdstpxpwpugarfdr.supabase.co';
const SESSION = () => JSON.stringify({ access_token: 'tok', refresh_token: 'ref', expires_at: Date.now() + 3600e3, user: { id: 'u-rhys', email: 'rhys@example.com' }, stale: false });
const RM = { room: null, players: [], events: [], invite: false };
const rev = (account, kind, data) => { RM.room.seq++; RM.events.push({ seq: RM.room.seq, account, kind, data, at: Date.now() }); };
const rview = () => ({ room: { ...RM.room }, players: RM.players.map(p => ({ ...p, me: p.account === 'u-rhys' })), events: RM.events.slice() });
function fakeServer(r) {
  const u = new URL(r.request().url()), body = r.request().postData() ? JSON.parse(r.request().postData()) : null;
  const json = (status, data) => r.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
  if (u.pathname === '/auth/v1/otp') return json(200, {});
  if (u.pathname === '/auth/v1/verify') return body.token === '123456' ? json(200, { access_token: 'tok', refresh_token: 'ref', expires_in: 3600, user: { id: 'u-rhys', email: body.email } }) : json(403, { error_code: 'otp_expired' });
  if (u.pathname === '/rest/v1/rpc/sync_players') {
    const rows = (body.p_rows || []).map(x => ({ ...x, updated: new Date(x.updated).toISOString() }));
    if (!rows.find(x => x.id === 'p-sam2')) rows.push({ id: 'p-sam2', name: 'Sam', level: 'short', lefty: true, pics_detail: false, tees: 'suggested', bag: ['DR', '5W', '7i', 'PW'], share: true, created: new Date().toISOString(), updated: new Date().toISOString(), deleted: false });
    return json(200, rows);
  }
  // the Online tile (stage 3): friends, boards, activity
  const iso = h => new Date(Date.now() - h * 3600e3).toISOString();
  const FR = { dave: '11111111-1111-4111-8111-111111111111', jo: '22222222-2222-4222-8222-222222222222', mike: '33333333-3333-4333-8333-333333333333', sam: '44444444-4444-4444-8444-444444444444' };
  const fn = u.pathname.slice(13);
  if (fn === 'my_friend_code') return json(200, 'K7M2QX');
  // rooms (part B): one room in memory, enough for the Play tab's screens and the invite card
  if (fn === 'my_rooms') return json(200, { invites: RM.invite ? [{ room: 'rr-1', mode: 'course', target: 'redmesa', play: 'turns', from: 'Dave', host: FR.dave, with: ['Dave'] }] : [], room: RM.room ? rview() : null });
  if (fn === 'room_open') { RM.room = { id: 'room-1', host: 'u-rhys', mode: body.p_mode, target: body.p_target, play: body.p_play, settings: {}, state: 'open', seq: 0 }; RM.players = [{ account: 'u-rhys', name: 'Rhys', seat: 1, tee: null, status: 'joined' }]; RM.events = []; rev('u-rhys', 'open', { mode: body.p_mode, target: body.p_target, play: body.p_play }); return json(200, rview()); }
  if (fn === 'room_get') return json(200, RM.room ? rview() : null);
  if (fn === 'room_invite') { RM.players.push({ account: body.p_friend, name: body.p_friend === FR.dave ? 'Dave' : 'Jo', seat: null, tee: null, status: 'invited' }); rev('u-rhys', 'invite', { account: body.p_friend }); return json(200, { status: 'sent' }); }
  if (fn === 'room_set') { Object.assign(RM.room, { mode: body.p_mode, target: body.p_target, play: body.p_play }); rev('u-rhys', 'set', { mode: body.p_mode, target: body.p_target, play: body.p_play }); return json(200, rview()); }
  if (fn === 'room_tee') { const pl = RM.players.find(x => x.account === (body.p_account || 'u-rhys')); pl.tee = body.p_tee; rev('u-rhys', 'tee', { account: pl.account, tee: body.p_tee }); return json(200, true); }
  if (fn === 'room_answer') return json(200, { status: 'started' });
  if (fn === 'my_friends') return json(200, [{ account: FR.sam, name: 'Sam R.', state: 'incoming', since: iso(1) }, { account: FR.dave, name: 'Dave', state: 'friend', since: iso(200) },
    { account: FR.jo, name: 'Jo', state: 'friend', since: iso(30) }, { account: FR.mike, name: 'Mike', state: 'friend', since: iso(2) }]);
  if (fn === 'find_friend_code') return json(200, body.p_code === 'DV49KP' ? { status: 'ok', name: 'Dave', code: 'DV49KP' } : { status: 'none' });
  if (fn === 'request_friend') return json(200, { status: 'sent', name: 'Dave' });
  if (fn === 'friend_board_course') return json(200, [
    { account: FR.dave, name: 'Dave', me: false, total: 37, to_par: 1, tee: 'canyon', tee_name: 'Canyon', tee_color: '#b5532f', t: iso(80) },
    { account: 'u-rhys', name: 'Rhys', me: true, total: 39, to_par: 3, tee: 'mesa', tee_name: 'Mesa', tee_color: '#d9a521', t: iso(30) },
    { account: FR.mike, name: 'Mike', me: false, total: 42, to_par: 6, tee: 'canyon', tee_name: 'Canyon', tee_color: '#b5532f', t: iso(260) },
    { account: FR.jo, name: 'Jo', me: false, total: 45, to_par: 9, tee: 'sage', tee_name: 'Sage', tee_color: '#6f9a5a', t: iso(50) }]);
  if (fn === 'friend_board_game') return json(200, [{ account: FR.jo, name: 'Jo', me: false, score: 212, t: iso(50) }, { account: 'u-rhys', name: 'Rhys', me: true, score: 188, t: iso(5) }, { account: FR.dave, name: 'Dave', me: false, score: 140, t: iso(220) }]);
  if (fn === 'friend_feed') return json(200, [
    { account: FR.dave, name: 'Dave', me: false, mode: 'course', course: 'redmesa', total: 37, to_par: 1, tee_name: 'Canyon', tee_color: '#b5532f', best: true, t: iso(2) },
    { account: FR.jo, name: 'Jo', me: false, mode: 'game', game: 'shape-it', difficulty: 'amateur', score: 212, best: true, t: iso(5) },
    { account: 'u-rhys', name: 'Rhys', me: true, mode: 'course', course: 'emberfell', total: 41, to_par: 5, tee_name: 'Basalt', tee_color: '#3f6290', best: false, t: iso(26) },
    { account: FR.mike, name: 'Mike', me: false, mode: 'game', game: 'golf-bowling', difficulty: 'pro', score: 164, best: false, t: iso(28) },
    { account: FR.dave, name: 'Dave', me: false, mode: 'game', game: 'horse', difficulty: 'amateur', score: 3, best: false, t: iso(70) }]);
  if (u.pathname.startsWith('/rest/v1/rpc/')) return json(200, u.pathname.endsWith('offer_player') ? 'secret' : 1);
  if (u.pathname === '/rest/v1/play_records') return json(200, []);
  return json(404, {});
}
async function open(url, [w, h], { seed = true, empty = false, gate = false, signedIn = false, invites = false } = {}) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.setDefaultTimeout(600000);
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  await pg.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname === SUPA) return fakeServer(r);
    if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  if (invites) await pg.addInitScript(() => { window.__invites = true; });
  await pg.addInitScript(([s, e, g, si]) => { window.__lowq = true; window.__noVar = true; if (g) window.__gate = true;
    if (!sessionStorage.getItem('seeded')) { localStorage.clear(); sessionStorage.setItem('seeded', '1'); if (s && !e) (0, eval)(`(${s})()`); if (si) localStorage.setItem('vibegolf.account.v1', si); } },
    [seed ? SEED.toString() : null, empty, gate, signedIn ? SESSION() : null]);
  await pg.goto(`http://vibegolf.local/${url}`); await pg.waitForTimeout(1200);
  return { pg, errs };
}
// does anything stick out of the window (a scroll bar, or an element past the edges)?
const overflow = pg => pg.evaluate(() => {
  const W = innerWidth, H = innerHeight, bad = [];
  for (const el of document.querySelectorAll('.pl-screen *, .pl-sheet *, nav *, #topbar *, .pf *, .pf-bagWrap *, header *')) {
    const r = el.getBoundingClientRect(); if (!r.width || getComputedStyle(el).visibility === 'hidden') continue;
    if (r.right > W + 1 || r.left < -1) bad.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 50));
  }
  for (const el of document.querySelectorAll('.ac-screen *, .ac-banner, .on-panel:not([hidden]) *, .on-head *, .on-sheet *')) {
    if (el.closest('.on-chips')) continue; const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.left < -1 || r.bottom > H + 1)) bad.push(`${el.tagName.toLowerCase()}.${el.className}`.slice(0, 50)); }
  const scr = document.querySelector('.pl-screen'); const sc = scr ? scr.scrollHeight > scr.clientHeight + 1 : document.documentElement.scrollHeight > H + 1;
  return { bad: [...new Set(bad)].slice(0, 6), scrolls: sc };
});
const shot = async (pg, name, size) => { const f = path.join(OUT, `${name}-${size.join('x')}.png`); await pg.screenshot({ path: f }); const o = await overflow(pg); console.log(`${name} ${size.join('x')}: ${o.bad.length ? 'OVERFLOW ' + o.bad.join(', ') : 'fits'}${o.scrolls ? ' (scrolls)' : ''}`); return f; };

for (const size of SIZES) {
  if (ONLY.includes('settings')) { // the home Settings sheet signed in: the account row and Sign out's confirm
    const { pg, errs } = await open('index.html', size, { signedIn: true }); await pg.click('#setBtn'); await pg.waitForTimeout(200);
    const r = await pg.evaluate(() => { const a = document.getElementById('settings').getBoundingClientRect(), o = document.getElementById('setOut').getBoundingClientRect(); return { sheetBottom: Math.round(a.bottom), outBottom: Math.round(o.bottom), H: innerHeight, row: !document.getElementById('setAcct').hidden }; });
    console.log('  settings:', JSON.stringify(r)); await shot(pg, 'settings', size);
    await pg.click('#setOut'); await pg.waitForTimeout(400); await shot(pg, 'settings-signout', size);
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
    // signed out with the gate stood aside (test mode, a tool): the row offers Sign in, which opens the sign-in
    const o = await open('index.html', size); await o.pg.click('#setBtn'); await o.pg.waitForTimeout(200);
    console.log('  signed out row:', await o.pg.evaluate(() => document.getElementById('setAcct').innerText.replace(/\s+/g, ' ')));
    await o.pg.click('#setOut'); await o.pg.waitForTimeout(400);
    console.log('  sign-in open:', await o.pg.evaluate(() => document.documentElement.classList.contains('signin') && !!document.querySelector('.ac-screen, .si-screen, [class*=signin]')));
    await shot(o.pg, 'settings-signin', size); await o.pg.close(); }
  if (ONLY.includes('home')) { const { pg, errs } = await open('index.html', size); await shot(pg, 'home', size); await pg.click('.pl-chip'); await pg.waitForTimeout(200); await shot(pg, 'home-hitting', size); if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close(); }
  if (ONLY.includes('mygame')) {
    const { pg, errs } = await open('my-game.html#profile', size); await shot(pg, 'mygame-profile', size);
    await pg.click('#tBag'); await pg.waitForTimeout(300); await shot(pg, 'mygame-bag', size);
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
    const e2 = await open('my-game.html', size, { empty: true }); await shot(e2.pg, 'mygame-empty', size); await e2.pg.close();
  }
  if (ONLY.includes('new')) {
    const { pg, errs } = await open('my-game.html#new', size); await pg.waitForTimeout(300); await pg.fill('#plName', 'Dad'); await shot(pg, 'new-player', size);
    await pg.click('.pl-level[data-act="lv:short"]'); await pg.click('[data-act="next"]'); await pg.waitForTimeout(200); await shot(pg, 'new-bag', size);
    await pg.click('[data-act="done"]'); await pg.waitForTimeout(200);
    console.log('  players now:', await pg.evaluate(() => JSON.parse(localStorage.getItem('vibegolf.players.v1')).profiles.map(p => `${p.name}:${p.level}:${p.bag.length}`).join(' ')));
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
  if (ONLY.includes('whos')) {
    const { pg, errs } = await open('index.html', size);
    await pg.evaluate(async () => { const m = await import('./src/players-ui.js'); window.__wp = m.whosPlaying({ sub: 'Glenn Aerie · 9 holes', back: 'Courses', teeSets: [{ id: 'hawk', name: 'Hawk', color: '#2b2b2b', minDrive: 250 }, { id: 'swift', name: 'Swift', color: '#3a7bd5', minDrive: 210 }, { id: 'wren', name: 'Wren', color: '#e8e8e8', minDrive: 170 }, { id: 'finch', name: 'Finch', color: '#d64545', minDrive: 0 }], suggestTee: (await import('./src/course/conditions.js')).suggestTee, start: 'Start round' }); });
    await pg.waitForTimeout(200); await pg.click('[data-act="tog:p-sam"]'); await pg.click('[data-act="guest"]'); await pg.waitForTimeout(150);
    await shot(pg, 'whos-playing', size);
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
  if (ONLY.includes('range')) {
    const { pg, errs } = await open('range.html?mode=range', size); await pg.waitForTimeout(4000);
    await shot(pg, 'range', size);
    await pg.evaluate(() => document.querySelector('.pl-chip').click()); await pg.waitForTimeout(300); await shot(pg, 'range-hitting', size);
    await pg.evaluate(() => document.querySelector('.pl-sheet [data-act="p:p-mia"]').click()); await pg.waitForTimeout(300);
    console.log('  after picking Mia:', JSON.stringify(await pg.evaluate(() => { __pics.render(); return { who: __players.profiles.current().name, strip: (() => { document.querySelector('#clubStrip').hidden = true; __players.playerChanged(); return 'ok'; })() }; })));
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
  if (ONLY.includes('course')) {
    // two players on the Aerie: Who's playing, the setup, a hole for each (the second from their own tee), the card
    const { pg, errs } = await open('course.html?c=aerie&recsim=1', size); await pg.waitForTimeout(3000);
    await shot(pg, 'course-whos', size);
    await pg.click('[data-act="tog:p-sam"]'); await pg.click('[data-act="tee:1"]'); await pg.click('[data-act="go"]'); await pg.waitForTimeout(1500);
    await pg.evaluate(() => document.querySelector('#suGo').click()); await pg.waitForTimeout(1500);
    await pg.evaluate(() => document.querySelector('#skip').click()); await pg.waitForTimeout(1500);
    await shot(pg, 'course-p1', size);
    const t1 = await pg.evaluate(() => ({ who: __players.entryNow().name, tee: __state.ball.toArray().map(v => Math.round(v)) }));
    await pg.evaluate(() => __players.holeOutWith(4)); await pg.waitForTimeout(3200);
    await shot(pg, 'course-p2', size);
    const t2 = await pg.evaluate(() => ({ who: __players.entryNow().name, tee: __state.ball.toArray().map(v => Math.round(v)), cards: __state.cards }));
    await pg.evaluate(() => __players.holeOutWith(5)); await pg.waitForTimeout(3200);
    await shot(pg, 'course-card', size);
    const t3 = await pg.evaluate(() => ({ cardOpen: !document.querySelector('#card').hidden, next: document.querySelector('#cardNext').textContent, holes: JSON.parse(localStorage.getItem('vibegolf.sessions.v1')).sessions.flatMap(x => x.rounds || []).filter(r => r.kind === 'hole').map(r => `${r.player}:${r.score}:${r.tee}:${r.rid.split('.').pop()}`) }));
    console.log('  turn 1', JSON.stringify(t1), '\n  turn 2', JSON.stringify(t2), '\n  after', JSON.stringify(t3));
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
  if (ONLY.includes('room')) {
    // an online course round against a stand-in room (window.__roomLink): your turn, a friend's shot from their ball,
    // a reaction, the card; then all at once: waiting at the next tee
    for (const play of ['turns', 'together']) {
      const pg = await b.newPage({ viewport: { width: size[0], height: size[1] } }); pg.setDefaultTimeout(600000);
      const errs = []; pg.on('pageerror', e => errs.push(e.message));
      await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname === SUPA) return fakeServer(r); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
        const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
      await pg.addInitScript(([play, seed]) => { window.__lowq = true; window.__noVar = true; localStorage.clear(); (0, eval)(`(${seed})()`);
        window.__roomLink = opts => {
          const L = { posts: [], online: new Set(['me', 'dave', 'jo']), pending: 0, core: null, seq: 0 };
          const deliver = e => { e.seq = ++L.seq; e.at = e.rt = Date.now(); if (L.core.apply(e) === 'ok') { opts.onEvent(e); opts.onChange(); } };
          L.start = async () => { const m = await import('./src/online/room.js'); L.core = m.createRoom({ me: 'me', holes: opts.holes });
            const evs = [{ kind: 'open', account: 'me', data: { mode: 'course', target: 'aerie', play } }, { kind: 'join', account: 'dave', data: { seat: 2, name: 'Dave' } }, { kind: 'join', account: 'jo', data: { seat: 3, name: 'Jo' } }, { kind: 'start', account: 'me', data: { settings: { seed: 5 } } }];
            L.core.load({ room: { id: 'r1', host: 'me', mode: 'course', target: 'aerie', play, settings: { seed: 5 }, state: 'playing' },
              players: [{ account: 'me', name: 'Rhys', seat: 1, status: 'joined' }, { account: 'dave', name: 'Dave', seat: 2, status: 'joined' }, { account: 'jo', name: 'Jo', seat: 3, status: 'joined' }],
              events: evs.map((e, i) => ({ ...e, seq: i + 1, at: Date.now() })) });
            L.seq = 4; return true; };
          L.post = (kind, data) => { L.posts.push({ kind, data }); deliver({ account: 'me', kind, data }); };
          L.remote = (account, kind, data) => deliver({ account, kind, data });
          L.stop = () => {};
          window.__fakeRoom = L; return L;
        };
      }, [play, SEED.toString()]);
      await pg.goto(`http://vibegolf.local/course.html?c=aerie&room=r1`); await pg.waitForTimeout(3500);
      await pg.evaluate(() => document.querySelector('#skip').click()); await pg.waitForTimeout(800);
      await pg.evaluate(() => window.__advance(0.5, 2));
      await shot(pg, `room-${play}-tee`, size);
      const tee = await pg.evaluate(() => __state.ball.toArray());
      const arc = (from, to, apex, dur) => { const pts = []; for (let i = 0; i <= 30; i++) { const t = i / 30; pts.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + apex * 4 * t * (1 - t), from[2] + (to[2] - from[2]) * t]); } return { pts, dur }; };
      if (play === 'turns') {
        // you hit first (seat order on the first tee), then it's Dave's turn: the camera goes behind his ball
        await pg.keyboard.press('Space'); await pg.evaluate(() => window.__advance(12, 6)); await pg.waitForTimeout(600); await pg.evaluate(() => window.__advance(1, 2));
        const st1 = await pg.evaluate(() => ({ phase: __state.phase, turn: __room.link.core.turn(), posts: __fakeRoom.posts.map(p => p.kind).join(',') }));
        await pg.evaluate(t => __fakeRoom.remote('dave', 'lie', { h: 0, s: 0, ball: t, lie: 'tee', d: 330 }), tee); await pg.evaluate(() => window.__advance(2, 4));
        await shot(pg, 'room-turns-watch', size);
        const a = arc(tee, [-4, tee[1] - 6.7, -212], 30, 5);
        await pg.evaluate(([t, a]) => __fakeRoom.remote('dave', 'shot', { h: 0, s: 1, from: t, yaw: Math.atan2(-4, 217), pts: a.pts, dur: a.dur }), [tee, a]);
        await pg.evaluate(() => window.__advance(2.6, 3));
        await pg.evaluate(() => __fakeRoom.remote('jo', 'react', { r: 'nice' }));
        await pg.evaluate(() => window.__advance(0.2, 1));
        console.log('  bubble:', await pg.evaluate(() => (document.querySelector('.rc-bub') || {}).textContent || 'none'), '·', await pg.evaluate(() => __room.link.core.recentReacts(Date.now()).length));
        await shot(pg, 'room-turns-flight', size);
        await pg.evaluate(() => window.__advance(3, 3));
        await pg.evaluate(t => __fakeRoom.remote('dave', 'lie', { h: 0, s: 1, ball: [-4, t[1] - 6.7, -212], lie: 'fairway', d: 160 }), tee);
        await pg.evaluate(() => window.__advance(1.5, 3));
        const st2 = await pg.evaluate(() => ({ phase: __state.phase, turn: __room.link.core.turn() }));
        console.log('  turns:', JSON.stringify(st1), '→', JSON.stringify(st2));
        await pg.evaluate(() => document.querySelector('#btnCard').click()); await pg.waitForTimeout(300);
        await shot(pg, 'room-turns-card', size);
      } else {
        await shot(pg, 'room-together-play', size);
        await pg.evaluate(() => document.querySelector('.rc-rxbtn').click()); await pg.waitForTimeout(200);
        await shot(pg, 'room-together-rx', size);
        await pg.evaluate(() => __players.holeOutWith(4)); await pg.evaluate(() => window.__advance(3, 3)); await pg.waitForTimeout(2800); await pg.evaluate(() => window.__advance(1, 2));
        const st = await pg.evaluate(() => ({ phase: __state.phase, waitNext: __state.waitNext, waiting: __room.link.core.waitingFor(1).map(p => p.name) }));
        await shot(pg, 'room-together-waiting', size);
        await pg.evaluate(() => { __fakeRoom.remote('dave', 'hole', { h: 0, score: 5 }); __fakeRoom.remote('jo', 'hole', { h: 0, score: 3 }); });
        await pg.waitForTimeout(1500); await pg.evaluate(() => window.__advance(1, 2));
        const st2 = await pg.evaluate(() => ({ phase: __state.phase, hole: __state.holeIdx }));
        console.log('  together:', JSON.stringify(st), '→', JSON.stringify(st2));
      }
      if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
    }
  }
  if (ONLY.includes('gate')) {
    const { pg, errs } = await open('range.html?mode=coach', size, { seed: false, gate: true }); await pg.waitForTimeout(800);
    console.log('  gate: range.html signed out ->', new URL(pg.url()).pathname, 'next =', await pg.evaluate(() => sessionStorage.getItem('vibegolf.signin.next')));
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
  if (ONLY.includes('signin')) {
    const { pg, errs } = await open('index.html', size, { gate: true });
    await shot(pg, 'signin-email', size);
    await pg.fill('#acEmail', 'rhys@example'); await pg.click('.ac-go'); await pg.waitForTimeout(200); await shot(pg, 'signin-bademail', size);
    await pg.fill('#acEmail', 'rhys@example.com'); await pg.click('.ac-go'); await pg.waitForTimeout(400);
    await pg.type('.ac-codeIn', '4180'); await shot(pg, 'signin-code', size);
    await pg.type('.ac-codeIn', '22'); await pg.waitForTimeout(400); await shot(pg, 'signin-wrong', size);
    await pg.fill('.ac-codeIn', ''); await pg.type('.ac-codeIn', '123456'); await pg.waitForTimeout(1500);
    await shot(pg, 'signin-done', size);
    console.log('  signed in:', await pg.evaluate(() => ({ acct: JSON.parse(localStorage.getItem('vibegolf.account.v1')).user.email, household: JSON.parse(localStorage.getItem('vibegolf.players.v1')).account, players: JSON.parse(localStorage.getItem('vibegolf.players.v1')).profiles.map(p => p.name).join(), signinClass: document.documentElement.classList.contains('signin') })));
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
  if (ONLY.includes('account')) {
    const { pg, errs } = await open('my-game.html#profile', size, { gate: true, signedIn: true }); await pg.waitForTimeout(2500);
    await shot(pg, 'account-profile', size);
    await pg.evaluate(() => document.querySelector('.ac-banner [data-ac="merge"]').click()); await pg.waitForTimeout(300); await shot(pg, 'account-merge', size);
    await pg.evaluate(() => document.querySelector('.pl-screen [data-a="no"]').click());
    await pg.evaluate(() => document.querySelector('[data-ac="own"]').click()); await pg.waitForTimeout(300);
    await pg.fill('#acOwnEmail', 'sam@example.com'); await pg.click('.ac-own form button'); await pg.waitForTimeout(500);
    await pg.type('.ac-own .ac-codeIn', '7209'); await shot(pg, 'account-own', size);
    await pg.evaluate(() => document.querySelector('[data-a="close"]').click());
    await pg.evaluate(() => document.querySelector('[data-ac="signout"]').click()); await pg.waitForTimeout(200); await shot(pg, 'account-signout', size);
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
  if (ONLY.includes('online')) {
    const { pg, errs } = await open('online.html', size, { gate: true, signedIn: true }); await pg.waitForTimeout(1500);
    await pg.evaluate(() => { window.__online.S.online = { '11111111-1111-4111-8111-111111111111': { where: 'Playing Red Mesa' }, '22222222-2222-4222-8222-222222222222': { where: 'On the menu' } }; window.__online.draw(); });
    await shot(pg, 'online-play', size);
    await pg.evaluate(() => window.__online.setTab('friends')); await pg.waitForTimeout(700); await shot(pg, 'online-friends', size);
    await pg.fill('#addCode', 'dv4-9kp'); await pg.click('#addForm button'); await pg.waitForTimeout(500); await shot(pg, 'online-add', size);
    await pg.evaluate(() => document.querySelector('.on-sheet [data-a="yes"]').click()); await pg.waitForTimeout(400); await shot(pg, 'online-sent', size);
    await pg.evaluate(() => window.__online.setTab('boards')); await pg.waitForTimeout(700); await shot(pg, 'online-board-course', size);
    await pg.evaluate(() => document.querySelector('[data-kind="game"]').click()); await pg.waitForTimeout(700); await shot(pg, 'online-board-game', size);
    await pg.evaluate(() => window.__online.setTab('activity')); await pg.waitForTimeout(700); await shot(pg, 'online-activity', size);
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
  if (ONLY.includes('onlineroom')) {
    // the Play tab's room (board M) and the invite card on another page (board N), against the stand-in server
    RM.room = null; RM.invite = false;
    const { pg, errs } = await open('online.html', size, { gate: true, signedIn: true }); await pg.waitForTimeout(1500);
    const onl = () => pg.evaluate(() => { window.__online.S.online = { '11111111-1111-4111-8111-111111111111': { where: 'On the menu' }, '22222222-2222-4222-8222-222222222222': { where: 'Playing Red Mesa' } }; window.__online.draw(); });
    await onl(); await shot(pg, 'room-start', size);
    await pg.evaluate(() => window.__online.openRoom('course')); await pg.waitForTimeout(800); await onl();
    await pg.waitForSelector('[data-acct="11111111-1111-4111-8111-111111111111"] [data-x="invite"]');
    await pg.evaluate(() => document.querySelector('[data-acct="11111111-1111-4111-8111-111111111111"] [data-x="invite"]').click()); await pg.waitForTimeout(600);
    RM.players.find(x => x.name === 'Dave').status = 'joined'; RM.players.find(x => x.name === 'Dave').seat = 2; rev('11111111-1111-4111-8111-111111111111', 'join', { seat: 2, name: 'Dave' });
    await onl(); await pg.waitForSelector('[data-acct="22222222-2222-4222-8222-222222222222"] [data-x="invite"]');
    await pg.evaluate(() => document.querySelector('[data-acct="22222222-2222-4222-8222-222222222222"] [data-x="invite"]').click()); await pg.waitForTimeout(600);
    await pg.evaluate(() => document.querySelector('[data-rcourse="redmesa"]').click()); await pg.waitForTimeout(500);
    await pg.evaluate(() => document.querySelector('[data-tee="u-rhys"]').click()); await pg.waitForTimeout(500);
    await onl(); await shot(pg, 'room-lobby', size);
    console.log('  room:', await pg.evaluate(() => { const C = window.__online.S.link.core; return JSON.stringify({ state: C.room.state, target: C.room.target, players: [...C.S.players.values()].map(p => `${p.name}:${p.status}:${p.tee}`) }); }));
    // the same room as a game: Golf HORSE to PIG, each player's difficulty; then Golf Bowling
    await pg.evaluate(() => document.querySelector('[data-mode="horse"]').click()); await pg.waitForTimeout(500);
    await pg.evaluate(() => document.querySelector('[data-word="PIG"]').click()); await pg.waitForTimeout(500);
    await pg.evaluate(() => document.querySelector('[data-tee="u-rhys"]').click()); await pg.waitForTimeout(500);
    await pg.evaluate(() => document.querySelector('[data-tee="11111111-1111-4111-8111-111111111111"]').click()); await pg.waitForTimeout(500);
    await onl(); await shot(pg, 'room-horse', size);
    await pg.evaluate(() => document.querySelector('[data-mode="bowling"]').click()); await pg.waitForTimeout(500); await onl(); await shot(pg, 'room-bowling', size);
    console.log('  game room:', await pg.evaluate(() => { const C = window.__online.S.link.core; return JSON.stringify({ mode: C.room.mode, target: C.room.target, players: [...C.S.players.values()].map(p => `${p.name}:${p.tee}`) }); }));
    if (errs.length) console.log('  errors:', errs.filter(e => !/WebSocket/.test(e)).join(' | ')); await pg.close();
    RM.invite = true; RM.room = null;
    const h = await open('index.html', size, { gate: true, signedIn: true, invites: true }); await h.pg.waitForTimeout(2200);
    await shot(h.pg, 'room-invite', size); await h.pg.close();
    const c = await open('course.html?c=aerie', size, { signedIn: true, invites: true }); await c.pg.waitForTimeout(3500);
    await c.pg.evaluate(() => { const i = document.querySelector('#suGo'); if (i) i.click(); }); await c.pg.waitForTimeout(1500); await c.pg.evaluate(() => document.querySelector('#skip') && document.querySelector('#skip').click()); await c.pg.waitForTimeout(800);
    await shot(c.pg, 'room-invite-course', size); await c.pg.close(); RM.invite = false;
  }
  if (ONLY.includes('game')) {
    // two players and a guest in Shape It: Who's playing, the kit's start screen (names read-only), turns stamped per seat
    const { pg, errs } = await open('shape-it.html?recsim=1', size); await pg.waitForTimeout(2500);
    await pg.click('[data-act="tog:p-sam"]'); await pg.click('[data-act="guest"]'); await pg.click('[data-act="go"]'); await pg.waitForTimeout(600);
    await shot(pg, 'game-start', size);
    console.log('  roster:', await pg.evaluate(() => [...document.querySelectorAll('.mg-pl input')].map(i => `${i.value}${i.readOnly ? '(ro)' : ''}`).join(' ')));
    if (errs.length) console.log('  errors:', errs.join(' | ')); await pg.close();
  }
}
await b.close();
