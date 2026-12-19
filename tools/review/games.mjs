// Renders of the mini games for an art review: for each game, the play view with its UI, the same view clean,
// a wide view (the camera pulled back and up from where it stands), the ball in flight after an Ideal shot,
// and the payoff a few seconds later. No server needed (served straight from the repo, like page.mjs).
//   node tools/review/games.mjs [game ...] [--only=play,clean,wide,flight,land] [--tag=after] [--w=844 --h=390] [--noaim] (only the 3D view, no aim line: menu backgrounds)
// Games: zombies shape-it zombie-siege island-hopper horse shooting-gallery trouble-shooters cannon-duel carnival-derby spot-claim on-a-roll tumble-tower carnival-booth wedge-ladder golf-bowling (default: all).
// Writes tools/review/out/game_<game>_<view>[_tag].png; sheet.py --files makes a contact sheet of them.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { REPO, OUT } from './page.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

export const GAMES = ['zombies', 'shape-it', 'zombie-siege', 'island-hopper', 'horse', 'shooting-gallery', 'trouble-shooters', 'cannon-duel', 'carnival-derby', 'spot-claim', 'on-a-roll', 'tumble-tower', 'carnival-booth', 'wedge-ladder', 'golf-bowling'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const CLEAN = '.mg-tl,.mg-tr,.mg-play,.mg-result,.mg-splash,.mg-board,.st,#rotate,.mg-rotate{visibility:hidden!important}';

const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const games = args.filter(a => !a.startsWith('--')).length ? args.filter(a => !a.startsWith('--')) : GAMES;
const only = (flag('only') || 'play,clean,wide,flight,land').split(','), tag = flag('tag') ? '_' + flag('tag') : '';
const W = +(flag('w') || 844), H = +(flag('h') || 390); // --w=1600 --h=900 for the Mini games menu's background

const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
for (const g of games) {
  const t0 = Date.now(), pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  pg.on('pageerror', e => errs.push(`${g}: ${e.message}`));
  await pg.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(() => { window.__lowq = true; try { localStorage.clear(); } catch (e) { /* off */ } });
  // --screen=10x10: the projector screen's lens (ball to screen x image width, feet; src/prefs.js screenFit)
  if (flag('screen')) await pg.addInitScript(s => { const [d, w] = s.split('x').map(Number); window.__screen = { dist: d * 0.3048, width: w * 0.3048 }; }, flag('screen'));
  await pg.goto(`http://vibegolf.local/${g.replace('?', '.html?')}${g.includes('?') ? '' : '.html'}`);   // a scene: spot-claim?scene=chess
  await pg.waitForTimeout(2500);
  await pg.evaluate(() => document.querySelector('[data-go]')?.click()); await pg.waitForTimeout(1500);
  await pg.evaluate(() => __advance(1.5, 3));
  const shot = async v => { if (only.includes(v)) await pg.screenshot({ path: path.join(OUT, `game_${g.replace(/[?=&]/g, '_')}_${v}${tag}.png`) }); };
  await shot('play');
  const cost = await pg.evaluate(() => { // draws, triangles and software frame time of the play view
    const R = __world.renderer, info = R.info; info.autoReset = false; info.reset(); R.render(__world.scene, __world.camera);
    const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
    const gl = R.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 4; i++) { R.render(__world.scene, __world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { calls, tris, ms: Math.round((performance.now() - t) / 4) };
  });
  const style = await pg.addStyleTag({ content: CLEAN });
  if (args.includes('--noaim')) { // nothing but the 3D view (no corner maps, no HUD)
    await pg.addStyleTag({ content: 'body *{visibility:hidden!important}' });
    await pg.evaluate(() => __world.renderer.domElement.style.setProperty('visibility', 'visible', 'important'));
  }
  if (args.includes('--noaim')) await pg.evaluate(() => { // hide the aim line and its marker (for menu backgrounds)
    const R = __world.renderer, orig = R.render.bind(R);
    R.render = (s, cam) => { s.traverse(o => { if ((o.isLine2 && o.renderOrder === 3) || (o.isSprite && o.renderOrder === 6)) o.visible = false; }); orig(s, cam); };
    __advance(0);
  });
  await shot('clean');
  if (only.includes('wide')) {
    await pg.evaluate(() => { // the game re-places its camera every frame, so hold the wide pose at render time
      const c = __world.camera, f = new THREE.Vector3(); c.getWorldDirection(f); f.y = 0; f.normalize();
      let to = c.position.clone().addScaledVector(f, -14).add(new THREE.Vector3(0, 9, 0)), R = __world.renderer, orig = R.render.bind(R);
      if (window.__widePose) { to = new THREE.Vector3(...__widePose.pos); f.set(...__widePose.look).sub(to).normalize(); } // a game inside a building names its own
      window.__wideFrom = c.position.clone(); window.__unwide = () => { R.render = orig; };
      R.render = (s, cam) => { if (cam === c && window.__wideHide) s.traverse(o => { if (__wideHide(o)) o.visible = false; }); if (cam === c) { cam.position.copy(to); if (window.__widePose) { cam.up.set(0, 1, 0); cam.lookAt(...__widePose.look); if (__widePose.fov && cam.fov !== __widePose.fov) { cam.fov = __widePose.fov; cam.updateProjectionMatrix(); } } cam.updateMatrixWorld(); } orig(s, cam); };
      __advance(0);
    });
    await pg.waitForTimeout(400);
    await shot('wide');
    await pg.evaluate(() => { __unwide(); __world.camera.position.copy(window.__wideFrom); __advance(0); });
  }
  await style.evaluate(s => s.remove());
  if (only.includes('flight') || only.includes('land')) {
    await pg.evaluate(() => document.querySelector('.st-ideal')?.click());
    await pg.evaluate(() => __advance(1.4, 2)); await pg.addStyleTag({ content: CLEAN }); await shot('flight');
    await pg.evaluate(() => __advance(5, 3)); await shot('land');
  }
  console.log(g, 'done', Math.round((Date.now() - t0) / 1000) + 's', `| ${cost.calls} draws, ${Math.round(cost.tris / 1000)}k triangles, ${cost.ms} ms a frame`);
  await pg.close();
}
console.log('errors', JSON.stringify(errs));
await b.close();
