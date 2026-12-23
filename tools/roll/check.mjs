// On a Roll: render the game and play a little, headlessly (no server needed).
//   node tools/roll/check.mjs [--scene=snow|pinball|hamster] [--sizes=844x390,667x375,1280x800] [--views=play,clean,wide,seat1,start,bank] [--play] [--screen=9x12]
// Pictures go to tools/review/out/roll_<view>_<size>.png. --play plays a run with Ideal swings beside the computer
// partner and a two-player game in turns, and prints how each went.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/json' };
const args = process.argv.slice(2), flag = (k, d) => ((args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d);
const SCENE = flag('scene', ''), TAG = SCENE ? SCENE + '_' : '';
const SCR = flag('screen', ''), SCREEN = SCR ? SCR.split('x').map(v => v * 0.3048) : null; // the projector: feet away x feet wide
const sizes = flag('sizes', '844x390').split(',').map(s => s.split('x').map(Number)), views = flag('views', 'play,clean,wide').split(',');
const b = await chromium.launch({ channel: fs.existsSync('/usr/bin/google-chrome') ? 'chrome' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
async function open(W, H, init = () => {}) {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  pg.on('pageerror', e => errs.push(`${e.message} ${(e.stack || '').split('\n')[1] || ''}`));
  await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
  await pg.addInitScript(() => { window.__lowq = true; window.__endingMs = 300; try { localStorage.clear(); } catch (e) { /* off */ } });
  if (SCREEN) await pg.addInitScript(q => { window.__screen = { dist: q[0], width: q[1] }; }, SCREEN);
  await pg.addInitScript(init);
  await pg.goto('http://vibegolf.local/on-a-roll.html' + (SCENE ? '?scene=' + SCENE : '')); await pg.waitForFunction(() => window.__advance && window.__kit, null, { timeout: 120000 }); await pg.waitForTimeout(800);
  return pg;
}
const start = pg => pg.evaluate(() => { const b2 = [...document.querySelectorAll('.mg-go')].find(x => /start/i.test(x.textContent)); b2.click(); });
for (const [W, H] of sizes) {
  const pg = await open(W, H), name = v => path.join(OUT, `roll_${TAG}${SCREEN ? 'screen_' : ''}${v}_${W}x${H}.png`);
  if (views.includes('start')) { await pg.evaluate(() => __advance(0.5, 3)); await pg.screenshot({ path: name('start') }); }
  if (args.includes('--errors')) { console.log(JSON.stringify(errs)); }
  await start(pg); await pg.waitForTimeout(600); await pg.evaluate(() => __advance(1, 3));
  if (views.includes('play')) await pg.screenshot({ path: name('play') });
  const cost = await pg.evaluate(() => { const R = __world.renderer, info = R.info; info.autoReset = false; info.reset(); R.render(__world.scene, __world.camera); const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
    const gl = R.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 3; i++) { R.render(__world.scene, __world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { calls, tris, ms: Math.round((performance.now() - t) / 3) }; });
  const over = await pg.evaluate(() => { const r = document.querySelector('.roll-map').getBoundingClientRect(), p = document.querySelector('.mg-prompt').getBoundingClientRect(); return { map: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], prompt: [Math.round(p.left), Math.round(p.top), Math.round(p.right)], scroll: document.documentElement.scrollWidth > innerWidth }; });
  console.log(`${W}x${H}: ${cost.calls} draws, ${Math.round(cost.tris / 1000)}k triangles, ${cost.ms} ms a frame; map ${over.map}, prompt ${over.prompt}, overflow ${over.scroll}`);
  await pg.addStyleTag({ content: 'body > *:not(#stage){visibility:hidden!important}' });
  await pg.evaluate(() => { __world.aim(null); __advance(0); });
  if (views.includes('clean')) await pg.screenshot({ path: name('clean') });
  // the snowball rolled hard at the right-hand bank, caught at its highest (it should sit on the slope, not in it)
  if (views.includes('bank')) { await pg.evaluate(() => { const g = __roll.G.game; Object.assign(g.ball, { x: 48, d: 150, vx: 7.5, vd: 0 }); let top = 0; for (let i = 0; i < 60; i++) { __advance(0.05); if (g.ball.vx < 0) break; } __advance(0); }); await pg.screenshot({ path: name('bank') }); }
  if (views.includes('seat1')) { await pg.evaluate(() => { __world.setSeat(1); __advance(0); }); await pg.screenshot({ path: name('seat1') }); await pg.evaluate(() => { __world.setSeat(0); }); }
  if (views.includes('wide')) { await pg.evaluate(() => { const R = __world.renderer, o = R.render.bind(R); R.render = (s, cam) => { cam.position.set(...__widePose.pos); cam.up.set(0, 1, 0); cam.fov = __widePose.fov || cam.fov; cam.updateProjectionMatrix(); cam.lookAt(...__widePose.look); cam.updateMatrixWorld(); o(s, cam); }; __advance(0); }); await pg.screenshot({ path: name('wide') }); }
  await pg.close();
}
if (args.includes('--play')) {
  // you and the computer partner: Ideal swings at whatever the game suggests, for a few minutes of the clock
  let pg = await open(844, 390, () => { window.__testMode = true; }); await start(pg); await pg.waitForTimeout(400);
  let res = await pg.evaluate(async () => { const { G } = __roll; let n = 0; const kinds = {};
    while (!G.ended && n < 30) { if (__kit.phase === 'aim' && !false) { __roll.launch(__roll.solveNow().ball, 'Ideal'); n++; } __advance(1, 0); await new Promise(r => setTimeout(r, 30));
      for (let k = 0; k < 60 && __kit.phase !== 'aim' && !G.ended; k++) { __advance(0.5, 0); await new Promise(r => setTimeout(r, 30)); } __advance(4, 0); }
    const g = G.game; for (const p of g.players) kinds[p.name] = { swings: p.swings, hits: p.hits, shoves: p.shoves, misses: p.misses, through: p.through };
    return { swings: n, rings: g.rings, t: Math.round(g.t), left: Math.round(g.clock - g.t), ended: G.ended, kinds }; });
  console.log('with the partner:', JSON.stringify(res)); await pg.screenshot({ path: path.join(OUT, 'roll_after_844x390.png') });
  await pg.evaluate(() => __roll.end()); await pg.waitForTimeout(900); await pg.screenshot({ path: path.join(OUT, 'roll_end_844x390.png') }); await pg.close();
  // solo: no partner (the start screen's Partner option set to Solo)
  pg = await open(844, 390, () => { window.__testMode = true; }); await pg.evaluate(() => document.querySelector('[data-opt="partner"][data-val="none"]').click()); await start(pg); await pg.waitForTimeout(400);
  res = await pg.evaluate(async () => { const { G } = __roll; let n = 0;
    while (!G.ended && n < 24) { if (__kit.phase === 'aim') { __roll.launch(__roll.solveNow().ball, 'Ideal'); n++; } __advance(1, 0); await new Promise(r => setTimeout(r, 30));
      for (let k = 0; k < 60 && __kit.phase !== 'aim' && !G.ended; k++) { __advance(0.5, 0); await new Promise(r => setTimeout(r, 30)); } __advance(4, 0); }
    const g = G.game; return { players: g.players.length, partner: !!G.partner, swings: n, rings: g.rings, walls: g.players[0].walls, t: Math.round(g.t), left: Math.round(g.clock - g.t) }; });
  console.log('solo:', JSON.stringify(res)); await pg.screenshot({ path: path.join(OUT, 'roll_solo_844x390.png') }); await pg.close();
  // two players in turns: ledge A, then ledge B
  pg = await open(844, 390, () => { window.__testMode = true; try { localStorage.setItem('vibegolf.players', JSON.stringify(['Ann', 'Bo'])); } catch (e) { /* off */ } }); await start(pg); await pg.waitForTimeout(400);
  res = await pg.evaluate(async () => { const { G } = __roll; let n = 0; const who = [];
    while (!G.ended && n < 10) { if (__kit.phase === 'aim') { who.push(`${__kit.current}@${G.seat}`); __roll.launch(__roll.solveNow().ball, 'Ideal'); n++; } for (let k = 0; k < 80 && (__kit.phase !== 'aim' || (k < 6)) && !G.ended; k++) { __advance(0.5, 0); await new Promise(r => setTimeout(r, 30)); } }
    const g = G.game; return { live: G.live, swings: n, order: who.join(' '), rings: g.rings, t: Math.round(g.t) }; });
  console.log('two in turns:', JSON.stringify(res)); await pg.screenshot({ path: path.join(OUT, 'roll_turns_844x390.png') }); await pg.close();
}
console.log('errors', JSON.stringify(errs, null, 1)); await b.close(); process.exit(errs.length ? 1 : 0);
