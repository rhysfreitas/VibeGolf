// Renders the grey-box scenes of book 2 (scene.html) headlessly. It serves the repo itself, so nothing else need run.
//   node tools/minigames/on-a-roll/greybox2/shoot.mjs name,s=pinball;view=tee,844,390 [more ...]
// Each argument: output name (a PNG in out/), the page's query with ; for &, width, height.
import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../../../..'), out = path.join(here, 'out');
fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${srv.address().port}/tools/minigames/on-a-roll/greybox2/scene.html`;
const b = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, q, w, h] of process.argv.slice(2).map(s => s.split(','))) {
  const pg = await b.newPage({ viewport: { width: +w, height: +h } });
  pg.on('pageerror', e => console.log('ERR', e.message)); pg.on('console', m => { if (m.type() === 'error') console.log('console', m.text()); });
  await pg.goto(base + '?' + q.replace(/;/g, '&')); await pg.waitForFunction('window.__done===true', null, { timeout: 400000 });
  await pg.screenshot({ path: path.join(out, name + '.png') }); console.log('shot', name); await pg.close();
}
await b.close(); srv.close();
