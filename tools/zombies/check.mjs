// Headless checks of the zombies game (zombies.html): renders at phone and desktop sizes, a walk between
// windows frame by frame, the map's zoom, a play-through of several rounds with simulated shots, a late-round
// horde's draw cost, and the attack ending. Stage 2: the shop (the map's items, a walk to a machine, the buy card),
// every ball's effect, the claw machine's reveal and the loft's scope.
//   node tools/zombies/check.mjs [--sizes=844x390,667x375,1280x720] [--only=views,walk,map,play,horde,end,traps,shop,balls,box,loft] [--rounds=3] [--balls=cluster,ray,...]
// Writes PNGs to tools/review/out/zombies/ and prints JSON. Software GL is slow: a frame takes seconds.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(REPO, 'tools/review/out/zombies'); fs.mkdirSync(OUT, { recursive: true });
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const sizes = arg('sizes', '844x390').split(',').map(s => s.split('x').map(Number));
const only = arg('only', 'views,walk,map,play,horde,end,traps,shop,balls,box,loft').split(',');
const BALLS_TO = arg('balls', 'cluster,skipper,fire,freeze,mine,lure,ray,nuke,seeker,arc,hole,sentry').split(',');
const ROUNDS = Number(arg('rounds', '3'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css', '.webmanifest': 'application/json' };

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const out = [];
const shot = async (pg, name) => { const f = path.join(OUT, name + '.png'); await pg.screenshot({ path: f }); return path.relative(REPO, f); };
for (const [w, h] of sizes) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.setDefaultTimeout(1800000);
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(() => { window.__lowq = true; window.__testMode = true; try { localStorage.setItem('vibegolf.testMode', '1'); } catch (e) {} Math.random = (() => { let s = 12345; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 >>> 0; return (s >>> 8) / 16777216; }; })(); });
  await pg.goto('http://vibegolf.local/zombies.html' + (process.env.TUNE ? '?tune=1' : ''));
  await pg.waitForFunction(() => window.__ready, null, { timeout: 600000 });
  const tag = `${w}x${h}`;
  if (only.includes('views')) { await pg.evaluate(() => __advance(0.1)); out.push({ start: await shot(pg, `start-${tag}`) }); }
  await pg.evaluate(() => document.querySelector('[data-go]').click());
  await pg.evaluate(() => __advance(1));
  const adv = async (s, n = 0) => pg.evaluate(([s, n]) => __advance(s, n), [s, n]);
  // a fresh run: Play again on the end screen, or end this one and start another
  const fresh = async () => {
    await pg.evaluate(() => { if (!__zg.G.over) { __zg.G.over = true; __zg.kit.finishRun(); __zg.kit.next(); } });
    await pg.evaluate(() => { const b = document.querySelector('[data-again]'); if (b) b.click(); });
    await adv(0.5);
  };
  if (only.includes('views')) {
    out.push({ north: await shot(pg, `north-${tag}`), stats: await pg.evaluate(() => __zg.stats()) });
    await adv(14); // round 1 starts; packs at the far ends
    out.push({ round1: await shot(pg, `round1-${tag}`), stats: await pg.evaluate(() => __zg.stats()) });
  }
  if (only.includes('map')) {
    await pg.evaluate(() => __zg.mapUI.show()); await pg.waitForTimeout(500); await adv(0.1);
    out.push({ mapZoom: await shot(pg, `map-zoom-${tag}`) });
    await pg.evaluate(() => __zg.mapUI.hide()); await pg.waitForTimeout(500); await adv(0.1);
  }
  if (only.includes('walk')) {
    await pg.evaluate(() => __zg.walkTo('E'));
    const frames = [];
    for (let i = 0; i < 6; i++) { await adv(0.55, 9); frames.push(await shot(pg, `walk-${i}-${tag}`)); }
    await adv(1.2);
    out.push({ walk: frames, east: await shot(pg, `east-${tag}`), stats: await pg.evaluate(() => __zg.stats()) });
    await pg.evaluate(() => __zg.walkTo('N')); await adv(4);
  }
  if (only.includes('horde')) {
    await fresh();
    // a late round's horde: about 24 alive across both fields
    await pg.evaluate(() => { const r = __zg.run; r.round = 8; r.phase = 'round'; r.queue = 24; r.packCap = 6; r.tune.packGap = 0.5; r.tune.maxAlive = 24; });
    await adv(12);
    await pg.evaluate(() => { for (const z of __zg.run.zombies) if (z.state === 'walk') { const f = __zg.run.frames[z.field]; } });
    await adv(70, 30);
    const t0 = Date.now(); await adv(1 / 30); const frameMs = Date.now() - t0;
    out.push({ horde: await shot(pg, `horde-${tag}`), frameMsSoftware: frameMs, stats: await pg.evaluate(() => __zg.stats()) });
  }
  if (only.includes('traps')) {
    // zombies at the north window, a pitch onto the breaker; then the east window's gas jets
    await pg.evaluate(() => { __zg.tune.walkYdS = 30; }); await fresh(); await adv(14);
    const res = {};
    for (const win of ['N', 'E']) {
      if (win === 'E') { await pg.waitForTimeout(1800); await adv(0.2); await pg.evaluate(() => __zg.walkTo('E')); await adv(6); }
      let n = 0; while (n++ < 40 && !(await pg.evaluate(w => __zg.run.zombies.some(z => z.state === 'window' && z.target === w), win))) await adv(1);
      await pg.evaluate(() => { __zg.tune.walkYdS = 1.25; for (const w of Object.values(__zg.run.windows)) w.boards = 5; __zg.updateTarget(true); });
      await adv(0.5);
      const before = await shot(pg, `trap-${win}-0-${tag}`);
      const ok = await pg.evaluate(() => __zg.shoot(true));
      // fly until it lands, then the effect
      let t = 0; while (t++ < 30 && !(await pg.evaluate(() => !__zg.sv.flight || __zg.sv.flight.landed))) await adv(0.25);
      const frames = [before];
      for (const s of [0.15, 0.5, 0.9]) { await adv(s, 3); frames.push(await shot(pg, `trap-${win}-${frames.length}-${tag}`)); }
      res[win] = { shot: ok, armed: await pg.evaluate(w => __zg.run.windows[w].armed, win), atWindow: await pg.evaluate(w => __zg.run.zombies.filter(z => z.state === 'window' && z.target === w).length, win), frames };
      await adv(2.5);
      // re-arm at the window
      await pg.evaluate(() => { __zg.run.points = 2000; __zg.startRearm(); }); await adv(4);
      res[win].rearmed = await pg.evaluate(w => __zg.run.windows[w].armed, win);
    }
    out.push({ traps: res });
  }
  // wait until the walk ends at an item or a window
  const until = async (fn, arg2, max = 30, step = 0.8) => { let n = 0; while (n++ < max && !(await pg.evaluate(fn, arg2))) await adv(step); };
  const atItem = id => until(i => __zg.G.item === i && !__zg.G.walk, id);
  const atWin = id => until(w => __zg.G.at === w && !__zg.G.walk, id);
  if (only.includes('shop')) {
    await fresh(); await pg.evaluate(() => { __zg.run.points = 6000; }); await adv(0.2);
    await pg.evaluate(() => __zg.mapUI.show()); await pg.waitForTimeout(500); await adv(0.1);
    const res = { mapItems: await shot(pg, `shop-map-${tag}`) };
    const hits = await pg.evaluate(() => __zg.mapUI.hits().filter(h => h.kind === 'item').map(h => ({ id: h.id, w: h.r.w, h: h.r.h })));
    res.itemHits = hits.length;
    // tap the Cluster machine's icon on the map, as a player would
    const at = await pg.evaluate(() => { const h = __zg.mapUI.hits().find(o => o.id === 'm-cluster'); return h && [h.r.x + h.r.w / 2, h.r.y + h.r.h / 2]; });
    if (at) await pg.mouse.click(at[0], at[1]); await pg.waitForTimeout(450);
    const frames = []; for (let i = 0; i < 3; i++) { await adv(0.6, 9); frames.push(await shot(pg, `shop-walk-${i}-${tag}`)); }
    await adv(2);
    res.walk = frames; res.atItem = await pg.evaluate(() => ({ item: __zg.G.item, phase: __zg.kit.phase, card: !__zg.SH.card.hidden }));
    res.card = await shot(pg, `shop-card-${tag}`);
    await pg.evaluate(() => document.querySelector('.zg-shop [data-a=buy]').click()); await adv(0.3);
    res.bought = await shot(pg, `shop-bought-${tag}`);
    await pg.waitForTimeout(1000); await adv(0.2); await atWin('N'); res.back = await pg.evaluate(() => ({ at: __zg.G.at, slots: __zg.run.slots, hand: __zg.run.hand }));
    res.backView = await shot(pg, `shop-back-${tag}`);
    // a perk and the door: through to the wing
    await pg.evaluate(() => __zg.goItem('door-A')); await atItem('door-A'); res.door = await shot(pg, `shop-door-${tag}`);
    await pg.evaluate(() => __zg.buyItem()); await adv(1.4); res.doorOpen = await shot(pg, `shop-door-open-${tag}`);
    await pg.waitForTimeout(1000); await adv(0.2); await until(() => !__zg.G.walk); await pg.evaluate(() => __zg.walkTo('S')); const wf = []; for (let i = 0; i < 4; i++) { await adv(1.2, 9); wf.push(await shot(pg, `wing-walk-${i}-${tag}`)); }
    await atWin('S'); res.wingWalk = wf; res.south = await shot(pg, `south-${tag}`);
    await pg.evaluate(() => __zg.goItem('m-fire')); await atItem('m-fire'); res.fireMachine = await shot(pg, `shop-fire-${tag}`);
    await pg.evaluate(() => __zg.leaveItem()); await atWin('S');
    out.push({ shop: res });
  }
  if (only.includes('box')) {
    await fresh(); await pg.evaluate(() => { __zg.run.points = 5000; __zg.goItem('box-1'); }); await atItem('box-1');
    const res = { atBox: await shot(pg, `box-0-${tag}`) };
    await pg.evaluate(() => __zg.buyItem());
    const fr = []; for (const s of [0.6, 1.2, 1.4, 1.2]) { await adv(s, 6); await pg.waitForTimeout(50); fr.push(await shot(pg, `box-${fr.length + 1}-${tag}`)); }
    await pg.waitForTimeout(400); await adv(0.2);
    res.frames = fr; res.offer = await pg.evaluate(() => __zg.run.box.offer); res.card = await shot(pg, `box-offer-${tag}`);
    await pg.evaluate(() => __zg.takeBox()); await adv(4); res.slots = await pg.evaluate(() => __zg.run.slots);
    out.push({ box: res });
  }
  let res0 = null;
  if (only.includes('loft')) {
    await fresh(); await pg.evaluate(() => { __zg.tune.walkYdS = 6; __zg.run.points = 5000; __zg.goItem('door-B'); }); await atItem('door-B');
    res0 = await shot(pg, `loft-stairs-${tag}`);
    await pg.evaluate(() => __zg.buyItem()); await adv(2); await pg.waitForTimeout(1000); await adv(0.2); await until(() => !__zg.G.walk);
    await pg.evaluate(() => __zg.walkTo('UN')); const fr = []; for (let i = 0; i < 5; i++) { await adv(1.3, 9); fr.push(await shot(pg, `loft-walk-${i}-${tag}`)); }
    await adv(4); await pg.evaluate(() => { __zg.tune.walkYdS = 1.25; }); await adv(12);
    const res = { stairs: res0, walk: fr, scope: await shot(pg, `loft-scope-${tag}`), target: await pg.evaluate(() => __zg.G.target && Math.round(__zg.G.target.distYd)) };
    await pg.evaluate(() => __zg.mapUI.show()); await pg.waitForTimeout(500); await adv(0.1); res.map = await shot(pg, `loft-map-${tag}`);
    await pg.evaluate(() => __zg.mapUI.hide()); await pg.waitForTimeout(400);
    out.push({ loft: res });
  }
  if (only.includes('balls')) {
    // each special ball fired at a pack walking in on the Midway: frames as it works
    const res = {};
    for (const ball of BALLS_TO) {
      await pg.evaluate(() => { __zg.tune.walkYdS = 7; __zg.tune.packMin = 5; __zg.tune.packMax = 6; __zg.tune.round1 = 10; }); await fresh(); await adv(14);
      let n = 0; while (n++ < 30 && !(await pg.evaluate(() => __zg.G.target && __zg.G.target.distYd < 120 && __zg.G.target.n >= 3))) await adv(1);
      await pg.evaluate(() => { __zg.tune.walkYdS = 1.25; for (const z of __zg.run.zombies) z.speed = 1.25 * 0.9144; __zg.updateTarget(true); });
      await pg.evaluate(b => __zg.give(b), ball); await adv(0.2);
      const k0 = await pg.evaluate(() => __zg.run.stats.kills);
      await pg.evaluate(() => __zg.shoot(true));
      const fr = [];
      // just before it comes down (the Ray ball fires as it passes), then as it lands and after
      await until(() => !__zg.G.shot || __zg.G.shot.fl.t >= __zg.G.shot.landT - 1.0, null, 60, 0.2);
      fr.push(await shot(pg, `ball-${ball}-0-${tag}`));
      await until(() => !__zg.G.shot || __zg.G.shot.fl.landed || __zg.G.shot.split, null, 60, 0.1);
      const after = ball === 'mine' ? [0.5, 3, 6] : ball === 'hole' || ball === 'lure' || ball === 'sentry' || ball === 'fire' || ball === 'freeze' ? [0.4, 2.0, 4.0] : ball === 'cluster' || ball === 'seeker' ? [0.8, 0.6, 1.2] : [0.3, 0.7, 1.5];
      for (const s2 of after) { await adv(s2, 3); fr.push(await shot(pg, `ball-${ball}-${fr.length}-${tag}`)); }
      await adv(3);
      res[ball] = { frames: fr, kills: (await pg.evaluate(() => __zg.run.stats.kills)) - k0, zones: await pg.evaluate(() => __zg.run.zones.map(z => z.kind)), stats: await pg.evaluate(() => ({ calls: __zg.stats().calls, phase: __zg.kit.phase })) };
    }
    await pg.evaluate(() => { Object.assign(__zg.tune, { walkYdS: 1.25, packMin: 3, packMax: 6, round1: 6 }); });
    out.push({ balls: res });
  }
  if (only.includes('end')) {
    await pg.evaluate(() => { __zg.tune.walkYdS = 30; }); await fresh(); await adv(16);
    await pg.evaluate(() => { const r = __zg.run; for (const w of Object.values(r.windows)) w.boards = 0; r.tune.climbSecs = 0.5; });
    let tries = 0; while (!(await pg.evaluate(() => __zg.G.over)) && tries++ < 40) await adv(3);
    const frames = [];
    for (const s of [1.0, 1.6, 1.6, 2.2]) { await adv(s, 6); frames.push(await shot(pg, `end-${frames.length}-${tag}`)); }
    await adv(4); await pg.waitForTimeout(800);
    out.push({ end: frames, endScreen: await shot(pg, `endscreen-${tag}`) });
    await pg.evaluate(() => { Object.assign(__zg.tune, { walkYdS: 1.25, climbSecs: 2.5 }); });
  }
  await fresh();
  if (only.includes('play')) {
    // let packs come into view, then shoot at the target each time we can; keep the boards up
    const log = [];
    for (let k = 0; k < 400; k++) {
      const st = await pg.evaluate(() => { const r = __zg.run; return { round: r.round, phase: __zg.kit.phase, over: __zg.G.over, at: __zg.G.at, target: __zg.G.target && Math.round(__zg.G.target.distYd), boards: Object.fromEntries(Object.values(r.windows).filter(w => r.winLive(w.id)).map(w => [w.id, w.boards])), alive: r.zombies.filter(z => z.state !== 'dead').length, points: r.points }; });
      if (st.over || st.round > ROUNDS) break;
      if (st.phase === 'aim' && st.target && st.target < 230) { await pg.evaluate(() => __zg.shoot(false)); await adv(7); log.push(st); continue; }
      // a window you're not at is losing boards: go and fix it
      const low = Object.entries(st.boards).find(([id, n]) => n < 3 && id !== st.at);
      if (low && st.phase === 'aim') { await pg.evaluate(id => __zg.walkTo(id), low[0]); await adv(4); await pg.evaluate(() => __zg.startRepair()); await adv(5); continue; }
      if (st.phase === 'aim' && st.at && st.boards[st.at] < 5) { await pg.evaluate(() => __zg.startRepair()); await adv(3); continue; }
      // nothing in sight from here: try the other window
      if (st.phase === 'aim' && !st.target && st.alive) { await pg.evaluate(at => __zg.walkTo(at === 'N' ? 'E' : 'N'), st.at); await adv(4); continue; }
      if (st.phase === 'aim' && !st.alive) { await pg.evaluate(() => document.querySelector('[data-z=next]').click()); }
      await adv(4);
    }
    out.push({ play: { shots: log.length, last: log.slice(-3), end: await pg.evaluate(() => __zg.stats()) }, playShot: await shot(pg, `play-${tag}`) });
  }
  out.push({ size: tag, errors: errs.slice(0, 15) });
  await pg.close();
}
await b.close();
console.log(JSON.stringify(out, null, 1));
