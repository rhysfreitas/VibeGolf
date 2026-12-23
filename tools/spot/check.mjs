// Spot Claim: render each scene in the game and play a little, headlessly.
//   node tools/spot/check.mjs [--scenes=table,tourney,chess] [--sizes=844x390,...] [--views=play,clean,claim,wide] [--screen=9x12] [--play]
// Pictures go to tools/review/out/spot_<scene>_<view>_<size>.png. --play also plays a game against the computer with
// Ideal swings, and a three-player game in turns, and prints how each ended.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/json', '.webp': 'image/webp', '.bin': 'application/octet-stream' };
const args = process.argv.slice(2), flag = (k, d) => ((args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d);
const scenes = flag('scenes', 'table,tourney,chess').split(','), sizes = flag('sizes', '844x390').split(',').map(s => s.split('x').map(Number)), views = flag('views', 'play,clean,wide').split(',');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
async function open(scene, W, H, init = () => {}) {
  const pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  pg.on('pageerror', e => errs.push(`${scene}: ${e.message} ${(e.stack || '').split('\n')[1] || ''}`));
  await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
  await pg.addInitScript(() => { window.__lowq = true; window.__endingMs = 300; try { localStorage.clear(); } catch (e) { /* off */ } });
  await pg.addInitScript(init);
  await pg.goto(`http://vibegolf.local/spot-claim.html?scene=${scene}${flag('screen', '') ? '&screen=' + flag('screen', '') : ''}`); await pg.waitForFunction(() => window.__advance && window.__kit, null, { timeout: 120000 }); await pg.waitForTimeout(800);
  return pg;
}
const start = pg => pg.evaluate(() => { const b2 = [...document.querySelectorAll('.mg-go')].find(x => /start/i.test(x.textContent)); b2.click(); });
for (const scene of scenes) for (const [W, H] of sizes) {
  const pg = await open(scene, W, H), name = v => path.join(OUT, `spot_${scene}_${v}_${W}x${H}.png`);
  await start(pg); await pg.waitForTimeout(600); await pg.evaluate(() => __advance(1, 3));
  if (views.includes('play')) await pg.screenshot({ path: name('play') });
  const cost = await pg.evaluate(() => { const R = __world.renderer, info = R.info; info.autoReset = false; info.reset(); R.render(__world.scene, __world.camera); const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
    const gl = R.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 3; i++) { R.render(__world.scene, __world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { calls, tris, ms: Math.round((performance.now() - t) / 3) }; });
  const over = await pg.evaluate(() => { const r = document.querySelector('.sc-board').getBoundingClientRect(), p = document.querySelector('.mg-prompt').getBoundingClientRect(); return { board: [Math.round(r.right), Math.round(r.bottom)], prompt: [Math.round(p.left), Math.round(p.top)], vw: innerWidth, vh: innerHeight, scroll: document.documentElement.scrollWidth > innerWidth }; });
  console.log(`${scene} ${W}x${H}: ${cost.calls} draws, ${Math.round(cost.tris / 1000)}k triangles, ${cost.ms} ms a frame; board ends ${over.board}, overflow ${over.scroll}`);
  await pg.evaluate(() => { __world.show([-1, 0, 2, 1, 0, -1, 3, -1, 1], null); __advance(1, 3); });
  await pg.addStyleTag({ content: 'body > *:not(#stage){visibility:hidden!important}' });
  await pg.evaluate(() => { const R = __world.renderer, orig = R.render.bind(R); window.__orig = orig; R.render = (s, c) => { s.traverse(o => { if ((o.isLine2 && o.renderOrder === 3) || (o.isSprite && o.renderOrder === 6)) o.visible = false; }); orig(s, c); }; __advance(0); });
  if (views.includes('clean')) await pg.screenshot({ path: name('clean') });
  // a spot changing hands (three moments), and the winning line
  if (views.includes('claim')) { await pg.evaluate(() => { __world.aim(7); __advance(1, 3); __world.show([-1, 0, 2, 1, 0, -1, 3, 0, 1], null); __world.claim(7, 0, -1); __world.show([-1, 0, 0, 1, 0, -1, 3, 0, 1], null); __world.claim(2, 0, 2); }); for (const k of [1, 2, 3]) { await pg.evaluate(() => __advance(0.17, 1)); await pg.screenshot({ path: name('claim' + k) }); }
    await pg.evaluate(() => { __world.aim(null); __world.show([-1, 0, 0, 1, 0, -1, 3, 0, 1], [1, 4, 7]); __world.finish([1, 4, 7], 0); __advance(0.6, 1); }); await pg.screenshot({ path: name('win') }); await pg.evaluate(() => { __world.finish(null); __world.show([-1, 0, 2, 1, 0, -1, 3, -1, 1], null); __advance(1, 3); }); }
  // --pose=x,y,z,lx,ly,lz[,fov]: one more render from any camera, in seat 0's frame (to look closely at a piece of scenery)
  if (flag('pose', '')) { const P = flag('pose', '').split(',').map(Number); await pg.evaluate(P => { __world.setSeat(0); const R = __world.renderer, o = R.render.bind(R); R.render = (s, cam) => { cam.position.set(P[0], P[1], P[2]); cam.up.set(0, 1, 0); cam.fov = P[6] || 50; cam.updateProjectionMatrix(); cam.lookAt(P[3], P[4], P[5]); cam.updateMatrixWorld(); o(s, cam); }; }, P);
    await pg.evaluate(() => __advance(0.2)); await pg.waitForTimeout(250); await pg.evaluate(() => { const c = __world.renderer.domElement; for (const e of document.querySelectorAll("body *")) if (!e.contains(c) && !c.contains(e)) e.style.visibility = "hidden"; }); await pg.screenshot({ path: name("pose") }); await pg.close(); continue; }
  if (views.includes('wide')) { await pg.evaluate(() => { __world.setSeat(0); const c = __world.camera, R = __world.renderer, o = R.render; R.render = (s, cam) => { cam.position.set(...__widePose.pos); cam.up.set(0, 1, 0); cam.lookAt(...__widePose.look); cam.updateMatrixWorld(); o(s, cam); }; __advance(0); void c; }); await pg.screenshot({ path: name('wide') }); }
  await pg.close();
}
if (args.includes('--play')) for (const scene of scenes) {
  // against the computer, Ideal swings at whatever the game suggests
  let pg = await open(scene, 844, 390, () => { window.__testMode = true; }); await start(pg); await pg.waitForTimeout(400);
  let res = await pg.evaluate(async () => { const { G, SL } = __sc; let n = 0;
    while (!G.ended && n < 40) { if (__kit.phase === 'aim') { __sc.launch(__sc.solveNow().ball, 'Ideal'); n++; } __advance(2, 0); await new Promise(r => setTimeout(r, 30)); for (let k = 0; k < 60 && __kit.phase !== 'aim' && !G.ended; k++) { __advance(0.5, 0); await new Promise(r => setTimeout(r, 30)); } }
    __advance(1, 0); await new Promise(r => setTimeout(r, 700)); const g = G.game; return { swings: n, winner: g.winner >= 0 ? g.players[g.winner].name : 'draw', by: g.by, own: g.own.join(''), t: Math.round(g.t), end: !document.querySelector('[data-r="endScr"]').hidden }; });
  console.log(`${scene} vs computer:`, JSON.stringify(res)); await pg.screenshot({ path: path.join(OUT, `spot_${scene}_end.png`) }); await pg.close();
  // three players in turns
  pg = await open(scene, 844, 390, () => { window.__testMode = true; try { localStorage.setItem('vibegolf.players', JSON.stringify(['Ann', 'Bo', 'Cy'])); } catch (e) { /* off */ } }); await start(pg); await pg.waitForTimeout(400);
  res = await pg.evaluate(async () => { const { G } = __sc; let n = 0; const who = [];
    while (!G.ended && n < 60) { if (__kit.phase === 'aim') { who.push(__kit.current); __sc.launch(__sc.solveNow().ball, 'Ideal'); n++; } for (let k = 0; k < 80 && (__kit.phase !== 'aim' || who[who.length - 1] === __kit.current && k < 12) && !G.ended; k++) { __advance(0.5, 0); await new Promise(r => setTimeout(r, 30)); } }
    await new Promise(r => setTimeout(r, 700)); const g = G.game; return { live: G.live, swings: n, order: who.slice(0, 7).join(''), winner: g.winner >= 0 ? g.players[g.winner].name : 'draw', by: g.by, own: g.own.join('') }; });
  console.log(`${scene} three in turns:`, JSON.stringify(res)); await pg.close();
}
console.log('errors', JSON.stringify(errs, null, 1)); await b.close(); process.exit(errs.length ? 1 : 0);
