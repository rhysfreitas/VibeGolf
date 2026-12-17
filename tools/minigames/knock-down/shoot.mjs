// Renders the grey-box (as tools/minigames/cannon-duel/shoot.mjs): node shoot.mjs "name,query,width,height" ...  → out/<name>.png and out/<name>.json (where the pieces are in the picture)
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = new URL('./out/', import.meta.url).pathname;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
for (const [name, q, w, h] of process.argv.slice(2).map(s => s.split(';'))) {
  const pg = await b.newPage({ viewport: { width: +w, height: +h } }); pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
  await pg.goto(new URL(process.env.SCENE || 'scene.html', import.meta.url).href + '?' + q); await pg.waitForFunction('window.__done===true', null, { timeout: 300000 });
  await pg.screenshot({ path: OUT + name + '.png' }); fs.writeFileSync(OUT + name + '.json', JSON.stringify(await pg.evaluate('window.__labels'))); console.log('shot', name); await pg.close();
}
await b.close();
