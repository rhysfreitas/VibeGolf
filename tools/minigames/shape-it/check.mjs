// Headless checks of Shape It's scenes (claude/brief-shape-it-scenes.md): the tee view of each scene at phone and
// desktop sizes on every difficulty, an Ideal shot in flight and its payoff, and the draw cost. No server needed.
//   node tools/minigames/shape-it/check.mjs [--scenes=bay,fiesta,fountains] [--sizes=844x390,667x375,1280x720]
//        [--diffs=beginner,amateur,pro,tour] [--only=tee,flight,payoff,wide,start] [--shots=n] [--tag=x]
// Writes tools/minigames/shape-it/out/<scene>_<diff>_<w>x<h>_<view>[_tag].png and prints draws, triangles, frame ms.
// --shots=n plays n Ideal shots through to the end of each and prints the gates (a quick round).
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out'); fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webmanifest': 'application/json' };
const args = process.argv.slice(2), flag = (k, d) => (args.find(a => a.startsWith(`--${k}=`)) || `=${d}`).split('=')[1];
const scenes = flag('scenes', 'fiesta,fountains').split(','), sizes = flag('sizes', '844x390').split(',').map(s => s.split('x').map(Number));
const diffs = flag('diffs', 'amateur').split(','), only = flag('only', 'tee,flight,payoff').split(','), tag = flag('tag', '') ? '_' + flag('tag', '') : '';
const shots = +flag('shots', 0);
const CLEAN = '.mg-tl,.mg-tr,.mg-play,.mg-result,.mg-splash,.mg-board,.st,#rotate,.mg-rotate,#pics{visibility:hidden!important}';

const exe = ['/opt/pw-browsers/chromium-1243/chrome-linux64/chrome'].find(f => fs.existsSync(f));
const b = await chromium.launch({ executablePath: exe, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs = [];
for (const sc of scenes) for (const [W, H] of sizes) for (const d of diffs) {
  const t0 = Date.now(), pg = await b.newPage({ viewport: { width: W, height: H } }); pg.setDefaultTimeout(900000);
  pg.on('pageerror', e => errs.push(`${sc}: ${e.message}`)); pg.on('console', m => { if (m.type() === 'error') errs.push(`${sc} console: ${m.text().slice(0, 200)}`); });
  await pg.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(dd => { let sd = 12345; Math.random = () => ((sd = Math.imul(sd ^ (sd >>> 15), 2246822507) + 0x6d2b79f5 >>> 0) >>> 8) / 16777216; window.__lowq = true; try { localStorage.clear(); localStorage.setItem('vibegolf.mg.shape-it.diff', JSON.stringify(dd)); } catch (e) { /* off */ } }, d);
  await pg.goto(`http://vibegolf.local/shape-it.html?scene=${sc}`); await pg.waitForTimeout(2500);
  if (!await pg.evaluate(() => !!window.__advance)) { await pg.waitForTimeout(8000); if (!await pg.evaluate(() => !!window.__advance)) { console.log(sc, 'did not load', JSON.stringify(errs)); await pg.close(); continue; } }
  const name = v => path.join(OUT, `${sc}_${d}_${W}x${H}_${v}${tag}.png`);
  if (only.includes('start')) await pg.screenshot({ path: name('start') });
  await pg.evaluate(dd => { const s = document.querySelector('select[id^=pd]'); if (s) { s.value = dd; s.dispatchEvent(new Event('change', { bubbles: true })); } document.querySelector('[data-go]')?.click(); }, d);
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => __advance(1.5, 3));
  if (only.includes('tee')) await pg.screenshot({ path: name('tee') });
  const cost = await pg.evaluate(() => {
    const R = __world.renderer, info = R.info; info.autoReset = false; info.reset(); R.render(__world.scene, __world.camera);
    const calls = info.render.calls, tris = info.render.triangles; info.autoReset = true;
    const gl = R.getContext(), px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < 3; i++) { R.render(__world.scene, __world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    return { calls, tris, ms: Math.round((performance.now() - t) / 3), diff: __kit.player && __kit.player.difficulty.id, rings: __shape && JSON.stringify(window.__shape.ref ? 0 : 0) };
  });
  if (only.includes('wide')) {
    await pg.evaluate(() => { const c = __world.camera, R = __world.renderer, orig = R.render.bind(R); window.__unwide = () => { R.render = orig; };
      R.render = (s, cam) => { if (cam === c) { cam.position.set(60, 70, 60); cam.lookAt(0, 0, -260); } orig(s, cam); }; __advance(0); });
    await pg.addStyleTag({ content: CLEAN }); await pg.screenshot({ path: name('wide') }); await pg.evaluate(() => { __unwide(); __advance(0); });
  }
  if (only.includes('flight') || only.includes('payoff')) {
    await pg.evaluate(() => document.querySelector('.st-ideal')?.click());
    await pg.evaluate(() => __advance(1.6, 2)); if (only.includes('flight')) await pg.screenshot({ path: name('flight') });
    await pg.evaluate(() => __advance(8, 4)); await pg.waitForTimeout(1200); // the shot ends after a real 700 ms timer
    await pg.evaluate(() => __advance(1.2, 2)); if (only.includes('payoff')) await pg.screenshot({ path: name('payoff') });
    await pg.evaluate(() => __advance(2.2, 3)); if (only.includes('payoff')) await pg.screenshot({ path: name('payoff2') });
  }
  for (let i = 0; i < shots; i++) {
    await pg.waitForTimeout(2600); await pg.evaluate(() => __advance(0.5));
    await pg.evaluate(() => document.querySelector('.st-ideal')?.click()); await pg.evaluate(() => __advance(9, 6));
    console.log('  shot', i + 1, await pg.evaluate(() => (__shape.results || []).map(r => (r.hit ? (r.perfect ? 'P' : 'H') : '-')).join('')));
  }
  console.log(sc, d, `${W}x${H}`, Math.round((Date.now() - t0) / 1000) + 's', `| ${cost.calls} draws, ${Math.round(cost.tris / 1000)}k triangles, ${cost.ms} ms a frame`);
  await pg.close();
}
console.log('errors', JSON.stringify(errs));
await b.close();
