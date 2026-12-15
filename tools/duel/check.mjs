// Cannon Duel, headless: renders each scene's start screen and tee view, plays a duel with Ideal shots while the
// computer shoots back, and shows the ending. node tools/duel/check.mjs [--scenes=forts,pirate,space] [--sizes=844x390,...] [--lose]
// Needs the site served (npm start) on PORT (8080). Renders go to tools/duel/out/.
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const scenes = arg('scenes', 'forts,pirate,space').split(','), sizes = arg('sizes', '844x390,667x375,1280x800').split(',').map(s => s.split('x').map(Number)), lose = process.argv.includes('--lose');
const base = `http://localhost:${process.env.PORT || 8080}/cannon-duel.html`, out = new URL('./out/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const sc of scenes) for (const [w, h] of sizes) {
  const first = w === sizes[0][0], pg = await b.newPage({ viewport: { width: w, height: h } }), tag = `${sc}-${w}x${h}`;
  pg.on('pageerror', e => console.log('ERR', tag, e.message)); pg.on('console', m => { if (m.type() === 'error' && !/accounts.google|Failed to load resource/.test(m.text())) console.log('console', tag, m.text()); });
  await pg.addInitScript(() => { window.__lowq = true; window.__testMode = true; window.__endingMs = 12000; });
  await pg.goto(`${base}?scene=${sc}`); await pg.waitForFunction('window.__kit && window.__cdu', null, { timeout: 120000 });
  await pg.evaluate(() => __advance(0.2)); await pg.screenshot({ path: `${out}${tag}-start.png` });
  await pg.click('[data-go]').catch(async () => { await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(q => /^(play|start|tee off)/i.test(q.textContent.trim())); b && b.click(); }); });
  await pg.waitForTimeout(400); await pg.evaluate(() => __advance(0.3));
  const info = await pg.evaluate(() => ({ phase: __kit.phase, draws: (__world.renderer.render(__world.scene, __world.camera), __world.renderer.info.render.calls), tris: __world.renderer.info.render.triangles, overflow: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight }));
  console.log(tag, JSON.stringify(info)); await pg.screenshot({ path: `${out}${tag}-tee.png` });
  if (first) {
    const fire = () => pg.evaluate(() => { if (__kit.phase === 'aim') __cdu.launch(__cdu.solveFor(__cdu.G.target).ball, 'Ideal'); });
    if (!lose) { await fire(); await pg.evaluate(() => __advance(2.2)); await pg.screenshot({ path: `${out}${tag}-flight.png` }); }
    for (let k = 0; k < 60; k++) {
      await pg.evaluate(() => __advance(9)); await pg.waitForTimeout(1750); await pg.evaluate(() => __advance(0.2));
      const st = await pg.evaluate(() => ({ ph: __kit.phase, ended: __cdu.G.ended, over: __cdu.G.duel.winner >= 0 }));
      if (st.over) { await pg.waitForFunction('__cdu.G.ended', null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(300); await pg.evaluate(() => __advance(0.5, 8)); break; }
      if (k === 2) await pg.screenshot({ path: `${out}${tag}-mid.png` });
      if (st.ended) break;
      if (st.ph === 'aim') { if (lose) await pg.evaluate(() => __advance(20)); else await fire(); }
    }
    await pg.screenshot({ path: `${out}${tag}-${lose ? 'lost' : 'won'}.png` });
    console.log(tag, 'duel', JSON.stringify(await pg.evaluate(() => { const d = __cdu.G.duel; return { winner: d.winner, swings: d.sides.map(q => q.swings), hits: d.sides.map(q => q.hits), t: Math.round(d.t) }; })));
    await pg.waitForTimeout(12500); await pg.evaluate(() => __advance(0.2)); await pg.screenshot({ path: `${out}${tag}-end.png` });
  }
  await pg.close();
}
await b.close();
