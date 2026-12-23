// Wedge Ladder, headless: both scenes' start screen and tee at each size, a rung further up, an Ideal shot in the air and
// landed, a miss, and how much is drawn.   node tools/minigames/wedge-ladder/check.mjs [--scenes=airfield,temple] [--sizes=844x390,...] [--screen=9x12]
// Needs the site served on PORT (8080). Pictures go to tools/minigames/wedge-ladder/out/.
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const scenes = arg('scenes', 'airfield,temple').split(','), sizes = arg('sizes', '844x390,667x375,1280x800').split(',').map(s => s.split('x').map(Number)), scr = arg('screen', '');
const out = new URL('./out/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const sc of scenes) for (const [w, h] of sizes) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }), tag = `${sc}-${w}x${h}${scr ? '-screen' : ''}`, shot = n => pg.screenshot({ path: `${out}${tag}-${n}.png` });
  pg.on('pageerror', e => console.log('ERR', tag, e.message)); pg.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log('console', tag, m.text()); });
  await pg.addInitScript(() => { window.__lowq = true; window.__testMode = true; });
  await pg.goto(`http://localhost:${process.env.PORT || 8080}/wedge-ladder.html?scene=${sc}${scr ? '&screen=' + scr : ''}`); await pg.waitForFunction('window.__kit && window.__world', null, { timeout: 120000 });
  await pg.evaluate(() => __advance(2)); await shot('start');
  await pg.click('[data-go]').catch(() => pg.evaluate(() => { const q = [...document.querySelectorAll('button')].find(x => /^(play|start|tee off)/i.test(x.textContent.trim())); q && q.click(); }));
  await pg.waitForTimeout(400); await pg.evaluate(() => __advance(1)); await shot('tee');
  console.log(tag, JSON.stringify(await pg.evaluate(() => { const t = performance.now(); for (let i = 0; i < 3; i++) { __world.renderer.render(__world.scene, __world.camera); const g = __world.renderer.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } const q = __world.renderer.info.render; return { phase: __kit.phase, draws: q.calls, tris: q.triangles, ms: Math.round((performance.now() - t) / 3), overflow: document.documentElement.scrollWidth > innerWidth || document.documentElement.scrollHeight > innerHeight }; })));
  if (w === sizes[0][0]) {
    await pg.evaluate(() => __wl.launch(__wl.ideal(), 'Ideal')); await pg.evaluate(() => __advance(1.6, 3)); await shot('flight'); await pg.evaluate(() => __advance(6)); await shot('landed'); await pg.waitForTimeout(3200); await pg.evaluate(() => __advance(1));
    console.log(tag, 'after an Ideal shot: rung', await pg.evaluate(() => __kit.player.rung));
    await pg.evaluate(() => { const d = __kit.player.difficulty; __world.setBands(d, 4, 4); __advance(0.5); }); await shot('rung5');
    await pg.evaluate(() => { const d = __kit.player.difficulty; __world.setBands(d, d.rungs.length - 1, d.rungs.length - 1); __world.markLanding(3, -98, false); __world.markLanding(-9, -60, true); __advance(1); }); await shot('top');
  }
  await pg.close();
}
await b.close();
