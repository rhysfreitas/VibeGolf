// Headless check of the zombie look test: each view at phone and desktop sizes, with the stats.
//   node tools/zombie-look/check.mjs [--sizes=844x390,667x375,1280x720] [--views=window,far,horde,attack] [--who=-1] [--zoom]
// Writes PNGs to tools/review/out/zombie-look/ and prints the stats as JSON. Software GL is slow
// (a frame takes seconds); the numbers that matter for speed are draws, triangles and anim ms.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(REPO, 'tools/review/out/zombie-look'); fs.mkdirSync(OUT, { recursive: true });
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const sizes = arg('sizes', '844x390').split(',').map(s => s.split('x').map(Number));
const views = arg('views', 'window,far,horde,attack,lineup').split(',');
const who = Number(arg('who', '-1')), zoom = process.argv.includes('--zoom');
const secs = { window: 6, far: 4, horde: 4, lineup: 1, attack: Number(arg('attackAt', '3.2')) };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };

const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const results = [];
for (const [w, h] of sizes) {
  const pg = await b.newPage({ viewport: { width: w, height: h } }); pg.setDefaultTimeout(900000);
  const errs = []; pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
  let bytes = 0;
  await pg.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
    const f = path.join(REPO, decodeURIComponent(u.pathname));
    try { const body = fs.readFileSync(f); bytes += body.length; return r.fulfill({ body, contentType: MIME[path.extname(f)] || 'application/octet-stream' }); }
    catch (e) { return r.fulfill({ status: 404, body: '' }); }
  });
  await pg.addInitScript(() => { window.__lowq = true; });
  await pg.goto('http://vibegolf.local/zombie-look.html');
  await pg.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  if (who !== -1) await pg.evaluate(i => __zl.who(i), who);
  for (const v of views) {
    await pg.evaluate(v => __zl.show(v), v);
    if (zoom && v !== 'window' && v !== 'attack') await pg.evaluate(() => __zl.zoom(true));
    const t0 = Date.now();
    await pg.evaluate(s => __advance(s, 15), secs[v]);
    const st = await pg.evaluate(() => __zl.stats());
    const t1 = Date.now(); await pg.evaluate(() => __advance(1 / 30)); const frame = Date.now() - t1;
    const f = path.join(OUT, `${v}${zoom ? '-zoom' : ''}${who >= 0 ? '-w' + who : ''}-${w}x${h}.png`);
    await pg.screenshot({ path: f });
    results.push({ size: `${w}x${h}`, view: v, file: path.relative(REPO, f), frameMsSoftware: frame, ...st, stepSecs: (Date.now() - t0) / 1000 });
    if (zoom) await pg.evaluate(() => __zl.zoom(false));
  }
  results.push({ size: `${w}x${h}`, downloadedBytes: bytes, errors: errs.slice(0, 12) });
  await pg.close();
}
await b.close();
console.log(JSON.stringify(results, null, 1));
