// Carnival Derby, headless: renders each scene's start screen and tee view, plays a race with Ideal shots while the
// rivals swing, and shows the ending. node tools/derby/check.mjs [--scenes=derby,clown,rocket] [--sizes=844x390,...]
// Needs the site served (npm start) on PORT (8080). Renders go to tools/derby/out/.
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const scenes = arg('scenes', 'derby,clown,rocket').split(','), sizes = arg('sizes', '844x390,667x375,1280x800').split(',').map(s => s.split('x').map(Number));
const base = `http://localhost:${process.env.PORT || 8080}/carnival-derby.html`, out = new URL('./out/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const sc of scenes) for (const [w, h] of sizes) {
  const first = w === sizes[0][0], pg = await b.newPage({ viewport: { width: w, height: h } }), tag = `${sc}-${w}x${h}`;
  pg.on('pageerror', e => console.log('ERR', tag, e.message)); pg.on('console', m => { if (m.type() === 'error' && !/accounts.google|Failed to load resource/.test(m.text())) console.log('console', tag, m.text()); });
  await pg.addInitScript(() => { window.__lowq = true; window.__testMode = true; window.__endingMs = 600; });
  await pg.goto(`${base}?scene=${sc}`); await pg.waitForFunction('window.__kit && window.__cd', null, { timeout: 120000 });
  await pg.evaluate(() => __advance(0.2)); await pg.screenshot({ path: `${out}${tag}-start.png` });
  await pg.click('[data-go]').catch(async () => { await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(q => /^(play|start|tee off)/i.test(q.textContent.trim())); b && b.click(); }); });
  await pg.waitForTimeout(400); await pg.evaluate(() => __advance(0.3));
  const info = await pg.evaluate(() => ({ phase: __kit.phase, draws: (__world.renderer.render(__world.scene, __world.camera), __world.renderer.info.render.calls), tris: __world.renderer.info.render.triangles, overflow: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight }));
  console.log(tag, JSON.stringify(info)); await pg.screenshot({ path: `${out}${tag}-tee.png` });
  if (first) {
    // one Ideal shot caught in the air, then a whole race
    await pg.keyboard.press('i').catch(() => {}); await pg.evaluate(() => { if (__kit.phase === 'aim') __cd.launch(__cd.solveNow().ball, 'Ideal'); });
    await pg.evaluate(() => __advance(2.2)); await pg.screenshot({ path: `${out}${tag}-flight.png` });
    let n = 1;
    for (let k = 0; k < 40; k++) {
      await pg.evaluate(() => __advance(9)); await pg.waitForTimeout(1750); await pg.evaluate(() => __advance(0.2));
      const st = await pg.evaluate(() => ({ ph: __kit.phase, ended: __cd.G.ended, r: __cd.G.race.racers.map(q => q.prog) }));
      if (k === 3) await pg.screenshot({ path: `${out}${tag}-mid.png` });
      if (st.ended) break;
      if (st.ph === 'aim') { await pg.evaluate(() => __cd.launch(__cd.solveNow().ball, 'Ideal')); n++; }
    }
    await pg.evaluate(() => __advance(1.2, 2)); await pg.screenshot({ path: `${out}${tag}-finish.png` });
    console.log(tag, 'race', JSON.stringify(await pg.evaluate(() => ({ swings: __cd.G.race.racers.map(q => q.swings), prog: __cd.G.race.racers.map(q => q.prog), t: Math.round(__cd.G.race.t), place: __cd.G.place }))), 'ideal shots', n);
    await pg.waitForTimeout(900); await pg.evaluate(() => __advance(0.2)); await pg.screenshot({ path: `${out}${tag}-end.png` });
    const p = await pg.evaluate(() => window.__widePose); if (p) { /* the wide view is taken by tools/review/games.mjs */ }
  }
  await pg.close();
}
await b.close();
