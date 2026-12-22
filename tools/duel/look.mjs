// Cannon Duel's scenes as they stand at each level and as pieces fall, without playing: node tools/duel/look.mjs
//   [--scenes=forts,pirate,space] [--sizes=844x390,...] [--diffs=amateur] [--states=start,mid,late] [--screen=9x12] [--bare] [--tag=x]
// states: which pieces stand (theirs, yours); --bare hides the page's own things. Site served on PORT (8080). Renders: tools/duel/out/.
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d, list = (k, d) => arg(k, d).split(',');
const out = new URL('./out/', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const ST = { start: [63, 63], mid: [0b101101, 0b111100], mid2: [0b010010, 0b110011], late: [0, 0b001100], bare: [0, 0] }, scr = arg('screen', ''), bare = process.argv.includes('--bare'), tag = arg('tag', '');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const sc of list('scenes', 'forts,pirate,space')) for (const sz of list('sizes', '1280x720')) {
  const [w, h] = sz.split('x').map(Number), pg = await b.newPage({ viewport: { width: w, height: h } });
  pg.on('pageerror', e => console.log('ERR', sc, e.message)); pg.on('console', m => { if (m.type() === 'error' && !/accounts.google|Failed to load resource/.test(m.text())) console.log('console', sc, m.text().slice(0, 600)); });
  await pg.addInitScript(s => { window.__lowq = true; window.__testMode = false; if (s) { const [d, wd] = s.split('x').map(v => v * 0.3048); window.__screen = { dist: d, width: wd }; } }, scr);
  await pg.goto(`http://localhost:${process.env.PORT || 8080}/cannon-duel.html?scene=${sc}`); await pg.waitForFunction('window.__kit && window.__cdu', null, { timeout: 180000 });
  await pg.evaluate(() => { document.querySelector('[data-go]').click(); }); await pg.waitForTimeout(400);
  if (bare) await pg.addStyleTag({ content: 'body > *:not(#stage){display:none!important}' });
  for (const df of list('diffs', 'amateur')) for (const s of list('states', 'start')) {
    const info = await pg.evaluate(([df, m]) => { const { G, CD, SC } = __cdu, L = CD.DIFFICULTIES.find(q => q.id === df); G.S = CD.createSetup(SC.id, { size: L.s }); G.sols = []; G.duel.sides[1].mask = m[0]; G.duel.sides[0].mask = m[1]; G.cpu.next = 1e9; __world.layout(G.S); __world.show(G.duel); __advance(0.4); const t = performance.now(); __world.renderer.render(__world.scene, __world.camera); __world.renderer.getContext().finish(); const i = __world.renderer.info.render; return [i.calls, i.triangles, Math.round(performance.now() - t)]; }, [df, ST[s]]);
    const n = `look-${sc}-${sz}${scr ? '-screen' : ''}-${df}-${s}${tag}.png`; await pg.screenshot({ path: out + n }); console.log(n, 'draws, triangles, ms', info.join(' '));
  }
  await pg.close();
}
await b.close();
