// Debug renders of the zombie look test: a list of shots as JSON (view, seconds, an optional camera
// [pos, look, fov], js run before and js2 after stepping, wait ms, out). CLEAN=1 hides the buttons and stats.
//   node tools/zombie-look/dbg.mjs '[{"view":"window","t":4,"out":"/tmp/w.png"}]'
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const shots = JSON.parse(process.argv[2]);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 844, height: 390 } }); pg.setDefaultTimeout(900000);
pg.on('pageerror', e => console.log('ERR', e.message));
await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '' }); const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
await pg.addInitScript(() => { window.__lowq = true; });
await pg.goto('http://vibegolf.local/zombie-look.html');
await pg.waitForFunction(() => window.__ready);
await pg.addStyleTag({ content: process.env.CLEAN ? '.bar,#fps,#note{display:none!important}' : '' });
for (const s of shots) {
  await pg.evaluate(s => { if (s.who != null) __zl.who(s.who); if (s.view) __zl.show(s.view); if (s.js) eval(s.js); __advance(s.t || 2, 15); if (s.cam) __zl.cam(...s.cam); if (s.js2) eval(s.js2); __advance(1/30); }, s);
  if (s.wait) await pg.waitForTimeout(s.wait);
  await pg.screenshot({ path: s.out });
  console.log('shot', s.out, await pg.title());
}
await b.close();
