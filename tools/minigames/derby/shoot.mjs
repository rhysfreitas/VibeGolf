import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
const shots = process.argv.slice(2).map(s => s.split(','));
for (const [name, q, w, h] of shots) {
  const pg = await b.newPage({ viewport: { width: +w, height: +h } }); pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
  await pg.goto(new URL(process.env.SCENE || 'scene.html', import.meta.url).href + '?' + q); await pg.waitForFunction('window.__done===true', null, { timeout: 240000 });
  await pg.screenshot({ path: name + '.png' }); console.log('shot', name); await pg.close();
}
await b.close();
