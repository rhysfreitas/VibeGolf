// Screenshots of tools/pictures/preview.html: node tools/pictures/shots.mjs [query ...] [--w=844 --h=390] -> tools/review/out/pictures_<n>.png
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright');
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(REPO, 'tools/review/out'); fs.mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2), flag = k => (args.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const W = +(flag('w') || 844), H = +(flag('h') || 390), qs = args.filter(a => !a.startsWith('--'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.css': 'text/css' };
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
const pg = await b.newPage({ viewport: { width: W, height: H } });
pg.on('pageerror', e => console.error('PAGEERR', e.message));
await pg.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== 'vibegolf.local') return r.fulfill({ body: '', contentType: 'text/css' });
  const f = path.join(REPO, decodeURIComponent(u.pathname)); try { return r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); } catch (e) { return r.fulfill({ status: 404, body: '' }); } });
let i = 0;
for (const q of qs.length ? qs : ['state=after']) {
  await pg.goto(`http://vibegolf.local/tools/pictures/preview.html?${q}`); await pg.waitForFunction(() => window.__done); await pg.waitForTimeout(300);
  const f = path.join(OUT, `pictures_${++i}.png`); await pg.screenshot({ path: f }); console.log(f, q);
}
await b.close();
