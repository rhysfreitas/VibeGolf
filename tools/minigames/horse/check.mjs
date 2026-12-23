// Golf HORSE, headless: each scene's start screen and tee view at every size, a shot in the air, a ring lit, a miss up the
// bank, the ring sizes, and a game to the end with Ideal shots. No server needed (served straight from the repo).
//   node tools/minigames/horse/check.mjs [--scenes=street,farm] [--sizes=844x390,667x375,1280x800] [--only=tee,start,shot,diffs,game] [--screen=9x12]
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), REPO = new URL('../../../', import.meta.url).pathname, OUT = new URL('./out/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d, only = arg('only', 'tee,start,shot,diffs,game').split(','), screen = arg('screen', '');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const sc of arg('scenes', 'street,farm').split(',')) for (const [i, [w, h]] of arg('sizes', '844x390,667x375,1280x800').split(',').map(s => s.split('x').map(Number)).entries()) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }), tag = `${sc}-${w}x${h}${screen ? '-screen' : ''}`; pg.setDefaultTimeout(300000);
  pg.on('pageerror', e => console.log('ERR', tag, e.message)); pg.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|Failed to load/.test(m.text())) console.log(m.type(), tag, m.text().slice(0, 600)); });
  await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' }); const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { console.log('missing', u.pathname); return r.fulfill({ status: 404, body: '' }); } });
  await pg.addInitScript(s => { window.__lowq = true; window.__testMode = true; try { localStorage.clear(); } catch (e) { /* off */ } if (s) { const [d, q] = s.split('x').map(Number); window.__screen = { dist: d * 0.3048, width: q * 0.3048 }; } }, screen);
  await pg.goto(`http://vibegolf.local/horse.html?scene=${sc}`); await pg.waitForFunction(() => window.__kit && window.__advance && document.querySelector('[data-go]'));
  const shot = n => pg.screenshot({ path: `${OUT}${tag}-${n}.png` }), adv = (s, n = 0) => pg.evaluate(([s, n]) => __advance(s, n), [s, n]);
  await adv(0.3); if (only.includes('start')) await shot('start');
  await pg.click('[data-go]'); await pg.waitForTimeout(400); await adv(2);
  const info = await pg.evaluate(() => { const R = __world.renderer, gl = R.getContext(), px = new Uint8Array(4); R.info.autoReset = false; R.info.reset(); R.render(__world.scene, __world.camera); const o = { draws: R.info.render.calls, tris: R.info.render.triangles }; R.info.autoReset = true; const t = performance.now(); for (let i = 0; i < 4; i++) { R.render(__world.scene, __world.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return { ...o, ms: Math.round((performance.now() - t) / 4), over: document.documentElement.scrollWidth > innerWidth }; });
  console.log(tag, JSON.stringify(info)); if (only.includes('tee')) await shot('tee');
  if (i) { await pg.close(); continue; }
  const fire = () => pg.evaluate(() => document.querySelector('.st-ideal').click());
  if (only.includes('shot')) {
    await fire(); await adv(3); await shot('flight'); await adv(3.2); await shot('lit'); await pg.waitForTimeout(1700); await adv(1); await shot('after');
    await pg.evaluate(() => { __world.markLanding(-34, -90); __world.markLanding(60, -150); __world.markLanding(0, -120); __world.lightRing(1, { bull: true }); __world.swish(); __advance(0.5); }); await shot('marks');
  }
  if (only.includes('diffs')) for (const k of [0, 3]) { await pg.evaluate(async k => { const H = await import('/src/minigames/horse-logic.js'); __world.setRings(H.DIFFICULTIES[k]); __world.setCalled(k ? 5 : 1); __advance(0.8); __world.setRings(H.DIFFICULTIES[k]); __world.renderer.render(__world.scene, __world.camera); }, k); await shot('diff' + k); }
  if (only.includes('game')) {
    let n = 0; for (; n < 90; n++) { const s = await pg.evaluate(() => __kit.phase); if (s === 'end' || s === 'over' || await pg.evaluate(() => !!document.querySelector('.mg-feel'))) break; if (s === 'aim') await fire(); await adv(8); await pg.waitForTimeout(1500); await adv(0.2); }
    await shot('end'); console.log(tag, 'game', JSON.stringify(await pg.evaluate(() => ({ phase: __kit.phase, letters: __kit.players.map(p => p.name + ' ' + (p.letters || 0)), calls: __horse.calls }))), 'steps', n);
  }
  await pg.close();
}
await b.close();
