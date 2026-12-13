// Online mini games, end to end (stage 3, part B): two real game pages play one game of Golf HORSE or Golf Bowling as
// two devices, through a stand-in room relayed here in node (the server's log: every event in order to every page;
// a dropped player's posts refused until they rejoin, as room_post does). The simulated-shot tool swings for
// whichever device is up. Along the way: a reload of the second device mid-game (it replays the log), and the host's
// Skip (HORSE) or a drop and a rejoin (Bowling). At the end both devices must show the same scores, letters or
// frames. Screenshots of a friend's turn, our own and the end screen go to tools/online/out/ at 844×390, 667×375
// and 1280×800, with a line saying whether anything overflows.
//   node tools/online/games-check.mjs [--games=horse,bowling]
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(REPO, 'tools/online/out'); fs.mkdirSync(OUT, { recursive: true });
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=')[1] : d; };
const GAMESET = arg('games', 'horse,bowling').split(',');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.webmanifest': 'application/manifest+json' };
const SIZES = [[844, 390], [667, 375], [1280, 800]];
const RUN = [420, 196];   // the game plays in a small window (software rendering); screenshots resize
const sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const GAMES = {
  horse: { page: 'horse.html', mode: 'horse', target: 'PIG', diffs: { a: 'amateur', b: 'beginner' } },
  bowling: { page: 'golf-bowling.html', mode: 'bowling', target: 'golf-bowling', diffs: { a: 'amateur', b: 'beginner' } },
};

