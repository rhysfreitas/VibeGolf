// Render the putting grid on the grid sample's green from the stance camera, at phone and desktop sizes.
//   node tools/putting/grid-check.mjs [outDir]       (default tools/putting/out)
// Writes grid-<size>-<n>.png and prints each view's line, bead and draw counts.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.resolve(process.argv[2] || path.join(REPO, 'tools/putting/out'));
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' };

const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}),
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [w, h] of [[844, 390], [667, 375], [1280, 800]]) {
  const pg = await b.newPage({ viewport: { width: w, height: h } });
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.route('**/*', r => {
    const u = new URL(r.request().url()), f = path.join(REPO, decodeURIComponent(u.pathname));
    if (u.hostname !== 'vibegolf.local' || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' });
  });
  await pg.goto('http://vibegolf.local/tools/putting/grid-check.html');
  await pg.waitForFunction(() => window.__ready);
  for (let i = 0; i < 4; i++) {
    const info = await pg.evaluate(([k, proj]) => window.__show(k, { stimp: 10, projector: proj, showTrack: k === 3 }), [i, w > 1000]);
    await pg.screenshot({ path: path.join(OUT, `grid-${w}x${h}-${i}.png`) });
    console.log(`${w}x${h}`, JSON.stringify(info));
  }
  await pg.close();
}
await b.close();
