// The Shooting Gallery's headless check (claude/brief-shooting-gallery.md, "Process" 1 and "Checks"): the tee view at
// phone sizes and desktop (with the UI, and clean), over the shoulder, from above, an Ideal shot into a target, a
// same-room claim, and the draw cost. No server needed (served straight from the repo, like tools/review/page.mjs).
//   node tools/gallery/check.mjs [--scene=backwoods|oldwest] [--only=start,tee,ui,shoulder,above,shot,room] [--sizes=844x390,667x375,1280x720]
// Writes tools/gallery/out/<view>[-<w>x<h>].png.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SCENE = (process.argv.slice(2).find(a => a.startsWith('--scene=')) || '=backwoods').split('=')[1];   // backwoods | oldwest
const OUT = path.join(REPO, 'tools/gallery/out', SCENE === 'backwoods' ? '' : SCENE);
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const only = (flag('only') || 'tee,ui,shoulder,above,shot,room').split(',');
const sizes = (flag('sizes') || '844x390,667x375,1280x720').split(',').map(s => s.split('x').map(Number));
const CLEAN = '.mg-tl,.mg-tr,.mg-play,.mg-result,.mg-splash,.mg-board,.mg-pics,.st,#rotate,.mg-rotate{visibility:hidden!important}';

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
async function open(w, h, players = 1) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.setDefaultTimeout(1200000);
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await pg.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(() => {
    window.__lowq = true; try { localStorage.clear(); localStorage.setItem('vibegolf.testMode', 'true'); } catch (e) { /* off */ }
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => raf(t => { if (window.__freeze) window.requestAnimationFrame(cb); else cb(t); });
  });
  await pg.goto(`http://vibegolf.local/shooting-gallery.html?test=1&scene=${SCENE}`); await pg.waitForTimeout(2500);
  if (players > 1) for (let k = 1; k < players; k++) await pg.evaluate(() => [...document.querySelectorAll('button')].find(x => /add player|\+ player|add/i.test(x.textContent))?.click());
  if (only.includes('start') && players === 1) await pg.screenshot({ path: path.join(OUT, `start-${w}x${h}.png`) });   // the start screen, with the scene choice
  await pg.evaluate(() => document.querySelector('[data-go]')?.click()); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { window.__freeze = true; __advance(1.0); });
  return pg;
}
const hold = (pg, pose) => pg.evaluate(p => {
  const c = __world.camera, R = __world.renderer; if (!window.__orig) window.__orig = R.render.bind(R);
  R.render = (s, cam) => { if (cam === c && p) { c.position.set(...p.pos); c.up.set(0, 1, 0); c.lookAt(...p.look); c.fov = p.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); } window.__orig(s, cam); };
  R.render(__world.scene, c);
}, pose);
const cost = pg => pg.evaluate(() => {
  const R = __world.renderer, info = R.info; info.autoReset = false; info.reset(); R.render(__world.scene, __world.camera);
  const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
  const gl = R.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 3; i++) { R.render(__world.scene, __world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { calls, tris, ms: Math.round((performance.now() - t) / 3) };
});
const shot = (pg, name) => pg.screenshot({ path: path.join(OUT, name + '.png') });

for (const [w, h] of sizes) {
  const t0 = Date.now(), pg = await open(w, h);
  if (only.includes('ui')) await shot(pg, `ui-${w}x${h}`);
  if (w === sizes[0][0]) console.log('draw cost, tee view', JSON.stringify(await cost(pg)));
  const style = await pg.addStyleTag({ content: CLEAN });
  if (only.includes('tee')) await shot(pg, `tee-${w}x${h}`);
  if (w === sizes[0][0]) {
    if (only.includes('shoulder')) { await hold(pg, { pos: [-3.2, 2.9, 3.6], look: [4, 2, -40], fov: 55 }); await shot(pg, 'shoulder'); }
    if (only.includes('above')) { await hold(pg, { pos: [0, 230, 40], look: [0, 0, -110], fov: 55 }); await shot(pg, 'above'); }
    await hold(pg, null);
    if (only.includes('shot')) {
      await style.evaluate(s => s.remove());
      const r = await pg.evaluate(() => { __sg.pickTarget(__sg.G.lay.targets.findIndex(t => t.name === 'Raccoon')); __advance(0.1); document.querySelector('.st-ideal')?.click(); return __sg.G.shot && __sg.G.shot.hit; });
      console.log('Ideal at the raccoon:', r && (r.kind === 'target' ? 'hit ' + r.i + (r.bull ? ' (dot)' : '') : r.what));
      await pg.evaluate(() => __advance(1.5)); await shot(pg, 'shot-flight');
      await pg.evaluate(() => __advance(1.5)); await shot(pg, 'shot-hit');
      await pg.evaluate(() => __advance(3)); await shot(pg, 'shot-after');
    }
  }
  await pg.close(); console.log(`${w}x${h}`, Math.round((Date.now() - t0) / 1000) + 's');
}
if (only.includes('room')) {
  const pg = await open(sizes[0][0], sizes[0][1], 2);
  const n = await pg.evaluate(() => __sg.G.players.length);
  console.log('players', n);
  for (let k = 0; k < 3; k++) {
    await pg.evaluate(() => { __sg.pickTarget(__sg.G.lay.targets.findIndex(t => t.name === 'Campfire')); __advance(0.1); document.querySelector('.st-ideal')?.click(); });
    await pg.evaluate(() => __advance(6)); await pg.waitForTimeout(3500);
    console.log('room swing', k, await pg.evaluate(() => ({ owner: __sg.G.race.owner[23], locked: __sg.G.race.locked[23], scores: __sg.G.players.map(p => p.score), cur: __kit.current })));
  }
  await shot(pg, 'room');
  await pg.close();
}
console.log('errors', JSON.stringify(errs));
await b.close();
