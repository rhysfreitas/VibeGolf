// Tumble Tower: render the game and play it headlessly (no server needed).
//   node tools/tumble/check.mjs [--scene=mine|ice|yard] [--sizes=844x390,667x375,1280x800] [--views=start,play,clean,wide,fall] [--play] [--race]
// Pictures go to tools/review/out/tumble_<view>_<size>.png. --play plays a run with Ideal swings and prints each ball;
// --race plays a race against Grub. The fall view stops a tumble part way, with the camera in close.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/json' };
const args = process.argv.slice(2), flag = (k, d) => ((args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d);
const SCENE = flag('scene', 'mine'), TAG = SCENE === 'mine' ? '' : SCENE + '_';
const sizes = flag('sizes', '844x390').split(',').map(s => s.split('x').map(Number)), views = flag('views', 'start,play,clean,fall').split(',');
const b = await chromium.launch({ channel: fs.existsSync('/usr/bin/google-chrome') ? 'chrome' : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
async function open(W, H, init = () => {}) {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  pg.on('pageerror', e => errs.push(`${e.message} ${(e.stack || '').split('\n')[1] || ''}`));
  pg.on('console', m => { if (m.type() === 'error' && !/fonts|favicon|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
  await pg.addInitScript(() => { window.__lowq = true; window.__endingMs = 300; try { localStorage.clear(); } catch (e) { /* off */ } });
  await pg.addInitScript(init);
  await pg.goto('http://vibegolf.local/tumble-tower.html?scene=' + SCENE); await pg.waitForFunction(() => window.__advance && window.__kit, null, { timeout: 120000 }); await pg.waitForTimeout(800);
  return pg;
}
const start = pg => pg.evaluate(() => { const b2 = [...document.querySelectorAll('.mg-go')].find(x => /start/i.test(x.textContent)); b2.click(); });
const ready = pg => pg.evaluate(async () => { for (let k = 0; k < 200 && !(__tt.G.step === 'ready' && __kit.phase === 'aim') && !__tt.G.ended; k++) { __advance(0.5, 0); await new Promise(r => setTimeout(r, 20)); } });
for (const [W, H] of sizes) {
  const pg = await open(W, H), name = v => path.join(OUT, `tumble_${TAG}${v}_${W}x${H}.png`);
  if (views.includes('start')) { await pg.evaluate(() => __advance(0.5, 3)); await pg.screenshot({ path: name('start') }); }
  await start(pg); await ready(pg); await pg.evaluate(() => __advance(0.5, 3));
  if (views.includes('play')) await pg.screenshot({ path: name('play') });
  const cost = await pg.evaluate(() => { const R = __world.renderer, info = R.info; info.autoReset = false; info.reset(); R.render(__world.scene, __world.camera); const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
    const gl = R.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 3; i++) { R.render(__world.scene, __world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { calls, tris, ms: Math.round((performance.now() - t) / 3) }; });
  const over = await pg.evaluate(() => { const r = document.querySelector('.tt-panel').getBoundingClientRect(), p = document.querySelector('.mg-prompt').getBoundingClientRect(); return { panel: [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)], prompt: [Math.round(p.left), Math.round(p.top), Math.round(p.right), Math.round(p.bottom)], scroll: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight }; });
  console.log(`${W}x${H}: ${cost.calls} draws, ${Math.round(cost.tris / 1000)}k triangles, ${cost.ms} ms a frame; panel ${over.panel}, prompt ${over.prompt}, overflow ${over.scroll}`);
  if (views.includes('fall')) {
    // the best way in, Ideal; stop part way through the fall, camera in close
    await pg.evaluate(async () => { __tt.launch(__tt.solveNow().ball, 'Ideal'); for (let k = 0; k < 120 && __tt.G.step !== 'tumble'; k++) __advance(0.1, 0); __advance(1.1, 2); });
    await pg.screenshot({ path: name('fall') });
    await pg.evaluate(async () => { for (let k = 0; k < 40 && __tt.G.step === 'tumble'; k++) __advance(0.25, 0); __advance(0.3, 2); });
    await pg.screenshot({ path: name('after') });
  }
  if (views.includes('flee')) {
    // play the best way in until goblins give up and run, and catch them running off (frames flee-1..3)
    const got = await pg.evaluate(async () => { const { G } = __tt;
      for (let n = 0; n < 30 && !G.ended; n++) {
        for (let k = 0; k < 300 && !(G.step === 'ready' && __kit.phase === 'aim') && !G.ended; k++) { __advance(0.25, 0); await new Promise(r => setTimeout(r, 5)); }
        __tt.launch(__tt.solveNow().ball, 'Ideal');
        for (let k = 0; k < 400 && G.step !== 'flee' && G.step !== 'back' && !G.ended; k++) __advance(0.1, 0);
        if (G.step === 'flee') return { n, runners: G.flee.run.length, splash: document.querySelector('.mg-splash')?.textContent || '' };
      } return null; });
    console.log('flee:', JSON.stringify(got));
    if (got) for (const [i, t] of [[1, 0.5], [2, 0.6], [3, 0.5]]) { await pg.evaluate(t => __advance(t, 1), t); await pg.waitForTimeout(i === 1 ? 150 : 0); await pg.screenshot({ path: name('flee-' + i) }); }
  }
  if (views.includes('creature')) {      // a portrait of the scene's creature: the camera 9 m in front of the first one on the build
    await ready(pg); await pg.addStyleTag({ content: 'body > *:not(#stage){visibility:hidden!important}' });
    await pg.evaluate(() => { const C = __tt.G.cur, o = C.view.meshes.find((m, i) => C.S.pieces[i].m === 'goblin'), p = new THREE.Vector3(); o.getWorldPosition(p); __world.mark(null);
      window.__pose = { pos: [p.x - 3.5, p.y + 1.8, p.z + 9], look: [p.x, p.y + 0.2, p.z], fov: 24, glide: 1 }; __advance(0.1); });
    await pg.screenshot({ path: name('creature') }); }
  if (views.includes('clean')) { await ready(pg); await pg.addStyleTag({ content: 'body > *:not(#stage){visibility:hidden!important}' }); await pg.evaluate(() => { __world.mark(null); __advance(0); }); await pg.screenshot({ path: name('clean') }); }
  if (views.includes('wide')) { await pg.evaluate(() => { const R = __world.renderer, o = R.render.bind(R); R.render = (s, cam) => { cam.position.set(...__widePose.pos); cam.fov = __widePose.fov; cam.updateProjectionMatrix(); cam.lookAt(...__widePose.look); o(s, cam); }; __advance(0); }); await pg.screenshot({ path: name('wide') }); }
  await pg.close();
}
async function play(pg, max) {
  return pg.evaluate(async max => { const { G } = __tt, log = []; let n = 0;
    const wait = async c => { for (let k = 0; k < 300 && c(); k++) { __advance(0.25, 0); await new Promise(r => setTimeout(r, 10)); } };
    while (!G.ended && n < max) {
      await wait(() => !(G.step === 'ready' && __kit.phase === 'aim') && !G.ended); if (G.ended) break;
      const C = G.cur, before = C.sim.left().length, way = __tt.TL.wayName(C.S.pieces[G.target]); __tt.launch(__tt.solveNow().ball, 'Ideal'); n++;
      await wait(() => G.step !== 'back' && !G.ended); log.push(`${C.B.id}@${C.pad.id} ${way}: ${before - C.sim.left().length} out${C.sim.left().length ? '' : ' CLEAR'}`);
      await wait(() => G.step === 'back' && !G.ended);
    }
    return { swings: n, cleared: G.cleared, bank: G.bank, ended: G.ended, cpu: G.cpu ? G.cpu.cleared : null, log }; }, max);
}
if (args.includes('--play')) {
  const pg = await open(844, 390, () => { window.__testMode = true; }); await start(pg);
  const res = await play(pg, 18); console.log('run:', JSON.stringify(res, null, 1)); await pg.screenshot({ path: path.join(OUT, `tumble_${TAG}run_844x390.png`) });
  await pg.evaluate(() => __tt.end()); await pg.waitForTimeout(900); await pg.evaluate(() => __advance(1)); await pg.screenshot({ path: path.join(OUT, `tumble_${TAG}end_844x390.png`) }); await pg.close();
}
if (args.includes('--race')) {
  const pg = await open(844, 390, () => { window.__testMode = true; }); await pg.evaluate(() => document.querySelector('[data-opt="mode"][data-val="race"]').click()); await start(pg);
  const res = await play(pg, 20); console.log('race:', JSON.stringify(res, null, 1)); await pg.screenshot({ path: path.join(OUT, `tumble_${TAG}race_844x390.png`) }); await pg.close();
}
console.log('errors', JSON.stringify(errs, null, 1)); await b.close(); process.exit(errs.length ? 1 : 0);