async function runGame(name) {
  const G = GAMES[name];
  // the room's log, as the server keeps it
  const LOG = [], dropped = new Set(); let chain = Promise.resolve();
  const devs = {};
  const view = () => ({
    room: { id: 'rm1', host: 'a', mode: G.mode, target: G.target, play: 'turns', settings: { seed: 7 }, state: 'playing' },
    players: [{ account: 'a', name: 'Rhys', seat: 1, tee: G.diffs.a, status: 'joined' }, { account: 'b', name: 'Dave', seat: 2, tee: G.diffs.b, status: dropped.has('b') ? 'dropped' : 'joined' }],
    events: LOG.slice(),
  });
  const deliver = async e => { for (const d of Object.values(devs)) if (d.live) await d.pg.evaluate(ev => window.__fakeRoom && window.__fakeRoom.deliver(ev), e).catch(() => {}); };
  const post = (account, kind, data) => (chain = chain.then(async () => {
    if (dropped.has(account) && kind !== 'rejoin') return null;
    if (kind === 'drop') dropped.add(data.account);
    if (kind === 'rejoin') dropped.delete(account);
    const e = { seq: LOG.length + 1, account, kind, data, at: Date.now() };
    LOG.push(e); await deliver(e); return e.seq;
  }));
  for (const [acc, kind, data] of [['a', 'open', { mode: G.mode, target: G.target, play: 'turns' }], ['b', 'join', { seat: 2, name: 'Dave' }], ['a', 'start', { settings: { seed: 7 } }]]) await post(acc, kind, data);

  async function device(me, size = RUN) {
    const pg = await b.newPage({ viewport: { width: size[0], height: size[1] } }); pg.setDefaultTimeout(600000);
    const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('crash', () => console.log(`  ${me}'s page crashed`)); pg.on('close', () => console.log(`  ${me}'s page closed`));
    await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
      const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
    await pg.exposeBinding('__relay', (src, kind, data) => post(me, kind, data));
    await pg.addInitScript(([me, init]) => {
      window.__lowq = true; window.__testMode = true; localStorage.clear(); localStorage.setItem('vibegolf.sound', 'false');
      window.__roomLink = opts => {
        const L = { me, online: new Set(['a', 'b']), pending: 0, core: null };
        L.start = async () => { const m = await import('./src/online/room.js'); L.core = m.createRoom({ me, holes: 1 }); L.core.load(init); return true; };
        L.deliver = e => { e.rt = Date.now(); const r = L.core.apply(e); if (r === 'ok') { opts.onEvent(e); opts.onChange(); } };
        L.post = (kind, data) => { window.__relay(kind, data); };
        L.catchUp = async () => {};
        L.rejoin = from => { window.__relay('rejoin', { seat: 2 }); window.__relay('back', { from }); };
        L.stop = () => {};
        window.__fakeRoom = L; return L;
      };
    }, [me, view()]);
    await pg.goto(`http://vibegolf.local/${G.page}?room=rm1`);
    await pg.waitForFunction(() => window.__kit && window.__kit.phase !== 'setup', null, { timeout: 120000 });
    devs[me] = { pg, me, errs, live: true };
    return devs[me];
  }
  const state = pg => pg.evaluate(() => ({ phase: __kit.phase, up: __kit.player && __kit.player.account, turn: __kit.turnNo }));
  const result = pg => pg.evaluate(() => __kit.players.map(p => ({ who: p.account, score: Math.round(p.score), letters: p.letters || 0, frames: p.frames ? p.frames.map(f => f.join('')).join('|') : undefined })));
  async function shot(d, label, wait = 0) {
    for (const [w, h] of SIZES) {
      await d.pg.setViewportSize({ width: w, height: h }); await d.pg.evaluate(() => window.__advance(0.05)); await sleep(250 + wait);
      const f = path.join(OUT, `${name}-${label}-${w}x${h}.png`); await d.pg.screenshot({ path: f });
      const over = await d.pg.evaluate(() => { const W = innerWidth, H = innerHeight, bad = [];
        for (const el of document.querySelectorAll('#roomCol, #roomRx, .mg-play, .hb, .bw-sheet, .mg-card, .mg-panel')) { if (el.hidden || getComputedStyle(el).display === 'none') continue; const r = el.getBoundingClientRect(); if (r.width && (r.right > W + 1 || r.bottom > H + 1 || r.left < -1 || r.top < -1)) bad.push(el.className || el.id); }
        const col = document.getElementById('roomCol'), play = document.querySelector('.mg-play');
        if (col && !col.hidden && play && getComputedStyle(play).visibility !== 'hidden' && !play.hidden) { const a = col.getBoundingClientRect(), p = play.getBoundingClientRect(); if (a.bottom > p.top + 2 && a.right > p.left && p.height) bad.push(`column over the prompt (${Math.round(a.bottom)} > ${Math.round(p.top)})`); }
        return bad; });
      console.log(`  ${path.basename(f)}: ${over.length ? 'OVERFLOW ' + over.join(', ') : 'fits'}`);
    }
    await d.pg.setViewportSize({ width: RUN[0], height: RUN[1] });
  }

  const A = await device('a'), B0 = await device('b');
  let B = B0, shots = 0, reloaded = false, extra = false, rejoined = false, saw = { watch: false, mine: false };
  const t0 = Date.now();
  for (let it = 0; it < 4000; it++) {
    for (const d of [A, B]) {
      const s = await state(d.pg);
      if (s.phase === 'aim' && s.up === d.me) {
        if (d === A && !saw.mine && shots > 0) { saw.mine = true; await shot(A, 'mine'); }
        await d.pg.evaluate(ideal => window.__kit.tool.shoot(ideal), Math.random() < 0.35); shots++;
      }
    }
    // the moments to look at: a friend's ball in the air on A's screen
    const sa = await state(A.pg);
    if (!saw.watch && sa.up === 'b' && sa.phase === 'flight') { saw.watch = true; await A.pg.evaluate(() => window.__advance(1.2, 2)); await shot(A, 'watch'); }
    // mid-game: the second device reloads (a fresh page that replays the log)
    if (!reloaded && shots >= 6) {
      reloaded = true; B.live = false; await B.pg.close(); B = await device('b');
      const sb = await state(B.pg); console.log(`  reloaded the second device: back on turn ${sb.turn}, ${sb.up} up, phase ${sb.phase}`);
    }
    // HORSE: the host skips the second player when it's their turn; Bowling: the host plays on without them, then they rejoin
    if (!extra && shots >= 10) {
      const s = await state(A.pg);
      if (s.up === 'b' && (s.phase === 'remote')) {
        extra = true;
        if (name === 'horse') { await A.pg.evaluate(t => window.__fakeRoom.post('skip', { account: 'b', turn: t }), s.turn); console.log(`  the host skipped Dave on turn ${s.turn}`); }
        else { await A.pg.evaluate(() => window.__fakeRoom.post('drop', { account: 'b' })); console.log(`  the host played on without Dave on turn ${s.turn}`); }
      }
    }
    if (name === 'bowling' && extra && !rejoined) {
      const btn = await B.pg.$('#roomCol [data-a=rejoin]');
      if (btn && (await state(A.pg)).turn > 0) {
        await sleep(2500); await shot(B, 'sitting-out');
        await B.pg.evaluate(() => { const x = document.querySelector('#roomCol [data-a=rejoin]'); if (x) x.click(); }); rejoined = true; console.log('  Dave tapped Rejoin');
      }
    }
    for (const d of [A, B]) await d.pg.evaluate(() => window.__advance(1.2)).catch(() => {});
    await sleep(60);
    const [ea, eb] = [await state(A.pg), await state(B.pg)];
    if (it % 15 === 0) console.log(`  [${Math.round((Date.now() - t0) / 1000)} s] A turn ${ea.turn} ${ea.up} ${ea.phase} · B turn ${eb.turn} ${eb.up} ${eb.phase} · ${shots} swings`);
    if (it % 15 === 0 && (A.errs.length || B.errs.length)) console.log('  errors so far:', [...new Set([...A.errs, ...B.errs])].slice(0, 4).join(' | '));
    if (it % 15 === 0 && process.env.DEBUG) console.log('  B room:', await B.pg.evaluate(() => JSON.stringify({ seq: window.__fakeRoom.core.seq, kinds: window.__fakeRoom.core.S.events.map(e => e.kind + (e.data && e.data.turn != null ? e.data.turn : '')).join(',') })), '· log', LOG.length);
    if (ea.phase === 'over' && eb.phase === 'over') break;
    if (Date.now() - t0 > 25 * 60e3) { console.log('  gave up after 25 minutes'); break; }
  }
  await sleep(800);
  await shot(A, 'end');
  const ra = await result(A.pg), rb = await result(B.pg);
  const same = JSON.stringify(ra) === JSON.stringify(rb);
  console.log(`${name}: ${shots} swings, ${LOG.length} events · ${same ? 'SAME on both devices' : 'DIFFERENT'}\n  A ${JSON.stringify(ra)}\n  B ${JSON.stringify(rb)}`);
  // a third device that loads the whole finished log must agree too
  const C = await device('b'); await sleep(500);
  const rc = await result(C.pg);
  console.log(`  a fresh load of the log: ${JSON.stringify(rc) === JSON.stringify(ra) ? 'agrees' : 'DIFFERENT ' + JSON.stringify(rc)} (phase ${(await state(C.pg)).phase})`);
  const errs = [...A.errs, ...B.errs, ...C.errs];
  if (errs.length) console.log('  page errors:', [...new Set(errs)].join(' | '));
  for (const d of [A, B, C]) await d.pg.close().catch(() => {});
  return same;
}

let ok = true;
for (const g of GAMESET) ok = (await runGame(g)) && ok;
await b.close();
process.exit(ok ? 0 : 1);
